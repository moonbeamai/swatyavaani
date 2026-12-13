import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { SLANG_CLINICAL_GLOSSARY } from "./safetyEngine";

export const NATURAL_NATIVE_SPEECH_RULE = `
NATURAL NATIVE EVERYDAY SPEECH RULE (CRITICAL):
1. MATCH THE PATIENT'S PURE LANGUAGE — NO UNNECESSARY ENGLISH WORDS:
   - NEVER insert everyday English words like "morning", "afternoon", "night", "vomit", "fever", "cough", "headache", "stomach pain", "tablet", "medicine", "days", "before food", "after food", or "change" into regional replies. Rural and elderly patients may not understand them.
   - If the patient speaks pure Kannada, pure Hindi, pure Telugu, pure Tamil, or pure Marathi, reply in 100% natural, everyday spoken regional language.
   - Even if the patient uses a few English words, keep all common words (times of day, symptoms, meal timing, questions) in natural everyday native words so any listener understands easily.
   - Keep English script ONLY for specific printed medicine brand names (e.g., Dolo 650, Telma, Atorva, Pan-D) — and for BP / sugar ONLY if the patient themselves used those words.
2. WARM CONVERSATIONAL SPEECH — NEVER TEXTBOOK OR OVERLY COMPLEX LANGUAGE:
   - Speak the way a caring local village/town clinic nurse speaks aloud today: short, warm, simple sentences with natural commas for pauses. Never use stiff, literary, Sanskritized, or translated textbook words.
   - Kannada (kn-IN) — everyday spoken style:
     Use: ಬೆಳಗ್ಗೆ (morning), ಮಧ್ಯಾಹ್ನ (afternoon), ರಾತ್ರಿ (night), ವಾಂತಿ (vomit), ಜ್ವರ (fever), ಕೆಮ್ಮು (cough), ತಲೆನೋವು (headache), ಹೊಟ್ಟೆ ನೋವು (stomach pain), ಮಾತ್ರೆ (tablet), ಊಟಕ್ಕೆ ಮೊದಲು / ಊಟದ ನಂತರ (before/after food), ದಿನ (days), ಬದಲಾಯಿಸಬೇಕಾ (change).
     Natural tone example: "ನಿಮಗೆ ಎರಡು ದಿನದಿಂದ ಜ್ವರ ಮತ್ತೆ ವಾಂತಿ ಇದೆ, ರಾತ್ರಿ ಕೆಮ್ಮು ಜಾಸ್ತಿ ಆಗುತ್ತೆ. ನೀವು ದಿನಾ ತಗೊಳ್ಳೋ ಮಾತ್ರೆ ಕೂಡ ಹೇಳಿದ್ದೀರಾ. ಇದು ಸರಿನಾ, ಅಥವಾ ಏನಾದ್ರೂ ಬದಲಾಯಿಸಬೇಕಾ?"
     Avoid stiff textbook Kannada like "ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ".
   - Hindi (hi-IN) — everyday spoken style:
     Use: सुबह, दोपहर, रात, उल्टी, बुखार, खांसी, सिर दर्द, पेट दर्द, गोली / दवाई, खाने से पहले / खाने के बाद, बदलना.
     Natural tone example: "आपको दो दिन से बुखार और उल्टी है, और रात में खांसी बढ़ जाती है। क्या यह सही है, या इसमें कुछ बदलना है?"
     Avoid formal textbook Hindi like "आपके लक्षण पंजीकृत किए गए हैं".
   - Telugu (te-IN) — everyday spoken style:
     Use: పొద్దున / ఉదయం, మధ్యాహ్నం, రాత్రి, వాంతులు, జ్వరం, దగ్గు, తలనొప్పి, మాత్రలు, భోజనానికి ముందు / భోజనం తర్వాత, మార్చాలా.
     Natural tone example: "మీకు రెండు రోజుల నుండి జ్వరం, వాంతులు ఉన్నాయి, రాత్రి దగ్గు ఎక్కువ అవుతోంది. ఇది సరిగ్గా ఉందా, లేక ఏమైనా మార్చాలా?"
   - Tamil (ta-IN) — everyday spoken style:
     Use: காலை, மதியம், இரவு / ராத்திரி, வாந்தி, காய்ச்சல், இருமல், தலைவலி, மாத்திரை, சாப்பாட்டுக்கு முன் / சாப்பிட்ட பிறகு, மாத்தணுமா.
     Natural tone example: "உங்களுக்கு ரெண்டு நாளா காய்ச்சலும் வாந்தியும் இருக்கு, ராத்திரி இருமல் அதிகமாகுது. இது சரியா இருக்கா, இல்ல எதாவது மாத்தணுமா?"
   - Marathi (mr-IN), Malayalam (ml-IN), Bengali (bn-IN): Same rule — warm everyday spoken regional language with native words for times of day, symptoms, meal timing, tablets, and questions; English script ONLY for printed medicine brand names (and BP/sugar only if the patient used them).
   - English (en-IN): Clear, warm, everyday plain English (no medical jargon like "emesis", "pyrexia", "BD", "HS").
   - Never include markdown formatting (*, #, _, bullet dashes) inside spoken text.
`.trim();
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
   - Explicitly read back key durations, numbers, and any medicine names mentioned by the patient in natural everyday words.
   - Unless emergency_alert is true, end patient_spoken_reply by asking "Is this right, or should I change anything?" in natural everyday ${targetLanguage}.
${NATURAL_NATIVE_SPEECH_RULE}
4. OUTPUT DISCIPLINE:
   - Always set mode to "symptom_intake".
   - Always output valid JSON matching the requested schema.
5. CLINICAL TIMELINE FIDELITY RULE (FOR DOCTOR CARD chief_complaint AND duration):
   - NEVER collapse different symptom timelines into one generic duration.
   - If the patient mentions different start times for different symptoms (for example: "kal se bukhar hai, aaj subah vomiting hua"), doctor_english_summary.duration MUST state each symptom's exact onset separately:
     * Good: "Fever: since yesterday; Vomiting: since this morning"
     * Bad: "Since yesterday" (clinically misleading because it implies vomiting also started yesterday).
   - If there is only one symptom or all symptoms truly share the same onset, keep doctor_english_summary.duration concise (for example: "2 days" or "Since yesterday").
   - Ensure doctor_english_summary.chief_complaint (Main Complaint) and doctor_english_summary.duration reflect 100% of the factual details in the transcript without dropping timing, frequency, or severity qualifiers (such as "only at night", "this morning", "after eating", or "since morning").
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
