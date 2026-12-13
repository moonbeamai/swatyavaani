"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Mic, MicOff, Square } from "lucide-react";
import { stopSpeaking } from "@/lib/ttsClient";

export type AudioQualityIssueReason = "silence" | "too_short" | "too_quiet";

interface VoiceRecorderProps {
  onRecordingComplete: (
    audioBlob: Blob,
    mimeType: string,
    durationMs: number
  ) => void;
  onQualityIssue: (reason: AudioQualityIssueReason) => void;
  onRecordingStart?: () => void;
  disabled?: boolean;
  compact?: boolean;
  idleLabel?: string;
  recordingLabel?: string;
}

const MAX_RECORDING_SECONDS = 28;
const MIN_DURATION_MS = 1000;
const SILENCE_RMS_THRESHOLD = 0.008;
const SPEECH_RMS_THRESHOLD = 0.014;
const SILENCE_AUTOSTOP_MS = 5000;
const BAR_COUNT = 18;
const INITIAL_BARS = Array.from({ length: BAR_COUNT }, () => 0.14);

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
  ];
  for (const mime of candidates) {
    if (
      typeof MediaRecorder.isTypeSupported === "function" &&
      MediaRecorder.isTypeSupported(mime)
    ) {
      return mime;
    }
  }
  return "";
}

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.min(MAX_RECORDING_SECONDS, seconds));
  return `0:${String(clamped).padStart(2, "0")}`;
}

export function VoiceRecorder({
  onRecordingComplete,
  onQualityIssue,
  onRecordingStart,
  disabled = false,
  compact = false,
  idleLabel = "Tap to Speak",
  recordingLabel = "Listening — Tap to Stop",
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [bars, setBars] = useState<number[]>(INITIAL_BARS);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const chosenMimeTypeRef = useRef<string>("audio/webm");

  // Audio Quality Gate stats tracked across the active recording
  const startTimeRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const peakRmsRef = useRef<number>(0);
  const rmsSumRef = useRef<number>(0);
  const rmsCountRef = useRef<number>(0);
  const consecutiveSilenceMsRef = useRef<number>(0);
  const maxInitialSilenceMsRef = useRef<number>(0);
  const hadSpeechRef = useRef<boolean>(false);
  const analyserAvailableRef = useRef<boolean>(false);
  const isStoppingRef = useRef<boolean>(false);

  const cleanupResources = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (timerIntervalRef.current !== null) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore unmount stop errors
        }
      }
      cleanupResources();
    };
  }, [cleanupResources]);

  const stopRecording = useCallback(() => {
    if (isStoppingRef.current) return;
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setIsRecording(false);
      cleanupResources();
      return;
    }
    isStoppingRef.current = true;
    setIsRecording(false);
    setBars(INITIAL_BARS);
    try {
      recorder.stop();
    } catch {
      cleanupResources();
    }
  }, [cleanupResources]);

  const startVisualizerLoop = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const timeData = new Uint8Array(analyser.fftSize);
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!analyserRef.current || isStoppingRef.current) return;

      const now = performance.now();
      const dt = Math.max(0, now - lastFrameTimeRef.current);
      lastFrameTimeRef.current = now;

      analyser.getByteTimeDomainData(timeData);
      let sumSquares = 0;
      for (let i = 0; i < timeData.length; i += 1) {
        const sample = (timeData[i] - 128) / 128;
        sumSquares += sample * sample;
      }
      const rms = Math.sqrt(sumSquares / timeData.length);

      peakRmsRef.current = Math.max(peakRmsRef.current, rms);
      rmsSumRef.current += rms;
      rmsCountRef.current += 1;

      if (rms >= SPEECH_RMS_THRESHOLD) {
        hadSpeechRef.current = true;
        consecutiveSilenceMsRef.current = 0;
      } else if (rms < SILENCE_RMS_THRESHOLD) {
        consecutiveSilenceMsRef.current += dt;
        if (!hadSpeechRef.current) {
          maxInitialSilenceMsRef.current = Math.max(
            maxInitialSilenceMsRef.current,
            consecutiveSilenceMsRef.current
          );
        }
      } else {
        // Low ambient activity between silence and speech threshold
        if (!hadSpeechRef.current) {
          consecutiveSilenceMsRef.current += dt;
          maxInitialSilenceMsRef.current = Math.max(
            maxInitialSilenceMsRef.current,
            consecutiveSilenceMsRef.current
          );
        }
      }

      // Auto-stop if user leaves mic open with >= 5s of initial silence and no speech
      if (
        !hadSpeechRef.current &&
        consecutiveSilenceMsRef.current >= SILENCE_AUTOSTOP_MS
      ) {
        stopRecording();
        return;
      }

      analyser.getByteFrequencyData(freqData);
      const step = Math.max(1, Math.floor(freqData.length / BAR_COUNT));
      const nextBars = Array.from({ length: BAR_COUNT }, (_, idx) => {
        const start = idx * step;
        let bucketSum = 0;
        for (let j = 0; j < step; j += 1) {
          bucketSum += freqData[start + j] || 0;
        }
        const avg = bucketSum / step / 255;
        return Math.min(1, Math.max(0.14, avg * 1.45));
      });
      setBars(nextBars);

      rafIdRef.current = requestAnimationFrame(tick);
    };

    lastFrameTimeRef.current = performance.now();
    rafIdRef.current = requestAnimationFrame(tick);
  }, [stopRecording]);

  const startRecording = async () => {
    if (disabled || isRecording) return;

    setPermissionError(null);
    stopSpeaking();
    onRecordingStart?.();

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setPermissionError(
        "Voice recording is not supported in this browser. Please open SwasthyaVaani in Chrome or Safari over HTTPS/localhost."
      );
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (error) {
      const errName = error instanceof Error ? error.name : "";
      if (
        errName === "NotAllowedError" ||
        errName === "PermissionDeniedError"
      ) {
        setPermissionError(
          "Microphone access was blocked. Please tap the lock/mic icon in your browser address bar, allow Microphone permission, and try again."
        );
      } else if (
        errName === "NotFoundError" ||
        errName === "DevicesNotFoundError"
      ) {
        setPermissionError(
          "No microphone was found on this device. Please connect a microphone or use the Sample Demo below."
        );
      } else {
        setPermissionError(
          "Could not start the microphone. Please close any other app using the mic and try again."
        );
      }
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    isStoppingRef.current = false;

    const preferredMime = pickSupportedMimeType();
    chosenMimeTypeRef.current = preferredMime || "audio/webm";

    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        cleanupResources();
        setPermissionError(
          "Could not initialize audio recorder on this device. Please try Chrome or Safari."
        );
        return;
      }
    }

    chosenMimeTypeRef.current =
      recorder.mimeType || chosenMimeTypeRef.current || "audio/webm";
    mediaRecorderRef.current = recorder;

    // Reset quality gate metrics
    startTimeRef.current = performance.now();
    peakRmsRef.current = 0;
    rmsSumRef.current = 0;
    rmsCountRef.current = 0;
    consecutiveSilenceMsRef.current = 0;
    maxInitialSilenceMsRef.current = 0;
    hadSpeechRef.current = false;
    analyserAvailableRef.current = false;
    setElapsedSeconds(0);

    // Setup Web Audio API AnalyserNode
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        if (audioCtx.state === "suspended") {
          await audioCtx.resume().catch(() => {});
        }
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.75;
        source.connect(analyser);

        audioContextRef.current = audioCtx;
        analyserRef.current = analyser;
        analyserAvailableRef.current = true;
      }
    } catch {
      analyserAvailableRef.current = false;
    }

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const durationMs = Math.round(performance.now() - startTimeRef.current);
      const peakRms = peakRmsRef.current;
      const hadSpeech = hadSpeechRef.current;
      const maxInitialSilenceMs = maxInitialSilenceMsRef.current;
      const analyserReady =
        analyserAvailableRef.current && rmsCountRef.current > 0;
      const finalMime = chosenMimeTypeRef.current || "audio/webm";
      const audioBlob = new Blob(chunksRef.current, { type: finalMime });

      chunksRef.current = [];
      cleanupResources();
      isStoppingRef.current = false;
      setIsRecording(false);
      setBars(INITIAL_BARS);

      if (durationMs < MIN_DURATION_MS) {
        onQualityIssue("too_short");
        return;
      }

      if (analyserReady) {
        if (
          (!hadSpeech && maxInitialSilenceMs >= SILENCE_AUTOSTOP_MS) ||
          peakRms < SILENCE_RMS_THRESHOLD
        ) {
          onQualityIssue("silence");
          return;
        }
        if (peakRms < SPEECH_RMS_THRESHOLD) {
          onQualityIssue("too_quiet");
          return;
        }
      }

      if (audioBlob.size < 256) {
        onQualityIssue("too_short");
        return;
      }

      onRecordingComplete(audioBlob, finalMime, durationMs);
    };

    recorder.start(250);
    setIsRecording(true);
    if (analyserAvailableRef.current) {
      startVisualizerLoop();
    }

    timerIntervalRef.current = setInterval(() => {
      const secs = Math.floor((performance.now() - startTimeRef.current) / 1000);
      setElapsedSeconds(secs);
      if (secs >= MAX_RECORDING_SECONDS) {
        stopRecording();
      }
    }, 200);
  };

  const handleToggle = () => {
    if (isRecording) {
      stopRecording();
    } else {
      void startRecording();
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      {permissionError && (
        <div
          role="alert"
          className="w-full rounded-2xl border border-[#EA4335] bg-[#FCE8E6] p-4 text-left text-[#C5221F] shadow-xs"
        >
          <div className="flex items-start gap-3">
            <MicOff
              className="mt-0.5 h-6 w-6 shrink-0 text-[#D93025]"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-base font-extrabold text-[#C5221F]">
                Microphone Permission Needed
              </p>
              <p className="mt-1 text-base leading-snug text-[#C5221F]">
                {permissionError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPermissionError(null)}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 py-2 text-sm font-bold text-[#C5221F] hover:bg-[#FCE8E6]"
          >
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            Dismiss
          </button>
        </div>
      )}

      {/* Pulsing Giant Microphone Button */}
      <div className="relative flex items-center justify-center py-3">
        {isRecording && (
          <span
            aria-hidden="true"
            className={`absolute rounded-full bg-[#FCE8E6] animate-ping ${
              compact ? "h-32 w-32" : "h-44 w-44"
            }`}
          />
        )}

        <button
          type="button"
          onClick={handleToggle}
          disabled={disabled}
          aria-pressed={isRecording}
          aria-label={isRecording ? recordingLabel : idleLabel}
          className={`relative z-10 flex flex-col items-center justify-center rounded-full border-4 border-white text-white transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
            compact ? "h-28 w-28" : "h-36 w-36"
          } ${
            isRecording
              ? "bg-[#EA4335] ring-8 ring-[#FCE8E6] shadow-lg shadow-red-600/25 hover:bg-[#D93025]"
              : "bg-[#1E8E3E] ring-8 ring-[#E6F4EA] shadow-lg shadow-green-600/25 hover:bg-[#137333]"
          }`}
        >
          {isRecording ? (
            <Square className="h-10 w-10 fill-current" aria-hidden="true" />
          ) : (
            <Mic
              className={compact ? "h-11 w-11" : "h-14 w-14"}
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {/* Button Status Label & Timer */}
      <div className="text-center">
        <p
          className={`text-xl font-extrabold ${
            isRecording ? "text-[#D93025]" : "text-[#202124]"
          }`}
        >
          {isRecording ? recordingLabel : idleLabel}
        </p>
        <p className="mt-1 font-mono text-base font-bold text-[#5F6368]">
          {formatTimer(elapsedSeconds)} / 0:{MAX_RECORDING_SECONDS}
        </p>
      </div>

      {/* Google Assistant-Style 4-Colour Soundwave Visualizer */}
      <div
        aria-hidden="true"
        className={`flex w-full max-w-xs items-center justify-center gap-1.5 rounded-full border px-5 ${
          compact ? "h-12" : "h-16"
        } ${
          isRecording
            ? "border-[#DADCE0] bg-white shadow-xs"
            : "border-[#DADCE0] bg-[#F8F9FA]"
        }`}
      >
        {bars.map((height, idx) => {
          const waveColors = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];
          return (
            <span
              key={idx}
              style={{
                height: `${Math.round(height * 100)}%`,
                backgroundColor: isRecording
                  ? waveColors[idx % waveColors.length]
                  : "#DADCE0",
              }}
              className="w-1.5 rounded-full transition-[height] duration-75"
            />
          );
        })}
      </div>
    </div>
  );
}
