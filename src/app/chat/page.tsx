"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Gauge,
  Globe,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { EmergencyBanner } from "@/components/EmergencyBanner";
import { useLanguage } from "@/components/LanguageContext";
import { TraceDrawer } from "@/components/TraceDrawer";
import { speakText, stopSpeaking } from "@/lib/ttsClient";
import { getUiLabels } from "@/lib/uiLabels";
import type {
  LanguageMetadata,
  SupportedLanguageCode,
  SwasthyaTrace,
} from "@/lib/types";

interface ChatTurn {
  id: string;
  speaker: "patient" | "doctor";
  original_transcript: string;
  translated_text: string;
  detected_language: string;
  simplified_medical_terms: string[];
  emergency_alert: boolean;
  emergency_reason: string;
}

type QualityIssue = "silence" | "too_short" | "too_quiet";

const MAX_RECORDING_SECONDS = 28;
const MIN_DURATION_MS = 1000;
const SILENCE_RMS_THRESHOLD = 0.008;
const SPEECH_RMS_THRESHOLD = 0.014;
const SILENCE_AUTOSTOP_MS = 5000;
const WAVE_BAR_COUNT = 12;
const GOOGLE_WAVE_COLORS = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];

const PATIENT_RETRY_PROMPTS: Record<SupportedLanguageCode, string> = {
  "kn-IN":
    "ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು phone ಹತ್ರ ಹಿಡಿದು ಇನ್ನೊಮ್ಮೆ ಹೇಳಿ.",
  "hi-IN":
    "साफ़ सुनाई नहीं दिया। कृपया फोन पास रखकर फिर से बोलें।",
  "ta-IN":
    "தெளிவாகக் கேட்கவில்லை. தயவுசெய்து மீண்டும் சொல்லுங்கள்.",
  "te-IN":
    "స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.",
  "ml-IN":
    "വ്യക്തമായി കേട്ടില്ല. ദയവായി വീണ്ടും പറയുക.",
  "mr-IN":
    "नीट ऐकू आले नाही. कृपया पुन्हा बोला.",
  "bn-IN":
    "পরিষ্কার শোনা যায়নি। অনুগ্রহ করে আবার বলুন।",
  "en-IN":
    "I couldn't hear clearly. Please hold the phone closer and repeat.",
};

const PATIENT_PLACEHOLDERS: Record<SupportedLanguageCode, string> = {
  "kn-IN": "ಮಾತನಾಡಲು ಕೆಳಗಿನ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ",
  "hi-IN": "बोलने के लिए नीचे हरा बटन दबाएं",
  "ta-IN": "பேச கீழே உள்ள பச்சை பொத்தானை அழுத்தவும்",
  "te-IN": "మాట్లాడటానికి క్రింది ఆకుపచ్చ బటన్ నొక్కండి",
  "ml-IN": "സംസാരിക്കാൻ താഴെയുള്ള പച്ച ബട്ടൺ അമർത്തുക",
  "mr-IN": "बोलण्यासाठी खालील हिरवे बटण दाबा",
  "bn-IN": "কথা বলতে নিচের সবুজ বোতামে চাপ দিন",
  "en-IN": "Patient taps below to speak",
};

function buildSampleTurns(languageCode: SupportedLanguageCode): ChatTurn[] {
  const doctorReplyByLang: Record<SupportedLanguageCode, string> = {
    "kn-IN":
      "ದಯವಿಟ್ಟು Dolo 650 ನಾ ಊಟದ ನಂತರ ಬೆಳಿಗ್ಗೆ ಮತ್ತೆ ರಾತ್ರಿ 3 ದಿನ ತಗೊಳ್ಳಿ, ಮತ್ತೆ ನಿಮ್ಮ daily BP tablet ನಾ ಬೆಳಿಗ್ಗೆ continue ಮಾಡಿ, ಸರಿನಾ?",
    "hi-IN":
      "कृपया Dolo 650 खाना खाने के बाद सुबह और रात 3 दिन लें, और अपनी daily BP tablet सुबह जारी रखें।",
    "ta-IN":
      "Dolo 650-ஐ உணவுக்குப் பிறகு காலை மற்றும் இரவு 3 நாட்கள் எடுத்துக் கொள்ளுங்கள், உங்கள் daily BP tablet-ஐ காலையில் தொடரவும்.",
    "te-IN":
      "దయచేసి Dolo 650 భోజనం తర్వాత ఉదయం మరియు రాత్రి 3 రోజులు వేసుకోండి, మరియు మీ daily BP tablet ను ఉదయం కొనసాగించండి.",
    "ml-IN":
      "ദയവായി Dolo 650 ഭക്ഷണത്തിന് ശേഷം രാവിലെയും രാത്രിയും 3 ദിവസം കഴിക്കുക, നിങ്ങളുടെ daily BP tablet രാവിലെ തുടരുക.",
    "mr-IN":
      "कृपया Dolo 650 जेवणानंतर सकाळी आणि रात्री 3 दिवस घ्या, आणि तुमची daily BP tablet सकाळी सुरू ठेवा.",
    "bn-IN":
      "অনুগ্রহ করে Dolo 650 খাবারের পরে সকালে ও রাতে 3 দিন খান এবং সকালে আপনার daily BP tablet চালিয়ে যান।",
    "en-IN":
      "Please take Dolo 650 after food in the morning and at night for 3 days, and continue your daily BP tablet in the morning.",
  };

  const patientTurn1ByLang: Record<SupportedLanguageCode, string> = {
    "kn-IN":
      "Eradu dina inda tumba fever mattu cough ide, daily BP tablet togoltini.",
    "hi-IN":
      "Do din se bukhar aur khansi hai, roz BP ki tablet leta hoon.",
    "ta-IN":
      "Rendu naala fever matrum cough irukku, daily BP tablet edukkaren.",
    "te-IN":
      "Rendu rojula nundi fever mariyu cough undi, daily BP tablet vesukuntanu.",
    "ml-IN":
      "Randu divasamayi fever-um cough-um undu, daily BP tablet kazhikkunnu.",
    "mr-IN":
      "Don divasapasun fever ani cough ahe, roz BP chi tablet gheto.",
    "bn-IN":
      "Dui din dhore fever ar cough ache, protidin BP tablet khai.",
    "en-IN":
      "I have had fever and cough for 2 days, and I take my daily BP tablet.",
  };

  const patientTurn3ByLang: Record<SupportedLanguageCode, string> = {
    "kn-IN":
      "Aytu doctor, nanage morning breakfast munche sugar tablet kooda togolabeka?",
    "hi-IN":
      "Theek hai doctor, kya mujhe subah nashta se pehle sugar tablet bhi leni hai?",
    "ta-IN":
      "Sari doctor, kaalai saapadu munbu sugar tablet-um edukkalama?",
    "te-IN":
      "Sare doctor, udayam tiffin mundu sugar tablet kooda vesukovala?",
    "ml-IN":
      "Shari doctor, ravile bhakshanathinu munpu sugar tablet-um kazhikkano?",
    "mr-IN":
      "Theek ahe doctor, sakali nashtya purvi sugar chi tablet pan ghyaychi ka?",
    "bn-IN":
      "Thik ache doctor, sokale nastar age sugar tablet-tao ki khabo?",
    "en-IN":
      "Okay doctor, should I also take my diabetes tablet before breakfast?",
  };

  return [
    {
      id: "sample-1",
      speaker: "patient",
      original_transcript:
        patientTurn1ByLang[languageCode] || patientTurn1ByLang["kn-IN"],
      translated_text:
        "I have had fever and cough for 2 days, and I take my daily BP tablet.",
      detected_language: languageCode,
      simplified_medical_terms: [],
      emergency_alert: false,
      emergency_reason: "",
    },
    {
      id: "sample-2",
      speaker: "doctor",
      original_transcript:
        "Take Dolo 650 BD PC for 3 days, and continue your daily BP tablet in the morning.",
      translated_text:
        doctorReplyByLang[languageCode] || doctorReplyByLang["kn-IN"],
      detected_language: "en-IN",
      simplified_medical_terms: ["BD → morning & night", "PC → after food"],
      emergency_alert: false,
      emergency_reason: "",
    },
    {
      id: "sample-3",
      speaker: "patient",
      original_transcript:
        patientTurn3ByLang[languageCode] || patientTurn3ByLang["kn-IN"],
      translated_text:
        "Okay doctor, should I also take my diabetes (sugar) tablet before breakfast?",
      detected_language: languageCode,
      simplified_medical_terms: [],
      emergency_alert: false,
      emergency_reason: "",
    },
  ];
}

const SAMPLE_CHAT_TRACE: SwasthyaTrace = {
  stt_engine: "demo-sarvam-saaras-v4",
  llm_engine: "demo-gemini-3.5-flash-lite",
  safety_checks_passed: true,
  deterministic_red_flag: false,
  rx_verified_count: 0,
  latency_ms: 390,
};

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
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

interface ChatMicButtonProps {
  role: "doctor" | "patient";
  idleLabel: string;
  listeningLabel?: string;
  disabled: boolean;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  elapsedSeconds: number;
  waveBars: number[];
}

function ChatMicButton({
  role,
  idleLabel,
  listeningLabel = "Listening — Tap to Stop",
  disabled,
  isRecording,
  onStartRecording,
  onStopRecording,
  elapsedSeconds,
  waveBars,
}: ChatMicButtonProps) {
  const idleColors =
    role === "doctor"
      ? "bg-[#1A73E8] hover:bg-[#174EA6] shadow-blue-600/20"
      : "bg-[#1E8E3E] hover:bg-[#137333] shadow-green-600/20";

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={disabled && !isRecording}
        onClick={isRecording ? onStopRecording : onStartRecording}
        aria-pressed={isRecording}
        className={`flex min-h-[56px] w-full items-center justify-center gap-3 rounded-full px-5 py-3 text-lg font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
          isRecording
            ? "bg-[#EA4335] ring-4 ring-[#FCE8E6] hover:bg-[#D93025]"
            : idleColors
        }`}
      >
        {isRecording ? (
          <>
            <Square className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
            <span>{listeningLabel}</span>
            <span className="ml-1 rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-sm">
              {formatTimer(elapsedSeconds)}
            </span>
          </>
        ) : (
          <>
            <Mic className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>{idleLabel}</span>
          </>
        )}
      </button>

      {isRecording && (
        <div
          aria-hidden="true"
          className="flex h-8 items-center justify-center gap-1 rounded-full border border-[#DADCE0] bg-white px-4"
        >
          {waveBars.map((val, idx) => (
            <span
              key={idx}
              style={{
                height: `${Math.round(val * 100)}%`,
                backgroundColor:
                  GOOGLE_WAVE_COLORS[idx % GOOGLE_WAVE_COLORS.length],
              }}
              className="w-1.5 rounded-full transition-[height] duration-75"
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  const { language, setLanguage, languageMeta, languages } = useLanguage();

  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [trace, setTrace] = useState<SwasthyaTrace | null>(null);
  const [activeSpeaker, setActiveSpeaker] = useState<
    "doctor" | "patient" | null
  >(null);
  const [processingSpeaker, setProcessingSpeaker] = useState<
    "doctor" | "patient" | null
  >(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [waveBars, setWaveBars] = useState<number[]>(() =>
    Array.from({ length: WAVE_BAR_COUNT }, () => 0.2)
  );
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const chosenMimeRef = useRef<string>("audio/webm");
  const recordingSpeakerRef = useRef<"doctor" | "patient" | null>(null);

  const startTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const peakRmsRef = useRef(0);
  const consecutiveSilenceMsRef = useRef(0);
  const maxInitialSilenceMsRef = useRef(0);
  const hadSpeechRef = useRef(false);
  const analyserAvailableRef = useRef(false);
  const isStoppingRef = useRef(false);
  const rmsSampleCountRef = useRef(0);
  const suppressEntryPromptRef = useRef(false);

  const uiLabels = getUiLabels(language);
  const hasTurns = turns.length > 0;

  useEffect(() => {
    if (
      hasTurns ||
      activeSpeaker !== null ||
      processingSpeaker !== null
    ) {
      return;
    }

    const timer = setTimeout(() => {
      if (suppressEntryPromptRef.current) return;
      stopSpeaking();
      const prompt = getUiLabels(language).chat.entryPrompt;
      void speakText(prompt, language, 0.92);
    }, 120);

    return () => {
      clearTimeout(timer);
    };
  }, [language, hasTurns, activeSpeaker, processingSpeaker]);

  const cleanupAudio = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (timerIntervalRef.current !== null) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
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
      stopSpeaking();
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
      cleanupAudio();
    };
  }, [cleanupAudio]);

  const handleQualityFailure = useCallback(
    (speaker: "doctor" | "patient", reason: QualityIssue) => {
      const detailMap: Record<QualityIssue, { title: string; detail: string }> =
        {
          silence: {
            title: "No speech detected",
            detail:
              "I couldn't hear clearly. Please hold the phone closer and repeat.",
          },
          too_short: {
            title: "Recording was too short",
            detail: "Please speak for at least 1–2 seconds before tapping Stop.",
          },
          too_quiet: {
            title: "Voice sounded very quiet",
            detail:
              "I couldn't hear clearly. Please speak closer to the microphone.",
          },
        };
      setStatusBanner(detailMap[reason]);

      if (speaker === "doctor") {
        void speakText(
          "I couldn't hear clearly. Please hold the phone closer and repeat.",
          "en-IN",
          1.0
        );
      } else {
        const prompt =
          PATIENT_RETRY_PROMPTS[language] || PATIENT_RETRY_PROMPTS["kn-IN"];
        void speakText(prompt, language, 0.9);
      }
    },
    [language]
  );

  const submitTurnAudio = useCallback(
    async (
      speaker: "doctor" | "patient",
      audioBlob: Blob,
      mimeType: string
    ) => {
      setStatusBanner(null);
      setProcessingSpeaker(speaker);

      try {
        const formData = new FormData();
        const ext = mimeType.includes("mp4") ? "mp4" : "webm";
        formData.append("audio", audioBlob, `chat-${speaker}.${ext}`);
        formData.append("speaker", speaker);
        formData.append("languageCode", language);
        formData.append(
          "recentHistory",
          JSON.stringify(
            turns.slice(-3).map((t) => ({
              speaker: t.speaker,
              original: t.original_transcript,
              translated: t.translated_text,
            }))
          )
        );

        const res = await fetch("/api/chat", {
          method: "POST",
          body: formData,
        });

        const data = (await res.json()) as
          | (Omit<ChatTurn, "id"> & { trace: SwasthyaTrace })
          | { demoFallback?: boolean; reason?: string; error?: string };

        if ("demoFallback" in data && data.demoFallback) {
          setStatusBanner({
            title: "Demo Mode Active",
            detail:
              data.reason ||
              "GEMINI_API_KEY not configured — loaded sample 3-turn chat.",
          });
          setTurns(buildSampleTurns(language));
          setTrace(SAMPLE_CHAT_TRACE);
          return;
        }

        if (!res.ok || "error" in data) {
          setStatusBanner({
            title: "Could Not Translate Turn",
            detail:
              ("error" in data && data.error) ||
              "Please try speaking again.",
          });
          return;
        }

        const turnResult = data as Omit<ChatTurn, "id"> & {
          trace: SwasthyaTrace;
        };
        const newTurn: ChatTurn = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker,
          original_transcript: turnResult.original_transcript,
          translated_text: turnResult.translated_text,
          detected_language: turnResult.detected_language,
          simplified_medical_terms: turnResult.simplified_medical_terms || [],
          emergency_alert: turnResult.emergency_alert,
          emergency_reason: turnResult.emergency_reason || "",
        };

        setTurns((prev) => [...prev, newTurn]);
        setTrace(turnResult.trace);

        if (newTurn.emergency_alert) {
          const urgentText =
            newTurn.emergency_reason ||
            "Urgent warning! Please call 108 ambulance immediately.";
          void speakText(urgentText, speaker === "doctor" ? language : "en-IN", 0.95);
        } else if (speaker === "patient") {
          void speakText(newTurn.translated_text, "en-IN", 1.0);
        } else {
          void speakText(newTurn.translated_text, language, 0.9);
        }
      } catch {
        setStatusBanner({
          title: "Connection Issue",
          detail:
            "Unable to reach the translation server. Check your internet or load the Sample 3-Turn Chat.",
        });
      } finally {
        setProcessingSpeaker(null);
      }
    },
    [language, turns]
  );

  const stopRecording = useCallback(() => {
    if (isStoppingRef.current) return;
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setActiveSpeaker(null);
      cleanupAudio();
      return;
    }
    isStoppingRef.current = true;
    setActiveSpeaker(null);
    try {
      recorder.stop();
    } catch {
      cleanupAudio();
    }
  }, [cleanupAudio]);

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
      rmsSampleCountRef.current += 1;

      if (rms >= SPEECH_RMS_THRESHOLD) {
        hadSpeechRef.current = true;
        consecutiveSilenceMsRef.current = 0;
      } else {
        consecutiveSilenceMsRef.current += dt;
        if (!hadSpeechRef.current) {
          maxInitialSilenceMsRef.current = Math.max(
            maxInitialSilenceMsRef.current,
            consecutiveSilenceMsRef.current
          );
        }
      }

      if (
        !hadSpeechRef.current &&
        consecutiveSilenceMsRef.current >= SILENCE_AUTOSTOP_MS
      ) {
        stopRecording();
        return;
      }

      analyser.getByteFrequencyData(freqData);
      const step = Math.max(1, Math.floor(freqData.length / WAVE_BAR_COUNT));
      const nextBars = Array.from({ length: WAVE_BAR_COUNT }, (_, idx) => {
        const start = idx * step;
        let bucketSum = 0;
        for (let j = 0; j < step; j += 1) {
          bucketSum += freqData[start + j] || 0;
        }
        const avg = bucketSum / step / 255;
        return Math.min(1, Math.max(0.2, avg * 1.4));
      });
      setWaveBars(nextBars);

      rafIdRef.current = requestAnimationFrame(tick);
    };

    lastFrameTimeRef.current = performance.now();
    rafIdRef.current = requestAnimationFrame(tick);
  }, [stopRecording]);

  const startRecordingFor = async (speaker: "doctor" | "patient") => {
    if (activeSpeaker !== null || processingSpeaker !== null) return;

    suppressEntryPromptRef.current = true;
    stopSpeaking();
    setStatusBanner(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setStatusBanner({
        title: "Microphone Unavailable",
        detail:
          "Voice recording is not supported in this browser. Try Chrome or Safari over localhost/HTTPS.",
      });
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
    } catch {
      setStatusBanner({
        title: "Microphone Permission Needed",
        detail:
          "Please allow Microphone access in your browser address bar and try again.",
      });
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    recordingSpeakerRef.current = speaker;
    isStoppingRef.current = false;

    const preferredMime = pickSupportedMimeType();
    chosenMimeRef.current = preferredMime || "audio/webm";

    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        cleanupAudio();
        setStatusBanner({
          title: "Recorder Error",
          detail: "Could not initialize audio recorder on this browser.",
        });
        return;
      }
    }

    chosenMimeRef.current =
      recorder.mimeType || chosenMimeRef.current || "audio/webm";
    mediaRecorderRef.current = recorder;

    startTimeRef.current = performance.now();
    peakRmsRef.current = 0;
    consecutiveSilenceMsRef.current = 0;
    maxInitialSilenceMsRef.current = 0;
    hadSpeechRef.current = false;
    rmsSampleCountRef.current = 0;
    analyserAvailableRef.current = false;
    setElapsedSeconds(0);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          await ctx.resume().catch(() => {});
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.75;
        source.connect(analyser);
        audioContextRef.current = ctx;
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
      const spk = recordingSpeakerRef.current || "patient";
      const durationMs = Math.round(performance.now() - startTimeRef.current);
      const peakRms = peakRmsRef.current;
      const hadSpeech = hadSpeechRef.current;
      const maxInitialSilenceMs = maxInitialSilenceMsRef.current;
      const analyserReady =
        analyserAvailableRef.current && rmsSampleCountRef.current > 0;
      const finalMime = chosenMimeRef.current || "audio/webm";
      const audioBlob = new Blob(chunksRef.current, { type: finalMime });

      chunksRef.current = [];
      cleanupAudio();
      isStoppingRef.current = false;
      setActiveSpeaker(null);

      if (durationMs < MIN_DURATION_MS || audioBlob.size < 256) {
        handleQualityFailure(spk, "too_short");
        return;
      }

      if (analyserReady) {
        if (
          (!hadSpeech && maxInitialSilenceMs >= SILENCE_AUTOSTOP_MS) ||
          peakRms < SILENCE_RMS_THRESHOLD
        ) {
          handleQualityFailure(spk, "silence");
          return;
        }
        if (peakRms < SPEECH_RMS_THRESHOLD) {
          handleQualityFailure(spk, "too_quiet");
          return;
        }
      }

      void submitTurnAudio(spk, audioBlob, finalMime);
    };

    recorder.start(250);
    setActiveSpeaker(speaker);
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

  const handleLanguageSelect = (item: LanguageMetadata) => {
    suppressEntryPromptRef.current = false;
    setLanguage(item.code);
    setShowLanguagePicker(false);
    if (turns.length > 0) {
      void speakText(item.spokenLabel, item.code, 0.92);
    }
  };

  const handleLoadSample = () => {
    suppressEntryPromptRef.current = true;
    stopSpeaking();
    setStatusBanner(null);
    setTurns(buildSampleTurns(language));
    setTrace(SAMPLE_CHAT_TRACE);
  };

  const handleClearChat = () => {
    stopSpeaking();
    suppressEntryPromptRef.current = false;
    setTurns([]);
    setTrace(null);
    setStatusBanner(null);
  };

  const visibleTurns = useMemo(() => turns.slice(-3), [turns]);

  const emergencyTurn = useMemo(() => {
    return [...turns].reverse().find((t) => t.emergency_alert) || null;
  }, [turns]);

  const latestForDoctor = useMemo(() => {
    return [...turns].reverse().find((t) => t.speaker === "patient") || null;
  }, [turns]);

  const latestForPatient = useMemo(() => {
    return [...turns].reverse().find((t) => t.speaker === "doctor") || null;
  }, [turns]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-white sm:border-x sm:border-[#DADCE0] sm:shadow-xl">
      {/* Sticky Google Header with 4-Colour Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DADCE0] bg-white/95 backdrop-blur-sm">
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="flex-1 bg-[#4285F4]" />
          <div className="flex-1 bg-[#EA4335]" />
          <div className="flex-1 bg-[#FBBC05]" />
          <div className="flex-1 bg-[#34A853]" />
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              onClick={() => stopSpeaking()}
              aria-label="Back to Home"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DADCE0] bg-[#F8F9FA] text-[#202124] hover:bg-[#E8F0FE] hover:text-[#174EA6]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
            <div>
              <h1 className="text-xl font-extrabold leading-tight text-[#202124]">
                Live Doctor Chat
              </h1>
              <p className="text-xs font-medium text-[#5F6368]">
                English ↔ {languageMeta.englishName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowLanguagePicker((prev) => !prev)}
            aria-expanded={showLanguagePicker}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#1A73E8]/25 bg-[#E8F0FE] px-3 py-1.5 text-sm font-bold text-[#174EA6] hover:bg-[#D2E3FC]"
          >
            <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{languageMeta.nativeName}</span>
            {showLanguagePicker ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {showLanguagePicker && (
          <div className="border-t border-[#DADCE0] bg-[#F8F9FA] px-4 py-3">
            <div className="grid grid-cols-2 gap-2">
              {languages.map((item) => {
                const selected = item.code === language;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleLanguageSelect(item)}
                    className={`flex min-h-[44px] items-center justify-between rounded-full border px-3.5 py-2 text-left text-sm font-bold transition ${
                      selected
                        ? "border-[#1A73E8] bg-[#1A73E8] text-white shadow-xs"
                        : "border-[#DADCE0] bg-white text-[#202124] hover:border-[#1A73E8]/50"
                    }`}
                  >
                    <span>{item.nativeName}</span>
                    <span
                      className={`text-xs ${
                        selected ? "text-white/90" : "text-[#5F6368]"
                      }`}
                    >
                      {item.englishName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Emergency Banner at Top if any turn triggers 108 */}
      {emergencyTurn && (
        <div className="px-4 pt-3">
          <EmergencyBanner reason={emergencyTurn.emergency_reason} />
        </div>
      )}

      {/* Inline Quality / Error Status Banner */}
      {statusBanner && (
        <div className="px-4 pt-3">
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-[#F9AB00] bg-[#FEF7E0] p-3.5 text-[#B06000] shadow-xs"
          >
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-sm font-extrabold">{statusBanner.title}</p>
              <p className="mt-0.5 text-sm font-medium text-[#202124]">
                {statusBanner.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss notice"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-[#FEEFC3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* SPLIT-SCREEN LAYOUT */}
      <main className="flex flex-1 flex-col">
        {/* TOP ZONE — DOCTOR (English) */}
        <section
          aria-label="Doctor English Zone"
          className="flex flex-col gap-3 border-b border-[#DADCE0] bg-[#E8F0FE]/70 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full border border-[#1A73E8]/25 bg-white px-3 py-1 text-xs font-extrabold tracking-wide text-[#174EA6]">
              DOCTOR (English)
            </span>

            {latestForDoctor && (
              <button
                type="button"
                onClick={() =>
                  void speakText(latestForDoctor.translated_text, "en-IN", 1.0)
                }
                aria-label="Replay English message for doctor"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-xs font-bold text-[#174EA6] hover:bg-[#D2E3FC]"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Replay</span>
              </button>
            )}
          </div>

          <div className="min-h-[60px] rounded-2xl border border-[#DADCE0] bg-white px-4 py-3 shadow-2xs">
            {processingSpeaker === "patient" ? (
              <div className="flex items-center gap-2.5 text-base font-bold text-[#174EA6]">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Translating patient to English...</span>
              </div>
            ) : latestForDoctor ? (
              <p className="text-xl font-bold leading-snug text-[#202124]">
                {latestForDoctor.translated_text}
              </p>
            ) : (
              <p className="text-lg font-medium text-[#5F6368]">
                Doctor taps below to speak in English
              </p>
            )}
          </div>

          <ChatMicButton
            role="doctor"
            idleLabel="Tap to Speak — English"
            disabled={activeSpeaker === "patient" || processingSpeaker !== null}
            isRecording={activeSpeaker === "doctor"}
            onStartRecording={() => void startRecordingFor("doctor")}
            onStopRecording={stopRecording}
            elapsedSeconds={elapsedSeconds}
            waveBars={waveBars}
          />
        </section>

        {/* MIDDLE STRIP — LAST 3 CONVERSATION TURNS */}
        <section
          aria-label="Recent conversation turns"
          className="flex flex-1 flex-col justify-center gap-2.5 bg-white px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#5F6368]">
              Recent Turns ({visibleTurns.length}/3)
            </span>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-3 py-1 text-xs font-bold text-[#5F6368] hover:bg-[#FCE8E6] hover:text-[#C5221F]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Chat</span>
              </button>
            )}
          </div>

          {visibleTurns.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#DADCE0] bg-[#F8F9FA] px-4 py-5 text-center">
              <p className="text-base font-medium text-[#5F6368]">
                Tap either microphone above or below to start live two-way
                translation.
              </p>
              <button
                type="button"
                onClick={handleLoadSample}
                className="min-h-[44px] rounded-full bg-[#E8F0FE] px-4 py-2 text-sm font-bold text-[#174EA6] transition active:scale-[0.98] hover:bg-[#D2E3FC]"
              >
                Load Sample 3-Turn Chat
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleTurns.map((turn) => {
                const isDoctor = turn.speaker === "doctor";
                const replyLang = isDoctor ? language : "en-IN";
                const defaultPace = isDoctor ? 0.9 : 1.0;

                return (
                  <article
                    key={turn.id}
                    className={`rounded-2xl border p-3.5 shadow-2xs ${
                      isDoctor
                        ? "mr-6 rounded-tl-sm border-[#1A73E8]/20 bg-[#E8F0FE]"
                        : "ml-6 rounded-tr-sm border-[#1E8E3E]/20 bg-[#E6F4EA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-extrabold uppercase tracking-wide ${
                          isDoctor ? "text-[#174EA6]" : "text-[#137333]"
                        }`}
                      >
                        {isDoctor
                          ? `Doctor → ${languageMeta.englishName}`
                          : "Patient → English"}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void speakText(
                              turn.translated_text,
                              replyLang,
                              defaultPace
                            )
                          }
                          aria-label="Replay turn"
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-2.5 py-1 text-xs font-bold text-[#202124] hover:bg-[#F8F9FA]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isDoctor ? uiLabels.shared.replay : "Replay"}</span>
                        </button>

                        {isDoctor && (
                          <button
                            type="button"
                            onClick={() =>
                              void speakText(
                                turn.translated_text,
                                replyLang,
                                0.75
                              )
                            }
                            aria-label="Play turn slowly at 0.75x"
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-2.5 py-1 text-xs font-bold text-[#174EA6] hover:bg-[#F8F9FA]"
                          >
                            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{uiLabels.shared.slower}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="mt-1.5 text-lg font-bold leading-snug text-[#202124]">
                      {turn.translated_text}
                    </p>

                    <p className="mt-1 text-sm font-medium text-[#5F6368]">
                      Original: &ldquo;{turn.original_transcript}&rdquo;
                    </p>

                    {turn.simplified_medical_terms.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {turn.simplified_medical_terms.map((term, i) => (
                          <span
                            key={`${turn.id}-term-${i}`}
                            className="rounded-full border border-[#F9AB00]/35 bg-[#FEF7E0] px-2.5 py-0.5 text-xs font-bold text-[#B06000]"
                          >
                            {term}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* BOTTOM ZONE — PATIENT (Selected Regional Language) */}
        <section
          aria-label="Patient Regional Language Zone"
          className="flex flex-col gap-3 border-t border-[#DADCE0] bg-[#E6F4EA]/70 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full border border-[#1E8E3E]/25 bg-white px-3 py-1 text-xs font-extrabold tracking-wide text-[#137333]">
              PATIENT ({languageMeta.nativeName})
            </span>

            {latestForPatient && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    void speakText(
                      latestForPatient.translated_text,
                      language,
                      0.92
                    )
                  }
                  aria-label="Replay translation for patient"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-xs font-bold text-[#137333] hover:bg-[#E6F4EA]"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{uiLabels.shared.replay}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void speakText(
                      latestForPatient.translated_text,
                      language,
                      0.75
                    )
                  }
                  aria-label="Play slower for patient"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-xs font-bold text-[#202124] hover:bg-[#F8F9FA]"
                >
                  <Gauge className="h-4 w-4 text-[#5F6368]" aria-hidden="true" />
                  <span>{uiLabels.shared.slower}</span>
                </button>
              </div>
            )}
          </div>

          <div className="min-h-[60px] rounded-2xl border border-[#DADCE0] bg-white px-4 py-3 shadow-2xs">
            {processingSpeaker === "doctor" ? (
              <div className="flex items-center gap-2.5 text-base font-bold text-[#137333]">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>
                  Explaining simply in {languageMeta.englishName}...
                </span>
              </div>
            ) : latestForPatient ? (
              <p className="text-xl font-bold leading-snug text-[#202124]">
                {latestForPatient.translated_text}
              </p>
            ) : (
              <p className="text-lg font-medium text-[#5F6368]">
                {PATIENT_PLACEHOLDERS[language] ||
                  PATIENT_PLACEHOLDERS["kn-IN"]}
              </p>
            )}
          </div>

          <ChatMicButton
            role="patient"
            idleLabel={`${uiLabels.chat.tapToSpeak} — ${languageMeta.nativeName}`}
            listeningLabel={uiLabels.chat.listeningStop}
            disabled={activeSpeaker === "doctor" || processingSpeaker !== null}
            isRecording={activeSpeaker === "patient"}
            onStartRecording={() => void startRecordingFor("patient")}
            onStopRecording={stopRecording}
            elapsedSeconds={elapsedSeconds}
            waveBars={waveBars}
          />
        </section>

        {trace && (
          <div className="bg-white px-4 pt-1">
            <TraceDrawer trace={trace} />
          </div>
        )}
      </main>
    </div>
  );
}
