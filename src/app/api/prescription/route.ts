import { NextRequest, NextResponse } from "next/server";
import { analyzePrescriptionWithGemini } from "@/lib/geminiPrescription";
import { verifyMedicationName } from "@/lib/medDictionary";
import {
  detectDeterministicEmergency,
  enforceNonDiagnosis,
  enforceStrengthUnitSafety,
  type EmergencyDetectionResult,
} from "@/lib/safetyEngine";
import { transcribeWithSarvam } from "@/lib/sarvam";
import type {
  ImageQualityTrace,
  MedicationScheduleItem,
  SupportedLanguageCode,
  SwasthyaResponse,
} from "@/lib/types";

const UNREADABLE_FALLBACK_REPLY: Record<SupportedLanguageCode, string> = {
  "kn-IN":
    "ಈ ಫೋಟೋ ಸ್ಪಷ್ಟವಾಗಿ ಕಾಣಿಸುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೆಳಕಿನಲ್ಲಿ ಮತ್ತೆ ಫೋಟೋ ತೆಗೆಯಿರಿ ಅಥವಾ ನೇರವಾಗಿ pharmacist ಬಳಿ ಕೇಳಿ.",
  "hi-IN":
    "यह फ़ोटो साफ़ नहीं दिख रही है। कृपया अच्छी रोशनी में फिर से फ़ोटो लें या सीधे pharmacist से पूछें।",
  "ta-IN":
    "இந்தப் படம் தெளிவாக இல்லை. தயவுசெய்து வெளிச்சத்தில் மீண்டும் படம் எடுக்கவும் அல்லது pharmacist-டம் கேட்டுத் தெரிந்துகொள்ளவும்.",
  "te-IN":
    "ఈ ఫోటో స్పష్టంగా లేదు. దయచేసి వెలుతురులో మళ్ళీ ఫోటో తీయండి లేదా నేరుగా pharmacist ను అడగండి.",
  "ml-IN":
    "ഈ ഫോട്ടോ വ്യക്തമല്ല. ദയവായി വെളിച്ചത്തിൽ വീണ്ടും ഫോട്ടോ എടുക്കുക അല്ലെങ്കിൽ pharmacist-നോട് നേരിട്ട് ചോദിക്കുക.",
  "mr-IN":
    "हा फोटो स्पष्ट दिसत नाही. कृपया उजेडात पुन्हा फोटो काढा किंवा थेट pharmacist ला विचारा.",
  "bn-IN":
    "এই ছবিটি পরিষ্কার বোঝা যাচ্ছে না। অনুগ্রহ করে আলোয় আবার ছবি তুলুন বা সরাসরি pharmacist-কে জিজ্ঞাসা করুন।",
  "en-IN":
    "This photo isn't clear enough to read safely. Please retake it in bright light or check directly with your pharmacist.",
};

function getCleanMimeType(rawMime: string, fallback: string): string {
  const base = rawMime.split(";")[0]?.trim().toLowerCase();
  return base || fallback;
}

function parseOptionalNumber(val: FormDataEntryValue | null): number | null {
  if (typeof val !== "string" || !val.trim()) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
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

  const imageField = formData.get("image");
  const audioField = formData.get("audio");
  const languageCodeRaw = formData.get("languageCode");
  const languageCode =
    typeof languageCodeRaw === "string" && languageCodeRaw.trim()
      ? languageCodeRaw.trim()
      : "kn-IN";

  if (!imageField || typeof imageField === "string") {
    return NextResponse.json(
      { error: "Missing prescription or report image file." },
      { status: 400 }
    );
  }

  const imageBuffer = Buffer.from(await imageField.arrayBuffer());
  if (imageBuffer.length === 0) {
    return NextResponse.json(
      { error: "Uploaded image file was empty." },
      { status: 400 }
    );
  }

  const brightness = parseOptionalNumber(formData.get("brightness"));
  const sharpness = parseOptionalNumber(formData.get("sharpness"));
  const imageQuality: ImageQualityTrace | undefined =
    brightness !== null && sharpness !== null
      ? {
          brightness,
          sharpness,
          isQualityOk: brightness >= 55 && sharpness >= 35,
          issue: brightness < 55 ? "dark" : sharpness < 35 ? "blurry" : null,
        }
      : undefined;

  const imageMimeType = getCleanMimeType(
    imageField.type || "image/jpeg",
    "image/jpeg"
  );

  // Handle optional voice question attached alongside the photo
  let sttEngine = "none (image-only)";
  let userQuestionTranscript: string | undefined;
  let audioBase64: string | undefined;
  let audioMimeType: string | undefined;

  if (audioField && typeof audioField !== "string" && audioField.size > 0) {
    const audioBuffer = Buffer.from(await audioField.arrayBuffer());
    const rawAudioMime = audioField.type || "audio/webm";
    const cleanAudioMime = getCleanMimeType(rawAudioMime, "audio/webm");
    const audioFilename =
      "name" in audioField &&
      typeof audioField.name === "string" &&
      audioField.name
        ? audioField.name
        : "question.webm";

    if (process.env.SARVAM_API_KEY?.trim()) {
      try {
        const sarvamResult = await transcribeWithSarvam(
          audioBuffer,
          rawAudioMime,
          audioFilename,
          languageCode
        );
        userQuestionTranscript = sarvamResult.transcript;
        sttEngine = sarvamResult.usedKeyterms
          ? "sarvam-saaras-v4"
          : "sarvam-saaras-v4 (no-keyterms)";
      } catch (err) {
        console.warn(
          "Sarvam STT failed on prescription voice question; falling back to Gemini native audio:",
          err instanceof Error ? err.message : err
        );
        sttEngine = "gemini-3.5-flash-lite-audio-fallback";
        audioBase64 = audioBuffer.toString("base64");
        audioMimeType = cleanAudioMime;
      }
    } else {
      sttEngine = "gemini-3.5-flash-lite-audio-fallback";
      audioBase64 = audioBuffer.toString("base64");
      audioMimeType = cleanAudioMime;
    }
  }

  try {
    const geminiResult = await analyzePrescriptionWithGemini({
      imageBase64: imageBuffer.toString("base64"),
      imageMimeType,
      userQuestion: userQuestionTranscript,
      audioBase64,
      audioMimeType,
      languageCode,
    });

    // Deterministic Rx dictionary cross-check on every extracted medicine
    const enrichedSchedule: MedicationScheduleItem[] =
      geminiResult.medication_schedule.map((item) => {
        const verification = verifyMedicationName(item.medicine_name);
        const verifiedInDb = verification.matched;
        const needsPharmacistCheck =
          !verifiedInDb || item.confidence === "low";
        const genericOrNote = verification.entry
          ? `${verification.entry.generic_name} • ${verification.entry.category}`
          : undefined;

        return {
          medicine_name: item.medicine_name,
          generic_or_note: genericOrNote,
          raw_shorthand: item.raw_shorthand || undefined,
          morning: item.morning || "0",
          afternoon: item.afternoon || "0",
          night: item.night || "0",
          food_rule: item.food_rule || "Confirm food timing with pharmacist",
          duration: item.duration || "As prescribed",
          confidence: item.confidence,
          verified_in_db: verifiedInDb,
          needs_pharmacist_check: needsPharmacistCheck,
        };
      });

    const rxVerifiedCount = enrichedSchedule.filter(
      (med) => med.verified_in_db
    ).length;

    // Deterministic red-flag check across spoken question, complaint, and critical lab findings
    const criticalLab = geminiResult.lab_findings.find(
      (f) => f.status === "critical"
    );
    const safetyInputs = [
      userQuestionTranscript || "",
      geminiResult.user_question_transcript || "",
      geminiResult.doctor_english_summary.chief_complaint || "",
    ];

    let deterministicMatch: EmergencyDetectionResult = { isEmergency: false };
    for (const candidate of safetyInputs) {
      const hit = detectDeterministicEmergency(candidate);
      if (hit.isEmergency) {
        deterministicMatch = hit;
        break;
      }
    }

    if (!deterministicMatch.isEmergency && criticalLab) {
      deterministicMatch = {
        isEmergency: true,
        matchedCategory: "Critical Lab Result",
        matchedTerm: `${criticalLab.test_name}: ${criticalLab.value}`,
        reason: `Critical lab value flagged (${criticalLab.test_name}: ${criticalLab.value}). Please seek urgent medical attention or call 108.`,
      };
    }

    const deterministicHit = deterministicMatch.isEmergency;
    const emergencyAlert = deterministicHit || geminiResult.emergency_alert;
    const emergencyReason = emergencyAlert
      ? geminiResult.emergency_reason ||
        deterministicMatch.reason ||
        "Critical alert detected. Please seek urgent medical attention."
      : undefined;

    let replyText = geminiResult.patient_spoken_reply;
    if (geminiResult.is_unreadable && !replyText.trim()) {
      replyText =
        UNREADABLE_FALLBACK_REPLY[languageCode as SupportedLanguageCode] ||
        UNREADABLE_FALLBACK_REPLY["en-IN"];
    }

    const nonDiagnosisCheck = enforceNonDiagnosis(replyText);
    const safeSpokenReply = enforceStrengthUnitSafety(nonDiagnosisCheck.reply);
    const latencyMs = Math.max(1, Date.now() - startedAt);

    const payload: SwasthyaResponse = {
      detected_language: geminiResult.detected_language || languageCode,
      transcript:
        geminiResult.user_question_transcript ||
        userQuestionTranscript ||
        geminiResult.doctor_english_summary.schedule_or_key_findings,
      mode: "document_explainer",
      document_type: geminiResult.document_type,
      is_unreadable: geminiResult.is_unreadable,
      user_question_transcript:
        geminiResult.user_question_transcript || userQuestionTranscript || "",
      emergency_alert: emergencyAlert,
      emergency_reason: emergencyReason,
      doctor_english_summary: geminiResult.doctor_english_summary,
      medication_schedule: enrichedSchedule,
      lab_findings: geminiResult.lab_findings,
      patient_spoken_reply: safeSpokenReply,
      trace: {
        stt_engine: sttEngine,
        llm_engine: "gemini-3.5-flash-lite",
        safety_checks_passed: nonDiagnosisCheck.passed,
        deterministic_red_flag: deterministicHit,
        rx_verified_count: rxVerifiedCount,
        image_quality: imageQuality,
        latency_ms: latencyMs,
      },
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Prescription route error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze prescription document.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
