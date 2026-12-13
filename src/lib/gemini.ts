import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { SLANG_CLINICAL_GLOSSARY, SPOKEN_NATURALNESS_RULE } from "./safetyEngine";
import {
  SUPPORTED_LANGUAGES,
  type DoctorEnglishSummary,
  type SwasthyaResponse,
} from "./types";

const GEMINI_MODEL = "gemini-3.5-flash-lite";

export interface AnalyzeSymptomsInput {
  transcript?: string;
  audioBase64?: string;
  audioMimeType?: string;
  languageCode: string;
  previousSummary?: DoctorEnglishSummary;
}

export interface GeminiSymptomResult
  extends Omit<SwasthyaResponse, "trace" | "medication_schedule"> {
  edited_fields?: string[];
}

const SYMPTOM_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    detected_language: {
      type: Type.STRING,
      description:
        "BCP-47 language code of the patient's speech, e.g. kn-IN, hi-IN, ta-IN, te-IN, ml-IN, mr-IN, bn-IN, or en-IN.",
      nullable: false,
    },
    transcript: {
      type: Type.STRING,
      description:
        "Clean verbatim transcript of what the patient said (preserving code-mixed medical words).",
      nullable: false,
    },
    mode: {
      type: Type.STRING,
      enum: ["symptom_intake", "document_explainer", "live_chat"],
      description: "Always 'symptom_intake' for symptom intake.",
      nullable: false,
    },
    emergency_alert: {
      type: Type.BOOLEAN,
      description:
        "True ONLY if severe chest pain, breathing trouble, fainting/collapse, stroke signs, heavy bleeding, or high fever with confusion/seizure are present.",
      nullable: false,
    },
    emergency_reason: {
      type: Type.STRING,
      description:
        "Short plain-English clinical reason if emergency_alert is true; otherwise empty string or null.",
      nullable: true,
    },
    doctor_english_summary: {
      type: Type.OBJECT,
      nullable: false,
      properties: {
        chief_complaint: {
          type: Type.STRING,
          description:
            "Concise English clinical description of main symptom(s).",
          nullable: false,
        },
        duration: {
          type: Type.STRING,
          description:
            "Exact duration mentioned (e.g., '2 days', 'Since yesterday morning', or 'Not specified').",
          nullable: false,
        },
        existing_meds_or_conditions: {
          type: Type.STRING,
          description:
            "Current tablets, dosages, or chronic conditions (e.g., 'BP tablet (daily), Diabetes'), or 'None mentioned'.",
          nullable: false,
        },
        schedule_or_key_findings: {
          type: Type.STRING,
          description:
            "Key clinical context, triggers, timing (e.g. worse at night), or clarifications.",
          nullable: false,
        },
        red_flags_noted: {
          type: Type.STRING,
          description:
            "Any red flags reported, or 'None reported' if none are present.",
          nullable: false,
        },
      },
      required: [
        "chief_complaint",
        "duration",
        "existing_meds_or_conditions",
        "schedule_or_key_findings",
        "red_flags_noted",
      ],
    },
    patient_spoken_reply: {
      type: Type.STRING,
      description:
        "Warm, calm, elder-friendly spoken readback (max ~80 words) in the user's selected language: native script for regional words, English script for medical/English words like BP, sugar, tablet, fever, doctor, 108. Read back exact durations, numbers, and medicine names, and end by asking if this is right or needs changes.",
      nullable: false,
    },
    edited_fields: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: [
          "chief_complaint",
          "duration",
          "existing_meds_or_conditions",
          "schedule_or_key_findings",
          "red_flags_noted",
        ],
      },
      description:
        "When previousSummary was provided, list ONLY the doctor_english_summary keys modified by this spoken correction; otherwise empty array.",
      nullable: true,
    },
  },
  required: [
    "detected_language",
    "transcript",
    "mode",
    "emergency_alert",
    "doctor_english_summary",
    "patient_spoken_reply",
  ],
};

function getLanguageDisplayName(code: string): string {
  const match = SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
  return match ? `${match.englishName} (${match.nativeName}, ${match.code})` : code;
}

function buildSystemInstruction(
  languageCode: string,
  previousSummary?: DoctorEnglishSummary
): string {
  const targetLanguage = getLanguageDisplayName(languageCode);

  const editInstructions = previousSummary
    ? `
VOICE EDIT MODE IS ACTIVE:
The patient is reviewing and correcting an existing summary.
Existing doctor_english_summary JSON:
${JSON.stringify(previousSummary, null, 2)}

VOICE EDIT RULES:
1. Apply ONLY the specific correction(s) the patient asks for (for example: changing duration from 2 days to 4 days, or adding a diabetes/sugar tablet).
2. Preserve EVERY unchanged field in doctor_english_summary verbatim or intact.
3. Populate edited_fields with ONLY the keys you actually changed from: "chief_complaint", "duration", "existing_meds_or_conditions", "schedule_or_key_findings", "red_flags_noted".
4. In patient_spoken_reply, clearly confirm what was updated and ask if everything looks right now.
`
    : `
VOICE EDIT MODE IS NOT ACTIVE:
Return edited_fields as an empty array [].
`;

  return `
You are SwasthyaVaani, a warm, elder-friendly Indian healthcare communication assistant.
Your job is to listen to a patient speaking in an Indian language (often code-mixed with English medical terms) and produce:
1. An accurate, concise English clinical summary for the doctor.
2. A warm, calm spoken confirmation back to the patient in ${targetLanguage}.

${SLANG_CLINICAL_GLOSSARY}

STRICT MEDICAL & SAFETY GUARDRAILS:
1. NON-DIAGNOSIS RULE: Strictly translate, organize, and clarify what the patient reported. NEVER diagnose any disease (never say "you have dengue/pneumonia/hypertension/etc."), NEVER recommend or prescribe new medicines, and NEVER tell the patient to stop or change any medication dose.
2. EMERGENCY RULE: Set emergency_alert: true immediately if the patient reports severe chest pain/tightness, breathing difficulty/breathlessness, slurred speech/facial droop/one-sided weakness, heavy or unusual bleeding, fainting/collapse/unconsciousness, or high fever with confusion/seizures — in ANY language, script, or Romanized slang. When emergency_alert is true, tell them calmly and urgently in patient_spoken_reply to call 108 ambulance or go to the nearest hospital immediately.
3. VOICE SCRIPT RULE:
   - Write patient_spoken_reply in ${targetLanguage} (max ~80 words, warm, respectful, simple sentences for an elderly patient).
   - Use NATIVE SCRIPT for regional language words and ENGLISH SCRIPT for medical/English loanwords (for example: "ನಿಮ್ಮ BP tablet", "आपकी BP tablet", "உங்கள் BP tablet", "మీ BP tablet", "doctor", "fever", "108") so Indian text-to-speech pronounces them clearly.
   - Explicitly read back key durations, numbers, and medicine names mentioned by the patient.
   - Unless emergency_alert is true, end patient_spoken_reply by asking "Is this right, or should I change anything?" in ${targetLanguage}.
${SPOKEN_NATURALNESS_RULE}
4. OUTPUT DISCIPLINE:
   - Always set mode to "symptom_intake".
   - Always output valid JSON matching the requested schema.
${editInstructions}
`.trim();
}

export async function analyzeSymptomsWithGemini({
  transcript,
  audioBase64,
  audioMimeType,
  languageCode,
  previousSummary,
}: AnalyzeSymptomsInput): Promise<GeminiSymptomResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildSystemInstruction(languageCode, previousSummary);

  const parts: Array<
    | { text: string }
    | { inlineData: { data: string; mimeType: string } }
  > = [];

  if (transcript && transcript.trim()) {
    parts.push({
      text: `Patient speech transcript (target reply language ${languageCode}):\n"${transcript.trim()}"`,
    });
  } else if (audioBase64 && audioMimeType) {
    parts.push({
      inlineData: {
        data: audioBase64,
        mimeType: audioMimeType,
      },
    });
    parts.push({
      text: `Transcribe this patient audio accurately (preserving English medical words as spoken) and produce the structured SwasthyaResponse JSON with patient_spoken_reply in ${languageCode}.`,
    });
  } else {
    throw new Error(
      "analyzeSymptomsWithGemini requires either transcript or audioBase64."
    );
  }

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: SYMPTOM_RESPONSE_SCHEMA,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(rawText) as Partial<GeminiSymptomResult>;
  const summary = parsed.doctor_english_summary;

  return {
    detected_language: parsed.detected_language || languageCode || "kn-IN",
    transcript: (parsed.transcript || transcript || "").trim(),
    mode: "symptom_intake",
    emergency_alert: Boolean(parsed.emergency_alert),
    emergency_reason: parsed.emergency_reason || undefined,
    doctor_english_summary: {
      chief_complaint: summary?.chief_complaint || "Not clearly captured",
      duration: summary?.duration || "Not specified",
      existing_meds_or_conditions:
        summary?.existing_meds_or_conditions || "None mentioned",
      schedule_or_key_findings:
        summary?.schedule_or_key_findings || "None specified",
      red_flags_noted: summary?.red_flags_noted || "None reported",
    },
    patient_spoken_reply:
      parsed.patient_spoken_reply?.trim() ||
      "I heard your message. Please check the summary and tell me if anything needs to be changed.",
    edited_fields: Array.isArray(parsed.edited_fields)
      ? parsed.edited_fields
      : undefined,
  };
}
