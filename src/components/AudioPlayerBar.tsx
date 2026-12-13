"use client";

import { useCallback, useEffect, useState } from "react";
import { Gauge, RotateCcw, Square, Volume2 } from "lucide-react";
import {
  speakText,
  stopSpeaking,
  type VoiceEngineKind,
} from "@/lib/ttsClient";

interface AudioPlayerBarProps {
  text: string;
  languageCode: string;
  autoPlay?: boolean;
  label?: string;
  subLabel?: string;
  replayLabel?: string;
  slowerLabel?: string;
  stopLabel?: string;
}

export function AudioPlayerBar({
  text,
  languageCode,
  autoPlay = true,
  label = "Listen to Voice Reply",
  subLabel = "Tap Replay or Slower anytime",
  replayLabel = "Replay",
  slowerLabel = "Slower (0.75x)",
  stopLabel = "Stop",
}: AudioPlayerBarProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activePace, setActivePace] = useState<number>(0.92);
  const [voiceEngine, setVoiceEngine] = useState<VoiceEngineKind | null>(null);

  const startPlayback = useCallback(
    (pace: number) => {
      if (!text.trim()) return;
      void speakText(text, languageCode, pace, {
        onStart: (engine) => {
          setActivePace(pace);
          setVoiceEngine(engine);
          setIsSpeaking(true);
        },
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    },
    [text, languageCode]
  );

  useEffect(() => {
    if (autoPlay && text.trim()) {
      void speakText(text, languageCode, 0.92, {
        onStart: (engine) => {
          setActivePace(0.92);
          setVoiceEngine(engine);
          setIsSpeaking(true);
        },
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  }, [autoPlay, text, languageCode]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleStop = () => {
    stopSpeaking();
    setIsSpeaking(false);
  };

  const isSarvam =
    voiceEngine === "sarvam-bulbul-v4-flash" ||
    voiceEngine === "sarvam-bulbul-v3";

  return (
    <div className="w-full rounded-2xl border border-[#DADCE0] bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              isSpeaking
                ? "animate-pulse bg-[#1A73E8] text-white"
                : "bg-[#E8F0FE] text-[#1A73E8]"
            }`}
          >
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-bold text-[#202124]">{label}</p>
            <p className="text-sm font-medium text-[#5F6368]">
              {isSpeaking
                ? activePace < 0.85
                  ? "Speaking slowly (0.75x)..."
                  : "Speaking aloud..."
                : subLabel}
            </p>
          </div>
        </div>

        {isSpeaking && (
          <button
            type="button"
            onClick={handleStop}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#FCE8E6] px-3.5 py-1.5 text-sm font-bold text-[#C5221F] hover:bg-[#FAD2CF]"
          >
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {stopLabel}
          </button>
        )}
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => startPlayback(0.92)}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#1A73E8] px-4 py-2.5 text-base font-bold text-white shadow-xs transition active:scale-[0.98] hover:bg-[#174EA6]"
        >
          <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{replayLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => startPlayback(0.75)}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#DADCE0] bg-white px-4 py-2.5 text-base font-bold text-[#202124] shadow-2xs transition active:scale-[0.98] hover:bg-[#F8F9FA]"
        >
          <Gauge
            className="h-5 w-5 shrink-0 text-[#5F6368]"
            aria-hidden="true"
          />
          <span>{slowerLabel}</span>
        </button>
      </div>

      {voiceEngine !== null && (
        <div className="mt-2.5 flex justify-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold ${
              isSarvam
                ? "bg-[#E6F4EA] text-[#137333]"
                : "bg-[#FEF7E0] text-[#B06000]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSarvam ? "bg-[#1E8E3E]" : "bg-[#F9AB00]"
              }`}
              aria-hidden="true"
            />
            {isSarvam ? "Sarvam Native Voice" : "Browser Voice Fallback"}
          </span>
        </div>
      )}
    </div>
  );
}
