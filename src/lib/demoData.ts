import { verifyMedicationName } from "./medDictionary";
import { SupportedLanguageCode, SwasthyaResponse } from "./types";

export const DEMO_SYMPTOM_RESPONSE: SwasthyaResponse = {
  detected_language: "kn-IN",
  transcript:
    "Eradu dina inda tumba fever ide, night alli cough jaasti aagutte, daily BP tablet togoltini",
  mode: "symptom_intake",
  emergency_alert: false,
  doctor_english_summary: {
    chief_complaint: "High fever and nocturnal worsening cough",
    duration: "2 days",
    existing_meds_or_conditions: "Hypertension (taking daily BP tablet)",
    schedule_or_key_findings:
      "Patient reports persistent fever for 2 days with cough worsening at night; currently compliant with daily antihypertensive medication.",
    red_flags_noted: "None reported (no chest pain, breathlessness, or fainting).",
  },
  patient_spoken_reply:
    "ನಿಮಗೆ ಎರಡು ದಿನದಿಂದ fever ಇದೆ, ರಾತ್ರಿ cough ಜಾಸ್ತಿ ಆಗುತ್ತೆ, ಮತ್ತೆ daily BP tablet ತಗೋತಿದ್ದೀರಾ. ದಯವಿಟ್ಟು ಬಿಸಿ ನೀರು ಕುಡಿದು rest ತಗೊಳ್ಳಿ, ಇವತ್ತೇ doctor ಗೆ ತೋರಿಸಿ. ಎದೆ ನೋವು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆ ಆದ್ರೆ ತಕ್ಷಣ 108 ಗೆ call ಮಾಡಿ. ಇದು ಸರಿನಾ, ಅಥವಾ ಏನಾದ್ರೂ change ಮಾಡ್ಬೇಕಾ?",
  trace: {
    stt_engine: "demo-sarvam-saaras-v4",
    llm_engine: "demo-gemini-flash",
    safety_checks_passed: true,
    deterministic_red_flag: false,
    rx_verified_count: 0,
    latency_ms: 420,
  },
};

export const DEMO_PRESCRIPTION_SPOKEN_REPLIES: Record<
  SupportedLanguageCode,
  string
> = {
  "kn-IN":
    "ನಿಮ್ಮ prescription ನಲ್ಲಿ ನಾಲ್ಕು tablets ಇವೆ. ಬೆಳಿಗ್ಗೆ breakfast ಗೆ ಮುಂಚೆ Pan-D ಮತ್ತೆ Telma 40 ತಗೊಳ್ಳಿ. Dolo 650 ನಾ ಊಟದ ನಂತರ ಬೆಳಿಗ್ಗೆ ಮತ್ತೆ ರಾತ್ರಿ 3 ದಿನ ತಗೊಳ್ಳಿ. Atorva 10 ನಾ ರಾತ್ರಿ ಮಲಗೋ ಮುಂಚೆ ತಗೊಳ್ಳಿ, ಸರಿನಾ?",
  "hi-IN":
    "आपकी prescription में चार tablets हैं। सुबह नाश्ते से पहले Pan-D और Telma 40 लें। Dolo 650 खाना खाने के बाद सुबह और रात 3 दिन तक लें। Atorva 10 रात को सोने से पहले लें।",
  "ta-IN":
    "உங்கள் prescription-ல் நான்கு tablets உள்ளன. காலை உணவுக்கு முன் Pan-D மற்றும் Telma 40 எடுத்துக் கொள்ளுங்கள். Dolo 650 உணவுக்குப் பிறகு காலை மற்றும் இரவு 3 நாட்கள் எடுத்துக் கொள்ளுங்கள். Atorva 10 இரவு தூங்கும் முன் எடுத்துக் கொள்ளுங்கள்.",
  "te-IN":
    "మీ prescription లో నాలుగు tablets ఉన్నాయి. ఉదయం అల్పాహారం ముందు Pan-D మరియు Telma 40 వేసుకోండి. Dolo 650 భోజనం తర్వాత ఉదయం మరియు రాత్రి 3 రోజులు వేసుకోండి. Atorva 10 రాత్రి పడుకునే ముందు వేసుకోండి.",
  "ml-IN":
    "നിങ്ങളുടെ prescription-ൽ നാല് tablets ഉണ്ട്. രാവിലെ ഭക്ഷണത്തിന് മുമ്പ് Pan-D, Telma 40 എന്നിവ കഴിക്കുക. Dolo 650 ഭക്ഷണത്തിന് ശേഷം രാവിലെയും രാത്രിയും 3 ദിവസം കഴിക്കുക. Atorva 10 രാത്രി ഉറങ്ങുന്നതിന് മുമ്പ് കഴിക്കുക.",
  "mr-IN":
    "तुमच्या prescription मध्ये चार tablets आहेत. सकाळी नाश्त्यापूर्वी Pan-D आणि Telma 40 घ्या. Dolo 650 जेवणानंतर सकाळी आणि रात्री 3 दिवस घ्या. Atorva 10 रात्री झोपण्यापूर्वी घ्या.",
  "bn-IN":
    "আপনার prescription-এ চারটি tablet আছে। সকালে নাস্তার আগে Pan-D এবং Telma 40 খান। Dolo 650 খাবারের পরে সকালে ও রাতে 3 দিন খান। Atorva 10 রাতে ঘুমানোর আগে খান।",
  "en-IN":
    "Your prescription has four tablets. Take Pan-D and Telma 40 in the morning before breakfast. Take Dolo 650 after food morning and night for 3 days. Take Atorva 10 once at night before sleeping.",
};

const sampleRxSchedule = [
  {
    medicine_name: "Telma 40",
    generic_or_note:
      verifyMedicationName("Telma 40").entry?.generic_name ||
      "Telmisartan 40 mg (BP)",
    raw_shorthand: "1-0-0 (Before Breakfast)",
    morning: "1 tablet",
    afternoon: "0",
    night: "0",
    food_rule: "Before breakfast",
    duration: "30 days",
    confidence: "high" as const,
    verified_in_db: verifyMedicationName("Telma 40").matched,
    needs_pharmacist_check: !verifyMedicationName("Telma 40").matched,
  },
  {
    medicine_name: "Pan-D",
    generic_or_note:
      verifyMedicationName("Pan-D").entry?.generic_name ||
      "Pantoprazole + Domperidone (Acidity)",
    raw_shorthand: "1-0-0 (AC)",
    morning: "1 capsule",
    afternoon: "0",
    night: "0",
    food_rule: "Before breakfast (empty stomach)",
    duration: "15 days",
    confidence: "high" as const,
    verified_in_db: verifyMedicationName("Pan-D").matched,
    needs_pharmacist_check: !verifyMedicationName("Pan-D").matched,
  },
  {
    medicine_name: "Dolo 650",
    generic_or_note:
      verifyMedicationName("Dolo 650").entry?.generic_name ||
      "Paracetamol 650 mg (Fever & Pain)",
    raw_shorthand: "1-0-1 (PC)",
    morning: "1 tablet",
    afternoon: "0",
    night: "1 tablet",
    food_rule: "After food",
    duration: "3 days",
    confidence: "high" as const,
    verified_in_db: verifyMedicationName("Dolo 650").matched,
    needs_pharmacist_check: !verifyMedicationName("Dolo 650").matched,
  },
  {
    medicine_name: "Atorva 10",
    generic_or_note:
      verifyMedicationName("Atorva 10").entry?.generic_name ||
      "Atorvastatin 10 mg (Cholesterol)",
    raw_shorthand: "0-0-1 (HS)",
    morning: "0",
    afternoon: "0",
    night: "1 tablet",
    food_rule: "At night (before sleep)",
    duration: "30 days",
    confidence: "high" as const,
    verified_in_db: verifyMedicationName("Atorva 10").matched,
    needs_pharmacist_check: !verifyMedicationName("Atorva 10").matched,
  },
];

export function getDemoPrescriptionResponse(
  languageCode: SupportedLanguageCode = "kn-IN"
): SwasthyaResponse {
  return {
    detected_language: languageCode,
    transcript:
      "Tab. Telma 40 mg 1-0-0 (Before Breakfast) x 30 days; Cap. Pan-D 1-0-0 (AC) x 15 days; Tab. Dolo 650 1-0-1 (PC) x 3 days; Tab. Atorva 10 mg 0-0-1 (HS) x 30 days.",
    mode: "document_explainer",
    document_type: "prescription",
    is_unreadable: false,
    emergency_alert: false,
    doctor_english_summary: {
      chief_complaint: "OPD prescription schedule explanation",
      duration: "3 days (Dolo 650), 15 days (Pan-D), 30 days (Telma 40 & Atorva 10)",
      existing_meds_or_conditions:
        "Hypertension (Telma 40), Dyslipidemia (Atorva 10), Gastric protection (Pan-D), Fever/pain (Dolo 650)",
      schedule_or_key_findings:
        "4 medications decoded: Telma 40 OD morning before breakfast, Pan-D OD before breakfast, Dolo 650 BD after food for 3 days, Atorva 10 HS at night.",
      red_flags_noted: "None noted on prescription.",
    },
    medication_schedule: sampleRxSchedule,
    lab_findings: [],
    patient_spoken_reply:
      DEMO_PRESCRIPTION_SPOKEN_REPLIES[languageCode] ||
      DEMO_PRESCRIPTION_SPOKEN_REPLIES["kn-IN"],
    trace: {
      stt_engine: "demo-rx-sample",
      llm_engine: "demo-gemini-3.5-flash-lite",
      safety_checks_passed: true,
      deterministic_red_flag: false,
      rx_verified_count: sampleRxSchedule.filter((m) => m.verified_in_db).length,
      image_quality: {
        brightness: 218,
        sharpness: 185,
        isQualityOk: true,
        issue: null,
      },
      latency_ms: 480,
    },
  };
}

export const DEMO_EMERGENCY_RESPONSE: SwasthyaResponse = {
  detected_language: "kn-IN",
  transcript:
    "Beligge inda tumba ede novu ide mattu usirata kashta aagtide",
  mode: "symptom_intake",
  emergency_alert: true,
  emergency_reason:
    "Possible cardiac/respiratory emergency: severe chest pain (ede novu) and breathing difficulty (usirata kashta) detected.",
  doctor_english_summary: {
    chief_complaint: "Acute chest pain with shortness of breath",
    duration: "Since morning",
    existing_meds_or_conditions: "Not yet specified — urgent triage needed",
    schedule_or_key_findings:
      "Deterministic red-flag trigger matched chest pain and dyspnea in Kannada.",
    red_flags_noted: "CRITICAL: Chest pain + breathing difficulty. Immediate 108 referral triggered.",
  },
  patient_spoken_reply:
    "ಹುಷಾರು! ನಿಮಗೆ ಎದೆ ನೋವು ಮತ್ತೆ ಉಸಿರಾಟದ ತೊಂದರೆ ಇದೆ. ದಯವಿಟ್ಟು ಈಗಲೇ 108 ambulance ಗೆ call ಮಾಡಿ, ಅಥವಾ ಹತ್ತಿರದ hospital ಗೆ ಹೋಗಿ. ಒಬ್ಬರೇ ನಡೆಯಬೇಡಿ, ಸುಮ್ಮನೆ ಕೂತ್ಕೊಳ್ಳಿ.",
  trace: {
    stt_engine: "demo-sarvam-saaras-v4",
    llm_engine: "deterministic-safety-bypass",
    safety_checks_passed: true,
    deterministic_red_flag: true,
    rx_verified_count: 0,
    latency_ms: 18,
  },
};
