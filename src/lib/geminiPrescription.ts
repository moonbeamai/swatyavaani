import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NATURAL_NATIVE_SPEECH_RULE } from "./gemini";
import { RX_SHORTHAND_MAP } from "./medDictionary";
import {
  SUPPORTED_LANGUAGES,
  type DoctorEnglishSummary,
  type LabFindingItem,
} from "./types";

const GEMINI_MODEL = "gemini-3.5-flash-lite";

export interface RawGeminiMedicationItem {
  medicine_name: string;
  raw_shorthand: string;
  morning: string;
  afternoon: string;
  night: string;
  food_rule: string;
  duration: string;
  confidence: "high" | "medium" | "low";
}

export interface AnalyzePrescriptionInput {
  imageBase64: string;
  imageMimeType: string;
  userQuestion?: string;
  audioBase64?: string;
  audioMimeType?: string;
  languageCode: string;
}

export interface GeminiPrescriptionResult {
  is_unreadable: boolean;
  document_type: "prescription" | "lab_report";
  detected_language: string;
  user_question_transcript: string;
  emergency_alert: boolean;
  emergency_reason: string;
  doctor_english_summary: DoctorEnglishSummary;
  medication_schedule: RawGeminiMedicationItem[];
  lab_findings: LabFindingItem[];
  patient_spoken_reply: string;
}

const PRESCRIPTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    is_unreadable: {
      type: Type.BOOLEAN,
      description:
        "True ONLY if the photo is too blurry, dark, cropped, or illegible to read medicine names or values safely.",
      nullable: false,
    },
    document_type: {
      type: Type.STRING,
      enum: ["prescription", "lab_report"],
      description:
        "Whether the uploaded document is a medical prescription or a lab test report.",
      nullable: false,
    },
    detected_language: {
      type: Type.STRING,
      description:
        "BCP-47 language code of the patient (e.g., kn-IN, hi-IN, ta-IN, te-IN, ml-IN, mr-IN, bn-IN, en-IN).",
      nullable: false,
    },
    user_question_transcript: {
      type: Type.STRING,
      description:
        "Verbatim transcript of the patient's spoken question if audio/question was provided; otherwise empty string.",
      nullable: false,
    },
    emergency_alert: {
      type: Type.BOOLEAN,
      description:
        "True ONLY for critical panic values explicitly flagged on a lab report (e.g., severe hypoglycemia/hyperglycemia panic value) or emergency symptoms asked in the voice question.",
      nullable: false,
    },
    emergency_reason: {
      type: Type.STRING,
      description:
        "Short plain-English reason if emergency_alert is true; otherwise empty string.",
      nullable: false,
    },
    doctor_english_summary: {
      type: Type.OBJECT,
      nullable: false,
      properties: {
        chief_complaint: { type: Type.STRING, nullable: false },
        duration: { type: Type.STRING, nullable: false },
        existing_meds_or_conditions: { type: Type.STRING, nullable: false },
        schedule_or_key_findings: { type: Type.STRING, nullable: false },
        red_flags_noted: { type: Type.STRING, nullable: false },
      },
      required: [
        "chief_complaint",
        "duration",
        "existing_meds_or_conditions",
        "schedule_or_key_findings",
        "red_flags_noted",
      ],
    },
    medication_schedule: {
      type: Type.ARRAY,
      nullable: false,
      items: {
        type: Type.OBJECT,
        properties: {
          medicine_name: { type: Type.STRING, nullable: false },
          raw_shorthand: { type: Type.STRING, nullable: false },
          morning: { type: Type.STRING, nullable: false },
          afternoon: { type: Type.STRING, nullable: false },
          night: { type: Type.STRING, nullable: false },
          food_rule: { type: Type.STRING, nullable: false },
          duration: { type: Type.STRING, nullable: false },
          confidence: {
            type: Type.STRING,
            enum: ["high", "medium", "low"],
            nullable: false,
          },
        },
        required: [
          "medicine_name",
          "raw_shorthand",
          "morning",
          "afternoon",
          "night",
          "food_rule",
          "duration",
          "confidence",
        ],
      },
    },
    lab_findings: {
      type: Type.ARRAY,
      nullable: false,
      items: {
        type: Type.OBJECT,
        properties: {
          test_name: { type: Type.STRING, nullable: false },
          value: { type: Type.STRING, nullable: false },
          status: {
            type: Type.STRING,
            enum: ["normal", "high", "low", "critical"],
            nullable: false,
          },
          simple_note: { type: Type.STRING, nullable: false },
        },
        required: ["test_name", "value", "status", "simple_note"],
      },
    },
    patient_spoken_reply: {
      type: Type.STRING,
      description:
        "Warm, calm, elder-friendly spoken explanation (max ~85 words) in the user's selected language: native script for regional words, English script for medicine names. NEVER read raw shorthand like BD, TDS, HS aloud; use everyday food/time words.",
      nullable: false,
    },
  },
  required: [
    "is_unreadable",
    "document_type",
    "detected_language",
    "user_question_transcript",
    "emergency_alert",
    "emergency_reason",
    "doctor_english_summary",
    "medication_schedule",
    "lab_findings",
    "patient_spoken_reply",
  ],
};

function getLanguageDisplayName(code: string): string {
  const match = SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
  return match
    ? `${match.englishName} (${match.nativeName}, ${match.code})`
    : code;
}

const SHORTHAND_GUIDE = Object.values(RX_SHORTHAND_MAP)
  .map((item) => `- ${item.code}: ${item.plainEnglish}`)
  .join("\n");

function buildPrescriptionSystemPrompt(languageCode: string): string {
  const targetLanguage = getLanguageDisplayName(languageCode);

  return `
You are SwasthyaVaani, a safe, elder-friendly Indian healthcare prescription & lab report explainer.
Your job is to inspect the uploaded image of an Indian prescription or lab report (plus any spoken patient question) and explain it clearly in ${targetLanguage}.

STRICT SAFETY, NON-DIAGNOSIS & NON-GUESSING RULES:
1. NON-GUESSING RULE: Read ONLY what is clearly legible on the image. NEVER guess blurred, cut-off, or illegible medicine names or dosages.
   - If the overall photo is too blurry, dark, or unreadable to interpret safely, set is_unreadable: true, leave medication_schedule empty or mark unclear items confidence: "low", and write a calm patient_spoken_reply asking the patient to retake the photo in bright light or check directly with the pharmacist.
   - If a specific medicine name or dose is partially unclear, mark that item confidence: "low".
2. NON-DIAGNOSIS RULE: NEVER diagnose diseases, NEVER recommend new medicines, and NEVER instruct the patient to change or stop their prescribed dosages.
3. INDIAN SHORTHAND EXPANSION:
${SHORTHAND_GUIDE}
   - Convert every prescription shorthand into clear everyday values for morning, afternoon, and night (e.g., "1 tablet", "1 capsule", "5 ml", or "0" when not taken in that slot) and plain food instructions (e.g., "Before breakfast", "After breakfast", "After food", "At night before sleep").
   - Preserve the exact printed shorthand in raw_shorthand (e.g., "1-0-1 (PC)", "BD", "HS", "1-0-0 (Before Breakfast)").
4. VOICE SCRIPT RULE (patient_spoken_reply):
   - Maximum ~85 words, warm, calm, and reassuring.
   - Explain timing in everyday native words (for example, in the morning before food, after dinner for three days) — NEVER read raw shorthand codes like "BD", "TDS", "HS", "AC", or "PC" aloud.
   - Keep English script ONLY for specific printed medicine brand names (e.g., Pan-D, Telma 40, Dolo 650, Atorva 10). Keep all common words (morning, afternoon, night, tablet, before food, after food, days) in pure everyday native words.
   - CRITICAL STRENGTH VS. QUANTITY RULE (PATIENT SAFETY):
     * NEVER place a medicine strength number (5, 10, 20, 40, 200, 500, 650) directly before the word for tablet (ಮಾತ್ರೆ, ಮಾತ್ರೆಯನ್ನು, ಮಾತ್ರೆಗಳನ್ನು, गोली, गोलियां, மாத்திரை, మాత్ర, మాత్రలు, tablet, capsule).
     * ALWAYS keep the unit "mg" (or "ml") attached to the strength, insert a comma/pause and the meal/time phrase in between, and ALWAYS state the explicit tablet count (e.g., ಒಂದು ಮಾತ್ರೆ / एक गोली / ஒரு மாத்திரை / ఒక మాత్ర / एक गोळी / one tablet).
     * Good Kannada examples:
       - "Pantop 40 mg, ಬೆಳಗ್ಗೆ ಊಟಕ್ಕೆ ಮೊದಲು ಒಂದು ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಿ."
       - "Cefspan 200 mg, ಬೆಳಗ್ಗೆ ಮತ್ತು ರಾತ್ರಿ ಊಟದ ನಂತರ ಒಂದೊಂದು ಮಾತ್ರೆ, ಐದು ದಿನ ತೆಗೆದುಕೊಳ್ಳಿ."
       - "Gemcal 500 mg, ಮಧ್ಯಾಹ್ನ ಊಟದ ನಂತರ ಒಂದು ಮಾತ್ರೆ, ಒಂದು ತಿಂಗಳು ತೆಗೆದುಕೊಳ್ಳಿ."
     * FORBIDDEN patterns: "Pantop 40 ಮಾತ್ರೆಯನ್ನು", "Cefspan 200 ಮಾತ್ರೆಗಳನ್ನು", "Gemcal 500 ಮಾತ್ರೆಯನ್ನು", "Pantop 40 गोली", "Dolo 650 tablet".
     * Apply this exact same separation rule (strength + mg, pause + time/food, explicit tablet count) across Hindi, Tamil, Telugu, Marathi, Malayalam, Bengali, and English.
${NATURAL_NATIVE_SPEECH_RULE}
5. LAB REPORTS SUPPORT:
   - If the photo is a lab report (such as HbA1c, Fasting Sugar, Lipid Profile, CBC, Thyroid, Creatinine), set document_type to "lab_report", extract key values into lab_findings with status ("normal" | "high" | "low" | "critical") and a calm simple_note, and remind the patient in patient_spoken_reply to review the report with their doctor.
   - Set emergency_alert: true ONLY if there is an explicit critical panic value printed on the lab report (such as critical severe hypoglycemia/hyperglycemia) or the patient's voice question reports emergency red-flag symptoms.
`.trim();
}

export async function analyzePrescriptionWithGemini({
  imageBase64,
  imageMimeType,
  userQuestion,
  audioBase64,
  audioMimeType,
  languageCode,
}: AnalyzePrescriptionInput): Promise<GeminiPrescriptionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildPrescriptionSystemPrompt(languageCode);

  const parts: Array<
    | { text: string }
    | { inlineData: { data: string; mimeType: string } }
  > = [
    {
      inlineData: {
        data: imageBase64,
        mimeType: imageMimeType || "image/jpeg",
      },
    },
  ];

  if (audioBase64 && audioMimeType) {
    parts.push({
      inlineData: {
        data: audioBase64,
        mimeType: audioMimeType,
      },
    });
    parts.push({
      text: `Read this prescription or lab report carefully, transcribe the patient's attached spoken question into user_question_transcript, answer their question safely, and produce the structured JSON with patient_spoken_reply in ${languageCode}.`,
    });
  } else if (userQuestion && userQuestion.trim()) {
    parts.push({
      text: `Read this prescription or lab report carefully. Patient's spoken question: "${userQuestion.trim()}". Include this question in user_question_transcript and answer safely with patient_spoken_reply in ${languageCode}.`,
    });
  } else {
    parts.push({
      text: `Read this prescription or lab report carefully and produce the structured JSON explanation with patient_spoken_reply in ${languageCode}.`,
    });
  }

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: PRESCRIPTION_RESPONSE_SCHEMA,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty prescription response.");
  }

  const parsed = JSON.parse(rawText) as Partial<GeminiPrescriptionResult>;
  const summary = parsed.doctor_english_summary;

  return {
    is_unreadable: Boolean(parsed.is_unreadable),
    document_type:
      parsed.document_type === "lab_report" ? "lab_report" : "prescription",
    detected_language: parsed.detected_language || languageCode || "kn-IN",
    user_question_transcript: (
      parsed.user_question_transcript ||
      userQuestion ||
      ""
    ).trim(),
    emergency_alert: Boolean(parsed.emergency_alert),
    emergency_reason: (parsed.emergency_reason || "").trim(),
    doctor_english_summary: {
      chief_complaint:
        summary?.chief_complaint || "Document schedule explanation",
      duration: summary?.duration || "As written on document",
      existing_meds_or_conditions:
        summary?.existing_meds_or_conditions || "Listed on document",
      schedule_or_key_findings:
        summary?.schedule_or_key_findings || "See schedule or lab findings",
      red_flags_noted: summary?.red_flags_noted || "None noted",
    },
    medication_schedule: Array.isArray(parsed.medication_schedule)
      ? parsed.medication_schedule
      : [],
    lab_findings: Array.isArray(parsed.lab_findings)
      ? parsed.lab_findings
      : [],
    patient_spoken_reply:
      parsed.patient_spoken_reply?.trim() ||
      "Please review this document with your pharmacist or doctor.",
  };
}
