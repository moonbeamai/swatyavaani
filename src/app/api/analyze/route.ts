import { NextRequest, NextResponse } from "next/server";
import { analyzeSymptomsWithGemini } from "@/lib/gemini";
import { countVerifiedMedicinesInText } from "@/lib/medDictionary";
import {
  detectDeterministicEmergency,
  enforceNonDiagnosis,
  type EmergencyDetectionResult,
} from "@/lib/safetyEngine";
import { transcribeWithSarvam } from "@/lib/sarvam";
import type {
  DoctorEnglishSummary,
  SupportedLanguageCode,
  SwasthyaResponse,
} from "@/lib/types";

const EMERGENCY_108_PREFIX: Record<SupportedLanguageCode, string> = {
  "kn-IN":
    "ಎಚ್ಚರಿಕೆ! ತಕ್ಷಣ 108 ambulance ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ hospital ಗೆ ಹೋಗಿ. ",
  "hi-IN":
    "सावधान! कृपया तुरंत 108 ambulance को कॉल करें या नजदीकी hospital जाएं। ",
  "ta-IN":
    "எச்சரிக்கை! உடனடியாக 108 ambulance-க்கு அழைக்கவும் அல்லது அருகிலுள்ள hospital-க்கு செல்லவும். ",
  "te-IN":
    "హెచ్చరిక! దయచేసి వెంటనే 108 ambulance కు కాల్ చేయండి లేదా దగ్గరలోని hospital కు వెళ్ళండి. ",
  "ml-IN":
    "മുന്നറിയിപ്പ്! ഉടൻ 108 ambulance-ൽ വിളിക്കുക അല്ലെങ്കിൽ അടുത്തുള്ള hospital-ലേക്ക് പോകുക. ",
  "mr-IN":
    "सावधान! कृपया ताबडतोब 108 ambulance ला कॉल करा किंवा जवळच्या hospital मध्ये जा. ",
  "bn-IN":
    "সতর্কতা! অনুগ্রহ করে অবিলম্বে 108 ambulance-এ কল করুন বা নিকটতম hospital-এ যান। ",
  "en-IN":
    "Urgent warning! Please call 108 ambulance or go to the nearest hospital immediately. ",
};

function parsePreviousSummary(
  raw: FormDataEntryValue | null
): DoctorEnglishSummary | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const parsed = JSON.parse(raw) as
      | Partial<DoctorEnglishSummary>
      | { doctor_english_summary?: Partial<DoctorEnglishSummary> };
    const candidate =
      "doctor_english_summary" in parsed && parsed.doctor_english_summary
        ? parsed.doctor_english_summary
        : (parsed as Partial<DoctorEnglishSummary>);

    if (
      candidate &&
      typeof candidate.chief_complaint === "string" &&
      typeof candidate.duration === "string"
    ) {
      return {
        chief_complaint: candidate.chief_complaint,
        duration: candidate.duration,
        existing_meds_or_conditions:
          candidate.existing_meds_or_conditions || "None mentioned",
        schedule_or_key_findings:
          candidate.schedule_or_key_findings || "None specified",
        red_flags_noted: candidate.red_flags_noted || "None reported",
      };
    }
  } catch {
    // Ignore malformed previousSummary JSON
  }
  return undefined;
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
  const languageCodeRaw = formData.get("languageCode");
  const languageCode =
    typeof languageCodeRaw === "string" && languageCodeRaw.trim()
      ? languageCodeRaw.trim()
      : "kn-IN";
  const previousSummary = parsePreviousSummary(formData.get("previousSummary"));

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
      : `symptom.${getExtensionFromMime(cleanMimeType)}`;

  let sttEngine = "gemini-3.5-flash-lite-audio-fallback";
  let sttTranscript: string | undefined;
  let sttDetectedLanguage: string | undefined;

  if (process.env.SARVAM_API_KEY?.trim()) {
    try {
      const sarvamResult = await transcribeWithSarvam(
        audioBuffer,
        rawMimeType,
        filename,
        languageCode
      );
      sttTranscript = sarvamResult.transcript;
      sttDetectedLanguage = sarvamResult.languageCode;
      sttEngine = sarvamResult.usedKeyterms
        ? "sarvam-saaras-v4"
        : "sarvam-saaras-v4 (no-keyterms)";
    } catch (err) {
      console.warn(
        "Sarvam STT failed; falling back to Gemini native audio:",
        err instanceof Error ? err.message : err
      );
      sttEngine = "gemini-3.5-flash-lite-audio-fallback";
    }
  }

  try {
    const geminiResult = await analyzeSymptomsWithGemini({
      transcript: sttTranscript,
      audioBase64: sttTranscript ? undefined : audioBuffer.toString("base64"),
      audioMimeType: sttTranscript ? undefined : cleanMimeType,
      languageCode,
      previousSummary,
    });

    // Dual-layer deterministic red-flag safety check across STT + Gemini transcript + chief complaint
    const safetyCandidates = [
      sttTranscript || "",
      geminiResult.transcript || "",
      geminiResult.doctor_english_summary.chief_complaint || "",
    ];

    let deterministicMatch: EmergencyDetectionResult = { isEmergency: false };
    for (const candidate of safetyCandidates) {
      const hit = detectDeterministicEmergency(candidate);
      if (hit.isEmergency) {
        deterministicMatch = hit;
        break;
      }
    }

    const deterministicHit = deterministicMatch.isEmergency;
    const emergencyAlert = deterministicHit || geminiResult.emergency_alert;

    const doctorSummary = { ...geminiResult.doctor_english_summary };
    let emergencyReason = geminiResult.emergency_reason;

    if (emergencyAlert) {
      emergencyReason =
        emergencyReason ||
        deterministicMatch.reason ||
        "Potential emergency symptoms reported. Seek immediate care or call 108.";
      if (
        deterministicHit &&
        (!doctorSummary.red_flags_noted ||
          /^none/i.test(doctorSummary.red_flags_noted.trim()))
      ) {
        doctorSummary.red_flags_noted = `CRITICAL (${deterministicMatch.matchedCategory}): ${deterministicMatch.matchedTerm}`;
      }
    } else {
      emergencyReason = undefined;
    }

    // Enforce deterministic non-diagnosis guardrail on spoken reply
    let replyToCheck = geminiResult.patient_spoken_reply;
    if (emergencyAlert && !replyToCheck.includes("108")) {
      const prefix =
        EMERGENCY_108_PREFIX[languageCode as SupportedLanguageCode] ||
        EMERGENCY_108_PREFIX["en-IN"];
      replyToCheck = `${prefix}${replyToCheck}`;
    }

    const nonDiagnosisCheck = enforceNonDiagnosis(replyToCheck);

    // Cross-check Indian medicines DB against existing meds and transcript
    const rxVerifiedCount = countVerifiedMedicinesInText(
      `${doctorSummary.existing_meds_or_conditions} ${sttTranscript || ""} ${geminiResult.transcript || ""}`
    );

    const latencyMs = Math.max(1, Date.now() - startedAt);

    const payload: SwasthyaResponse = {
      detected_language:
        geminiResult.detected_language ||
        (sttDetectedLanguage && sttDetectedLanguage !== "unknown"
          ? sttDetectedLanguage
          : languageCode),
      transcript: (sttTranscript || geminiResult.transcript || "").trim(),
      mode: "symptom_intake",
      emergency_alert: emergencyAlert,
      emergency_reason: emergencyReason,
      doctor_english_summary: doctorSummary,
      patient_spoken_reply: nonDiagnosisCheck.reply,
      edited_fields: geminiResult.edited_fields,
      trace: {
        stt_engine: sttEngine,
        llm_engine: "gemini-3.5-flash-lite",
        safety_checks_passed: nonDiagnosisCheck.passed,
        deterministic_red_flag: deterministicHit,
        rx_verified_count: rxVerifiedCount,
        latency_ms: latencyMs,
      },
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Analyze route error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze symptom recording.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
