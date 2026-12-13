import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NATURAL_NATIVE_SPEECH_RULE } from "./gemini";
import { SLANG_CLINICAL_GLOSSARY } from "./safetyEngine";
import { SUPPORTED_LANGUAGES } from "./types";

const GEMINI_MODEL = "gemini-3.5-flash-lite";

export interface ChatTurnHistoryItem {
  speaker: "patient" | "doctor";
  original: string;
  translated: string;
}

export interface TranslateChatTurnInput {
  speaker: "patient" | "doctor";
  languageCode: string;
  transcript?: string;
  audioBase64?: string;
  audioMimeType?: string;
  recentHistory: ChatTurnHistoryItem[];
}

export interface GeminiChatTurnResult {
  original_transcript: string;
  translated_text: string;
  detected_language: string;
  simplified_medical_terms: string[];
  emergency_alert: boolean;
  emergency_reason: string;
}

const CHAT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    original_transcript: {
      type: Type.STRING,
      description:
        "Clean verbatim transcript of what the speaker just said, with hesitation fillers stripped.",
      nullable: false,
    },
    translated_text: {
      type: Type.STRING,
      description:
        "Translated output: crisp clinical English when speaker is 'patient', or warm plain regional language (native script + English medical words) when speaker is 'doctor'.",
      nullable: false,
    },
    detected_language: {
      type: Type.STRING,
      description:
        "BCP-47 language code detected in the speaker's audio/text (e.g., kn-IN, hi-IN, ta-IN, te-IN, ml-IN, mr-IN, bn-IN, en-IN).",
      nullable: false,
    },
    simplified_medical_terms: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of medical jargon or shorthand terms simplified for the patient, e.g. ['BD → morning and night', 'AC → before food']. Empty array if none.",
      nullable: false,
    },
    emergency_alert: {
      type: Type.BOOLEAN,
      description:
        "True ONLY if either speaker reports severe chest pain, breathing distress, slurred speech/facial droop, heavy bleeding, fainting, or high fever with confusion.",
      nullable: false,
    },
    emergency_reason: {
      type: Type.STRING,
      description:
        "Short plain-English clinical reason if emergency_alert is true; otherwise empty string.",
      nullable: false,
    },
  },
  required: [
    "original_transcript",
    "translated_text",
    "detected_language",
    "simplified_medical_terms",
    "emergency_alert",
    "emergency_reason",
  ],
};

function getLanguageDisplayName(code: string): string {
  const match = SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
  return match
    ? `${match.englishName} (${match.nativeName}, ${match.code})`
    : code;
}

function buildChatSystemInstruction(
  speaker: "patient" | "doctor",
  languageCode: string,
  recentHistory: ChatTurnHistoryItem[]
): string {
  const patientLanguage = getLanguageDisplayName(languageCode);
  const formattedHistory =
    recentHistory.length > 0
      ? recentHistory
          .slice(-3)
          .map(
            (turn, idx) =>
              `Turn ${idx + 1} (${turn.speaker}): Original="${turn.original}" | Translated="${turn.translated}"`
          )
          .join("\n")
      : "No previous turns yet.";

  const directionInstructions =
    speaker === "patient"
      ? `
CURRENT SPEAKER: PATIENT (speaking in ${patientLanguage} or code-mixed Indian English).
YOUR TASK:
- Translate the patient's speech into crisp, direct, accurate clinical English in translated_text for the doctor.
- Use the colloquial symptom glossary below to interpret regional idioms accurately.
- Preserve exact numbers, durations (days/weeks), and medicine names mentioned by the patient.
- Leave simplified_medical_terms as [].
`
      : `
CURRENT SPEAKER: DOCTOR (speaking in English).
YOUR TASK:
- Translate the doctor's English into warm, plain, jargon-free speech in ${patientLanguage} inside translated_text.
- Automatically simplify medical shorthand and jargon into everyday words:
  * "OD" -> once a day
  * "BD" -> morning and night
  * "TDS" -> morning, afternoon, and night
  * "QID" -> four times a day
  * "HS" -> at night before sleep
  * "AC" -> before food
  * "PC" -> after food
  * "fasting" -> empty stomach in the morning
  * "SOS" -> only when needed
- Record every simplified shorthand/jargon mapping in simplified_medical_terms (for example: ["BD → morning and night", "AC → before food"]).
- Keep English script ONLY for specific printed medicine brand names (e.g., Dolo 650, Telma 40, Atorva) — and for BP / sugar ONLY if the patient used those words. Keep all common words (times of day, symptoms, meal timing, tablet/medicine, days) in pure everyday native words for ${patientLanguage}.
${NATURAL_NATIVE_SPEECH_RULE}
`;

  return `
You are SwasthyaVaani's real-time bilingual medical interpreter facilitating a live conversation between an elderly Indian patient (${patientLanguage}) and an English-speaking doctor.

RECENT CONVERSATION CONTEXT (last 3 turns):
${formattedHistory}

${SLANG_CLINICAL_GLOSSARY}

INTERPRETATION & SAFETY RULES:
1. CONTEXTUAL INTERPRETATION: Use recent conversation context above to resolve references like "it", "that tablet", "for how many days", or follow-up questions accurately. Strip filler sounds/pauses cleanly.
2. STRICT NON-DIAGNOSIS & FAITHFUL INTERPRETATION: Translate ONLY what the current speaker actually said. NEVER invent advice, NEVER add unrequested diagnoses, NEVER suggest new medicines, and NEVER alter dosages on your own.
3. EMERGENCY OVERRIDE: Set emergency_alert: true immediately if the speaker mentions severe chest pain/tightness, breathing distress/shortness of breath, slurred speech/facial droop/one-sided weakness, heavy bleeding, fainting/collapse, or high fever with confusion/seizures — in any language or slang.
${directionInstructions}
`.trim();
}

export async function translateChatTurnWithGemini({
  speaker,
  languageCode,
  transcript,
  audioBase64,
  audioMimeType,
  recentHistory,
}: TranslateChatTurnInput): Promise<GeminiChatTurnResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildChatSystemInstruction(
    speaker,
    languageCode,
    recentHistory
  );

  const parts: Array<
    | { text: string }
    | { inlineData: { data: string; mimeType: string } }
  > = [];

  if (transcript && transcript.trim()) {
    parts.push({
      text: `Current speaker: ${speaker}. Patient target language: ${languageCode}.\nTranscript to interpret:\n"${transcript.trim()}"`,
    });
  } else if (audioBase64 && audioMimeType) {
    parts.push({
      inlineData: {
        data: audioBase64,
        mimeType: audioMimeType,
      },
    });
    parts.push({
      text: `Current speaker: ${speaker}. Patient target language: ${languageCode}. Transcribe this audio accurately into original_transcript and produce translated_text and the strict JSON response.`,
    });
  } else {
    throw new Error(
      "translateChatTurnWithGemini requires either transcript or audioBase64."
    );
  }

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: CHAT_RESPONSE_SCHEMA,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty chat translation response.");
  }

  const parsed = JSON.parse(rawText) as Partial<GeminiChatTurnResult>;

  return {
    original_transcript: (
      parsed.original_transcript ||
      transcript ||
      ""
    ).trim(),
    translated_text: (parsed.translated_text || "").trim(),
    detected_language:
      parsed.detected_language ||
      (speaker === "doctor" ? "en-IN" : languageCode || "kn-IN"),
    simplified_medical_terms: Array.isArray(parsed.simplified_medical_terms)
      ? parsed.simplified_medical_terms.filter(
          (item): item is string => typeof item === "string" && item.trim() !== ""
        )
      : [],
    emergency_alert: Boolean(parsed.emergency_alert),
    emergency_reason: (parsed.emergency_reason || "").trim(),
  };
}
