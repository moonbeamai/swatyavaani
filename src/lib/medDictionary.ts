/**
 * Exactly 45 common Indian medical/drug keyterms for Sarvam Saaras v4 keyterm prompting.
 * Sarvam STT supports up to 50 keyterms.
 */
export const MEDICAL_KEYTERMS: string[] = [
  "Dolo 650",
  "Paracetamol",
  "Atorvastatin",
  "Atorva",
  "Telma",
  "Telmisartan",
  "Amlong",
  "Amlodipine",
  "Glycomet",
  "Metformin",
  "Pan-D",
  "Pantoprazole",
  "Azee",
  "Augmentin",
  "Ecosprin",
  "Clopilet",
  "Thyronorm",
  "Shelcal",
  "BP",
  "sugar",
  "HbA1c",
  "tablet",
  "capsule",
  "syrup",
  "chest pain",
  "breathing",
  "fever",
  "cough",
  "acidity",
  "gastric",
  "dizziness",
  "OD",
  "BD",
  "TDS",
  "HS",
  "SOS",
  "before food",
  "after food",
  "breakfast",
  "dinner",
  "morning",
  "afternoon",
  "night",
  "diabetes",
  "hypertension",
];

export interface RxShorthandInfo {
  code: string;
  plainEnglish: string;
  morning: string;
  afternoon: string;
  night: string;
  foodHint?: string;
}

export const RX_SHORTHAND_MAP: Record<string, RxShorthandInfo> = {
  OD: {
    code: "OD",
    plainEnglish: "Once a day",
    morning: "1",
    afternoon: "0",
    night: "0",
  },
  BD: {
    code: "BD",
    plainEnglish: "Twice a day (morning and night)",
    morning: "1",
    afternoon: "0",
    night: "1",
  },
  TDS: {
    code: "TDS",
    plainEnglish: "Three times a day (morning, afternoon, and night)",
    morning: "1",
    afternoon: "1",
    night: "1",
  },
  QID: {
    code: "QID",
    plainEnglish: "Four times a day (every 6 hours)",
    morning: "1",
    afternoon: "2",
    night: "1",
  },
  HS: {
    code: "HS",
    plainEnglish: "Once at bedtime (night)",
    morning: "0",
    afternoon: "0",
    night: "1",
  },
  SOS: {
    code: "SOS",
    plainEnglish: "Only when needed (e.g., for fever or pain)",
    morning: "If needed",
    afternoon: "If needed",
    night: "If needed",
  },
  AC: {
    code: "AC",
    plainEnglish: "Before food (empty stomach)",
    morning: "-",
    afternoon: "-",
    night: "-",
    foodHint: "Before food",
  },
  PC: {
    code: "PC",
    plainEnglish: "After food",
    morning: "-",
    afternoon: "-",
    night: "-",
    foodHint: "After food",
  },
  STAT: {
    code: "STAT",
    plainEnglish: "Take immediately (single urgent dose)",
    morning: "Now",
    afternoon: "0",
    night: "0",
  },
  "1-0-1": {
    code: "1-0-1",
    plainEnglish: "One in the morning, none in afternoon, one at night",
    morning: "1",
    afternoon: "0",
    night: "1",
  },
  "1-1-1": {
    code: "1-1-1",
    plainEnglish: "One in the morning, one in afternoon, one at night",
    morning: "1",
    afternoon: "1",
    night: "1",
  },
  "1-0-0": {
    code: "1-0-0",
    plainEnglish: "One in the morning only",
    morning: "1",
    afternoon: "0",
    night: "0",
  },
  "0-0-1": {
    code: "0-0-1",
    plainEnglish: "One at night only",
    morning: "0",
    afternoon: "0",
    night: "1",
  },
  "0-1-0": {
    code: "0-1-0",
    plainEnglish: "One in the afternoon only",
    morning: "0",
    afternoon: "1",
    night: "0",
  },
};

export interface IndianMedicineEntry {
  brand_name: string;
  generic_name: string;
  aliases: string[];
  category: string;
  typical_food_rule: string;
  caution_note: string;
}

export const INDIAN_MEDICINES_DB: IndianMedicineEntry[] = [
  {
    brand_name: "Dolo 650",
    generic_name: "Paracetamol 650 mg",
    aliases: ["dolo", "dolo 650", "paracetamol"],
    category: "Fever & Pain Relief",
    typical_food_rule: "After food (or anytime if fever is high)",
    caution_note: "Do not exceed 4 tablets in 24 hours; avoid doubling with other paracetamol brands.",
  },
  {
    brand_name: "Crocin",
    generic_name: "Paracetamol 500/650 mg",
    aliases: ["crocin", "crocin advance", "crocin 650"],
    category: "Fever & Pain Relief",
    typical_food_rule: "After food",
    caution_note: "Avoid combining with other paracetamol-containing medicines.",
  },
  {
    brand_name: "Calpol",
    generic_name: "Paracetamol",
    aliases: ["calpol", "calpol 500", "calpol 650"],
    category: "Fever & Pain Relief",
    typical_food_rule: "After food",
    caution_note: "Keep at least 4–6 hours gap between doses.",
  },
  {
    brand_name: "Combiflam",
    generic_name: "Ibuprofen 400 mg + Paracetamol 325 mg",
    aliases: ["combiflam", "ibuprofen"],
    category: "Pain & Inflammation",
    typical_food_rule: "Strictly after food",
    caution_note: "Can cause stomach irritation; avoid in kidney disease or ulcer history without doctor advice.",
  },
  {
    brand_name: "Zerodol-P",
    generic_name: "Aceclofenac 100 mg + Paracetamol 325 mg",
    aliases: ["zerodol", "zerodol p", "zerodol sp", "aceclofenac"],
    category: "Pain & Inflammation",
    typical_food_rule: "Strictly after food",
    caution_note: "Avoid long-term daily self-use; may affect stomach or kidneys.",
  },
  {
    brand_name: "Telma",
    generic_name: "Telmisartan 20/40/80 mg",
    aliases: ["telma", "telma 40", "telma 20", "telma h", "telmisartan"],
    category: "Blood Pressure (BP)",
    typical_food_rule: "Same time daily (with or without food)",
    caution_note: "Do not skip doses suddenly; monitor BP regularly and rise slowly to avoid dizziness.",
  },
  {
    brand_name: "Losar",
    generic_name: "Losartan 25/50 mg",
    aliases: ["losar", "losar 50", "losar h", "losartan"],
    category: "Blood Pressure (BP)",
    typical_food_rule: "Same time daily (after or before food)",
    caution_note: "Avoid potassium supplements unless prescribed by your doctor.",
  },
  {
    brand_name: "Amlong",
    generic_name: "Amlodipine 2.5/5/10 mg",
    aliases: ["amlong", "amlong 5", "stamlo", "amlodipine"],
    category: "Blood Pressure (BP)",
    typical_food_rule: "Same time daily (after or before food)",
    caution_note: "Mild ankle swelling can occur; report persistent swelling to your doctor.",
  },
  {
    brand_name: "Metolar",
    generic_name: "Metoprolol 25/50 mg",
    aliases: ["metolar", "metolar xr", "betaloc", "metoprolol"],
    category: "Blood Pressure & Heart Rate",
    typical_food_rule: "After food",
    caution_note: "Never stop abruptly without consulting your doctor.",
  },
  {
    brand_name: "Concor",
    generic_name: "Bisoprolol 2.5/5 mg",
    aliases: ["concor", "concor 5", "bisoprolol"],
    category: "Blood Pressure & Heart Care",
    typical_food_rule: "Morning, with or after breakfast",
    caution_note: "Check pulse/BP if feeling unusually dizzy or tired.",
  },
  {
    brand_name: "Glycomet",
    generic_name: "Metformin 500/850/1000 mg",
    aliases: ["glycomet", "glycomet gp", "glycomet sr", "metformin"],
    category: "Diabetes (Sugar)",
    typical_food_rule: "With or immediately after meals",
    caution_note: "Taking after food reduces stomach upset; stay well hydrated.",
  },
  {
    brand_name: "Glimepiride",
    generic_name: "Glimepiride 1/2 mg (e.g. Amaryl, Glimestar)",
    aliases: ["glimepiride", "amaryl", "glimestar", "glimisave"],
    category: "Diabetes (Sugar)",
    typical_food_rule: "Just before or with first main meal (breakfast)",
    caution_note: "Do not skip meals after taking this tablet as blood sugar may drop too low.",
  },
  {
    brand_name: "Janumet",
    generic_name: "Sitagliptin + Metformin",
    aliases: ["janumet", "sitagliptin", "galvus met"],
    category: "Diabetes (Sugar)",
    typical_food_rule: "With or after meals",
    caution_note: "Monitor fasting and post-meal sugar as advised.",
  },
  {
    brand_name: "Atorva",
    generic_name: "Atorvastatin 10/20/40 mg",
    aliases: ["atorva", "atorva 10", "atorva 20", "atorvastatin", "tonact"],
    category: "Cholesterol & Heart Protection",
    typical_food_rule: "Usually at night (with or without food)",
    caution_note: "Report unexplained muscle pain or weakness to your doctor.",
  },
  {
    brand_name: "Rosuvas",
    generic_name: "Rosuvastatin 5/10/20 mg",
    aliases: ["rosuvas", "rosuvas 10", "rosuvastatin", "rozavel"],
    category: "Cholesterol & Heart Protection",
    typical_food_rule: "Usually at night (with or without food)",
    caution_note: "Report persistent muscle ache to your doctor.",
  },
  {
    brand_name: "Pan-D",
    generic_name: "Pantoprazole 40 mg + Domperidone 30 mg",
    aliases: ["pan d", "pan-d", "pand", "pan 40", "pantoprazole", "pantocid"],
    category: "Acidity & Gastric Relief",
    typical_food_rule: "Empty stomach, 30–45 minutes before breakfast",
    caution_note: "Swallow capsule whole; do not crush or chew.",
  },
  {
    brand_name: "Omez",
    generic_name: "Omeprazole 20 mg",
    aliases: ["omez", "omez d", "omeprazole"],
    category: "Acidity & Gastric Relief",
    typical_food_rule: "Empty stomach before breakfast",
    caution_note: "Take before food for best acid control.",
  },
  {
    brand_name: "Rantac",
    generic_name: "Ranitidine / Famotidine (Acidity tablet)",
    aliases: ["rantac", "rantac 150", "aciloc", "famotidine"],
    category: "Acidity & Gastric Relief",
    typical_food_rule: "Before meals or at bedtime",
    caution_note: "Confirm exact salt on strip with pharmacist if older brand stock.",
  },
  {
    brand_name: "Ecosprin",
    generic_name: "Aspirin 75/150 mg",
    aliases: ["ecosprin", "ecosprin 75", "ecosprin av", "aspirin"],
    category: "Blood Thinner / Heart Care",
    typical_food_rule: "After food",
    caution_note: "Watch for unusual bruising, black stools, or bleeding; do not stop without doctor guidance.",
  },
  {
    brand_name: "Clopilet",
    generic_name: "Clopidogrel 75 mg",
    aliases: ["clopilet", "clopilet 75", "clopidogrel", "plavix"],
    category: "Blood Thinner / Heart Care",
    typical_food_rule: "After food, same time daily",
    caution_note: "Inform any dentist or surgeon before procedures; report unusual bleeding.",
  },
  {
    brand_name: "Thyronorm",
    generic_name: "Levothyroxine (Thyroid hormone)",
    aliases: ["thyronorm", "eltroxin", "thyrox", "levothyroxine"],
    category: "Thyroid Care",
    typical_food_rule: "Strictly empty stomach early morning; wait 30–60 mins before tea/breakfast",
    caution_note: "Keep a 4-hour gap from calcium or iron tablets.",
  },
  {
    brand_name: "Augmentin",
    generic_name: "Amoxicillin + Clavulanic Acid",
    aliases: ["augmentin", "augmentin 625", "moxikind cv", "clavam"],
    category: "Antibiotic (Infection)",
    typical_food_rule: "At the start of a meal / after food",
    caution_note: "Complete the full prescribed course even if you feel better; inform doctor of penicillin allergy.",
  },
  {
    brand_name: "Azee",
    generic_name: "Azithromycin 250/500 mg",
    aliases: ["azee", "azee 500", "azithral", "azithromycin"],
    category: "Antibiotic (Infection)",
    typical_food_rule: "1 hour before or 2 hours after food (or after light meal if stomach upsets)",
    caution_note: "Complete the full course prescribed by your doctor.",
  },
  {
    brand_name: "Montair LC",
    generic_name: "Montelukast 10 mg + Levocetirizine 5 mg",
    aliases: ["montair lc", "montair", "montek lc", "montelukast"],
    category: "Allergy & Breathing Relief",
    typical_food_rule: "Once daily at night (with or without food)",
    caution_note: "May cause mild drowsiness; avoid driving if sleepy.",
  },
  {
    brand_name: "Allegra",
    generic_name: "Fexofenadine 120/180 mg",
    aliases: ["allegra", "allegra 120", "allegra 180", "fexofenadine"],
    category: "Allergy Relief",
    typical_food_rule: "With water (avoid fruit juices near dose time)",
    caution_note: "Non-drowsy allergy tablet for most adults.",
  },
  {
    brand_name: "Cetirizine",
    generic_name: "Cetirizine 10 mg (e.g. Cetzine, Okacet)",
    aliases: ["cetirizine", "cetzine", "okacet", "zyrtec"],
    category: "Allergy & Cold Relief",
    typical_food_rule: "Usually at night (with or without food)",
    caution_note: "Can cause drowsiness; avoid driving or operating machinery.",
  },
  {
    brand_name: "Shelcal",
    generic_name: "Calcium 500 mg + Vitamin D3",
    aliases: ["shelcal", "shelcal 500", "shelcal hd", "calcium"],
    category: "Bone & Vitamin Supplement",
    typical_food_rule: "After lunch or dinner",
    caution_note: "Take at least 4 hours apart from thyroid or iron tablets.",
  },
  {
    brand_name: "Neurobion",
    generic_name: "Vitamin B-Complex (B1, B6, B12)",
    aliases: ["neurobion", "neurobion forte", "vitamin b12"],
    category: "Nerve & Vitamin Supplement",
    typical_food_rule: "After breakfast or lunch",
    caution_note: "Safe daily supplement as advised by your doctor.",
  },
  {
    brand_name: "Becosules",
    generic_name: "B-Complex + Vitamin C",
    aliases: ["becosules", "becosules z"],
    category: "Vitamin Supplement",
    typical_food_rule: "After food",
    caution_note: "Harmless bright yellow urine color is normal with B-vitamins.",
  },
  {
    brand_name: "Zincovit",
    generic_name: "Multivitamin + Zinc + Minerals",
    aliases: ["zincovit", "supradyn", "revital"],
    category: "Multivitamin Supplement",
    typical_food_rule: "After lunch or breakfast",
    caution_note: "Taking after food avoids mild nausea.",
  },
  {
    brand_name: "Asthalin",
    generic_name: "Salbutamol (Inhaler / Tablet / Syrup)",
    aliases: ["asthalin", "salbutamol", "ventolin", "levolin"],
    category: "Breathing & Asthma Relief",
    typical_food_rule: "As directed (inhaler used when wheezing/breathless)",
    caution_note: "Rinse mouth if using combined steroid inhalers; seek urgent care if inhaler gives no relief.",
  },
  {
    brand_name: "Ascoril",
    generic_name: "Cough Syrup (Expectorant / Bronchodilator)",
    aliases: ["ascoril", "ascoril ls", "ascoril d", "grilinctus", "benadryl"],
    category: "Cough Relief",
    typical_food_rule: "After food (shake bottle well; measure with cap)",
    caution_note: "Some cough syrups cause drowsiness; diabetic patients should check sugar-free status.",
  },
  {
    brand_name: "Digene",
    generic_name: "Antacid Gel / Chewable Tablet",
    aliases: ["digene", "gelusil", "mucaine gel", "eno"],
    category: "Acidity & Heartburn Relief",
    typical_food_rule: "30–60 mins after meals or at bedtime",
    caution_note: "Keep a 2-hour gap from other prescription tablets.",
  },
  {
    brand_name: "Liv 52",
    generic_name: "Herbal Liver Support",
    aliases: ["liv 52", "liv52", "liv.52"],
    category: "Liver Support Supplement",
    typical_food_rule: "After meals",
    caution_note: "Confirm with your doctor if taking multiple chronic medicines.",
  },
  {
    brand_name: "Meftal-Spas",
    generic_name: "Mefenamic Acid + Dicyclomine",
    aliases: ["meftal spas", "meftal-spas", "meftal", "cyclopam"],
    category: "Stomach Cramp & Pain Relief",
    typical_food_rule: "After food",
    caution_note: "Avoid frequent use without medical advice, especially in elderly with kidney issues.",
  },
];

export interface MedicationVerificationResult {
  matched: boolean;
  confidence: "exact" | "partial" | "none";
  entry?: IndianMedicineEntry;
}

function normalizeMedToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b(tab|tablet|tablets|cap|capsule|capsules|syp|syrup|inj|mg|mcg|ml)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function verifyMedicationName(name: string): MedicationVerificationResult {
  const normalized = normalizeMedToken(name);
  if (!normalized) {
    return { matched: false, confidence: "none" };
  }

  for (const entry of INDIAN_MEDICINES_DB) {
    const brandNorm = normalizeMedToken(entry.brand_name);
    if (normalized === brandNorm) {
      return { matched: true, confidence: "exact", entry };
    }
    for (const alias of entry.aliases) {
      if (normalized === normalizeMedToken(alias)) {
        return { matched: true, confidence: "exact", entry };
      }
    }
  }

  // Partial token/substring match (e.g. "Telma 40mg" or "Tab Pan-D")
  const tokens = normalized.split(/\s+/).filter((t) => t.length >= 3);
  for (const entry of INDIAN_MEDICINES_DB) {
    const candidates = [entry.brand_name, entry.generic_name, ...entry.aliases].map(
      normalizeMedToken
    );
    for (const candidate of candidates) {
      if (!candidate) continue;
      if (normalized.includes(candidate) || candidate.includes(normalized)) {
        return { matched: true, confidence: "partial", entry };
      }
      if (tokens.some((tok) => candidate.split(/\s+/).includes(tok))) {
        return { matched: true, confidence: "partial", entry };
      }
    }
  }

  return { matched: false, confidence: "none" };
}

/**
 * Counts distinct medications from INDIAN_MEDICINES_DB mentioned inside a
 * free-text summary or transcript (e.g. "taking Telma 40 and Glycomet daily").
 */
export function countVerifiedMedicinesInText(text: string): number {
  const normalized = normalizeMedToken(text);
  if (!normalized) return 0;

  const matchedBrands = new Set<string>();

  for (const entry of INDIAN_MEDICINES_DB) {
    const terms = [entry.brand_name, ...entry.aliases]
      .map(normalizeMedToken)
      .filter((term) => term.length >= 3);

    for (const term of terms) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(`\\b${escaped}\\b`, "i");
      if (pattern.test(normalized)) {
        matchedBrands.add(entry.brand_name);
        break;
      }
    }
  }

  return matchedBrands.size;
}
