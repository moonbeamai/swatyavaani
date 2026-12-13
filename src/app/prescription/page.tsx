"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Globe,
  Loader2,
  Mic,
  Moon,
  Pill,
  RotateCcw,
  Sun,
  SunMedium,
  Upload,
  X,
} from "lucide-react";
import { AudioPlayerBar } from "@/components/AudioPlayerBar";
import { EmergencyBanner } from "@/components/EmergencyBanner";
import { useLanguage } from "@/components/LanguageContext";
import { SampleRxCard } from "@/components/SampleRxCard";
import { TraceDrawer } from "@/components/TraceDrawer";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { getDemoPrescriptionResponse } from "@/lib/demoData";
import {
  checkAndCompressPrescriptionImage,
  type ImageQualityResult,
} from "@/lib/imageQualityGuard";
import { RX_SHORTHAND_MAP } from "@/lib/medDictionary";
import { speakText, stopSpeaking } from "@/lib/ttsClient";
import { getUiLabels, localizeFoodRule } from "@/lib/uiLabels";
import type {
  LanguageMetadata,
  MedicationScheduleItem,
  SupportedLanguageCode,
  SwasthyaResponse,
} from "@/lib/types";

interface RxVoicePrompts {
  retakeDark: string;
  retakeBlurry: string;
  micUnclear: string;
}

const RX_VOICE_PROMPTS: Record<SupportedLanguageCode, RxVoicePrompts> = {
  "kn-IN": {
    retakeDark:
      "photo ತುಂಬಾ ಕತ್ತಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬೆಳಕಿನಲ್ಲಿ ಇನ್ನೊಮ್ಮೆ photo ತೆಗೀರಿ, ಅಥವಾ pharmacist ಹತ್ರ ಕೇಳಿ.",
    retakeBlurry:
      "photo ಅಷ್ಟೊಂದು clear ಆಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೈ ಅಲ್ಲಾಡಿಸದೆ ಇನ್ನೊಮ್ಮೆ photo ತೆಗೀರಿ, ಅಥವಾ pharmacist ಹತ್ರ ಕೇಳಿ.",
    micUnclear:
      "ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಇನ್ನೊಮ್ಮೆ ಹೇಳಿ.",
  },
  "hi-IN": {
    retakeDark:
      "फ़ोटो बहुत अंधेरी है। कृपया अच्छी रोशनी में फिर से फ़ोटो लें या pharmacist से पूछें।",
    retakeBlurry:
      "फ़ोटो धुंधली है। कृपया फोन को स्थिर रखकर फिर से फ़ोटो लें या pharmacist से पूछें।",
    micUnclear:
      "आपका सवाल साफ़ सुनाई नहीं दिया। कृपया फिर से बोलें।",
  },
  "ta-IN": {
    retakeDark:
      "படம் மிகவும் இருட்டாக உள்ளது. வெளிச்சத்தில் மீண்டும் படம் எடுக்கவும் அல்லது pharmacist-டம் கேட்கவும்.",
    retakeBlurry:
      "படம் தெளிவாக இல்லை. தயவுசெய்து மீண்டும் தெளிவாகப் படம் எடுக்கவும் அல்லது pharmacist-டம் கேட்கவும்.",
    micUnclear:
      "உங்கள் கேள்வி தெளிவாகக் கேட்கவில்லை. மீண்டும் சொல்லுங்கள்.",
  },
  "te-IN": {
    retakeDark:
      "ఫోటో చాలా చీకటిగా ఉంది. దయచేసి వెలుతురులో మళ్ళీ ఫోటో తీయండి లేదా pharmacist ను అడగండి.",
    retakeBlurry:
      "ఫోటో మసకగా ఉంది. దయచేసి ఫోన్ కదలకుండా మళ్ళీ ఫోటో తీయండి లేదా pharmacist ను అడగండి.",
    micUnclear:
      "మీ ప్రశ్న స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.",
  },
  "ml-IN": {
    retakeDark:
      "ഫോട്ടോ വളരെ ഇരുണ്ടതാണ്. ദയവായി വെളിച്ചത്തിൽ വീണ്ടും ഫോട്ടോ എടുക്കുക അല്ലെങ്കിൽ pharmacist-നോട് ചോദിക്കുക.",
    retakeBlurry:
      "ഫോട്ടോ അവ്യക്തമാണ്. ദയവായി വീണ്ടും വ്യക്തമായി ഫോട്ടോ എടുക്കുക അല്ലെങ്കിൽ pharmacist-നോട് ചോദിക്കുക.",
    micUnclear:
      "നിങ്ങളുടെ ചോദ്യം വ്യക്തമായി കേട്ടില്ല. ദയവായി വീണ്ടും പറയുക.",
  },
  "mr-IN": {
    retakeDark:
      "फोटो खूप अंधारात आहे. कृपया उजेडात पुन्हा फोटो काढा किंवा pharmacist ला विचारा.",
    retakeBlurry:
      "फोटो अस्पष्ट आहे. कृपया फोन स्थिर धरून पुन्हा फोटो काढा किंवा pharmacist ला विचारा.",
    micUnclear:
      "तुमचा प्रश्न नीट ऐकू आला नाही. कृपया पुन्हा बोला.",
  },
  "bn-IN": {
    retakeDark:
      "ছবিটি খুব অন্ধকার। অনুগ্রহ করে আলোতে আবার ছবি তুলুন অথবা pharmacist-কে জিজ্ঞাসা করুন।",
    retakeBlurry:
      "ছবিটি ঝাপসা। অনুগ্রহ করে আবার পরিষ্কার করে ছবি তুলুন অথবা pharmacist-কে জিজ্ঞাসা করুন।",
    micUnclear:
      "আপনার প্রশ্ন পরিষ্কার শোনা যায়নি। অনুগ্রহ করে আবার বলুন।",
  },
  "en-IN": {
    retakeDark:
      "The photo looks too dark. Please retake it in brighter light or confirm with your pharmacist.",
    retakeBlurry:
      "The photo looks blurry. Please hold steady and retake it, or confirm with your pharmacist.",
    micUnclear: "I couldn't hear your question clearly. Please repeat.",
  },
};

const PROCESSING_STEPS = [
  "Checking Photo",
  "Reading Medicines",
  "Safety Check",
] as const;

function hasDoseInSlot(slotValue: string | undefined): boolean {
  const clean = (slotValue || "").trim().toLowerCase();
  if (!clean) return false;
  if (
    clean === "0" ||
    clean === "none" ||
    clean === "-" ||
    clean === "nil" ||
    clean === "no" ||
    clean === "n/a"
  ) {
    return false;
  }
  return true;
}

function formatShorthandBadge(rawShorthand?: string): string | null {
  const raw = (rawShorthand || "").trim();
  if (!raw) return null;

  const upper = raw.toUpperCase();
  const priorityKeys = [
    "1-0-1",
    "1-1-1",
    "1-0-0",
    "0-0-1",
    "0-1-0",
    "QID",
    "TDS",
    "BD",
    "OD",
    "HS",
    "SOS",
    "STAT",
  ];

  for (const key of priorityKeys) {
    const pattern = new RegExp(`(^|[^A-Z0-9])${key}([^A-Z0-9]|$)`);
    if (pattern.test(upper)) {
      const info = RX_SHORTHAND_MAP[key];
      if (!info) continue;
      if (key === "BD" || key === "1-0-1") {
        return `${raw} → Morning & Night`;
      }
      if (key === "TDS" || key === "1-1-1") {
        return `${raw} → Morning, Afternoon & Night`;
      }
      if (key === "OD" || key === "1-0-0") {
        return `${raw} → Morning only`;
      }
      if (key === "HS" || key === "0-0-1") {
        return `${raw} → Night only`;
      }
      if (key === "0-1-0") {
        return `${raw} → Afternoon only`;
      }
      return `${raw} → ${info.plainEnglish}`;
    }
  }

  return raw;
}

interface TimeSlotConfig {
  id: "morning" | "afternoon" | "night";
  title: string;
  headerBg: string;
  iconBg: string;
  iconColor: string;
  titleColor: string;
  borderColor: string;
  icon: typeof Sun;
}

const TIME_SLOTS: readonly TimeSlotConfig[] = [
  {
    id: "morning",
    title: "Morning",
    headerBg: "bg-[#FEF7E0]",
    iconBg: "bg-white",
    iconColor: "text-[#F9AB00]",
    titleColor: "text-[#B06000]",
    borderColor: "border-[#F9AB00]/35",
    icon: Sun,
  },
  {
    id: "afternoon",
    title: "Afternoon",
    headerBg: "bg-[#E6F4EA]",
    iconBg: "bg-white",
    iconColor: "text-[#1E8E3E]",
    titleColor: "text-[#137333]",
    borderColor: "border-[#1E8E3E]/30",
    icon: SunMedium,
  },
  {
    id: "night",
    title: "Night",
    headerBg: "bg-[#E8F0FE]",
    iconBg: "bg-white",
    iconColor: "text-[#1A73E8]",
    titleColor: "text-[#174EA6]",
    borderColor: "border-[#1A73E8]/30",
    icon: Moon,
  },
];

function PrescriptionContent() {
  const searchParams = useSearchParams();
  const isDemoQuery = searchParams.get("demo") === "rx";
  const { language, setLanguage, languageMeta, languages } = useLanguage();

  const [isSampleDemo, setIsSampleDemo] = useState(isDemoQuery);
  const [liveResponse, setLiveResponse] = useState<SwasthyaResponse | null>(
    null
  );
  const [qualityResult, setQualityResult] = useState<ImageQualityResult | null>(
    null
  );
  const [voiceQuestionBlob, setVoiceQuestionBlob] = useState<{
    blob: Blob;
    mimeType: string;
  } | null>(null);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const suppressEntryPromptRef = useRef(false);

  const uiLabels = getUiLabels(language);

  const response = useMemo(() => {
    if (isSampleDemo) {
      return getDemoPrescriptionResponse(language);
    }
    return liveResponse;
  }, [isSampleDemo, liveResponse, language]);

  useEffect(() => {
    if (
      isDemoQuery ||
      isSampleDemo ||
      qualityResult ||
      liveResponse ||
      isPreparingImage ||
      isProcessing
    ) {
      return;
    }

    const timer = setTimeout(() => {
      if (suppressEntryPromptRef.current) return;
      stopSpeaking();
      const prompt = getUiLabels(language).prescription.entryPrompt;
      void speakText(prompt, language, 0.92);
    }, 120);

    return () => {
      clearTimeout(timer);
    };
  }, [
    isDemoQuery,
    isSampleDemo,
    qualityResult,
    liveResponse,
    isPreparingImage,
    isProcessing,
    language,
  ]);

  useEffect(() => {
    if (!isProcessing) return;
    const timer = setInterval(() => {
      setProcessingStep((prev) => (prev < 2 ? prev + 1 : 2));
    }, 900);
    return () => clearInterval(timer);
  }, [isProcessing]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleLanguageSelect = (item: LanguageMetadata) => {
    suppressEntryPromptRef.current = false;
    setLanguage(item.code);
    setShowLanguagePicker(false);
    if (isSampleDemo || qualityResult || liveResponse) {
      void speakText(item.spokenLabel, item.code, 0.92);
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    suppressEntryPromptRef.current = true;
    stopSpeaking();
    setStatusNotice(null);
    setIsSampleDemo(false);
    setLiveResponse(null);
    setVoiceQuestionBlob(null);
    setShowVoiceRecorder(false);
    setIsPreparingImage(true);

    try {
      const checked = await checkAndCompressPrescriptionImage(file);
      setQualityResult(checked);

      if (!checked.isQualityOk) {
        const prompts = RX_VOICE_PROMPTS[language] || RX_VOICE_PROMPTS["kn-IN"];
        const spoken =
          checked.issue === "dark"
            ? prompts.retakeDark
            : prompts.retakeBlurry;
        void speakText(spoken, language, 0.9);
      }
    } catch {
      setStatusNotice({
        title: "Could Not Open Photo",
        detail:
          "Please select a clear JPEG or PNG photo of your prescription.",
      });
    } finally {
      setIsPreparingImage(false);
    }
  };

  const handleVoiceQualityIssue = useCallback(() => {
    const prompt =
      RX_VOICE_PROMPTS[language]?.micUnclear ||
      RX_VOICE_PROMPTS["en-IN"].micUnclear;
    void speakText(prompt, language, 0.9);
  }, [language]);

  const submitPrescription = useCallback(async () => {
    if (!qualityResult) return;
    stopSpeaking();
    setStatusNotice(null);
    setProcessingStep(0);
    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append("image", qualityResult.blob, "prescription.jpg");
      formData.append("languageCode", language);
      formData.append("brightness", String(qualityResult.brightness));
      formData.append("sharpness", String(qualityResult.sharpness));

      if (voiceQuestionBlob) {
        const ext = voiceQuestionBlob.mimeType.includes("mp4")
          ? "mp4"
          : "webm";
        formData.append(
          "audio",
          voiceQuestionBlob.blob,
          `rx-question.${ext}`
        );
      }

      const res = await fetch("/api/prescription", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as
        | SwasthyaResponse
        | { demoFallback?: boolean; reason?: string; error?: string };

      if ("demoFallback" in data && data.demoFallback) {
        setStatusNotice({
          title: "Demo Mode Active",
          detail:
            data.reason ||
            "GEMINI_API_KEY not configured — showing sample prescription demo.",
        });
        setIsSampleDemo(true);
        return;
      }

      if (!res.ok || "error" in data) {
        const errMessage =
          "error" in data && data.error
            ? data.error
            : "Could not read this photo. Please try again.";
        setStatusNotice({
          title: "Analysis Failed",
          detail: errMessage,
        });
        return;
      }

      setLiveResponse(data as SwasthyaResponse);
      setIsSampleDemo(false);
    } catch {
      setStatusNotice({
        title: "Connection Issue",
        detail:
          "Unable to reach the server right now. Check your network or load the Sample Prescription.",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [qualityResult, language, voiceQuestionBlob]);

  const handleReset = () => {
    stopSpeaking();
    suppressEntryPromptRef.current = false;
    setIsSampleDemo(false);
    setLiveResponse(null);
    setQualityResult(null);
    setVoiceQuestionBlob(null);
    setShowVoiceRecorder(false);
    setStatusNotice(null);
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (uploadInputRef.current) uploadInputRef.current.value = "";
  };

  const handleLoadSample = () => {
    suppressEntryPromptRef.current = true;
    stopSpeaking();
    setStatusNotice(null);
    setQualityResult(null);
    setVoiceQuestionBlob(null);
    setShowVoiceRecorder(false);
    setLiveResponse(null);
    setIsSampleDemo(true);
  };

  const scheduleBySlot = useMemo(() => {
    const meds = response?.medication_schedule || [];
    const getSlotMeds = (slot: "morning" | "afternoon" | "night") =>
      meds.filter((item) => hasDoseInSlot(item[slot]));

    return {
      morning: getSlotMeds("morning"),
      afternoon: getSlotMeds("afternoon"),
      night: getSlotMeds("night"),
      totalCount: meds.length,
    };
  }, [response]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-white sm:border-x sm:border-[#DADCE0] sm:shadow-xl">
      {/* Sticky Google Header with 4-Colour Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DADCE0] bg-white/95 backdrop-blur-sm">
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="flex-1 bg-[#4285F4]" />
          <div className="flex-1 bg-[#EA4335]" />
          <div className="flex-1 bg-[#FBBC05]" />
          <div className="flex-1 bg-[#34A853]" />
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-3.5">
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
                Read Prescription
              </h1>
              <p className="text-xs font-medium text-[#5F6368]">
                Medicine schedule &amp; lab reports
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

      {/* Hidden File Inputs for Camera & File Upload */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />

      <main className="flex flex-1 flex-col gap-4 px-4 pb-6">
        {statusNotice && (
          <div
            role="status"
            className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F9AB00] bg-[#FEF7E0] p-4 text-[#B06000] shadow-xs"
          >
            <AlertCircle
              className="mt-0.5 h-6 w-6 shrink-0"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-base font-extrabold">{statusNotice.title}</p>
              <p className="mt-0.5 text-base leading-snug text-[#202124]">
                {statusNotice.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Dismiss notice"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-[#FEEFC3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* STAGE 1: Processing */}
        {isProcessing || isPreparingImage ? (
          <section
            aria-live="polite"
            className="mt-4 flex flex-1 flex-col items-center justify-center gap-6 rounded-3xl border border-[#DADCE0] bg-[#F8F9FA] px-5 py-10 text-center"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8] shadow-xs">
              <Loader2 className="h-10 w-10 animate-spin" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#202124]">
                {isPreparingImage
                  ? "Checking photo clarity..."
                  : "Reading your prescription..."}
              </h2>
              <p className="mt-1 text-base font-medium text-[#5F6368]">
                Explaining timings simply in {languageMeta.englishName}
              </p>
            </div>

            {!isPreparingImage && (
              <ol className="flex w-full max-w-xs items-center justify-between gap-2">
                {PROCESSING_STEPS.map((label, index) => {
                  const done = index < processingStep;
                  const active = index === processingStep;
                  return (
                    <li
                      key={label}
                      className={`flex flex-1 flex-col items-center gap-1.5 rounded-2xl border px-2 py-2.5 text-xs font-bold ${
                        done
                          ? "border-[#1E8E3E]/30 bg-[#E6F4EA] text-[#137333]"
                          : active
                            ? "border-[#1A73E8] bg-white text-[#174EA6] shadow-xs"
                            : "border-[#DADCE0] bg-white/70 text-[#5F6368]"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ${
                          done
                            ? "bg-[#1E8E3E] text-white"
                            : active
                              ? "bg-[#1A73E8] text-white"
                              : "bg-[#DADCE0] text-[#5F6368]"
                        }`}
                      >
                        {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                      </span>
                      <span>{label}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        ) : response ? (
          /* STAGE 4: Results Stage */
          <div className="mt-4 flex flex-col gap-4">
            {response.emergency_alert && (
              <EmergencyBanner reason={response.emergency_reason} />
            )}

            {/* Unreadable / Non-Guessing Safety Card */}
            {response.is_unreadable ? (
              <section
                role="alert"
                className="flex flex-col items-center gap-4 rounded-2xl border-2 border-[#EA4335] bg-[#FCE8E6] p-5 text-center shadow-xs"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#D93025] shadow-xs">
                  <AlertTriangle className="h-9 w-9" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-[#C5221F]">
                    Photo Not Clear Enough
                  </h2>
                  <p className="mt-1.5 text-base font-medium leading-snug text-[#202124]">
                    This photo isn&apos;t clear enough to read safely. Please
                    retake in bright light or check directly with your
                    pharmacist.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#1A73E8] px-5 py-3 text-lg font-extrabold text-white shadow-sm hover:bg-[#174EA6]"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{uiLabels.prescription.retakePhoto}</span>
                </button>
              </section>
            ) : (
              <>
                {/* Source Prescription Preview */}
                {isSampleDemo ? (
                  <SampleRxCard />
                ) : (
                  qualityResult?.previewUrl && (
                    <div className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qualityResult.previewUrl}
                        alt="Uploaded prescription or lab report"
                        className="max-h-48 w-full rounded-xl object-contain bg-white"
                      />
                    </div>
                  )
                )}

                {response.user_question_transcript && (
                  <div className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] px-4 py-3">
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[#5F6368]">
                      Your Spoken Question
                    </p>
                    <p className="mt-1 text-base font-semibold text-[#202124]">
                      &ldquo;{response.user_question_transcript}&rdquo;
                    </p>
                  </div>
                )}

                {/* Audio Explanation Card ("For You") */}
                <section
                  aria-label="Audio Explanation For You"
                  className="flex flex-col gap-3.5 rounded-2xl border border-[#1E8E3E]/25 bg-[#E6F4EA]/60 p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#137333]">
                      For You ({languageMeta.nativeName})
                    </h2>
                    <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-[#137333] ring-1 ring-[#1E8E3E]/20">
                      {response.document_type === "lab_report"
                        ? "Lab Report"
                        : "Prescription"}
                    </span>
                  </div>

                  <p className="rounded-2xl border border-[#DADCE0] bg-white p-3.5 text-lg leading-relaxed font-medium text-[#202124] shadow-2xs">
                    {response.patient_spoken_reply}
                  </p>

                  <AudioPlayerBar
                    text={response.patient_spoken_reply}
                    languageCode={response.detected_language || language}
                    autoPlay
                    label="Listen to Plain Explanation"
                    replayLabel={uiLabels.shared.replay}
                    slowerLabel={uiLabels.shared.slower}
                  />
                </section>

                {/* Three Time-of-Day Schedule Cards */}
                {scheduleBySlot.totalCount > 0 && (
                  <section
                    aria-label="Daily medicine timings"
                    className="space-y-3"
                  >
                    <h2 className="text-lg font-extrabold text-[#202124]">
                      When to Take Your Medicines
                    </h2>

                    {TIME_SLOTS.map((slot) => {
                      const items = scheduleBySlot[slot.id];
                      const SlotIcon = slot.icon;
                      const slotTitle = uiLabels.prescription[slot.id];

                      if (items.length === 0) {
                        return (
                          <div
                            key={slot.id}
                            className={`flex items-center justify-between rounded-2xl border ${slot.borderColor} bg-white px-4 py-3`}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`flex h-10 w-10 items-center justify-center rounded-full ${slot.headerBg} ${slot.iconColor}`}
                              >
                                <SlotIcon
                                  className="h-5 w-5"
                                  aria-hidden="true"
                                />
                              </span>
                              <span className="text-lg font-extrabold text-[#202124]">
                                {slotTitle}
                              </span>
                            </div>
                            <span className="rounded-full bg-[#F8F9FA] px-3 py-1 text-sm font-bold text-[#5F6368] border border-[#DADCE0]">
                              {uiLabels.prescription.none}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={slot.id}
                          className={`overflow-hidden rounded-2xl border ${slot.borderColor} bg-white shadow-2xs`}
                        >
                          <div
                            className={`flex items-center justify-between ${slot.headerBg} px-4 py-3`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`flex h-9 w-9 items-center justify-center rounded-full ${slot.iconBg} ${slot.iconColor} shadow-2xs`}
                              >
                                <SlotIcon
                                  className="h-5 w-5"
                                  aria-hidden="true"
                                />
                              </span>
                              <h3
                                className={`text-lg font-extrabold ${slot.titleColor}`}
                              >
                                {slotTitle}
                              </h3>
                            </div>
                            <span
                              className={`rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-extrabold ${slot.titleColor}`}
                            >
                              {items.length}{" "}
                              {items.length === 1 ? "medicine" : "medicines"}
                            </span>
                          </div>

                          <div className="divide-y divide-[#DADCE0]/70">
                            {items.map((med: MedicationScheduleItem) => {
                              const shorthandBadge = formatShorthandBadge(
                                med.raw_shorthand
                              );
                              const lowConfidence = med.confidence === "low";

                              return (
                                <div
                                  key={`${slot.id}-${med.medicine_name}`}
                                  className="p-4"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <Pill
                                          className="h-5 w-5 shrink-0 text-[#1A73E8]"
                                          aria-hidden="true"
                                        />
                                        <p className="text-lg font-extrabold text-[#202124]">
                                          {med.medicine_name}
                                        </p>
                                      </div>
                                      {med.generic_or_note && (
                                        <p className="mt-0.5 text-sm font-medium text-[#5F6368]">
                                          {med.generic_or_note}
                                        </p>
                                      )}
                                    </div>

                                    <span className="shrink-0 rounded-xl bg-[#F8F9FA] px-3 py-1.5 text-base font-extrabold text-[#202124] border border-[#DADCE0]">
                                      {med[slot.id]}
                                    </span>
                                  </div>

                                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                                    <span className="rounded-full bg-[#E8F0FE] px-3 py-1 text-[#174EA6]">
                                      {localizeFoodRule(
                                        med.food_rule,
                                        uiLabels.prescription
                                      )}
                                    </span>

                                    <span className="rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-3 py-1 text-[#202124]">
                                      {med.duration}
                                    </span>

                                    {shorthandBadge && (
                                      <span className="rounded-full border border-[#DADCE0] bg-white px-3 py-1 font-mono text-[#5F6368]">
                                        {shorthandBadge}
                                      </span>
                                    )}

                                    {med.needs_pharmacist_check ? (
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                                          lowConfidence
                                            ? "bg-[#FCE8E6] text-[#C5221F]"
                                            : "bg-[#FEF7E0] text-[#B06000]"
                                        }`}
                                      >
                                        <AlertTriangle
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                        {uiLabels.prescription.confirmPharmacist}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EA] px-3 py-1 text-[#137333]">
                                        <CheckCircle2
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                        Verified in Rx DB
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </section>
                )}

                {/* Lab Report Findings Card (when lab_findings exist) */}
                {response.lab_findings && response.lab_findings.length > 0 && (
                  <section
                    aria-label="Lab Report Summary"
                    className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-white shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 bg-[#1A73E8] px-4 py-3 text-white">
                      <FlaskConical className="h-5 w-5" aria-hidden="true" />
                      <h2 className="text-lg font-extrabold">
                        Lab Report Summary
                      </h2>
                    </div>

                    <div className="divide-y divide-[#DADCE0]/70">
                      {response.lab_findings.map((finding, idx) => {
                        const pillClasses =
                          finding.status === "normal"
                            ? "bg-[#E6F4EA] text-[#137333]"
                            : finding.status === "critical"
                              ? "bg-[#FCE8E6] text-[#C5221F]"
                              : "bg-[#FEF7E0] text-[#B06000]";

                        return (
                          <div
                            key={`${finding.test_name}-${idx}`}
                            className="p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-lg font-extrabold text-[#202124]">
                                {finding.test_name}
                              </p>
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${pillClasses}`}
                              >
                                {finding.status}
                              </span>
                            </div>
                            <p className="mt-1 font-mono text-base font-bold text-[#174EA6]">
                              {finding.value}
                            </p>
                            <p className="mt-1 text-base text-[#5F6368]">
                              {finding.simple_note}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* Scan Another Prescription + TraceDrawer */}
            <button
              type="button"
              onClick={handleReset}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-5 py-3 text-lg font-bold text-[#202124] hover:bg-[#E8F0FE] hover:text-[#174EA6]"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              <span>{uiLabels.prescription.scanAnother}</span>
            </button>

            <TraceDrawer trace={response.trace} />
          </div>
        ) : qualityResult ? (
          /* STAGE 3: Preview + Quality Gate + Optional Voice Question */
          <div className="mt-4 flex flex-col gap-4">
            <div className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-2.5 shadow-2xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qualityResult.previewUrl}
                alt="Prescription preview"
                className="max-h-72 w-full rounded-xl bg-white object-contain"
              />
              <div className="mt-2 flex items-center justify-between px-1 text-xs font-semibold text-[#5F6368]">
                <span>Brightness: {qualityResult.brightness}/255</span>
                <span>Sharpness: {qualityResult.sharpness}</span>
              </div>
            </div>

            {!qualityResult.isQualityOk ? (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-2xl border border-[#F9AB00] bg-[#FEF7E0] p-4 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-6 w-6 shrink-0 text-[#B06000]"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="text-lg font-extrabold text-[#B06000]">
                      {qualityResult.issue === "dark"
                        ? "Photo Looks Too Dark"
                        : "Photo Looks Blurry"}
                    </h2>
                    <p className="mt-1 text-base text-[#202124]">
                      {qualityResult.issue === "dark"
                        ? "Please retake in brighter light so tablet names are easy to read, or confirm with your pharmacist."
                        : "Please hold the phone steady and retake so tablet dosages are sharp, or confirm with your pharmacist."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-full bg-[#1A73E8] px-5 py-3 text-lg font-extrabold text-white shadow-sm hover:bg-[#174EA6]"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{uiLabels.prescription.retakePhoto}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void submitPrescription()}
                  className="mx-auto py-1 text-sm font-semibold text-[#5F6368] underline underline-offset-4 hover:text-[#202124]"
                >
                  Analyze Anyway
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-full bg-[#E6F4EA] px-4 py-2 text-sm font-bold text-[#137333]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Photo looks clear and bright! Ready to read.</span>
              </div>
            )}

            {/* Optional Voice Question */}
            <div className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-base font-extrabold text-[#202124]">
                    Ask a Question (Optional)
                  </p>
                  <p className="text-xs font-medium text-[#5F6368]">
                    e.g. &ldquo;When should I take these tablets?&rdquo;
                  </p>
                </div>

                {!showVoiceRecorder && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setShowVoiceRecorder(true);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#1A73E8]/30 bg-[#E8F0FE] px-4 py-2 text-sm font-bold text-[#174EA6] hover:bg-[#D2E3FC]"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>{uiLabels.prescription.askByVoice}</span>
                  </button>
                )}
              </div>

              {voiceQuestionBlob && !showVoiceRecorder && (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-[#1E8E3E]/30 bg-[#E6F4EA] px-3 py-2 text-sm font-bold text-[#137333]">
                  <span>Voice question attached</span>
                  <button
                    type="button"
                    onClick={() => setVoiceQuestionBlob(null)}
                    className="rounded-full px-2 py-0.5 text-xs underline"
                  >
                    Remove
                  </button>
                </div>
              )}

              {showVoiceRecorder && (
                <div className="mt-3 rounded-2xl border border-[#DADCE0] bg-white p-3">
                  <div className="mb-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowVoiceRecorder(false)}
                      className="rounded-full px-3 py-1 text-xs font-bold text-[#5F6368] hover:bg-[#F8F9FA]"
                    >
                      Close
                    </button>
                  </div>
                  <VoiceRecorder
                    compact
                    idleLabel="Tap to Ask Question"
                    recordingLabel="Listening — Tap to Stop"
                    onQualityIssue={handleVoiceQualityIssue}
                    onRecordingComplete={(blob, mimeType) => {
                      setVoiceQuestionBlob({ blob, mimeType });
                      setShowVoiceRecorder(false);
                    }}
                  />
                </div>
              )}
            </div>

            {qualityResult.isQualityOk && (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => void submitPrescription()}
                  className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-full bg-[#1E8E3E] px-5 py-3 text-xl font-extrabold text-white shadow-md transition active:scale-[0.98] hover:bg-[#137333]"
                >
                  <span>{uiLabels.prescription.explainPrescription}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-full border border-[#DADCE0] bg-white px-4 py-2 text-base font-bold text-[#5F6368] hover:bg-[#F8F9FA]"
                >
                  Choose Another Photo
                </button>
              </div>
            )}
          </div>
        ) : (
          /* STAGE 2: Capture / Upload Stage */
          <section className="flex flex-1 flex-col justify-between gap-5 pt-6 pb-2">
            <div className="text-center">
              <h2 className="text-xl font-bold leading-snug text-[#202124]">
                Take a clear photo of your prescription or lab report
              </h2>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#E8F0FE] px-4 py-1.5 text-sm font-bold text-[#174EA6]">
                <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Explaining in {languageMeta.nativeName} (
                  {languageMeta.englishName})
                </span>
              </span>
            </div>

            {/* Viewfinder-Style Guide Frame */}
            <div className="relative flex flex-col items-center gap-5 rounded-2xl border-2 border-dashed border-[#1A73E8] bg-[#F8F9FA] p-6 text-center">
              {/* Viewfinder Corner Brackets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 left-3 h-5 w-5 rounded-tl-md border-t-3 border-l-3 border-[#1A73E8]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 right-3 h-5 w-5 rounded-tr-md border-t-3 border-r-3 border-[#1A73E8]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 rounded-bl-md border-b-3 border-l-3 border-[#1A73E8]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 rounded-br-md border-b-3 border-r-3 border-[#1A73E8]"
              />

              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8] ring-8 ring-white">
                <Camera className="h-10 w-10" aria-hidden="true" />
              </div>

              <p className="max-w-xs text-base font-medium text-[#5F6368]">
                Place the paper in good light so medicine names and numbers fit
                inside the frame.
              </p>

              <div className="flex w-full flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    suppressEntryPromptRef.current = true;
                    stopSpeaking();
                    cameraInputRef.current?.click();
                  }}
                  className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full bg-[#1A73E8] px-5 py-3 text-lg font-extrabold text-white shadow-sm transition active:scale-[0.98] hover:bg-[#174EA6]"
                >
                  <Camera className="h-6 w-6" aria-hidden="true" />
                  <span>{uiLabels.prescription.takePhoto}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    suppressEntryPromptRef.current = true;
                    stopSpeaking();
                    uploadInputRef.current?.click();
                  }}
                  className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full border border-[#DADCE0] bg-white px-5 py-3 text-lg font-bold text-[#202124] shadow-2xs transition active:scale-[0.98] hover:bg-[#E8F0FE]/50"
                >
                  <Upload className="h-5 w-5 text-[#5F6368]" aria-hidden="true" />
                  <span>{uiLabels.prescription.uploadPhoto}</span>
                </button>
              </div>
            </div>

            {/* Compact Bottom Sample Pill */}
            <div className="flex justify-center border-t border-[#DADCE0] pt-4">
              <button
                type="button"
                onClick={handleLoadSample}
                className="min-h-[44px] rounded-full bg-[#FEF7E0] px-5 py-2.5 text-sm font-bold text-[#B06000] transition active:scale-[0.98] hover:bg-[#FEEFC3]"
              >
                Load Sample Prescription
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function PrescriptionPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center bg-white p-6 text-lg font-bold text-[#1A73E8]">
          Loading Prescription Reader...
        </div>
      }
    >
      <PrescriptionContent />
    </Suspense>
  );
}
