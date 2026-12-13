export type SupportedLanguageCode =
  | "kn-IN"
  | "hi-IN"
  | "ta-IN"
  | "te-IN"
  | "ml-IN"
  | "mr-IN"
  | "bn-IN"
  | "en-IN";

export interface LanguageMetadata {
  code: SupportedLanguageCode;
  nativeName: string;
  englishName: string;
  greetingPhrase: string;
  spokenLabel: string;
  isPrimary: boolean;
}

export const SUPPORTED_LANGUAGES: readonly LanguageMetadata[] = [
  {
    code: "kn-IN",
    nativeName: "ಕನ್ನಡ",
    englishName: "Kannada",
    greetingPhrase: "ನಮಸ್ಕಾರ, ನಾನು ಸ್ವಾಸ್ಥ್ಯವಾಣಿ",
    spokenLabel: "ಕನ್ನಡ ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ",
    isPrimary: true,
  },
  {
    code: "hi-IN",
    nativeName: "हिन्दी",
    englishName: "Hindi",
    greetingPhrase: "नमस्ते, मैं स्वास्थ्यवाणी हूँ",
    spokenLabel: "हिन्दी चुनी गई है",
    isPrimary: true,
  },
  {
    code: "ta-IN",
    nativeName: "தமிழ்",
    englishName: "Tamil",
    greetingPhrase: "வணக்கம், நான் ஸ்வாஸ்த்யவாணி",
    spokenLabel: "தமிழ் தேர்ந்தெடுக்கப்பட்டது",
    isPrimary: true,
  },
  {
    code: "te-IN",
    nativeName: "తెలుగు",
    englishName: "Telugu",
    greetingPhrase: "నమస్కారం, నేను స్వాస్థ్యవాణి",
    spokenLabel: "తెలుగు ఎంచుకోబడింది",
    isPrimary: true,
  },
  {
    code: "ml-IN",
    nativeName: "മലയാളം",
    englishName: "Malayalam",
    greetingPhrase: "നമസ്കാരം, ഞാൻ സ്വാസ്ഥ്യവാണി",
    spokenLabel: "മലയാളം തിരഞ്ഞെടുത്തു",
    isPrimary: false,
  },
  {
    code: "mr-IN",
    nativeName: "मराठी",
    englishName: "Marathi",
    greetingPhrase: "नमस्कार, मी स्वास्थ्यवाणी",
    spokenLabel: "मराठी निवडली आहे",
    isPrimary: false,
  },
  {
    code: "bn-IN",
    nativeName: "বাংলা",
    englishName: "Bengali",
    greetingPhrase: "নমস্কার, আমি স্বাস্থ্যবাণী",
    spokenLabel: "বাংলা নির্বাচন করা হয়েছে",
    isPrimary: false,
  },
  {
    code: "en-IN",
    nativeName: "English",
    englishName: "Indian English",
    greetingPhrase: "Namaste, I am SwasthyaVaani",
    spokenLabel: "English selected",
    isPrimary: false,
  },
] as const;

export type SwasthyaMode =
  | "symptom_intake"
  | "document_explainer"
  | "live_chat";

export interface DoctorEnglishSummary {
  chief_complaint: string;
  duration: string;
  existing_meds_or_conditions: string;
  schedule_or_key_findings: string;
  red_flags_noted: string;
}

export interface MedicationScheduleItem {
  medicine_name: string;
  generic_or_note?: string;
  raw_shorthand?: string;
  morning: string;
  afternoon: string;
  night: string;
  food_rule: string;
  duration: string;
  confidence?: "high" | "medium" | "low";
  verified_in_db: boolean;
  needs_pharmacist_check: boolean;
}

export interface LabFindingItem {
  test_name: string;
  value: string;
  status: "normal" | "high" | "low" | "critical";
  simple_note: string;
}

export interface ImageQualityTrace {
  brightness: number;
  sharpness: number;
  isQualityOk: boolean;
  issue?: "dark" | "blurry" | null;
}

export interface SwasthyaTrace {
  stt_engine: string;
  llm_engine: string;
  safety_checks_passed: boolean;
  deterministic_red_flag: boolean;
  rx_verified_count: number;
  image_quality?: ImageQualityTrace;
  latency_ms: number;
}

export interface SwasthyaResponse {
  detected_language: string;
  transcript: string;
  mode: SwasthyaMode;
  emergency_alert: boolean;
  emergency_reason?: string;
  doctor_english_summary: DoctorEnglishSummary;
  medication_schedule?: MedicationScheduleItem[];
  lab_findings?: LabFindingItem[];
  is_unreadable?: boolean;
  document_type?: "prescription" | "lab_report";
  user_question_transcript?: string;
  patient_spoken_reply: string;
  edited_fields?: string[];
  trace: SwasthyaTrace;
}

export interface HealthApiResponse {
  geminiConfigured: boolean;
  sarvamConfigured: boolean;
}

export interface TtsApiResponse {
  engine: "sarvam-bulbul-v4-flash" | "sarvam-bulbul-v3" | "browser-fallback";
  audioBase64: string | null;
  mimeType?: "audio/mpeg";
  speaker?: string;
  errorReason?: string;
}
