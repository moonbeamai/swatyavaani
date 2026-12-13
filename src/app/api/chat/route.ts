import { NextRequest, NextResponse } from "next/server";
import {
  translateChatTurnWithGemini,
  type ChatTurnHistoryItem,
} from "@/lib/geminiChat";
import {
  detectDeterministicEmergency,
  enforceNonDiagnosis,
  type EmergencyDetectionResult,
} from "@/lib/safetyEngine";
import { transcribeWithSarvam } from "@/lib/sarvam";
import type { SwasthyaTrace } from "@/lib/types";

export interface ChatTurnApiResponse {
  original_transcript: string;
  translated_text: string;
  detected_language: string;
  simplified_medical_terms: string[];
  emergency_alert: boolean;
  emergency_reason: string;
  trace: SwasthyaTrace;
}

function getCleanAudioMimeType(rawMime: string): string {
  const base = rawMime.split(";")[0]?.trim().toLowerCase();
  if (!base || !base.startsWith("audio/")) {
    return "audio/webm";
  }
  return base;
}

function getExtensionFromMime(mime: string): string {
  if (mime.includes("mp4") || mime.includes("m4a")) return "mp4";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  return "webm";
}

function parseRecentHistory(raw: FormDataEntryValue | null): ChatTurnHistoryItem[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatTurnHistoryItem =>
          Boolean(item) &&
          typeof item === "object" &&
          ("speaker" in item &&
            (item.speaker === "patient" || item.speaker === "doctor")) &&
          "original" in item &&
          typeof item.original === "string" &&
          "translated" in item &&
          typeof item.translated === "string"
      )
      .slice(-3);
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const startedAt = Date.now();

  if (!process.env.GEMINI_API_KEY?.trim()) {
    return NextResponse.json({
      demoFallback: true,
      reason: "GEMINI_API_KEY not configured",
    });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data payload." },
      { status: 400 }
    );
  }

  const audioField = formData.get("audio");
  const speakerRaw = formData.get("speaker");
  const speaker: "patient" | "doctor" =
    speakerRaw === "doctor" ? "doctor" : "patient";
  const languageCodeRaw = formData.get("languageCode");
  const languageCode =
    typeof languageCodeRaw === "string" && languageCodeRaw.trim()
      ? languageCodeRaw.trim()
      : "kn-IN";
  const recentHistory = parseRecentHistory(formData.get("recentHistory"));

  if (!audioField || typeof audioField === "string") {
    return NextResponse.json(
      { error: "Missing audio file in form data." },
      { status: 400 }
    );
  }

  const audioBuffer = Buffer.from(await audioField.arrayBuffer());
  if (audioBuffer.length === 0) {
    return NextResponse.json(
      { error: "Recorded audio file was empty." },
      { status: 400 }
    );
  }

  const rawMimeType = audioField.type || "audio/webm";
  const cleanMimeType = getCleanAudioMimeType(rawMimeType);
  const filename =
    "name" in audioField && typeof audioField.name === "string" && audioField.name
      ? audioField.name
      : `chat-${speaker}.${getExtensionFromMime(cleanMimeType)}`;

  const sttLanguage = speaker === "doctor" ? "en-IN" : languageCode;
  let sttEngine = "gemini-3.5-flash-lite-audio-fallback";
  let sttTranscript: string | undefined;

  if (process.env.SARVAM_API_KEY?.trim()) {
    try {
      const sarvamResult = await transcribeWithSarvam(
        audioBuffer,
        rawMimeType,
        filename,
        sttLanguage
      );
      sttTranscript = sarvamResult.transcript;
      sttEngine = sarvamResult.usedKeyterms
        ? "sarvam-saaras-v4"
        : "sarvam-saaras-v4 (no-keyterms)";
    } catch (err) {
      console.warn(
        "Sarvam STT failed in chat route; falling back to Gemini native audio:",
        err instanceof Error ? err.message : err
      );
      sttEngine = "gemini-3.5-flash-lite-audio-fallback";
    }
  }

  try {
    const geminiResult = await translateChatTurnWithGemini({
      speaker,
      languageCode,
      transcript: sttTranscript,
      audioBase64: sttTranscript ? undefined : audioBuffer.toString("base64"),
      audioMimeType: sttTranscript ? undefined : cleanMimeType,
      recentHistory,
    });

    const originalTranscript = (
      sttTranscript ||
      geminiResult.original_transcript ||
      ""
    ).trim();

    // Dual-layer deterministic red-flag check on BOTH original_transcript and translated_text
    const safetyInputs = [originalTranscript, geminiResult.translated_text];
    let deterministicMatch: EmergencyDetectionResult = { isEmergency: false };
    for (const textCandidate of safetyInputs) {
      const hit = detectDeterministicEmergency(textCandidate);
      if (hit.isEmergency) {
        deterministicMatch = hit;
        break;
      }
    }

    const deterministicHit = deterministicMatch.isEmergency;
    const emergencyAlert = deterministicHit || geminiResult.emergency_alert;
    const emergencyReason = emergencyAlert
      ? geminiResult.emergency_reason ||
        deterministicMatch.reason ||
        "Potential emergency symptoms reported. Call 108 immediately."
      : "";

    // Enforce non-diagnosis guard on translated_text when patient-facing or overall output
    // Note: when doctor speaks, doctor themselves might state instructions, so only enforce
    // unrequested diagnosis/prescription blocks on patient utterances or run standard check:
    const nonDiagnosisCheck = enforceNonDiagnosis(geminiResult.translated_text);
    const latencyMs = Math.max(1, Date.now() - startedAt);

    const payload: ChatTurnApiResponse = {
      original_transcript: originalTranscript,
      translated_text: nonDiagnosisCheck.reply,
      detected_language: geminiResult.detected_language || sttLanguage,
      simplified_medical_terms: geminiResult.simplified_medical_terms,
      emergency_alert: emergencyAlert,
      emergency_reason: emergencyReason,
      trace: {
        stt_engine: sttEngine,
        llm_engine: "gemini-3.5-flash-lite",
        safety_checks_passed: nonDiagnosisCheck.passed,
        deterministic_red_flag: deterministicHit,
        rx_verified_count: 0,
        latency_ms: latencyMs,
      },
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Chat API route error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to translate conversation turn.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
