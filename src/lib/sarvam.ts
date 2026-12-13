import { MEDICAL_KEYTERMS } from "./medDictionary";

const SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text";
const SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech";
const SARVAM_TIMEOUT_MS = 12_000;

export interface SarvamSttResult {
  transcript: string;
  languageCode: string;
  usedKeyterms: boolean;
}

export interface SarvamTtsPersona {
  model: "bulbul:v4-flash" | "bulbul:v3";
  speaker: string;
}

export interface SarvamTtsResult {
  audioBase64: string;
  model: "bulbul:v4-flash" | "bulbul:v3";
  speaker: string;
}

const TTS_PERSONA_MAP: Record<string, SarvamTtsPersona> = {
  "kn-IN": { model: "bulbul:v4-flash", speaker: "chaitra_kn_conversation" },
  "hi-IN": { model: "bulbul:v4-flash", speaker: "ritu_hi_medical" },
  "en-IN": { model: "bulbul:v4-flash", speaker: "ritu_en_medical" },
  "te-IN": { model: "bulbul:v4-flash", speaker: "kavitha_te_conversation" },
  "ta-IN": { model: "bulbul:v4-flash", speaker: "gokul_ta_narration" },
  "mr-IN": { model: "bulbul:v4-flash", speaker: "ishita_mr_conversational" },
};

const FALLBACK_TTS_PERSONA: SarvamTtsPersona = {
  model: "bulbul:v3",
  speaker: "priya",
};

export function getSarvamTtsPersona(languageCode: string): SarvamTtsPersona {
  return TTS_PERSONA_MAP[languageCode] ?? FALLBACK_TTS_PERSONA;
}

/**
 * Strips markdown symbols (*, #, _, bullet dashes) before TTS so Sarvam
 * never reads punctuation awkwardly while keeping hyphenated drug names (Pan-D).
 */
export function cleanTextForSarvamTts(raw: string): string {
  return raw
    .replace(/[*#_`~]/g, "")
    .replace(/^\s*[-•]+\s+/gm, "")
    .replace(/\s+[-–—]\s+/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  label: string
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SARVAM_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`${label} timed out after 12s.`);
    }
    throw error instanceof Error ? error : new Error(`Unknown ${label} error.`);
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildSttFormData(
  audioBuffer: Buffer,
  mimeType: string,
  filename: string,
  languageCode: string | undefined,
  includeKeyterms: boolean
): FormData {
  const formData = new FormData();
  const audioBytes = new Uint8Array(audioBuffer);
  const blob = new Blob([audioBytes], { type: mimeType || "audio/webm" });
  formData.append("file", blob, filename || "recording.webm");
  formData.append("model", "saaras:v4");
  formData.append("mode", "codemix");
  formData.append("language_code", languageCode || "unknown");

  if (includeKeyterms) {
    formData.append(
      "keyterms",
      JSON.stringify(MEDICAL_KEYTERMS.slice(0, 50))
    );
  }

  return formData;
}

export async function transcribeWithSarvam(
  audioBuffer: Buffer,
  mimeType: string,
  filename: string,
  languageCode?: string
): Promise<SarvamSttResult> {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is not configured.");
  }

  let usedKeyterms = true;
  let response = await fetchWithTimeout(
    SARVAM_STT_URL,
    {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: buildSttFormData(
        audioBuffer,
        mimeType,
        filename,
        languageCode,
        true
      ),
    },
    "Sarvam STT"
  );

  // Guardrail: if keyterms causes a 400/422 validation error, retry once without keyterms
  if (response.status === 400 || response.status === 422) {
    await response.text().catch(() => "");
    usedKeyterms = false;
    response = await fetchWithTimeout(
      SARVAM_STT_URL,
      {
        method: "POST",
        headers: { "api-subscription-key": apiKey },
        body: buildSttFormData(
          audioBuffer,
          mimeType,
          filename,
          languageCode,
          false
        ),
      },
      "Sarvam STT"
    );
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Sarvam STT failed (${response.status}): ${errText.slice(0, 200) || response.statusText}`
    );
  }

  const data = (await response.json()) as {
    transcript?: string;
    language_code?: string;
  };

  if (!data.transcript || !data.transcript.trim()) {
    throw new Error("Sarvam STT returned an empty transcript.");
  }

  return {
    transcript: data.transcript.trim(),
    languageCode: data.language_code || languageCode || "unknown",
    usedKeyterms,
  };
}

export async function synthesizeWithSarvam(
  text: string,
  languageCode: string,
  pace = 0.92
): Promise<SarvamTtsResult> {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is not configured.");
  }

  const cleanedText = cleanTextForSarvamTts(text);
  if (!cleanedText) {
    throw new Error("Cannot synthesize empty text.");
  }

  const persona = getSarvamTtsPersona(languageCode);

  const response = await fetchWithTimeout(
    SARVAM_TTS_URL,
    {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: cleanedText,
        language_code: languageCode,
        model: persona.model,
        speaker: persona.speaker,
        pace,
        temperature: 0.7,
        speech_sample_rate: 24000,
        output_audio_codec: "mp3",
      }),
    },
    "Sarvam TTS"
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.error("[Sarvam TTS Error]", response.status, errText);
    throw new Error(
      `Sarvam TTS ${response.status}: ${errText.slice(0, 200) || response.statusText}`
    );
  }

  const data = (await response.json()) as {
    audios?: string[];
  };

  const audioBase64 = data.audios?.[0];
  if (!audioBase64) {
    throw new Error("Sarvam TTS response did not include audio data.");
  }

  return {
    audioBase64,
    model: persona.model,
    speaker: persona.speaker,
  };
}
