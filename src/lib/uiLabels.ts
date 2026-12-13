export interface UiLanguageLabels {
  home: {
    symptomsTitle: string;
    symptomsEnglishSub: string;
    chatTitle: string;
    chatEnglishSub: string;
    rxTitle: string;
    rxEnglishSub: string;
  };
  shared: {
    replay: string;
    slower: string;
  };
  symptoms: {
    forYou: string;
    listenTitle: string;
    listenSub: string;
  };
  chat: {
    entryPrompt: string;
    tapToSpeak: string;
    listeningStop: string;
  };
  prescription: {
    entryPrompt: string;
    takePhoto: string;
    uploadPhoto: string;
    explainPrescription: string;
    retakePhoto: string;
    scanAnother: string;
    askByVoice: string;
    morning: string;
    afternoon: string;
    night: string;
    beforeFood: string;
    afterFood: string;
    confirmPharmacist: string;
    none: string;
  };
}

const UI_LABELS_MAP: Record<string, UiLanguageLabels> = {
  "kn-IN": {
    home: {
      symptomsTitle: "ಲಕ್ಷಣಗಳನ್ನು ಹೇಳಿ",
      symptomsEnglishSub: "Record Symptoms",
      chatTitle: "ವೈದ್ಯರೊಂದಿಗೆ ಮಾತನಾಡಿ",
      chatEnglishSub: "Live Doctor Chat",
      rxTitle: "ಔಷಧಿ ಚೀಟಿ ಓದಿ",
      rxEnglishSub: "Read Prescription",
    },
    shared: {
      replay: "ಮತ್ತೆ ಕೇಳಿ",
      slower: "ನಿಧಾನ (0.75×)",
    },
    symptoms: {
      forYou: "ನಿಮಗಾಗಿ (ಕನ್ನಡ)",
      listenTitle: "ನಿಮ್ಮ ವಿವರ ಕೇಳಿ",
      listenSub: "ಯಾವಾಗ ಬೇಕಾದರೂ ಮತ್ತೆ ಅಥವಾ ನಿಧಾನವಾಗಿ ಕೇಳಿ",
    },
    chat: {
      entryPrompt: "ವೈದ್ಯರೊಂದಿಗೆ ಮಾತನಾಡಲು ಕೆಳಗಿರುವ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.",
      tapToSpeak: "ಮಾತನಾಡಲು ಒತ್ತಿ",
      listeningStop: "ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ — ನಿಲ್ಲಿಸಲು ಒತ್ತಿ",
    },
    prescription: {
      entryPrompt: "ಔಷಧಿ ಚೀಟಿಯ ಫೋಟೋ ತೆಗೆಯಲು ನೀಲಿ ಬಟನ್ ಒತ್ತಿ.",
      takePhoto: "ಫೋಟೋ ತೆಗೀರಿ",
      uploadPhoto: "ಫೋಟೋ ಹಾಕಿ",
      explainPrescription: "ಚೀಟಿ ವಿವರಿಸಿ",
      retakePhoto: "ಮತ್ತೆ ಫೋಟೋ ತೆಗೀರಿ",
      scanAnother: "ಇನ್ನೊಂದು ಚೀಟಿ ನೋಡಿ",
      askByVoice: "ಮಾತನಾಡಿ ಕೇಳಿ",
      morning: "ಬೆಳಗ್ಗೆ",
      afternoon: "ಮಧ್ಯಾಹ್ನ",
      night: "ರಾತ್ರಿ",
      beforeFood: "ಊಟಕ್ಕೆ ಮೊದಲು",
      afterFood: "ಊಟದ ನಂತರ",
      confirmPharmacist: "ಮೆಡಿಕಲ್ ಶಾಪ್‌ನಲ್ಲಿ ಖಚಿತಪಡಿಸಿ",
      none: "ಇಲ್ಲ",
    },
  },
  "hi-IN": {
    home: {
      symptomsTitle: "अपनी तकलीफ़ बताएं",
      symptomsEnglishSub: "Record Symptoms",
      chatTitle: "डॉक्टर से बात करें",
      chatEnglishSub: "Live Doctor Chat",
      rxTitle: "दवाई की पर्ची समझें",
      rxEnglishSub: "Read Prescription",
    },
    shared: {
      replay: "फिर से सुनें",
      slower: "धीरे (0.75×)",
    },
    symptoms: {
      forYou: "आपके लिए (हिन्दी)",
      listenTitle: "अपनी बात फिर से सुनें",
      listenSub: "कभी भी फिर से या धीरे सुन सकते हैं",
    },
    chat: {
      entryPrompt: "डॉक्टर से बात करने के लिए नीचे वाला हरा बटन दबाइए।",
      tapToSpeak: "बोलने के लिए दबाएं",
      listeningStop: "सुन रही हूँ — रोकने के लिए दबाएं",
    },
    prescription: {
      entryPrompt: "पर्ची की फोटो लेने के लिए नीला बटन दबाइए।",
      takePhoto: "फ़ोटो लें",
      uploadPhoto: "फ़ोटो चुनें",
      explainPrescription: "पर्ची समझाएं",
      retakePhoto: "फिर से फ़ोटो लें",
      scanAnother: "दूसरी पर्ची देखें",
      askByVoice: "बोलकर पूछें",
      morning: "सुबह",
      afternoon: "दोपहर",
      night: "रात",
      beforeFood: "खाने से पहले",
      afterFood: "खाने के बाद",
      confirmPharmacist: "दवाई की दुकान पर पूछ लें",
      none: "नहीं",
    },
  },
  "ta-IN": {
    home: {
      symptomsTitle: "உடல்நலப் பிரச்சினையை சொல்லுங்கள்",
      symptomsEnglishSub: "Record Symptoms",
      chatTitle: "டாக்டருடன் பேசுங்கள்",
      chatEnglishSub: "Live Doctor Chat",
      rxTitle: "மருந்து சீட்டைப் படியுங்கள்",
      rxEnglishSub: "Read Prescription",
    },
    shared: {
      replay: "மீண்டும் கேள்",
      slower: "மெதுவாக (0.75×)",
    },
    symptoms: {
      forYou: "உங்களுக்காக (தமிழ்)",
      listenTitle: "உங்கள் விவரத்தைக் கேளுங்கள்",
      listenSub: "எப்போது வேண்டுமானாலும் மீண்டும் அல்லது மெதுவாகக் கேட்கலாம்",
    },
    chat: {
      entryPrompt: "டாக்டருடன் பேச கீழே உள்ள பச்சை பட்டனை அழுத்துங்கள்.",
      tapToSpeak: "பேச அழுத்தவும்",
      listeningStop: "கேட்கிறேன் — நிறுத்த அழுத்தவும்",
    },
    prescription: {
      entryPrompt: "மருந்து சீட்டை போட்டோ எடுக்க நீல பட்டனை அழுத்துங்கள்.",
      takePhoto: "போட்டோ எடுங்க",
      uploadPhoto: "போட்டோ தேர்வு செய்",
      explainPrescription: "சீட்டை விளக்கு",
      retakePhoto: "மீண்டும் போட்டோ எடுங்க",
      scanAnother: "வேறு சீட்டு பார்க்க",
      askByVoice: "பேசி கேளுங்கள்",
      morning: "காலை",
      afternoon: "மதியம்",
      night: "இரவு",
      beforeFood: "சாப்பாட்டுக்கு முன்",
      afterFood: "சாப்பிட்ட பிறகு",
      confirmPharmacist: "மருந்து கடையில் உறுதி செய்யவும்",
      none: "இல்லை",
    },
  },
  "te-IN": {
    home: {
      symptomsTitle: "మీ సమస్య చెప్పండి",
      symptomsEnglishSub: "Record Symptoms",
      chatTitle: "డాక్టర్‌తో మాట్లాడండి",
      chatEnglishSub: "Live Doctor Chat",
      rxTitle: "మందుల చీటీ చదవండి",
      rxEnglishSub: "Read Prescription",
    },
    shared: {
      replay: "మళ్ళీ వినండి",
      slower: "నెమ్మదిగా (0.75×)",
    },
    symptoms: {
      forYou: "మీ కోసం (తెలుగు)",
      listenTitle: "మీ వివరాలు వినండి",
      listenSub: "ఎప్పుడైనా మళ్ళీ లేదా నెమ్మదిగా వినవచ్చు",
    },
    chat: {
      entryPrompt: "డాక్టర్‌తో మాట్లాడటానికి కింద ఉన్న ఆకుపచ్చ బటన్ నొక్కండి.",
      tapToSpeak: "మాట్లాడటానికి నొక్కండి",
      listeningStop: "వింటున్నాను — ఆపడానికి నొక్కండి",
    },
    prescription: {
      entryPrompt: "మందుల చీటీ ఫోటో తీయడానికి నీలం బటన్ నొక్కండి.",
      takePhoto: "ఫోటో తీయండి",
      uploadPhoto: "ఫోటో అప్‌లోడ్ చేయండి",
      explainPrescription: "చీటీ వివరించండి",
      retakePhoto: "మళ్ళీ ఫోటో తీయండి",
      scanAnother: "మరో చీటీ చూడండి",
      askByVoice: "మాట్లాడి అడగండి",
      morning: "ఉదయం",
      afternoon: "మధ్యాహ్నం",
      night: "రాత్రి",
      beforeFood: "భోజనానికి ముందు",
      afterFood: "భోజనం తర్వాత",
      confirmPharmacist: "మెడికల్ షాప్‌లో నిర్ధారించండి",
      none: "లేదు",
    },
  },
  "mr-IN": {
    home: {
      symptomsTitle: "तुमचा त्रास सांगा",
      symptomsEnglishSub: "Record Symptoms",
      chatTitle: "डॉक्टरांशी बोला",
      chatEnglishSub: "Live Doctor Chat",
      rxTitle: "औषधाची चिठ्ठी समजून घ्या",
      rxEnglishSub: "Read Prescription",
    },
    shared: {
      replay: "पुन्हा ऐका",
      slower: "हळू (0.75×)",
    },
    symptoms: {
      forYou: "तुमच्यासाठी (मराठी)",
      listenTitle: "तुमची माहिती ऐका",
      listenSub: "कधीही पुन्हा किंवा हळू ऐकू शकता",
    },
    chat: {
      entryPrompt: "डॉक्टरांशी बोलण्यासाठी खालील हिरवे बटण दाबा.",
      tapToSpeak: "बोलण्यासाठी दाबा",
      listeningStop: "ऐकत आहे — थांबवण्यासाठी दाबा",
    },
    prescription: {
      entryPrompt: "चिठ्ठीचा फोटो काढण्यासाठी निळे बटण दाबा.",
      takePhoto: "फोटो काढा",
      uploadPhoto: "फोटो निवडा",
      explainPrescription: "चिठ्ठी समजावून सांगा",
      retakePhoto: "पुन्हा फोटो काढा",
      scanAnother: "दुसरी चिठ्ठी पहा",
      askByVoice: "बोलून विचारा",
      morning: "सकाळी",
      afternoon: "दुपारी",
      night: "रात्री",
      beforeFood: "जेवणाआधी",
      afterFood: "जेवणानंतर",
      confirmPharmacist: "मेडिकल दुकानात खात्री करा",
      none: "नाही",
    },
  },
  "en-IN": {
    home: {
      symptomsTitle: "Record Symptoms",
      symptomsEnglishSub: "Speak freely about how you are feeling",
      chatTitle: "Live Doctor Chat",
      chatEnglishSub: "Two-way voice translation with your doctor",
      rxTitle: "Read Prescription",
      rxEnglishSub: "Understand medicine timings from a prescription",
    },
    shared: {
      replay: "Replay",
      slower: "Slower (0.75×)",
    },
    symptoms: {
      forYou: "For You (English)",
      listenTitle: "Listen to Your Summary",
      listenSub: "Tap Replay or Slower anytime",
    },
    chat: {
      entryPrompt:
        "Press the green button at the bottom to speak to the doctor.",
      tapToSpeak: "Tap to Speak",
      listeningStop: "Listening — Tap to Stop",
    },
    prescription: {
      entryPrompt:
        "Press the blue button to take a photo of your prescription.",
      takePhoto: "Take Photo",
      uploadPhoto: "Upload Photo",
      explainPrescription: "Explain Prescription",
      retakePhoto: "Retake Photo",
      scanAnother: "Scan Another Prescription",
      askByVoice: "Ask by Voice",
      morning: "Morning",
      afternoon: "Afternoon",
      night: "Night",
      beforeFood: "Before Food",
      afterFood: "After Food",
      confirmPharmacist: "Confirm with Pharmacist",
      none: "None",
    },
  },
};

export function getUiLabels(languageCode: string): UiLanguageLabels {
  return UI_LABELS_MAP[languageCode] ?? UI_LABELS_MAP["en-IN"];
}

export function localizeFoodRule(
  rawRule: string,
  prescriptionLabels: UiLanguageLabels["prescription"]
): string {
  const clean = (rawRule || "").trim();
  if (!clean) return prescriptionLabels.beforeFood;
  if (
    /\b(before\s*(food|breakfast|meal|lunch|dinner)|empty\s*stomach|ac)\b/i.test(
      clean
    )
  ) {
    return prescriptionLabels.beforeFood;
  }
  if (/\b(after\s*(food|breakfast|meal|lunch|dinner)|pc)\b/i.test(clean)) {
    return prescriptionLabels.afterFood;
  }
  return clean;
}
