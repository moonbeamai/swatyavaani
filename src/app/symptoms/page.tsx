"use client";

import React, {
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
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Globe,
  Loader2,
  Mic,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import { AudioPlayerBar } from "@/components/AudioPlayerBar";
import { EmergencyBanner } from "@/components/EmergencyBanner";
import { useLanguage } from "@/components/LanguageContext";
import { TraceDrawer } from "@/components/TraceDrawer";
import {
  VoiceRecorder,
  type AudioQualityIssueReason,
} from "@/components/VoiceRecorder";
import {
  DEMO_EMERGENCY_RESPONSE,
  DEMO_SYMPTOM_RESPONSE,
} from "@/lib/demoData";
import { INDIAN_MEDICINES_DB } from "@/lib/medDictionary";
import { speakText, stopSpeaking } from "@/lib/ttsClient";
import { getUiLabels } from "@/lib/uiLabels";
import type {
  LanguageMetadata,
  SupportedLanguageCode,
  SwasthyaResponse,
} from "@/lib/types";

const GREEN_BUTTON_PROMPT: Record<SupportedLanguageCode, string> = {
  "kn-IN": "ಮಾತನಾಡಲು ದಯವಿಟ್ಟು ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.",
  "hi-IN": "बोलने के लिए कृपया हरा बटन दबाइए।",
  "ta-IN": "பேசுவதற்கு தயவுசெய்து பச்சை பட்டனை அழுத்துங்கள்.",
  "te-IN": "మాట్లాడటానికి దయచేసి ఆకుపచ్చ బటన్ నొక్కండి.",
  "mr-IN": "बोलण्यासाठी कृपया हिरवे बटण दाबा.",
  "ml-IN": "സംസാരിക്കാൻ ദയവായി പച്ച ബട്ടൺ അമർത്തുക.",
  "bn-IN": "কথা বলার জন্য অনুগ্রহ করে সবুজ বাটনটি চাপুন।",
  "en-IN": "Please press the green button to speak.",
};

const COLOUR_BUTTON_INSTRUCTION: Record<string, string> = {
  "hi-IN":
    "अगर यह सही है, तो हरा बटन दबाइए। अगर कुछ बदलना है, तो पीला बटन दबाइए।",
  "kn-IN":
    "ಇದು ಸರಿ ಇದ್ದರೆ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ. ಏನಾದರೂ ಬದಲಾಯಿಸಬೇಕಿದ್ದರೆ ಹಳದಿ ಬಟನ್ ಒತ್ತಿ.",
  "ta-IN":
    "இது சரியாக இருந்தால் பச்சை பட்டனை அழுத்துங்கள். ஏதாவது மாற்ற வேண்டுமானால் மஞ்சள் பட்டனை அழுத்துங்கள்.",
  "te-IN":
    "ఇది సరిగ్గా ఉంటే ఆకుపచ్చ బటన్ నొక్కండి. ఏమైనా మార్చాలంటే పసుపు బటన్ నొక్కండి.",
  "mr-IN":
    "हे बरोबर असेल तर हिरवे बटण दाबा. काही बदलायचे असेल तर पिवळे बटण दाबा.",
  "en-IN":
    "If this is right, press the green button. To change anything, press the yellow button.",
};

const CONFIRM_SPOKEN_MESSAGE: Record<SupportedLanguageCode, string> = {
  "hi-IN":
    "ठीक है, धन्यवाद। आपकी जानकारी तैयार है। अब आप यह फोन डॉक्टर को दिखा दीजिए।",
  "kn-IN":
    "ಸರಿ, ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ವಿವರ ಸಿದ್ಧವಾಗಿದೆ. ಈಗ ಈ ಫೋನ್ ಅನ್ನು ವೈದ್ಯರಿಗೆ ತೋರಿಸಿ.",
  "ta-IN":
    "சரி, நன்றி. உங்கள் விவரம் தயாராகிவிட்டது. இப்போது இதை டாக்டரிடம் காட்டுங்கள்.",
  "te-IN":
    "సరే, ధన్యవాదాలు. మీ వివరాలు సిద్ధంగా ఉన్నాయి. ఇప్పుడు దీన్ని డాక్టర్‌కు చూపించండి.",
  "mr-IN":
    "ठीक आहे, धन्यवाद. तुमची माहिती तयार आहे. आता हे डॉक्टरांना दाखवा.",
  "ml-IN":
    "ശരി, നന്ദി. നിങ്ങളുടെ വിവരങ്ങൾ തയ്യാറാണ്. ഇപ്പോൾ ഇത് ഡോക്ടറെ കാണിക്കൂ.",
  "bn-IN":
    "ঠিক আছে, ধন্যবাদ। আপনার তথ্য তৈরি হয়ে গেছে। এখন এটি ডাক্তারকে দেখান।",
  "en-IN":
    "Okay, thank you. Your details are updated and ready. Please show this screen to the doctor.",
};

interface SymptomUiLabels {
  replay: string;
  slower: string;
  confirm: string;
  change: string;
  recordAgain: string;
}

const UI_LABELS: Record<string, SymptomUiLabels> = {
  "hi-IN": {
    replay: "फिर से सुनें",
    slower: "धीरे (0.75×)",
    confirm: "हाँ, सही है",
    change: "बोलकर बदलें",
    recordAgain: "फिर से बोलें",
  },
  "kn-IN": {
    replay: "ಮತ್ತೆ ಕೇಳಿ",
    slower: "ನಿಧಾನ (0.75×)",
    confirm: "ಹೌದು, ಸರಿ ಇದೆ",
    change: "ಮಾತನಾಡಿ ಬದಲಿಸಿ",
    recordAgain: "ಮತ್ತೆ ಹೇಳಿ",
  },
  "ta-IN": {
    replay: "மீண்டும் கேள்",
    slower: "மெதுவாக (0.75×)",
    confirm: "ஆம், சரி",
    change: "பேசி மாற்று",
    recordAgain: "மீண்டும் பேசு",
  },
  "te-IN": {
    replay: "మళ్ళీ వినండి",
    slower: "నెమ్మదిగా (0.75×)",
    confirm: "అవును, సరైంది",
    change: "మాట్లాడి మార్చండి",
    recordAgain: "మళ్ళీ చెప్పండి",
  },
  "mr-IN": {
    replay: "पुन्हा ऐका",
    slower: "हळू (0.75×)",
    confirm: "हो, बरोबर आहे",
    change: "बोलून बदला",
    recordAgain: "पुन्हा बोला",
  },
  "en-IN": {
    replay: "Replay",
    slower: "Slower (0.75×)",
    confirm: "Yes, This is Right",
    change: "Speak to Change",
    recordAgain: "Record Again",
  },
};

interface SymptomVoicePrompts {
  retryUnclear: string;
  retryTooShort: string;
  tellMeChange: string;
}

const VOICE_PROMPTS: Record<SupportedLanguageCode, SymptomVoicePrompts> = {
  "kn-IN": {
    retryUnclear:
      "ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು phone ನಾ ಹತ್ರ ಹಿಡಿದು ಇನ್ನೊಮ್ಮೆ ಹೇಳಿ.",
    retryTooShort:
      "ತುಂಬಾ ಕಡಿಮೆ record ಆಗಿದೆ. ದಯವಿಟ್ಟು ನಿಧಾನವಾಗಿ ಪೂರ್ತಿಯಾಗಿ ಹೇಳಿ.",
    tellMeChange: "ಇದರಲ್ಲಿ ಏನು change ಮಾಡ್ಬೇಕು ಅಂತ ಈಗ ಹೇಳಿ.",
  },
  "hi-IN": {
    retryUnclear:
      "साफ़ सुनाई नहीं दिया। कृपया फोन पास रखकर फिर से बोलें।",
    retryTooShort:
      "बहुत छोटा रिकॉर्ड हुआ। कृपया थोड़ा रुककर अपनी बात पूरी बोलें।",
    tellMeChange: "बताएं कि इसमें क्या बदलना है।",
  },
  "ta-IN": {
    retryUnclear:
      "தெளிவாகக் கேட்கவில்லை. தயவுசெய்து போனை அருகில் வைத்து மீண்டும் சொல்லுங்கள்.",
    retryTooShort:
      "மிகக் குறைந்த நேரம் பதிவானது. தயவுசெய்து தெளிவாக மீண்டும் சொல்லுங்கள்.",
    tellMeChange: "எதை மாற்ற வேண்டும் என்று இப்போது சொல்லுங்கள்.",
  },
  "te-IN": {
    retryUnclear:
      "స్పష్టంగా వినిపించలేదు. దయచేసి ఫోన్ దగ్గరగా పట్టుకుని మళ్ళీ చెప్పండి.",
    retryTooShort:
      "చాలా తక్కువ సమయం రికార్డ్ అయింది. దయచేసి పూర్తిగా మళ్ళీ చెప్పండి.",
    tellMeChange: "ఏమి మార్చాలో ఇప్పుడు చెప్పండి.",
  },
  "ml-IN": {
    retryUnclear:
      "വ്യക്തമായി കേട്ടില്ല. ദയവായി ഫോൺ അടുത്തുപിടിച്ച് വീണ്ടും പറയുക.",
    retryTooShort:
      "വളരെ കുറഞ്ഞ സമയം മാത്രമേ റെക്കോർഡ് ആയുള്ളൂ. ദയവായി വീണ്ടും പറയുക.",
    tellMeChange: "എന്താണ് മാറ്റേണ്ടതെന്ന് ഇപ്പോൾ പറയുക.",
  },
  "mr-IN": {
    retryUnclear:
      "नीट ऐकू आले नाही. कृपया फोन जवळ धरून पुन्हा बोला.",
    retryTooShort:
      "खूपच थोडा वेळ रेकॉर्ड झाले. कृपया नीट पुन्हा सांगा.",
    tellMeChange: "काय बदलायचे आहे ते आता सांगा.",
  },
  "bn-IN": {
    retryUnclear:
      "পরিষ্কার শোনা যায়নি। অনুগ্রহ করে ফোন কাছে ধরে আবার বলুন।",
    retryTooShort:
      "খুব কম সময় রেকর্ড হয়েছে। অনুগ্রহ করে আবার স্পষ্টভাবে বলুন।",
    tellMeChange: "কী পরিবর্তন করতে হবে তা এখন বলুন।",
  },
  "en-IN": {
    retryUnclear:
      "I couldn't hear clearly. Please hold the phone closer and repeat.",
    retryTooShort:
      "That was too short. Please tap Speak and finish your sentence.",
    tellMeChange: "Tell me what you would like to change.",
  },
};

const QUALITY_BANNER_TEXT: Record<
  AudioQualityIssueReason,
  { title: string; detail: string }
> = {
  silence: {
    title: "No speech detected",
    detail:
      "I couldn't hear clearly. Please hold the phone closer and repeat.",
  },
  too_short: {
    title: "Recording was too short",
    detail:
      "Please speak for at least 1–2 seconds before tapping Stop.",
  },
  too_quiet: {
    title: "Voice sounded very quiet",
    detail:
      "I couldn't hear clearly. Please hold the phone closer to your mouth and speak a bit louder.",
  },
};

const PROCESSING_STEPS = ["Listening", "Translating", "Safety Check"] as const;

const MEDICINE_HIGHLIGHT_TERMS = Array.from(
  new Set(
    INDIAN_MEDICINES_DB.flatMap((entry) => [
      entry.brand_name,
      ...entry.aliases,
    ]).filter((term) => term.length >= 3)
  )
).sort((a, b) => b.length - a.length);

const CLINICAL_HIGHLIGHT_REGEX = new RegExp(
  `(\\b\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|ml|days?|weeks?|months?|hours?|hrs?|tablets?|tabs?|capsules?|caps?)\\b|\\b\\d+-\\d+-\\d+\\b|\\b\\d+\\b|\\b(?:${MEDICINE_HIGHLIGHT_TERMS.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  ).join("|")})\\b)`,
  "gi"
);

function renderClinicalHighlightedText(text: string): React.ReactNode {
  if (!text) return text;
  const parts = text.split(CLINICAL_HIGHLIGHT_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 1) {
      return (
        <strong
          key={idx}
          className="rounded bg-[#E8F0FE] px-1.5 py-0.5 font-extrabold text-[#174EA6]"
        >
          {part}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SymptomsContent() {
  const searchParams = useSearchParams();
  const demoParam = searchParams.get("demo");
  const { language, setLanguage, languageMeta, languages } = useLanguage();

  const [response, setResponse] = useState<SwasthyaResponse | null>(() =>
    demoParam === "symptom" ? DEMO_SYMPTOM_RESPONSE : null
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    title: string;
    detail: string;
  } | null>(null);
  const [updatedFields, setUpdatedFields] = useState<string[]>([]);

  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressEntryPromptRef = useRef(false);
  const hasResults = Boolean(response);

  useEffect(() => {
    if (demoParam === "symptom" || hasResults || isProcessing) return;

    const timer = setTimeout(() => {
      if (suppressEntryPromptRef.current) return;
      stopSpeaking();
      const prompt =
        GREEN_BUTTON_PROMPT[language] || GREEN_BUTTON_PROMPT["en-IN"];
      void speakText(prompt, language, 0.92);
    }, 120);

    return () => {
      clearTimeout(timer);
    };
  }, [demoParam, language, hasResults, isProcessing]);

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
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const flashUpdatedFields = useCallback((fields?: string[]) => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
    }
    if (!fields || fields.length === 0) {
      setUpdatedFields([]);
      return;
    }
    setUpdatedFields(fields);
    highlightTimerRef.current = setTimeout(() => {
      setUpdatedFields([]);
    }, 8000);
  }, []);

  const handleLanguageSelect = (item: LanguageMetadata) => {
    suppressEntryPromptRef.current = false;
    setLanguage(item.code);
    setShowLanguagePicker(false);
    if (response) {
      void speakText(item.spokenLabel, item.code, 0.92);
    }
  };

  const handleQualityIssue = useCallback(
    (reason: AudioQualityIssueReason) => {
      const banner = QUALITY_BANNER_TEXT[reason];
      setStatusBanner(banner);
      const prompts = VOICE_PROMPTS[language] || VOICE_PROMPTS["kn-IN"];
      const spoken =
        reason === "too_short" ? prompts.retryTooShort : prompts.retryUnclear;
      void speakText(spoken, language, 0.9);
    },
    [language]
  );

  const submitAudioToAnalyze = useCallback(
    async (audioBlob: Blob, mimeType: string, isVoiceEdit: boolean) => {
      setStatusBanner(null);
      setProcessingStep(0);
      setIsProcessing(true);

      try {
        const formData = new FormData();
        const ext = mimeType.includes("mp4") ? "mp4" : "webm";
        formData.append("audio", audioBlob, `symptom.${ext}`);
        formData.append("languageCode", language);
        formData.append("mode", "symptom_intake");
        if (isVoiceEdit && response) {
          formData.append(
            "previousSummary",
            JSON.stringify(response.doctor_english_summary)
          );
        }

        const res = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
        });

        const data = (await res.json()) as
          | SwasthyaResponse
          | { demoFallback?: boolean; reason?: string; error?: string };

        if ("demoFallback" in data && data.demoFallback) {
          setStatusBanner({
            title: "Demo Mode Active",
            detail:
              data.reason ||
              "GEMINI_API_KEY not configured — showing sample summary instead.",
          });
          setResponse(DEMO_SYMPTOM_RESPONSE);
          setIsEditMode(false);
          setIsConfirmed(false);
          return;
        }

        if (!res.ok || "error" in data) {
          const errMessage =
            "error" in data && data.error
              ? data.error
              : "Could not analyze recording. Please try again.";
          setStatusBanner({
            title: "Could Not Process Audio",
            detail: errMessage,
          });
          return;
        }

        const analyzed = data as SwasthyaResponse;
        setResponse(analyzed);
        setIsEditMode(false);
        setIsConfirmed(false);
        if (isVoiceEdit && analyzed.edited_fields?.length) {
          flashUpdatedFields(analyzed.edited_fields);
        } else {
          setUpdatedFields([]);
        }
      } catch {
        setStatusBanner({
          title: "Connection Issue",
          detail:
            "Unable to reach the server right now. Please check your internet or try the Sample Demo.",
        });
      } finally {
        setIsProcessing(false);
      }
    },
    [language, response, flashUpdatedFields]
  );

  const handleOpenVoiceEdit = () => {
    setIsConfirmed(false);
    setIsEditMode(true);
    setStatusBanner(null);
    const prompt =
      VOICE_PROMPTS[language]?.tellMeChange ||
      VOICE_PROMPTS["en-IN"].tellMeChange;
    void speakText(prompt, language, 0.9);
  };

  const handleRecordAgain = () => {
    stopSpeaking();
    suppressEntryPromptRef.current = false;
    setResponse(null);
    setIsEditMode(false);
    setIsConfirmed(false);
    setStatusBanner(null);
    setUpdatedFields([]);
  };

  const loadSample = (sample: SwasthyaResponse) => {
    stopSpeaking();
    setStatusBanner(null);
    setIsEditMode(false);
    setIsConfirmed(false);
    setUpdatedFields([]);
    setResponse(sample);
  };

  const doctorRows = useMemo(() => {
    if (!response) return [];
    const s = response.doctor_english_summary;
    return [
      {
        key: "chief_complaint",
        label: "Main Complaint",
        value: s.chief_complaint,
        spanFull: true,
      },
      {
        key: "duration",
        label: "Duration",
        value: s.duration,
        spanFull: false,
      },
      {
        key: "red_flags_noted",
        label: "Red Flags",
        value: s.red_flags_noted,
        spanFull: response.emergency_alert,
      },
      {
        key: "existing_meds_or_conditions",
        label: "Current Medicines",
        value: s.existing_meds_or_conditions,
        spanFull: true,
      },
    ];
  }, [response]);

  const uiLabels = UI_LABELS[language] || UI_LABELS["en-IN"];
  const sharedUi = getUiLabels(language);

  const playbackSpokenText = useMemo(() => {
    if (!response) return "";
    const baseReply = response.patient_spoken_reply.trim();
    if (isConfirmed || !baseReply) {
      return baseReply;
    }
    const targetLang = response.detected_language || language;
    const colourInstruction =
      COLOUR_BUTTON_INSTRUCTION[targetLang] ||
      COLOUR_BUTTON_INSTRUCTION[language] ||
      COLOUR_BUTTON_INSTRUCTION["en-IN"];
    return `${baseReply} ${colourInstruction}`;
  }, [response, isConfirmed, language]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-white sm:border-x sm:border-[#DADCE0] sm:shadow-xl">
      {/* Sticky Google White Top Bar */}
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
                Record Symptoms
              </h1>
              <p className="text-xs font-medium text-[#5F6368]">
                Speak in your own language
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

        {/* Tappable Language Switcher Dropdown */}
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

      <main className="flex flex-1 flex-col gap-4 px-4 pb-6">
        {/* Google Yellow Audio Quality / Status Banner */}
        {statusBanner && (
          <div
            role="status"
            className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F9AB00] bg-[#FEF7E0] p-4 text-[#B06000] shadow-xs"
          >
            <AlertCircle
              className="mt-0.5 h-6 w-6 shrink-0 text-[#B06000]"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-base font-extrabold">{statusBanner.title}</p>
              <p className="mt-0.5 text-base leading-snug text-[#202124]">
                {statusBanner.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss notice"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#B06000] hover:bg-[#FEEFC3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* STATE 1: Processing Spinner */}
        {isProcessing ? (
          <section
            aria-live="polite"
            className="mt-4 flex flex-1 flex-col items-center justify-center gap-6 rounded-3xl border border-[#DADCE0] bg-[#F8F9FA] px-5 py-10 text-center"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8] shadow-xs">
              <Loader2 className="h-10 w-10 animate-spin" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#202124]">
                Preparing your summary...
              </h2>
              <p className="mt-1 text-base font-medium text-[#5F6368]">
                Converting your voice safely into English &amp;{" "}
                {languageMeta.englishName}
              </p>
            </div>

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
          </section>
        ) : !response ? (
          /* STATE 2: Idle / Recording State */
          <section className="flex flex-1 flex-col items-center justify-between gap-6 pt-6 pb-2">
            <div className="flex flex-col items-center text-center">
              <h2 className="text-xl font-bold leading-snug text-[#202124]">
                Tell me what problem you are facing, for how many days, and any
                daily tablets.
              </h2>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#E8F0FE] px-4 py-1.5 text-sm font-bold text-[#174EA6]">
                <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Speaking in {languageMeta.nativeName} (
                  {languageMeta.englishName})
                </span>
              </span>
            </div>

            <VoiceRecorder
              onRecordingStart={() => {
                suppressEntryPromptRef.current = true;
                stopSpeaking();
                setStatusBanner(null);
              }}
              onQualityIssue={handleQualityIssue}
              onRecordingComplete={(blob, mime) =>
                void submitAudioToAnalyze(blob, mime, false)
              }
            />

            {/* Material Pill Quick-Demo Chips */}
            <div className="flex w-full items-center justify-center gap-3 border-t border-[#DADCE0] pt-4">
              <button
                type="button"
                onClick={() => loadSample(DEMO_SYMPTOM_RESPONSE)}
                className="min-h-[44px] rounded-full bg-[#E8F0FE] px-4 py-2.5 text-sm font-semibold text-[#174EA6] transition active:scale-[0.98] hover:bg-[#D2E3FC]"
              >
                Load Sample Demo
              </button>
              <button
                type="button"
                onClick={() => loadSample(DEMO_EMERGENCY_RESPONSE)}
                className="min-h-[44px] rounded-full bg-[#FCE8E6] px-4 py-2.5 text-sm font-semibold text-[#C5221F] transition active:scale-[0.98] hover:bg-[#FAD2CF]"
              >
                Test 108 Alert
              </button>
            </div>
          </section>
        ) : (
          /* STATE 3: Results State */
          <div className="mt-4 flex flex-col gap-4">
            {response.emergency_alert && (
              <EmergencyBanner reason={response.emergency_reason} />
            )}

            {isConfirmed && (
              <div
                role="status"
                className="flex items-center gap-3 rounded-2xl border border-[#1E8E3E] bg-[#E6F4EA] p-4 text-[#137333] shadow-xs"
              >
                <ShieldCheck
                  className="h-8 w-8 shrink-0 text-[#1E8E3E]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-lg font-extrabold text-[#137333]">
                    Ready to Show Doctor
                  </p>
                  <p className="text-sm font-semibold text-[#137333]/90">
                    You confirmed this summary. Hand the phone to your doctor.
                  </p>
                </div>
              </div>
            )}

            {/* Card 1 — For the Doctor (English) */}
            <section
              aria-label="For the Doctor English Summary"
              className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-white shadow-sm"
            >
              <div className="flex items-center justify-between bg-[#1A73E8] px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5" aria-hidden="true" />
                  <h2 className="text-lg font-extrabold">
                    For the Doctor (English)
                  </h2>
                </div>
                {isConfirmed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Confirmed
                  </span>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-2.5 p-3.5">
                {doctorRows.map((row) => {
                  const isUpdated = updatedFields.includes(row.key);
                  const isRedFlagRow =
                    row.key === "red_flags_noted" && response.emergency_alert;
                  return (
                    <div
                      key={row.key}
                      className={`rounded-xl border p-3 transition-colors duration-300 ${
                        row.spanFull ? "col-span-2" : "col-span-1"
                      } ${
                        isUpdated
                          ? "border-[#1E8E3E]/40 bg-[#E6F4EA]/50"
                          : isRedFlagRow
                            ? "border-[#EA4335]/40 bg-[#FCE8E6]"
                            : "border-[#DADCE0]/80 bg-[#F8F9FA]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <dt className="text-xs font-extrabold uppercase tracking-wide text-[#5F6368]">
                          {row.label}
                        </dt>
                        {isUpdated && (
                          <span className="rounded-full bg-[#E6F4EA] px-2.5 py-0.5 text-xs font-extrabold text-[#137333]">
                            Updated
                          </span>
                        )}
                      </div>
                      <dd
                        className={`mt-1 text-base leading-snug ${
                          isRedFlagRow
                            ? "font-bold text-[#C5221F]"
                            : "font-medium text-[#202124]"
                        }`}
                      >
                        {renderClinicalHighlightedText(row.value)}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              {response.transcript && (
                <div className="border-t border-[#DADCE0] bg-[#F8F9FA] px-4 py-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#5F6368]">
                    Patient Speech Transcript ({response.detected_language})
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#202124]">
                    &ldquo;{response.transcript}&rdquo;
                  </p>
                </div>
              )}
            </section>

            {/* Card 2 — For You (Soft Google Green Tint) */}
            <section
              aria-label="For You Patient Summary"
              className="flex flex-col gap-4 rounded-2xl border border-[#1E8E3E]/25 bg-[#E6F4EA]/60 p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#137333]">
                  {sharedUi.symptoms.forYou}
                </h2>
              </div>

              <p className="rounded-2xl border border-[#DADCE0] bg-white p-3.5 text-lg leading-relaxed font-medium text-[#202124] shadow-2xs">
                {response.patient_spoken_reply}
              </p>

              <AudioPlayerBar
                text={playbackSpokenText}
                languageCode={response.detected_language || language}
                autoPlay={!isConfirmed}
                label={sharedUi.symptoms.listenTitle}
                subLabel={sharedUi.symptoms.listenSub}
                replayLabel={uiLabels.replay}
                slowerLabel={uiLabels.slower}
              />

              {isEditMode ? (
                <div className="rounded-2xl border border-[#F9AB00] bg-white p-4 shadow-xs">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-base font-extrabold text-[#202124]">
                      Speak Your Change
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setIsEditMode(false);
                      }}
                      className="rounded-full px-3 py-1 text-sm font-bold text-[#5F6368] hover:bg-[#F8F9FA]"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="mb-3 text-sm font-medium text-[#5F6368]">
                    Example: &ldquo;Change 2 days to 4 days&rdquo; or &ldquo;Add
                    sugar tablet&rdquo;
                  </p>
                  <VoiceRecorder
                    compact
                    idleLabel="Tap to Speak Change"
                    recordingLabel="Listening for Change — Stop"
                    onRecordingStart={() => stopSpeaking()}
                    onQualityIssue={handleQualityIssue}
                    onRecordingComplete={(blob, mime) =>
                      void submitAudioToAnalyze(blob, mime, true)
                    }
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setIsConfirmed(true);
                      const confirmMsg =
                        CONFIRM_SPOKEN_MESSAGE[language] ||
                        CONFIRM_SPOKEN_MESSAGE["en-IN"];
                      void speakText(confirmMsg, language, 0.92);
                    }}
                    className={`flex min-h-[58px] items-center justify-center gap-2 rounded-full px-4 py-3 text-lg font-extrabold text-white shadow-sm transition active:scale-[0.98] ${
                      isConfirmed
                        ? "bg-[#137333]"
                        : "bg-[#1E8E3E] hover:bg-[#137333]"
                    }`}
                  >
                    <Check
                      className="h-6 w-6 shrink-0 stroke-[3]"
                      aria-hidden="true"
                    />
                    <span>{uiLabels.confirm}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenVoiceEdit}
                    className="flex min-h-[58px] items-center justify-center gap-2 rounded-full border-2 border-[#F9AB00] bg-[#FEF7E0] px-4 py-3 text-lg font-extrabold text-[#B06000] shadow-2xs transition active:scale-[0.98] hover:bg-[#FEEFC3]"
                  >
                    <Pencil
                      className="h-5 w-5 shrink-0 stroke-[2.5]"
                      aria-hidden="true"
                    />
                    <span>{uiLabels.change}</span>
                  </button>
                </div>
              )}
            </section>

            {/* Bottom Record Again + Trace Drawer */}
            <button
              type="button"
              onClick={handleRecordAgain}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-4 py-3 text-lg font-bold text-[#202124] hover:bg-[#E8F0FE] hover:text-[#174EA6]"
            >
              <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
              <Mic
                className="h-5 w-5 shrink-0 text-[#1E8E3E]"
                aria-hidden="true"
              />
              <span>{uiLabels.recordAgain}</span>
            </button>

            <TraceDrawer trace={response.trace} />
          </div>
        )}
      </main>
    </div>
  );
}

export default function SymptomsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center bg-white p-6 text-lg font-bold text-[#1A73E8]">
          Loading Record Symptoms...
        </div>
      }
    >
      <SymptomsContent />
    </Suspense>
  );
}
