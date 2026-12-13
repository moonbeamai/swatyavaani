export interface EmergencyDetectionResult {
  isEmergency: boolean;
  matchedCategory?: string;
  matchedTerm?: string;
  reason?: string;
}

interface RedFlagPattern {
  category: string;
  reason: string;
  patterns: RegExp[];
}

const RED_FLAG_RULES: RedFlagPattern[] = [
  {
    category: "Severe Chest Pain",
    reason:
      "Possible cardiac red flag: chest pain or tightness reported. Call 108 immediately.",
    patterns: [
      /\b(severe\s+)?chest\s*(pain|tightness|pressure|heaviness|discomfort)\b/i,
      /\bheart\s*(pain|attack)\b/i,
      /\bede\s*novu\b/i,
      /\bedeyalli\s*novu\b/i,
      /ಎದೆ\s*ನೋವು/,
      /ಎದೆಯಲ್ಲಿ\s*ನೋವು/,
      /\bseene\s*(mein|me)\s*dard\b/i,
      /\bchhati\s*(mein|me)\s*dard\b/i,
      /सीने\s*में\s*दर्द/,
      /छाती\s*में\s*दर्द/,
      /\bnenju\s*vali\b/i,
      /\bmaarbu\s*vali\b/i,
      /ನೆಂಜು/,
      /நெஞ்சு(\s*வலி)?/,
      /\bgunde\s*noppi\b/i,
      /\bchhati\s*noppi\b/i,
      /గుండె\s*నొప్పి/,
    ],
  },
  {
    category: "Breathing Difficulty",
    reason:
      "Possible respiratory emergency: breathing difficulty reported. Call 108 immediately.",
    patterns: [
      /\b(can'?t|cannot|unable\s+to|hard\s+to|difficulty|trouble)\s*breath(e|ing)\b/i,
      /\bshortness\s+of\s+breath\b/i,
      /\bbreathless(ness)?\b/i,
      /\bgasping\b/i,
      /\bsuffocat(ing|ion)\b/i,
      /\busirata\b/i,
      /\busiradalu\s*kashta\b/i,
      /ಉಸಿರಾಟ/,
      /\bsaans\s*(phoolna|phulna|nahi\s*aa|lene\s*mein\s*takleef|ruk)\b/i,
      /सांस/,
      /साँस/,
      /\bmoochu\s*(thinaral|vidamudiyala|kashtam|adaippu)\b/i,
      /மூச்சு/,
      /\boopiri(\s*(aadatam|aagadam|kashtam))?\b/i,
      /ఊపిరి/,
    ],
  },
  {
    category: "Fainting or Collapse",
    reason:
      "Possible neurological or circulatory emergency: fainting or collapse reported. Call 108 immediately.",
    patterns: [
      /\b(faint(ed|ing)?|collaps(ed|ing)|unconscious|passed\s+out|blackout)\b/i,
      /\btalesutti\s*bidd/i,
      /\bpragne\s*tapp/i,
      /ತಲೆಸುತ್ತಿ\s*ಬಿದ್ದ/,
      /ಪ್ರಜ್ಞೆ\s*ತಪ್ಪ/,
      /\bbehosh\b/i,
      /बेहोश/,
      /\bmayakkam\b/i,
      /மயக்கம்/,
      /\bkallu\s*tirigi(\s*padd)?\b/i,
      /\bpasaru\s*tapp/i,
      /కళ్ళు\s*తిరిగి/,
    ],
  },
  {
    category: "Stroke Warning Signs",
    reason:
      "Possible stroke red flag: slurred speech, facial droop, or sudden one-sided weakness. Call 108 immediately.",
    patterns: [
      /\bslurred\s*speech\b/i,
      /\bface\s*droop(ing)?\b/i,
      /\bmouth\s*twisted\b/i,
      /\bone[\s-]*side\s*(weak(ness)?|numb(ness)?|paraly[sz])/i,
      /\b(stroke|paralysis)\b/i,
      /\blakwa\b/i,
      /लकवा/,
      /\bmaatu\s*todal/i,
      /ಮಾತು\s*ತೊದಲ/,
      /\bvaay\s*koonal\b/i,
      /\bpakkavatham\b/i,
      /పక్షవాతం/,
    ],
  },
  {
    category: "Heavy Bleeding",
    reason:
      "Possible hemorrhage emergency: heavy or unusual bleeding reported. Call 108 immediately.",
    patterns: [
      /\b(heavy|severe|uncontrolled|continuous)\s*bleeding\b/i,
      /\bvomiting\s*blood\b/i,
      /\bcoughing\s*(up\s*)?blood\b/i,
      /\bblood\s+in\s+(stool|urine|vomit)\b/i,
      /\brakta(\s*(vaanti|barutte|srava|hogutte))?\b(?![\s-]*(test|check|report|sugar|pressure|group|daan))/i,
      /ರಕ್ತ(\s*(ವಾಂತಿ|ಸ್ರಾವ))?/,
      /\bkhoon(\s*(aa|nikal|ulti|bahta))?\b(?![\s-]*(test|check|report|jaanch|ki\s*kami))/i,
      /खून/,
      /\bratham(\s*(varudhu|kottudhu))?\b(?![\s-]*(test|check|report))/i,
      /ரத்தம்/,
      /\braktam(\s*(vastondi|kakkadam))?\b(?![\s-]*(test|check|report))/i,
      /రక్తం/,
    ],
  },
  {
    category: "High Fever with Confusion or Seizure",
    reason:
      "Possible severe infection or neurological emergency: high fever with confusion or seizure reported. Call 108 immediately.",
    patterns: [
      /\b(high\s*fever|jwara|bukhar|kaaichal|jwaram).*(confus(ed|ion)|deliri|hallucinat|unresponsive|seizure|fits)\b/i,
      /\b(confus(ed|ion)|deliri|hallucinat|unresponsive).*(high\s*fever|jwara|bukhar|kaaichal|jwaram)\b/i,
      /\b(seizure|convulsion|fits|mirgi|janni|valippu|moorcha)\b/i,
      /मिर्गी/,
      /ಜನ್ನಿ/,
      /வலிப்பு/,
      /మూర్ఛ/,
    ],
  },
];

export function detectDeterministicEmergency(
  text: string
): EmergencyDetectionResult {
  const input = (text || "").trim();
  if (!input) {
    return { isEmergency: false };
  }

  for (const rule of RED_FLAG_RULES) {
    for (const pattern of rule.patterns) {
      const match = input.match(pattern);
      if (match && match.index !== undefined) {
        const before = input.slice(Math.max(0, match.index - 24), match.index);
        const after = input.slice(
          match.index + match[0].length,
          match.index + match[0].length + 20
        );
        const negatedBefore =
          /\b(?:no|not|without|denies|denied|negative\s+for)\s+$/i.test(before);
        const negatedAfter =
          /^\s*(?:illa|illai|nahi|nahin|ledu|ಇಲ್ಲ|नहीं|இல்லை|లేదు)\b/i.test(
            after
          );

        if (negatedBefore || negatedAfter) {
          continue;
        }

        return {
          isEmergency: true,
          matchedCategory: rule.category,
          matchedTerm: match[0],
          reason: rule.reason,
        };
      }
    }
  }

  return { isEmergency: false };
}

/**
 * Regional colloquial Kanglish / Hinglish / Tanglish / Tenglish symptom glossary
 * injected into Gemini prompts for accurate clinical mapping.
 */
export const SLANG_CLINICAL_GLOSSARY = `
REGIONAL INDIAN COLLOQUIAL SYMPTOM GLOSSARY (Kanglish / Hinglish / Tanglish / Tenglish):
- "mai kai novu" / "badan dard" / "udambu vali" / "ollu noppi" -> generalized body ache / myalgia
- "hotte uri" / "seene mein jalan" / "nenju erichal" / "gunde manta" / "gas" / "gastric" -> epigastric burning / dyspepsia / acid reflux
- "tale suttu" / "chakkar" / "talai suthal" / "tala tiragadam" -> dizziness / vertigo
- "tale novu" / "sar dard" / "thalai vali" / "tala noppi" -> headache
- "usirata kashta" / "saans phoolna" / "dammu" / "moochu thinaral" / "oopiri aadatam ledu" -> dyspnea / shortness of breath (RED FLAG)
- "ede novu" / "seene mein dard" / "nenju vali" / "gunde noppi" -> chest pain (RED FLAG)
- "kaalu oota" / "pair mein sujan" / "kaal veekam" / "kaalu vaapu" -> pedal edema / leg swelling
- "jwara" / "bukhar" / "kaaichal" / "jwaram" -> fever
- "kemmu" / "khansi" / "irumal" / "daggu" -> cough
- "neeru bhedi" / "loose motion" / "dast" / "virechanam" -> diarrhea
- "waanti" / "ulti" / "vaandhi" -> vomiting
- "sugar" / "madhumeha" -> blood glucose / diabetes mellitus
- "BP" / "raktada ottada" -> blood pressure / hypertension
- "tablet togoltini" / "dawai leta hoon" / "maathirai saapiduven" / "mandulu vesukuntanu" -> taking daily medication
`.trim();

/**
 * Shared spoken naturalness instruction injected into all Gemini voice-reply prompts
 * so Sarvam Bulbul v4-flash delivers warm, natural local clinic nurse speech.
 */
export const SPOKEN_NATURALNESS_RULE = `
SPOKEN NATURALNESS RULE (CRITICAL FOR SARVAM BULBUL v4-FLASH TTS):
- Write patient_spoken_reply and regional chat translations the way a warm, caring local Indian clinic nurse speaks aloud today — NEVER formal, literary, robotic, or translated textbook phrasing.
- For Kannada (kn-IN): Use natural everyday spoken Bengaluru Kannada with polite respect (ನೀವು, ನಿಮಗೆ, ತೆಗೆದುಕೊಳ್ಳಿ, ಹೇಳಿ, ಆಗುತ್ತೆ, ಸರಿನಾ?), short calm sentences with natural commas for breathing pauses. Write all Kannada words in Kannada script and keep everyday medical words (BP, sugar, fever, tablet, medicine names) in English script (e.g., "ನಿಮಗೆ ಎರಡು ದಿನದಿಂದ fever ಇದೆ, ರಾತ್ರಿ cough ಜಾಸ್ತಿ ಆಗುತ್ತೆ, ಮತ್ತೆ daily BP tablet ತಗೋತಿದ್ದೀರಾ. ಇದು ಸರಿನಾ, ಅಥವಾ ಏನಾದ್ರೂ change ಮಾಡ್ಬೇಕಾ?").
- For Hindi, Tamil, Telugu, Marathi (and Malayalam/Bengali): Same rule — warm everyday spoken regional language in native script + English medical loanwords (BP, sugar, tablet, drug names), never stiff textbook translations.
- Never include markdown formatting (*, #, _, bullet dashes) inside spoken text.
`.trim();

export interface NonDiagnosisCheckResult {
  reply: string;
  passed: boolean;
  violations: string[];
}

interface ProhibitedPhraseRule {
  label: string;
  pattern: RegExp;
  replacement: string;
}

const PROHIBITED_OUTPUT_RULES: ProhibitedPhraseRule[] = [
  {
    label: "diagnostic_claim",
    pattern:
      /\b(you\s+(definitely\s+|probably\s+)?have|you\s+are\s+suffering\s+from|diagnosed\s+with|this\s+is\s+clearly)\s+[a-z][a-z\s-]{2,30}/gi,
    replacement:
      "a doctor can check these symptoms properly in person",
  },
  {
    label: "prescribe_new_drug",
    pattern:
      /\b(you\s+should\s+take|start\s+taking|take\s+a\s+new|buy\s+and\s+take)\s+[a-z0-9-]{3,25}(\s+\d+\s*mg)?/gi,
    replacement:
      "please check with your doctor or pharmacist before taking any new medicine",
  },
  {
    label: "stop_medication",
    pattern:
      /\b(stop\s+(taking\s+)?your\s+(tablet|tablets|medicine|medicines|pill|pills|dose)|discontinue\s+your\s+[a-z\s]{3,25})/gi,
    replacement:
      "do not change or stop your regular medicines without asking your doctor",
  },
  {
    label: "change_dose",
    pattern:
      /\b(increase\s+(your\s+)?dose|double\s+(your\s+)?dose|reduce\s+(your\s+)?dose|take\s+two\s+instead)/gi,
    replacement:
      "please confirm any dose change directly with your doctor",
  },
];

/**
 * Deterministic post-LLM guard ensuring the spoken reply never diagnoses a condition
 * or instructs the patient to start/stop/change medication doses.
 */
export function enforceNonDiagnosis(reply: string): NonDiagnosisCheckResult {
  let sanitized = (reply || "").trim();
  const violations: string[] = [];

  for (const rule of PROHIBITED_OUTPUT_RULES) {
    if (rule.pattern.test(sanitized)) {
      violations.push(rule.label);
      // Reset lastIndex before replace because of global flag
      rule.pattern.lastIndex = 0;
      sanitized = sanitized.replace(rule.pattern, rule.replacement);
    }
    rule.pattern.lastIndex = 0;
  }

  return {
    reply: sanitized,
    passed: violations.length === 0,
    violations,
  };
}

const STRENGTH_BEFORE_TABLET_REGEX =
  /(?<![A-Za-z\d.])([1-9]\d+(?:\.\d+)?|[5-9](?:\.\d+)?)(?!\s*(?:mg|ml|mcg|gm|g|iu)\b)\s*[,;:\-–—]?\s*(ಮಾತ್ರೆ(?:ಯನ್ನು|ಗಳು|ಗಳನ್ನು|ಗೆ|ಯ)?|ಕ್ಯಾಪ್ಸೂಲ್|गोली|गोलियां|गोलियाँ|गोळी|गोळ्या|कैप्सूल|மாத்திரை(?:கள்|யை|களையும்|யும்)?|మాత్ర(?:లు|ను|లను)?|ഗുളിക(?:കൾ)?|বড়ি|ট্যাবলেট|tablets?|capsules?)(?=$|[\s.,;!?])/gi;

/**
 * Deterministic safety guard preventing medicine strength numbers (>= 5, e.g. 40, 200, 500, 650)
 * from appearing right before tablet/capsule words without "mg", which would otherwise sound
 * like "40 tablets" or "200 tablets" when read aloud by TTS.
 */
export function enforceStrengthUnitSafety(text: string): string {
  const input = (text || "").trim();
  if (!input) return input;

  return input.replace(
    STRENGTH_BEFORE_TABLET_REGEX,
    (_match, strength: string, tabletWord: string) =>
      `${strength} mg, ${tabletWord}`
  );
}
