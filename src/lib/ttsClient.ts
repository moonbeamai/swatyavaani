"use client";

import type { TtsApiResponse } from "./types";

export type VoiceEngineKind =
  | "sarvam-bulbul-v4-flash"
  | "sarvam-bulbul-v3"
  | "browser-fallback";

export interface SpeakCallbacks {
  onStart?: (engine: VoiceEngineKind) => void;
  onEnd?: () => void;
  onError?: () => void;
}

interface CachedAudioEntry {
  blobUrl: string;
  engine: VoiceEngineKind;
}

const audioCache = new Map<string, CachedAudioEntry>();
let activeAudio: HTMLAudioElement | null = null;
let playbackToken = 0;

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function stopSpeaking(): void {
  playbackToken += 1;

  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio.onended = null;
      activeAudio.onerror = null;
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speechSynthesis cleanup errors
    }
  }
}

function speakWithBrowserFallback(
  text: string,
  languageCode: string,
  pace: number,
  token: number,
  callbacks?: SpeakCallbacks
): void {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !text.trim()
  ) {
    callbacks?.onEnd?.();
    return;
  }

  if (token !== playbackToken) {
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageCode || "kn-IN";
    utterance.rate = Math.min(1.5, Math.max(0.6, pace));

    const voices = window.speechSynthesis.getVoices();
    const baseLang = languageCode.split("-")[0]?.toLowerCase();
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase() === languageCode.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(baseLang || ""));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    utterance.onstart = () => {
      if (token === playbackToken) {
        callbacks?.onStart?.("browser-fallback");
      }
    };
    utterance.onend = () => {
      if (token === playbackToken) {
        callbacks?.onEnd?.();
      }
    };
    utterance.onerror = () => {
      if (token === playbackToken) {
        callbacks?.onError?.();
        callbacks?.onEnd?.();
      }
    };

    callbacks?.onStart?.("browser-fallback");
    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onError?.();
    callbacks?.onEnd?.();
  }
}

function playBlobUrl(
  blobUrl: string,
  sarvamEngine: VoiceEngineKind,
  cleanText: string,
  languageCode: string,
  pace: number,
  currentToken: number,
  callbacks?: SpeakCallbacks
): Promise<{ engine: VoiceEngineKind; errorReason?: string }> {
  const audio = new Audio(blobUrl);
  activeAudio = audio;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (engine: VoiceEngineKind) => {
      if (!settled) {
        settled = true;
        resolve({ engine });
      }
    };

    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (currentToken === playbackToken) {
        callbacks?.onEnd?.();
      }
      finish(sarvamEngine);
    };

    audio.onerror = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (currentToken === playbackToken) {
        speakWithBrowserFallback(
          cleanText,
          languageCode,
          pace,
          currentToken,
          callbacks
        );
      }
      finish("browser-fallback");
    };

    callbacks?.onStart?.(sarvamEngine);
    audio.play().catch(() => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (currentToken === playbackToken) {
        speakWithBrowserFallback(
          cleanText,
          languageCode,
          pace,
          currentToken,
          callbacks
        );
      }
      finish("browser-fallback");
    });
  });
}

export async function speakText(
  text: string,
  languageCode: string,
  pace = 0.92,
  callbacks?: SpeakCallbacks
): Promise<{ engine: VoiceEngineKind; errorReason?: string }> {
  const cleanText = text.trim();
  stopSpeaking();
  const currentToken = playbackToken;

  if (!cleanText || typeof window === "undefined") {
    callbacks?.onEnd?.();
    return { engine: "browser-fallback" };
  }

  const cacheKey =
    Math.abs(pace - 0.92) < 0.001
      ? `${languageCode}:${cleanText}`
      : `${languageCode}:${cleanText}@${pace}`;

  const cached = audioCache.get(cacheKey);
  if (cached) {
    return playBlobUrl(
      cached.blobUrl,
      cached.engine,
      cleanText,
      languageCode,
      pace,
      currentToken,
      callbacks
    );
  }

  let fallbackReason: string | undefined;

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleanText, languageCode, pace }),
    });

    if (currentToken !== playbackToken) {
      return { engine: "browser-fallback" };
    }

    if (res.ok) {
      const data = (await res.json()) as TtsApiResponse;
      fallbackReason = data.errorReason;

      if (data.engine !== "browser-fallback" && data.audioBase64) {
        const sarvamEngine = data.engine;
        const mime = data.mimeType || "audio/mpeg";
        const blobUrl = base64ToBlobUrl(data.audioBase64, mime);
        audioCache.set(cacheKey, { blobUrl, engine: sarvamEngine });

        return await playBlobUrl(
          blobUrl,
          sarvamEngine,
          cleanText,
          languageCode,
          pace,
          currentToken,
          callbacks
        );
      }
    }
  } catch {
    // Fall back to browser speechSynthesis
  }

  if (currentToken === playbackToken) {
    speakWithBrowserFallback(
      cleanText,
      languageCode,
      pace,
      currentToken,
      callbacks
    );
  }
  return { engine: "browser-fallback", errorReason: fallbackReason };
}
