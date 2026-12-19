"use strict";
/* =====================================================================
   Smart Ferti - script.js
   Part A: data + pure logic (rules engine, OCR text parser)  -> testable in Node
   Part B: page code (DOM, language, schedule, map, chatbot...)  -> browser only
   ===================================================================== */

/* ------------------------------ Part A ------------------------------ */

const LIMITS = { N: [1, 1000], P: [0.1, 200], K: [1, 1500], pH: [3, 11], OC: [0.01, 5], area: [0.1, 1000] };
// Soil Health Card classes: [low below, high above]. N,P,K in kg/ha, OC in %.
const TH = { N: [280, 560], P: [10, 25], K: [110, 280], OC: [0.5, 0.75] };
const FACTOR = { low: 1.25, medium: 1, high: 0.75 };
const ACRE_TO_HA = 0.404686;
const UREA_N = 0.46, DAP_N = 0.18, DAP_P2O5 = 0.46, MOP_K2O = 0.6;
const ORGANIC_N = { fym: 0.5, compost: 1, vermicompost: 1.5, neem: 5 }; // typical % N

const CROPS = [
  ["Rice", "వరి"], ["Maize", "మొక్కజొన్న"], ["Groundnut", "వేరుశనగ"], ["Cotton", "పత్తి"], ["Chilli", "మిరప"],
  ["Tomato", "టమాటా"], ["Wheat", "గోధుమ"], ["Sugarcane", "చెరకు"], ["Potato", "బంగాళాదుంప"], ["Onion", "ఉల్లిపాయ"],
  ["Brinjal", "వంకాయ"], ["Okra", "బెండకాయ"], ["Soybean", "సోయాబీన్"], ["Sunflower", "పొద్దుతిరుగుడు"],
  ["Mustard", "ఆవాలు"], ["Millet", "సజ్జలు"], ["Sorghum", "జొన్న"], ["Banana", "అరటి"], ["Mango", "మామిడి"],
  ["Coconut", "కొబ్బరి"], ["Turmeric", "పసుపు"], ["Ginger", "అల్లం"], ["Papaya", "బొప్పాయి"]
];
const CALENDAR_CROPS = ["Rice", "Maize", "Groundnut", "Cotton", "Chilli", "Tomato", "Wheat", "Sugarcane", "Potato", "Onion", "Banana", "Mango"];

const SOURCES = {
  tnau: { title: "TNAU general fertilizer recommendation (rice, wheat, maize, sorghum)", url: "https://www.slideshare.net/slideshow/fertilizer-calculation-1-agriculture/249670983" },
  angrau: { title: "ANGRAU / S.V. Agricultural College, Tirupati: groundnut 20-40-50 kg N-P2O5-K2O per ha", url: "https://epubs.icar.org.in/index.php/AAR/article/download/179728/66451/531094" },
  fao: { title: "FAO Plant Nutrition for Food Security: rice and cotton application timing", url: "https://www.fao.org/4/y5460e/y5460e08.htm" },
  shc: { title: "Soil Health Card portal (rating classes)", url: "https://soilhealth.dac.gov.in" }
};

// dose = [N, P2O5, K2O] kg/ha.  stages = [days after sowing, share of N, share of P2O5, share of K2O]
// status "source" = traced to a listed source; "confirm" = typical regional value awaiting expert confirmation.
const RULES = {
  Rice: { dose: [120, 60, 50], status: "source", src: ["tnau", "fao"], basis: "Within the TNAU range for rice (N 100-150, P2O5 50-60, K2O 50-60 kg/ha).",
    stages: [[0, 0.33, 1, 0.5], [21, 0.33, 0, 0], [42, 0.34, 0, 0.5]] },
  Maize: { dose: [135, 60, 40], status: "source", src: ["tnau"], basis: "TNAU general recommendation for maize (135-60-40 kg/ha).",
    stages: [[0, 0.25, 1, 0.5], [25, 0.5, 0, 0.5], [45, 0.25, 0, 0]] },
  Groundnut: { dose: [20, 40, 50], status: "source", src: ["angrau"], basis: "ANGRAU recommended dose for groundnut (20-40-50 kg/ha).",
    stages: [[0, 0.5, 1, 1], [30, 0.5, 0, 0]] },
  Wheat: { dose: [100, 50, 40], status: "source", src: ["tnau"], basis: "Mid-point of the TNAU range for wheat (N 80-120, P2O5 40-60, K2O 40 kg/ha).",
    stages: [[0, 0.5, 1, 1], [30, 0.5, 0, 0]] },
  Sorghum: { dose: [100, 50, 40], status: "source", src: ["tnau"], basis: "Lower end of the TNAU range for sorghum (N 100-120, P2O5 50, K2O 40 kg/ha).",
    stages: [[0, 0.5, 1, 1], [30, 0.5, 0, 0]] },
  Cotton: { dose: [120, 60, 60], status: "confirm", src: ["fao"], basis: "Typical irrigated hybrid cotton dose in Andhra Pradesh; FAO covers only the timing (P, K and 1/3 N at sowing, then 1/3 N twice). Day numbers are approximate.",
    stages: [[0, 0.33, 1, 1], [30, 0.33, 0, 0], [60, 0.34, 0, 0]] },
  Chilli: { dose: [120, 60, 60], status: "confirm", src: [], basis: "Typical regional dose. Confirm against the ANGRAU package of practices.",
    stages: [[0, 0.33, 1, 0.5], [30, 0.33, 0, 0.25], [60, 0.34, 0, 0.25]] },
  Tomato: { dose: [120, 60, 60], status: "confirm", src: [], basis: "Typical regional dose. Confirm against the ANGRAU package of practices.",
    stages: [[0, 0.33, 1, 0.5], [25, 0.33, 0, 0.25], [50, 0.34, 0, 0.25]] }
};

function ratingOf(key, v) {
  const [lo, hi] = TH[key];
  return v < lo ? "low" : v > hi ? "high" : "medium";
}
function phClassOf(ph) {
  if (ph < 5.5) return "strongly_acidic";
  if (ph < 6.5) return "slightly_acidic";
  if (ph <= 7.5) return "neutral";
  if (ph <= 8.5) return "slightly_alkaline";
  return "strongly_alkaline";
}
function gaugePos(key, v) {
  const [lo, hi] = TH[key];
  if (v < lo) return 0.33 * Math.max(v, 0) / lo;
  if (v <= hi) return 0.33 + 0.34 * (v - lo) / (hi - lo);
  return Math.min(1, 0.67 + 0.33 * (v - hi) / (hi * 0.5));
}
const r1 = (x) => Math.round((x + 1e-9) * 10) / 10;

/** Build a language-neutral plan from the five soil values. */
function computePlan(crop, v, area) {
  const soil = {
    N: { value: v.N, rating: ratingOf("N", v.N) },
    P: { value: v.P, rating: ratingOf("P", v.P) },
    K: { value: v.K, rating: ratingOf("K", v.K) },
    OC: { value: v.OC, rating: ratingOf("OC", v.OC) }
  };
  const plan = { crop, area, values: v, soil, phClass: phClassOf(v.pH), rule: RULES[crop] || null, doses: null, fert: null, organic: null };
  if (!plan.rule) return plan;

  const names = ["N", "P2O5", "K2O"], soilKey = { N: "N", P2O5: "P", K2O: "K" };
  plan.doses = {};
  names.forEach((k, i) => {
    const rating = soil[soilKey[k]].rating, base = plan.rule.dose[i];
    plan.doses[k] = { base, rating, final: r1(base * FACTOR[rating]) };
  });
  const nNeed = plan.doses.N.final, pNeed = plan.doses.P2O5.final, kNeed = plan.doses.K2O.final;
  const dap = pNeed / DAP_P2O5, nFromDap = dap * DAP_N;
  const urea = Math.max(0, nNeed - nFromDap) / UREA_N, mop = kNeed / MOP_K2O;
  const withQty = (o) => Object.assign(o, { perAcre: o.perHa * ACRE_TO_HA, total: o.perHa * ACRE_TO_HA * area });
  plan.fert = [];
  if (dap > 0) plan.fert.push(withQty({ key: "dap", perHa: dap, nSupplied: nFromDap, p: pNeed, coversN: nFromDap >= nNeed }));
  if (urea > 0) plan.fert.push(withQty({ key: "urea", perHa: urea, nSupplied: nNeed - nFromDap }));
  if (mop > 0) plan.fert.push(withQty({ key: "mop", perHa: mop, k: kNeed }));

  const share = soil.OC.rating === "low" ? 0.5 : 0.25, nRep = nNeed * share;
  const ureaAfter = Math.max(0, nNeed - nFromDap - nRep) / UREA_N;
  plan.organic = {
    sharePct: share * 100, nReplaced: nRep,
    ureaPerAcre: ureaAfter * ACRE_TO_HA, ureaTotal: ureaAfter * ACRE_TO_HA * area,
    sources: Object.keys(ORGANIC_N).map((k) => {
      const perHa = nRep / (ORGANIC_N[k] / 100);
      return { key: k, perAcre: perHa * ACRE_TO_HA, total: perHa * ACRE_TO_HA * area };
    })
  };
  return plan;
}

/** Soil card OCR text -> {values, missing}. Same label-based method as the backend parser. */
const OCR_LABELS = {
  N: /nitro\w*|\bavail\w*\s*n\b/i,
  P: /phos\w*|\bavail\w*\s*p\b|olsen/i,
  K: /potas\w*|potash|\bavail\w*\s*k\b/i,
  pH: /\bp\s?h\b/i,
  OC: /organic\s*carbon|\bo\.?c\b/i
};
const OCR_PLAUSIBLE = { N: [1, 1000], P: [0.1, 200], K: [1, 1500], pH: [3, 11], OC: [0.01, 5] };
function firstNumber(s) {
  const m = s.match(/\d{1,4}(?:[.,]\d{1,2})?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
}
function parseCardText(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const values = {};
  Object.keys(OCR_LABELS).forEach((key) => {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(OCR_LABELS[key]);
      if (!m) continue;
      let rest = lines[i].slice(m.index + m[0].length).replace(/^\s*\(\s*[A-Za-z]{1,2}\s*\)/, "");
      let num = firstNumber(rest);
      if (num === null && i + 1 < lines.length) num = firstNumber(lines[i + 1].slice(0, 25));
      if (num === null) continue;
      // OCR often drops the decimal point: 74 -> 7.4, 54 -> 0.54
      if (key === "pH" && num > 14 && num <= 140) num = num / 10;
      if (key === "OC" && num >= 10 && num <= 100) num = num / 100;
      const [lo, hi] = OCR_PLAUSIBLE[key];
      if (num >= lo && num <= hi) { values[key] = num; break; }
    }
  });
  // Fallback for N, P, K: the first three "NNN kg/ha" figures, in card order.
  if (!("N" in values) && !("P" in values) && !("K" in values)) {
    const kg = (String(text || "").match(/\d+(?:\.\d+)?(?=\s*kg\s*\/\s*ha)/gi) || []).map(parseFloat);
    if (kg.length >= 3) { values.N = kg[0]; values.P = kg[1]; values.K = kg[2]; }
  }
  return { values, missing: ["N", "P", "K", "pH", "OC"].filter((k) => !(k in values)) };
}

/* --------------------------- Text (en / te) --------------------------- */

const NUT = {
  en: { N: "nitrogen", P2O5: "phosphorus", K2O: "potassium" },
  te: { N: "నత్రజని", P2O5: "భాస్వరం", K2O: "పొటాషియం" }
};
const NUT_LABEL = {
  en: { N: "Nitrogen (N)", P2O5: "Phosphorus (P₂O₅)", K2O: "Potash (K₂O)" },
  te: { N: "నత్రజని (N)", P2O5: "భాస్వరం (P₂O₅)", K2O: "పొటాష్ (K₂O)" }
};
const FERT_NAME = {
  en: { dap: "DAP (18-46-0)", urea: "Urea (46% N)", mop: "MOP / Muriate of potash (60% K₂O)" },
  te: { dap: "డీఏపీ (18-46-0)", urea: "యూరియా (46% N)", mop: "ఎంఓపీ / మ్యూరేట్ ఆఫ్ పొటాష్ (60% K₂O)" }
};
const ORG_NAME = {
  en: { fym: "Farmyard manure (FYM)", compost: "Compost", vermicompost: "Vermicompost", neem: "Neem cake" },
  te: { fym: "పశువుల ఎరువు (FYM)", compost: "కంపోస్ట్", vermicompost: "వర్మీకంపోస్ట్", neem: "వేప పిండి" }
};
const CROP_TE = Object.fromEntries(CROPS);
const cropName = (lang, c) => (lang === "te" ? CROP_TE[c] || c : c);

const MSG = {
  en: {
    doseLow: "Soil {nutrient} is low, so the standard {crop} dose of {base} kg/ha is increased by 25% to {final} kg/ha.",
    doseMedium: "Soil {nutrient} is medium, so the standard {crop} dose of {final} kg/ha is enough.",
    doseHigh: "Soil {nutrient} is high, so the standard {crop} dose of {base} kg/ha is reduced by 25% to {final} kg/ha.",
    dap: "DAP is used first because it supplies the {p} kg P2O5 needed and {n} kg of nitrogen along with it.",
    dapCoversN: "DAP supplies the {p} kg P2O5 needed, and its {n} kg of nitrogen already covers all the nitrogen required.",
    urea: "Urea supplies the remaining {n} kg of nitrogen after the nitrogen that DAP already gives.",
    mop: "MOP (60% K2O) supplies the {k} kg of potash needed.",
    organicPlan: "Replacing {pct}% of the nitrogen ({n} kg/ha) with organic manure keeps the same nitrogen and feeds the soil.",
    ph_strongly_acidic: "Soil is strongly acidic (pH {ph}): apply lime as per a lime-requirement test, because acid soil locks up phosphorus.",
    ph_slightly_acidic: "Soil is slightly acidic (pH {ph}): add organic manure, and use lime if the crop is acid-sensitive.",
    ph_neutral: "Soil pH {ph} is in the best range for most crops; no correction needed.",
    ph_slightly_alkaline: "Soil is slightly alkaline (pH {ph}): add organic manure or green manure so phosphorus and micronutrients stay available.",
    ph_strongly_alkaline: "Soil is strongly alkaline (pH {ph}): apply gypsum as per a gypsum-requirement test and add organic matter.",
    oc_low: "Organic carbon is low ({oc}%): add FYM, compost or green manure every season to rebuild the soil.",
    oc_medium: "Organic carbon is medium ({oc}%): keep adding organic manure each year to maintain it.",
    oc_high: "Organic carbon is high ({oc}%): the soil is in good condition, so continue current practice.",
    confirmNote: "The base dose for this crop is a typical regional value that is still waiting for expert confirmation."
  },
  te: {
    doseLow: "నేలలో {nutrient} తక్కువగా ఉంది, కాబట్టి {crop} సాధారణ మోతాదు {base} కి.గ్రా./హె.ను 25% పెంచి {final} కి.గ్రా./హె. సిఫార్సు చేశాం.",
    doseMedium: "నేలలో {nutrient} మధ్యస్థంగా ఉంది, కాబట్టి {crop} సాధారణ మోతాదు {final} కి.గ్రా./హె. సరిపోతుంది.",
    doseHigh: "నేలలో {nutrient} ఎక్కువగా ఉంది, కాబట్టి {crop} సాధారణ మోతాదు {base} కి.గ్రా./హె.ను 25% తగ్గించి {final} కి.గ్రా./హె. సిఫార్సు చేశాం.",
    dap: "అవసరమైన {p} కి.గ్రా. P2O5 తో పాటు {n} కి.గ్రా. నత్రజని కూడా అందుతుంది, అందుకే ముందుగా డీఏపీ వాడతాం.",
    dapCoversN: "అవసరమైన {p} కి.గ్రా. P2O5 ను డీఏపీ అందిస్తుంది, దాని {n} కి.గ్రా. నత్రజని అవసరమైన నత్రజని మొత్తాన్ని కూడా తీరుస్తుంది.",
    urea: "డీఏపీ ద్వారా అందిన నత్రజని తర్వాత మిగిలిన {n} కి.గ్రా. నత్రజనిని యూరియా అందిస్తుంది.",
    mop: "అవసరమైన {k} కి.గ్రా. పొటాష్‌ను ఎంఓపీ (60% K2O) అందిస్తుంది.",
    organicPlan: "నత్రజనిలో {pct}% ({n} కి.గ్రా./హె.) సేంద్రియ ఎరువుతో భర్తీ చేస్తే అదే నత్రజని అందుతుంది, నేలకు కూడా మేలు జరుగుతుంది.",
    ph_strongly_acidic: "నేల బాగా ఆమ్లంగా ఉంది (pH {ph}): భాస్వరం అందుబాటులో ఉండదు కాబట్టి సున్నం అవసరం పరీక్ష ప్రకారం సున్నం వేయండి.",
    ph_slightly_acidic: "నేల కొద్దిగా ఆమ్లంగా ఉంది (pH {ph}): సేంద్రియ ఎరువు వేయండి, పంట ఆమ్లానికి సున్నితమైతే సున్నం వేయండి.",
    ph_neutral: "నేల pH {ph} చాలా పంటలకు అనుకూలమైన పరిధిలో ఉంది; సవరణ అవసరం లేదు.",
    ph_slightly_alkaline: "నేల కొద్దిగా క్షారంగా ఉంది (pH {ph}): భాస్వరం, సూక్ష్మపోషకాలు అందుబాటులో ఉండేందుకు సేంద్రియ ఎరువు లేదా పచ్చిరొట్ట వేయండి.",
    ph_strongly_alkaline: "నేల బాగా క్షారంగా ఉంది (pH {ph}): జిప్సం అవసరం పరీక్ష ప్రకారం జిప్సం వేసి, సేంద్రియ పదార్థం కలపండి.",
    oc_low: "సేంద్రియ కర్బనం తక్కువగా ఉంది ({oc}%): నేల బలం పెంచేందుకు ప్రతి సీజన్‌లో పశువుల ఎరువు, కంపోస్ట్ లేదా పచ్చిరొట్ట వేయండి.",
    oc_medium: "సేంద్రియ కర్బనం మధ్యస్థంగా ఉంది ({oc}%): దానిని కాపాడేందుకు ప్రతి సంవత్సరం సేంద్రియ ఎరువు వేస్తూ ఉండండి.",
    oc_high: "సేంద్రియ కర్బనం ఎక్కువగా ఉంది ({oc}%): నేల మంచి స్థితిలో ఉంది, ప్రస్తుత పద్ధతినే కొనసాగించండి.",
    confirmNote: "ఈ పంట ప్రాథమిక మోతాదు సాధారణ ప్రాంతీయ విలువ; ఇది ఇంకా నిపుణుల ధృవీకరణ కోసం వేచి ఉంది."
  }
};

const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : "{" + k + "}"));
const num = (x, d = 1) => Number(x).toLocaleString("en-IN", { maximumFractionDigits: d });
const nn = (x) => String(+Number(x).toFixed(1));

function doseReason(lang, plan, k) {
  const d = plan.doses[k];
  const key = "dose" + d.rating[0].toUpperCase() + d.rating.slice(1);
  return fmt(MSG[lang][key], { nutrient: NUT[lang][k], crop: cropName(lang, plan.crop), base: nn(d.base), final: nn(d.final) });
}
function fertReason(lang, f) {
  if (f.key === "dap") return fmt(MSG[lang][f.coversN ? "dapCoversN" : "dap"], { p: nn(f.p), n: nn(f.nSupplied) });
  if (f.key === "urea") return fmt(MSG[lang].urea, { n: nn(f.nSupplied) });
  return fmt(MSG[lang].mop, { k: nn(f.k) });
}
function adviceList(lang, plan) {
  const out = [
    fmt(MSG[lang]["ph_" + plan.phClass], { ph: String(plan.values.pH) }),
    fmt(MSG[lang]["oc_" + plan.soil.OC.rating], { oc: String(plan.values.OC) })
  ];
  if (plan.rule && plan.rule.status === "confirm") out.push(MSG[lang].confirmNote);
  return out;
}

/* Symptom checker content (crop health check). It does not analyse the photo. */
const SYMPTOMS = {
  yellow_old: {
    label: { en: "Older (lower) leaves turning yellow", te: "కింది (పాత) ఆకులు పసుపు రంగులోకి మారుతున్నాయి" },
    cause: { en: "Nitrogen deficiency is common, because the plant moves nitrogen to new growth. Waterlogged roots can look the same.", te: "నత్రజని లోపం సాధారణం, ఎందుకంటే మొక్క నత్రజనిని కొత్త ఎదుగుదలకు పంపుతుంది. నీరు నిల్వ ఉన్న వేర్లలో కూడా ఇలాగే కనిపిస్తుంది." },
    check: { en: "Compare with the nitrogen value on your soil card and check for standing water.", te: "మీ భూసార కార్డులోని నత్రజని విలువతో పోల్చి చూడండి, పొలంలో నీరు నిలిచిందో లేదో చూడండి." }
  },
  yellow_young: {
    label: { en: "New (top) leaves turning yellow", te: "కొత్త (పై) ఆకులు పసుపు రంగులోకి మారుతున్నాయి" },
    cause: { en: "Iron, zinc or sulphur deficiency, often in alkaline soil where these are less available.", te: "ఇనుము, జింక్ లేదా గంధకం లోపం; క్షార నేలల్లో ఇవి తక్కువగా అందుబాటులో ఉండటం వల్ల ఇది ఎక్కువగా కనిపిస్తుంది." },
    check: { en: "Check your soil pH and ask for a micronutrient test.", te: "నేల pH చూడండి, సూక్ష్మపోషకాల పరీక్ష చేయించండి." }
  },
  leaf_spot: {
    label: { en: "Brown spots, sometimes with a yellow ring", te: "పసుపు వలయంతో గోధుమ రంగు మచ్చలు" },
    cause: { en: "Fungal or bacterial leaf spot, which spreads in humid, wet weather.", te: "శిలీంధ్రం లేదా బ్యాక్టీరియా వల్ల వచ్చే ఆకు మచ్చ తెగులు; తేమ, తడి వాతావరణంలో వ్యాపిస్తుంది." },
    check: { en: "Remove badly affected leaves and avoid wetting leaves when you water. Ask an expert which treatment suits your crop.", te: "ఎక్కువగా దెబ్బతిన్న ఆకులను తీసివేయండి, నీరు పెట్టేటప్పుడు ఆకులు తడవకుండా చూడండి. మీ పంటకు ఏ చికిత్స సరిపోతుందో నిపుణుడిని అడగండి." }
  },
  powdery: {
    label: { en: "White powder on leaves", te: "ఆకులపై తెల్లని పొడి" },
    cause: { en: "Powdery mildew, a fungal disease.", te: "బూడిద తెగులు (పౌడరీ మిల్డ్యూ), ఇది శిలీంధ్ర వ్యాధి." },
    check: { en: "Check how far it has spread and improve air flow between plants.", te: "ఎంత వ్యాపించిందో చూడండి, మొక్కల మధ్య గాలి ఆడేలా చూడండి." }
  },
  curl: {
    label: { en: "Leaves curling or crinkling", te: "ఆకులు ముడుచుకుపోవడం లేదా ముడతలు పడటం" },
    cause: { en: "Sucking pests such as aphids, whitefly, thrips or mites, or a leaf curl virus that whitefly spread.", te: "పేనుబంక, తెల్లదోమ, తామర పురుగులు లేదా నల్లులు వంటి రసం పీల్చే పురుగులు; లేదా తెల్లదోమ వ్యాపింపజేసే ఆకు ముడత వైరస్." },
    check: { en: "Look under the leaves for tiny insects. Remove badly affected plants early.", te: "ఆకుల అడుగున చిన్న పురుగులున్నాయేమో చూడండి. ఎక్కువగా దెబ్బతిన్న మొక్కలను త్వరగా తీసివేయండి." }
  },
  holes: {
    label: { en: "Holes or chewed edges on leaves", te: "ఆకులలో రంధ్రాలు లేదా కొరికిన అంచులు" },
    cause: { en: "Caterpillars or beetles feeding on the leaves.", te: "ఆకులను తినే గొంగళి పురుగులు లేదా బీటిల్స్." },
    check: { en: "Look on the plant early in the morning or in the evening, and check for droppings.", te: "ఉదయం లేదా సాయంత్రం మొక్కను పరిశీలించండి, పురుగు మలం ఉందేమో చూడండి." }
  },
  wilt: {
    label: { en: "Plant wilting even though the soil is moist", te: "నేల తేమగా ఉన్నా మొక్క వాడిపోతోంది" },
    cause: { en: "Root rot or wilt disease, or roots damaged by waterlogging.", te: "వేరుకుళ్లు లేదా వాడు తెగులు, లేదా నీరు నిలవడం వల్ల వేర్లు దెబ్బతినడం." },
    check: { en: "Gently pull up one plant and look at the roots and the base of the stem. Brown, soft roots are a warning sign.", te: "ఒక మొక్కను మెల్లగా తీసి వేర్లు, కాండం మొదలు చూడండి. గోధుమ రంగులో మెత్తగా ఉన్న వేర్లు హెచ్చరిక సూచన." }
  },
  purple: {
    label: { en: "Purple or reddish leaves", te: "ఆకులు ఊదా లేదా ఎరుపు రంగులోకి మారడం" },
    cause: { en: "Phosphorus deficiency, often in cold weather or acidic soil. Some varieties are naturally purplish.", te: "భాస్వరం లోపం; చల్లని వాతావరణం లేదా ఆమ్ల నేలలో ఎక్కువ. కొన్ని రకాలు సహజంగా ఊదా రంగులో ఉంటాయి." },
    check: { en: "Compare with the phosphorus value and pH on your soil card.", te: "మీ భూసార కార్డులోని భాస్వరం విలువ, pH తో పోల్చి చూడండి." }
  }
};

const ORGANIC_INFO = {
  vermicompost: { en: "Vermicompost is made with the help of earthworms. It adds organic matter and supports soil health.", te: "వానపాముల సహాయంతో తయారయ్యే వర్మీ కంపోస్టు నేలలో సేంద్రియ పదార్థాన్ని పెంచి నేల ఆరోగ్యానికి సహాయపడుతుంది." },
  compost: { en: "Compost is made from decomposed plant and kitchen waste. It improves soil structure and adds organic matter.", te: "మొక్కల వ్యర్థాలు మరియు వంటగది వ్యర్థాలు కుళ్లడం ద్వారా కంపోస్టు తయారవుతుంది. ఇది నేల నిర్మాణాన్ని మెరుగుపరుస్తుంది." },
  fym: { en: "Farmyard manure is prepared from animal dung and bedding materials. It adds organic matter to the soil.", te: "పశువుల పేడ మరియు పశువుల పాకలోని పదార్థాలతో తయారయ్యే ఎరువు నేలలో సేంద్రియ పదార్థాన్ని పెంచుతుంది." },
  neem: { en: "Neem cake is a by-product of neem seed processing. It is used as an organic soil amendment.", te: "వేప గింజల నుండి నూనె తీసిన తర్వాత మిగిలే పదార్థాన్ని వేప పిండి అంటారు. దీనిని సేంద్రియ నేల మెరుగుదల కోసం ఉపయోగిస్తారు." },
  green: { en: "Green manure crops are grown and incorporated into the soil. They add organic matter and can improve soil fertility.", te: "పచ్చిరొట్ట ఎరువు పంటలను పెంచి నేలలో కలపడం ద్వారా సేంద్రియ పదార్థం పెరుగుతుంది మరియు నేల సారవంతం మెరుగుపడుతుంది." }
};
const ORGANIC_PLAN_KEY = { vermicompost: "vermicompost", compost: "compost", fym: "fym", neem: "neem" };

// Chatbot topics. The longest matching keyword wins, so "soil ph" beats "soil".
const TOPICS = [
  { keys: ["nitrogen", "నైట్రోజన్", "నత్రజని", "నత్ర"], en: "Nitrogen supports leafy and vegetative growth. Apply it according to soil testing and crop recommendations.", te: "నత్రజని ఆకులు మరియు మొక్క పెరుగుదలకు సహాయపడుతుంది. నేల పరీక్ష మరియు పంట సూచనల ప్రకారం ఉపయోగించండి." },
  { keys: ["phosphorus", "భాస్వరం"], en: "Phosphorus supports root development and energy transfer in plants.", te: "భాస్వరం వేర్ల పెరుగుదలకు మరియు మొక్కల శక్తి మార్పిడికి సహాయపడుతుంది." },
  { keys: ["potassium", "పొటాషియం"], en: "Potassium supports water regulation and general plant health.", te: "పొటాషియం నీటి నియంత్రణకు మరియు మొక్కల ఆరోగ్యానికి సహాయపడుతుంది." },
  { keys: ["urea", "యూరియా"], en: "Urea is a nitrogen fertilizer (46% N). Split it into parts during crop growth instead of applying it all at once.", te: "యూరియా నత్రజని ఎరువు (46% N). ఒకేసారి కాకుండా పంట పెరుగుదల సమయంలో భాగాలుగా వేయండి." },
  { keys: ["dap", "డీఏపీ"], en: "DAP (18-46-0) supplies phosphorus and some nitrogen. It is usually applied at sowing.", te: "డీఏపీ (18-46-0) భాస్వరం మరియు కొంత నత్రజని ఇస్తుంది. సాధారణంగా విత్తేటప్పుడు వేస్తారు." },
  { keys: ["mop", "muriate", "ఎంఓపీ"], en: "MOP (muriate of potash, 60% K2O) is the usual potassium fertilizer.", te: "ఎంఓపీ (మ్యూరేట్ ఆఫ్ పొటాష్, 60% K2O) సాధారణంగా వాడే పొటాషియం ఎరువు." },
  { keys: ["soil health card", "soilcard", "భూసార కార్డు"], en: "A Soil Health Card lists your soil's nitrogen, phosphorus, potassium, pH and organic carbon. Enter those values here for a fertilizer plan.", te: "భూసార కార్డులో మీ నేల నత్రజని, భాస్వరం, పొటాషియం, pH, సేంద్రియ కర్బనం వివరాలు ఉంటాయి. ఎరువుల ప్రణాళిక కోసం ఆ విలువలను ఇక్కడ నమోదు చేయండి." },
  { keys: ["rice", "వరి"], en: "Rice fertilizer needs depend on soil test results, crop variety and growth stage. Consult local agricultural guidance.", te: "వరి పంటకు ఎరువుల అవసరాలు నేల పరీక్ష, పంట రకం మరియు పెరుగుదల దశపై ఆధారపడి ఉంటాయి." },
  { keys: ["maize", "corn", "మొక్కజొన్న"], en: "Maize needs balanced nutrients, suitable sunlight and proper water management.", te: "మొక్కజొన్నకు సమతుల్య పోషకాలు, తగిన సూర్యకాంతి మరియు సరైన నీటి నిర్వహణ అవసరం." },
  { keys: ["cotton", "పత్తి"], en: "Cotton needs suitable soil, balanced nutrients and regular crop monitoring.", te: "పత్తి పంటకు అనుకూలమైన నేల, సమతుల్య పోషకాలు మరియు క్రమమైన పంట పరిశీలన అవసరం." },
  { keys: ["chilli", "chili", "మిరప"], en: "Chilli plants need proper drainage, balanced nutrients and regular monitoring for pests.", te: "మిరప మొక్కలకు మంచి నీటి పారుదల, సమతుల్య పోషకాలు మరియు పురుగుల పరిశీలన అవసరం." },
  { keys: ["tomato", "టమాట"], en: "Tomato plants need sunlight, suitable watering and balanced nutrients.", te: "టమాట మొక్కలకు సూర్యకాంతి, తగిన నీరు మరియు సమతుల్య పోషకాలు అవసరం." },
  { keys: ["groundnut", "వేరుశనగ", "వేరుశెనగ"], en: "Groundnut grows best in suitable well-drained soil. Soil testing helps guide nutrient management.", te: "వేరుశనగ పంటకు మంచి నీటి పారుదల ఉన్న అనుకూల నేల అవసరం. నేల పరీక్ష పోషకాల నిర్వహణకు సహాయపడుతుంది." },
  { keys: ["wheat", "గోధుమ"], en: "Wheat needs suitable soil, balanced nutrients and proper irrigation.", te: "గోధుమ పంటకు అనుకూలమైన నేల, సమతుల్య పోషకాలు మరియు సరైన నీటి పారుదల అవసరం." },
  { keys: ["yellow", "yellow leaves", "ఆకులు పసుపు"], en: "Yellow leaves can result from nutrient deficiencies, watering problems, pests or diseases. Inspect the plant and consider a soil test. The Crop Health Check section can help narrow it down.", te: "ఆకులు పసుపు రంగులోకి మారడానికి పోషకాల లోపం, నీటి సమస్యలు, పురుగులు లేదా వ్యాధులు కారణం కావచ్చు. పంట ఆరోగ్య పరిశీలన విభాగం ఇందుకు సహాయపడుతుంది." },
  { keys: ["soil ph", "ph value", "ph level", "నేల ph"], en: "Soil pH indicates how acidic or alkaline the soil is. A soil test helps determine suitable soil management.", te: "నేల pH అనేది నేల ఆమ్ల లేదా క్షార స్వభావాన్ని తెలియజేస్తుంది. నేల పరీక్ష సరైన నిర్వహణకు సహాయపడుతుంది." },
  { keys: ["soil", "నేల"], en: "Healthy soil needs suitable pH, organic matter, balanced nutrients and good drainage.", te: "ఆరోగ్యకరమైన నేలకు సరైన pH, సేంద్రియ పదార్థం, సమతుల్య పోషకాలు మరియు మంచి నీటి పారుదల అవసరం." },
  { keys: ["water", "irrigation", "నీరు", "నీటిపారుదల"], en: "Water crops according to soil moisture, crop stage and weather conditions. Avoid overwatering.", te: "నేల తేమ, పంట దశ మరియు వాతావరణ పరిస్థితులను బట్టి నీరు పెట్టండి. అధిక నీటిని నివారించండి." },
  { keys: ["organic farming", "సేంద్రియ వ్యవసాయం"], en: "Organic farming uses practices such as composting, crop rotation and organic matter management.", te: "సేంద్రియ వ్యవసాయంలో కంపోస్టు, పంట మార్పిడి మరియు సేంద్రియ పదార్థాల నిర్వహణ వంటి పద్ధతులు ఉపయోగిస్తారు." },
  { keys: ["vermicompost", "వర్మీ కంపోస్టు", "వర్మీకంపోస్ట్"], en: "Vermicompost is organic manure produced with the help of earthworms.", te: "వానపాముల సహాయంతో తయారయ్యే సేంద్రియ ఎరువును వర్మీ కంపోస్టు అంటారు." },
  { keys: ["compost", "కంపోస్టు", "కంపోస్ట్"], en: "Compost is decomposed organic material that can improve soil structure and organic matter.", te: "కుళ్లిన సేంద్రియ పదార్థంతో తయారయ్యే కంపోస్టు నేల నిర్మాణాన్ని మరియు సేంద్రియ పదార్థాన్ని మెరుగుపరుస్తుంది." },
  { keys: ["crop disease", "plant disease", "వ్యాధి"], en: "Crop diseases may be caused by fungi, bacteria or viruses. Identify the symptoms carefully and consult an agricultural expert.", te: "పంట వ్యాధులు శిలీంధ్రాలు, బ్యాక్టీరియా లేదా వైరస్‌ల వల్ల రావచ్చు. లక్షణాలను పరిశీలించి వ్యవసాయ నిపుణుడిని సంప్రదించండి." },
  { keys: ["pest", "insects", "పురుగులు"], en: "Monitor crops regularly for pests. Identify the pest before choosing a suitable management method.", te: "పురుగుల కోసం పంటలను క్రమం తప్పకుండా పరిశీలించండి. నియంత్రణ పద్ధతిని ఎంచుకునే ముందు పురుగును గుర్తించండి." },
  { keys: ["sunlight", "సూర్యకాంతి"], en: "Sunlight helps plants perform photosynthesis and produce food for growth.", te: "సూర్యకాంతి మొక్కలు కిరణజన్య సంయోగక్రియ ద్వారా ఆహారాన్ని తయారు చేసుకోవడానికి సహాయపడుతుంది." },
  { keys: ["harvest", "పంట కోత"], en: "Harvest crops at the appropriate maturity stage. Timing depends on the crop variety and local conditions.", te: "పంట రకం మరియు స్థానిక పరిస్థితులను బట్టి సరైన పరిపక్వ దశలో పంట కోత చేయాలి." },
  { keys: ["crop rotation", "పంట మార్పిడి"], en: "Crop rotation means growing different crops in sequence on the same field. It can help maintain soil health.", te: "ఒకే పొలంలో వరుసగా వేర్వేరు పంటలు పండించడాన్ని పంట మార్పిడి అంటారు. ఇది నేల ఆరోగ్యాన్ని కాపాడటానికి సహాయపడుతుంది." },
  { keys: ["drainage", "నీటి పారుదల"], en: "Good drainage prevents excess water from remaining around plant roots.", te: "మంచి నీటి పారుదల మొక్కల వేర్ల దగ్గర అధిక నీరు నిల్వ ఉండకుండా సహాయపడుతుంది." },
  { keys: ["sugarcane", "చెరకు"], en: "Sugarcane needs suitable soil, adequate moisture and balanced nutrients throughout its growth.", te: "చెరకు పంటకు అనుకూలమైన నేల, తగిన తేమ మరియు సమతుల్య పోషకాలు అవసరం." },
  { keys: ["potato", "బంగాళాదుంప"], en: "Potato grows best with suitable soil, good drainage and appropriate irrigation.", te: "బంగాళాదుంపకు అనుకూలమైన నేల, మంచి నీటి పారుదల మరియు సరైన నీటి నిర్వహణ అవసరం." },
  { keys: ["onion", "ఉల్లిపాయ"], en: "Onion needs well-drained soil and careful water management.", te: "ఉల్లిపాయ పంటకు మంచి నీటి పారుదల ఉన్న నేల మరియు జాగ్రత్తైన నీటి నిర్వహణ అవసరం." },
  { keys: ["mango", "మామిడి"], en: "Mango trees need suitable sunlight, soil conditions and seasonal care.", te: "మామిడి చెట్లకు తగిన సూర్యకాంతి, నేల పరిస్థితులు మరియు కాలానుగుణ సంరక్షణ అవసరం." },
  { keys: ["coconut", "కొబ్బరి"], en: "Coconut palms need suitable growing conditions, moisture and balanced nutrients.", te: "కొబ్బరి చెట్లకు అనుకూలమైన పెరుగుదల పరిస్థితులు, తేమ మరియు సమతుల్య పోషకాలు అవసరం." },
  { keys: ["banana", "అరటి"], en: "Banana plants need regular moisture, suitable drainage and balanced nutrients.", te: "అరటి మొక్కలకు క్రమమైన తేమ, మంచి నీటి పారుదల మరియు సమతుల్య పోషకాలు అవసరం." },
  { keys: ["sunflower", "పొద్దుతిరుగుడు"], en: "Sunflower needs adequate sunlight and suitable soil moisture for healthy growth.", te: "పొద్దుతిరుగుడు పంటకు ఆరోగ్యకరమైన పెరుగుదల కోసం తగిన సూర్యకాంతి మరియు నేల తేమ అవసరం." }
];
function findTopic(question) {
  const q = String(question).toLowerCase().replace(/\s+/g, "");
  let best = null, bestLen = 0;
  TOPICS.forEach((t) => t.keys.forEach((k) => {
    const key = k.toLowerCase().replace(/\s+/g, "");
    if (q.includes(key) && key.length > bestLen) { best = t; bestLen = key.length; }
  }));
  return best;
}

const TELUGU_CROP_ALIASES = { "వేరుశెనగ": "Groundnut", "టమాట": "Tomato", "టమోటా": "Tomato" };

/* UI strings */
const T = {
  en: {
    title: "Smart Ferti", subtitle: "Fertilizer advice from your Soil Health Card", langLabel: "Select Language:",
    cardTitle: "Soil Health Card", uploadCard: "Upload or take a photo of your Soil Health Card", extract: "📄 Read values from the photo",
    orType: "Or type the values from your card", cropLabel: "Crop", selectCrop: "Select Crop", speakCrop: "🎤 Speak crop",
    seasonLabel: "Season (optional)", selectSeason: "Select Season", kharif: "Kharif", rabi: "Rabi",
    areaLabel: "Land area (acres)", N: "Nitrogen (N) – kg/ha", P: "Phosphorus (P) – kg/ha", K: "Potassium (K) – kg/ha",
    OC: "Organic carbon (OC) – %", pH: "Soil pH", locationLabel: "Your location / district (optional)", locationPh: "Example: Guntur",
    phLow: "Acidic", phMid: "Near Neutral", phHigh: "Alkaline", phEnter: "Enter soil pH to see its level", phAdviceDefault: "Soil improvement advice will appear here.",
    getRec: "Get Recommendation", download: "Download Report",
    fixErr: "Please check: {list}.", noPlanYet: "Please get a fertilizer recommendation first.",
    ocrReading: "Reading the Soil Health Card…", ocrFound: "{n} of 5 values found. Check them against your card before continuing.",
    ocrMissing: "Not found: {list}. Please type them.", ocrNone: "Could not read any values. Try a clearer, straight-on photo, or type the values.",
    ocrFail: "Could not read the photo. Please try another image or type the values.", ocrNoLib: "Photo reading is not available offline. Connect to the internet or type the values.",
    ocrPickFirst: "Please choose a Soil Health Card photo first.", notImage: "Please select an image.",
    dashTitle: "🌱 Soil Health Dashboard", crop: "Crop:", season: "Season:", land: "Land area:", acres: "acres", locationShort: "Location:", soilType: "Soil type:",
    ratings: { low: "Low", medium: "Medium", high: "High" }, perHa: "kg/ha",
    ph_strongly_acidic: "Strongly acidic", ph_slightly_acidic: "Slightly acidic", ph_neutral: "Neutral", ph_slightly_alkaline: "Slightly alkaline", ph_strongly_alkaline: "Strongly alkaline",
    needTitle: "Nutrients to apply", buyTitle: "What to buy", fert: "Fertilizer", perAcre: "Per acre (kg)", total: "Total (kg)", why: "Why",
    orgTitle: "Organic alternatives", orgNote: "Use any one of these sources; quantities are for that source alone. Nitrogen content is a typical value and varies with manure quality.",
    orgUrea: "With organic manure, urea drops to {u} kg per acre ({t} kg for your land).", perAcreShort: "kg per acre", totalShort: "kg total",
    careTitle: "Soil care", howTitle: "How this was calculated", method: "Method:", baseDose: "Base dose:",
    methodText: "Soil Health Card rating (low / medium / high) adjusts the crop's standard dose (low ×1.25, medium ×1.0, high ×0.75). The dose is then converted into DAP, urea and MOP.",
    srcFound: "Source listed", srcConfirm: "Awaiting expert check",
    unsupported: "Fertilizer rules for {crop} are not validated yet, so only your soil analysis is shown. Ask your agriculture officer for the dose.",
    disclaimer: "This is general guidance from the soil card. Confirm with your local agriculture officer before applying.",
    listen: "🔊 Listen", noVoice: "No voice for this language on this device.", listenIntro: "Recommended fertilizer per acre",
    sched: "Application schedule", sow: "Sowing date", mk: "Create schedule", basal: "Basal (at sowing)", top: "Top dressing", rem: "Reminder: ",
    enable: "Turn on reminders", test: "Test reminder", ics: "Add to calendar (.ics)", due: "Due tomorrow: ", nodate: "Choose a sowing date.",
    schedNeedPlan: "Get a recommendation for a crop with fertilizer rules first.", schedNote: "Dates are typical stage timings. Confirm with your agriculture officer. Reminders appear when this page is open; for a reminder that always arrives, add the schedule to your phone calendar (.ics).",
    remOn: "Reminders are on.", remOff: "Reminders are blocked in your browser settings.", remNo: "This browser does not support notifications.",
    dealers: "Nearby fertilizer dealers", near: "Use my location", sample: "Sample entries. Replace them with your curated dealer list.", locBlocked: "Location is blocked or unavailable.", noGps: "This device cannot share a location.", you: "You are here", mapMissing: "The map could not load. Check your internet connection.",
    healthTitle: "🌿 Crop Health Check", healthLead: "Add a photo for your records, then pick what you see on the plant. The photo itself is not analysed by AI.",
    camera: "📷 Scan with camera", uploadPhoto: "🖼️ Upload crop photo", symptomLabel: "What do you see?", pickSymptom: "Select a symptom", checkCauses: "🔍 Check possible causes",
    causesTitle: "Possible causes", checkNext: "What to check", consult: "Confirm with an agriculture officer before spraying anything.", pickFirst: "Please select a symptom first.", photoSaved: "Photo added for your reference only; it is not analysed.",
    tipsTitle: "🌾 Smart Farming Tips", tips: ["Test your soil regularly.", "Use fertilizers according to soil test results.", "Choose fertilizers suitable for your crop.", "Avoid excessive fertilizer use.", "Consult agricultural experts for advice."],
    chatTitle: "🌱 Smart Ferti Assistant", chatHello: "Hello! Ask me any farming question.", chatPh: "Ask your farming question...", send: "Send", youSay: "You: ", bot: "Smart Ferti: ",
    chatSorry: "Sorry, I don't have an answer to this question yet. Please try another farming question.",
    costTitle: "🧮 Fertilizer Cost Calculator", fertName: "Fertilizer Name:", qtyLabel: "Quantity (kg):", priceLabel: "Price per kg (₹):", calc: "Calculate Cost",
    costBad: "Please enter a valid quantity and price.", costTotal: "Total Cost: ₹{x}", qtyPh: "Enter quantity", pricePh: "Enter price", qtyFromPlan: "Quantity filled from your plan.",
    orgSugTitle: "🌿 Organic Fertilizer Suggestions", orgSel: "Select Organic Fertilizer:", orgSelect: "Select Fertilizer", orgInfo: "🌿 Organic Fertilizer Information",
    orgForPlan: "For your plan: about {a} kg per acre ({t} kg for {ac} acres).",
    vermicompost: "Vermicompost", compost: "Compost", fym: "Farmyard Manure", neem: "Neem Cake", green: "Green Manure",
    organicManure: "Organic Manure", calTitle: "📅 Smart Crop Calendar", calLabel: "Select Crop:",
    calNote: "Note: Crop timings may vary by district.", calNone: "Timing information for this crop is not available yet.",
    riceCal: ["Rice Crop Calendar", "Kharif", "Sowing: May–June | Harvest: November–December", "Rabi", "Sowing: November–December | Harvest: March–April", "Summer", "Sowing: March–April"],
    voiceNo: "Voice input is not supported in this browser. Try Chrome.", voiceFail: "Voice input failed. Please try again.", cropNotHeard: "Crop not recognised. Please try again.",
    reportHead: "SMART FERTI - FERTILIZER REPORT", footer: "Sources are listed under “How this was calculated”.",
    sources: "Sources:", kg: "kg", mic: "Microphone error. Please try again."
  },
  te: {
    title: "స్మార్ట్ ఫెర్టి", subtitle: "భూసార కార్డు ఆధారంగా ఎరువుల సిఫార్సు", langLabel: "భాషను ఎంచుకోండి:",
    cardTitle: "భూసార కార్డు", uploadCard: "మీ భూసార కార్డు ఫోటో తీయండి లేదా అప్‌లోడ్ చేయండి", extract: "📄 ఫోటో నుండి విలువలు చదవండి",
    orType: "లేదా మీ కార్డులోని విలువలను నమోదు చేయండి", cropLabel: "పంట", selectCrop: "పంటను ఎంచుకోండి", speakCrop: "🎤 పంట పేరు చెప్పండి",
    seasonLabel: "పంట కాలం (ఐచ్ఛికం)", selectSeason: "పంట కాలాన్ని ఎంచుకోండి", kharif: "ఖరీఫ్", rabi: "రబీ",
    areaLabel: "భూమి విస్తీర్ణం (ఎకరాలు)", N: "నత్రజని (N) – కి.గ్రా./హె.", P: "భాస్వరం (P) – కి.గ్రా./హె.", K: "పొటాషియం (K) – కి.గ్రా./హె.",
    OC: "సేంద్రియ కర్బనం (OC) – %", pH: "నేల pH", locationLabel: "మీ ప్రాంతం / జిల్లా (ఐచ్ఛికం)", locationPh: "ఉదాహరణ: గుంటూరు",
    phLow: "ఆమ్లం", phMid: "తటస్థానికి దగ్గరగా", phHigh: "క్షారం", phEnter: "నేల స్థాయి చూడటానికి pH నమోదు చేయండి", phAdviceDefault: "నేల మెరుగుదల సలహా ఇక్కడ కనిపిస్తుంది.",
    getRec: "సిఫార్సు పొందండి", download: "రిపోర్ట్ డౌన్‌లోడ్ చేయండి",
    fixErr: "దయచేసి సరిచూడండి: {list}.", noPlanYet: "ముందుగా ఎరువుల సిఫార్సు పొందండి.",
    ocrReading: "భూసార కార్డు చదువుతున్నాం…", ocrFound: "5 లో {n} విలువలు దొరికాయి. కొనసాగే ముందు మీ కార్డుతో సరిచూసుకోండి.",
    ocrMissing: "దొరకనివి: {list}. దయచేసి నమోదు చేయండి.", ocrNone: "ఏ విలువలనూ చదవలేకపోయాం. స్పష్టమైన, నేరుగా తీసిన ఫోటో ప్రయత్నించండి లేదా విలువలను నమోదు చేయండి.",
    ocrFail: "ఫోటోను చదవలేకపోయాం. మరో ఫోటో ప్రయత్నించండి లేదా విలువలను నమోదు చేయండి.", ocrNoLib: "ఫోటో చదవడం ఆఫ్‌లైన్‌లో అందుబాటులో లేదు. ఇంటర్నెట్‌కు కనెక్ట్ అవ్వండి లేదా విలువలను నమోదు చేయండి.",
    ocrPickFirst: "ముందుగా భూసార కార్డు ఫోటోను ఎంచుకోండి.", notImage: "దయచేసి ఒక ఫోటోను ఎంచుకోండి.",
    dashTitle: "🌱 నేల ఆరోగ్య డాష్‌బోర్డ్", crop: "పంట:", season: "పంట కాలం:", land: "భూమి విస్తీర్ణం:", acres: "ఎకరాలు", locationShort: "ప్రాంతం:", soilType: "నేల రకం:",
    ratings: { low: "తక్కువ", medium: "మధ్యస్థం", high: "ఎక్కువ" }, perHa: "కి.గ్రా./హె.",
    ph_strongly_acidic: "బాగా ఆమ్లం", ph_slightly_acidic: "కొద్దిగా ఆమ్లం", ph_neutral: "తటస్థం", ph_slightly_alkaline: "కొద్దిగా క్షారం", ph_strongly_alkaline: "బాగా క్షారం",
    needTitle: "వేయవలసిన పోషకాలు", buyTitle: "కొనవలసిన ఎరువులు", fert: "ఎరువు", perAcre: "ఎకరాకు (కి.గ్రా.)", total: "మొత్తం (కి.గ్రా.)", why: "కారణం",
    orgTitle: "సేంద్రియ ప్రత్యామ్నాయాలు", orgNote: "వీటిలో ఏదైనా ఒకటి వాడండి; పరిమాణాలు ఆ ఒక్క ఎరువుకే వర్తిస్తాయి. నత్రజని శాతం సాధారణ విలువ; ఎరువు నాణ్యతను బట్టి మారుతుంది.",
    orgUrea: "సేంద్రియ ఎరువుతో యూరియా ఎకరాకు {u} కి.గ్రా.కు తగ్గుతుంది (మీ భూమికి {t} కి.గ్రా.).", perAcreShort: "కి.గ్రా./ఎకరా", totalShort: "కి.గ్రా. మొత్తం",
    careTitle: "నేల సంరక్షణ", howTitle: "ఇది ఎలా లెక్కించారు", method: "పద్ధతి:", baseDose: "ప్రాథమిక మోతాదు:",
    methodText: "భూసార కార్డు స్థాయి (తక్కువ / మధ్యస్థం / ఎక్కువ) ఆధారంగా పంట సాధారణ మోతాదును మారుస్తాం (తక్కువ ×1.25, మధ్యస్థం ×1.0, ఎక్కువ ×0.75). తర్వాత దానిని డీఏపీ, యూరియా, ఎంఓపీగా మారుస్తాం.",
    srcFound: "మూలం ఉంది", srcConfirm: "నిపుణుల పరిశీలన కోసం వేచి ఉంది",
    unsupported: "{crop} కోసం ఎరువుల నియమాలు ఇంకా ధృవీకరించలేదు, కాబట్టి మీ నేల విశ్లేషణ మాత్రమే చూపిస్తున్నాం. మోతాదు కోసం వ్యవసాయ అధికారిని అడగండి.",
    disclaimer: "ఇది భూసార కార్డు ఆధారంగా ఇచ్చిన సాధారణ సలహా. వాడే ముందు స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.",
    listen: "🔊 వినండి", noVoice: "ఈ పరికరంలో ఈ భాషకు వాయిస్ లేదు.", listenIntro: "ఎకరాకు సిఫార్సు చేసిన ఎరువులు",
    sched: "ఎరువులు వేసే షెడ్యూల్", sow: "విత్తిన తేదీ", mk: "షెడ్యూల్ సృష్టించు", basal: "దుక్కిలో", top: "పైపాటు", rem: "రిమైండర్: ",
    enable: "రిమైండర్లు ఆన్ చేయి", test: "టెస్ట్ రిమైండర్", ics: "క్యాలెండర్‌కు జోడించు (.ics)", due: "రేపు వేయాలి: ", nodate: "విత్తిన తేదీ ఎంచుకోండి.",
    schedNeedPlan: "ముందుగా ఎరువుల నియమాలు ఉన్న పంటకు సిఫార్సు పొందండి.", schedNote: "తేదీలు సాధారణ దశల సమయాలు. వ్యవసాయ అధికారితో నిర్ధారించుకోండి. ఈ పేజీ తెరిచి ఉన్నప్పుడు మాత్రమే రిమైండర్లు కనిపిస్తాయి; ఎప్పుడూ రిమైండర్ రావాలంటే షెడ్యూల్‌ను మీ ఫోన్ క్యాలెండర్‌లో జోడించండి (.ics).",
    remOn: "రిమైండర్లు ఆన్ అయ్యాయి.", remOff: "మీ బ్రౌజర్ సెట్టింగ్స్‌లో రిమైండర్లు నిరోధించబడ్డాయి.", remNo: "ఈ బ్రౌజర్ నోటిఫికేషన్లకు మద్దతు ఇవ్వదు.",
    dealers: "దగ్గరలోని ఎరువుల డీలర్లు", near: "నా లొకేషన్ వాడు", sample: "నమూనా జాబితా. మీ డీలర్ల జాబితాతో మార్చండి.", locBlocked: "లొకేషన్ నిరోధించబడింది లేదా అందుబాటులో లేదు.", noGps: "ఈ పరికరం లొకేషన్ ఇవ్వలేదు.", you: "మీరు ఇక్కడ ఉన్నారు", mapMissing: "మ్యాప్ లోడ్ కాలేదు. ఇంటర్నెట్ కనెక్షన్ చూడండి.",
    healthTitle: "🌿 పంట ఆరోగ్య పరిశీలన", healthLead: "మీ రికార్డు కోసం ఫోటో జోడించండి, తర్వాత మొక్కపై కనిపించేది ఎంచుకోండి. ఫోటోను AI విశ్లేషించదు.",
    camera: "📷 కెమెరాతో తీయండి", uploadPhoto: "🖼️ పంట ఫోటో అప్‌లోడ్ చేయండి", symptomLabel: "మీకు ఏమి కనిపిస్తోంది?", pickSymptom: "లక్షణాన్ని ఎంచుకోండి", checkCauses: "🔍 సాధ్యమైన కారణాలు చూడండి",
    causesTitle: "సాధ్యమైన కారణాలు", checkNext: "ఏమి చూడాలి", consult: "ఏదైనా పిచికారీ చేసే ముందు వ్యవసాయ అధికారితో నిర్ధారించుకోండి.", pickFirst: "ముందుగా ఒక లక్షణాన్ని ఎంచుకోండి.", photoSaved: "ఫోటో మీ సూచన కోసం మాత్రమే జోడించాం; దానిని విశ్లేషించలేదు.",
    tipsTitle: "🌾 స్మార్ట్ వ్యవసాయ చిట్కాలు", tips: ["నేలను క్రమం తప్పకుండా పరీక్షించండి.", "నేల పరీక్ష ఫలితాల ప్రకారం ఎరువులు వాడండి.", "మీ పంటకు తగిన ఎరువులను ఎంచుకోండి.", "ఎరువులను అతిగా వాడకండి.", "సలహా కోసం వ్యవసాయ నిపుణులను సంప్రదించండి."],
    chatTitle: "🌱 స్మార్ట్ ఫెర్టి సహాయకుడు", chatHello: "నమస్కారం! మీ వ్యవసాయ ప్రశ్న అడగండి.", chatPh: "మీ వ్యవసాయ ప్రశ్న అడగండి...", send: "పంపండి", youSay: "మీరు: ", bot: "స్మార్ట్ ఫెర్టి: ",
    chatSorry: "క్షమించండి, ఈ ప్రశ్నకు సమాధానం ప్రస్తుతం అందుబాటులో లేదు. దయచేసి మరో వ్యవసాయ ప్రశ్న అడగండి.",
    costTitle: "🧮 ఎరువుల ఖర్చు కాలిక్యులేటర్", fertName: "ఎరువు పేరు:", qtyLabel: "పరిమాణం (కిలోలు):", priceLabel: "కిలోకు ధర (₹):", calc: "ఖర్చు లెక్కించండి",
    costBad: "దయచేసి సరైన పరిమాణం మరియు ధర నమోదు చేయండి.", costTotal: "మొత్తం ఖర్చు: ₹{x}", qtyPh: "పరిమాణం నమోదు చేయండి", pricePh: "ధర నమోదు చేయండి", qtyFromPlan: "మీ ప్రణాళిక నుండి పరిమాణం నింపాం.",
    orgSugTitle: "🌿 సేంద్రియ ఎరువుల సూచనలు", orgSel: "సేంద్రియ ఎరువును ఎంచుకోండి:", orgSelect: "ఎరువును ఎంచుకోండి", orgInfo: "🌿 సేంద్రియ ఎరువు సమాచారం",
    orgForPlan: "మీ ప్రణాళిక ప్రకారం: ఎకరాకు సుమారు {a} కి.గ్రా. ({ac} ఎకరాలకు {t} కి.గ్రా.).",
    vermicompost: "వర్మీ కంపోస్టు", compost: "కంపోస్టు", fym: "పశువుల ఎరువు", neem: "వేప పిండి", green: "పచ్చిరొట్ట ఎరువు",
    organicManure: "సేంద్రియ ఎరువు", calTitle: "📅 పంటల క్యాలెండర్", calLabel: "పంటను ఎంచుకోండి:",
    calNote: "గమనిక: జిల్లాను బట్టి పంట కాలాలు మారవచ్చు.", calNone: "ఈ పంటకు సమయాల సమాచారం ఇంకా అందుబాటులో లేదు.",
    riceCal: ["వరి పంట క్యాలెండర్", "ఖరీఫ్", "విత్తడం: మే–జూన్ | కోత: నవంబర్–డిసెంబర్", "రబీ", "విత్తడం: నవంబర్–డిసెంబర్ | కోత: మార్చి–ఏప్రిల్", "వేసవి", "విత్తడం: మార్చి–ఏప్రిల్"],
    voiceNo: "ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ లేదు. Chrome ప్రయత్నించండి.", voiceFail: "వాయిస్ ఇన్‌పుట్ విఫలమైంది. మళ్లీ ప్రయత్నించండి.", cropNotHeard: "పంట గుర్తించలేకపోయాం. మళ్లీ ప్రయత్నించండి.",
    reportHead: "స్మార్ట్ ఫెర్టి - ఎరువుల రిపోర్ట్", footer: "మూలాలు “ఇది ఎలా లెక్కించారు” కింద ఇచ్చాం.",
    sources: "మూలాలు:", kg: "కి.గ్రా.", mic: "మైక్రోఫోన్ లోపం. మళ్లీ ప్రయత్నించండి."
  }
};

/* ------------------------------ Part B ------------------------------ */

const FIELD_IDS = { N: "nitrogen", P: "phosphorus", K: "potassium", pH: "ph", OC: "organicCarbon" };
const DEALERS = [["Sample dealer 1", 17.09, 82.12], ["Sample dealer 2", 17.02, 82.2], ["Sample dealer 3", 17.15, 82.05], ["Sample dealer 4", 16.99, 82.25], ["Sample dealer 5", 17.2, 82.15]];

let lastPlan = null;   // latest recommendation (language neutral)
let schedule = null;   // {crop, sow, urea, dap, mop}  per acre amounts
let map = null, meMarker = null;
let ocrNote = null;    // {key, vars} so status text can follow the language
let healthPicked = false;

const $ = (id) => document.getElementById(id);
const lang = () => ($("language") ? $("language").value : "en");
const tt = (k) => T[lang()][k];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function toast(msg) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg; el.style.display = "block";
  clearTimeout(toast._t); toast._t = setTimeout(() => { el.style.display = "none"; }, 4500);
}

/* ---- language ---- */
function fillSelect(sel, items, firstLabel) {
  const cur = sel.value;
  sel.innerHTML = `<option value="">${esc(firstLabel)}</option>` + items.map(([v, label]) => `<option value="${esc(v)}">${esc(label)}</option>`).join("");
  sel.value = cur;
}
function changeLanguage() {
  const L = lang(), X = T[L];
  document.documentElement.lang = L;
  try { localStorage.setItem("sf_lang", L); } catch (e) { /* ignore */ }
  document.querySelectorAll("[data-i18n]").forEach((el) => { const v = X[el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
  document.querySelectorAll("[data-ph]").forEach((el) => { el.placeholder = X[el.dataset.ph]; });
  fillSelect($("crop"), CROPS.map(([v, te]) => [v, L === "te" ? te : v]), X.selectCrop);
  fillSelect($("calendarCrop"), CALENDAR_CROPS.map((v) => [v, cropName(L, v)]), X.selectCrop);
  fillSelect($("season"), [["Kharif", X.kharif], ["Rabi", X.rabi]], X.selectSeason);
  fillSelect($("organicType"), ["vermicompost", "compost", "fym", "neem", "green"].map((k) => [k, X[k]]), X.orgSelect);
  fillSelect($("symptom"), Object.keys(SYMPTOMS).map((k) => [k, SYMPTOMS[k].label[L]]), X.pickSymptom);
  const fn = $("fertilizerName"), fcur = fn.value;
  fn.innerHTML = [["Urea", FERT_NAME[L].urea], ["DAP", FERT_NAME[L].dap], ["MOP", FERT_NAME[L].mop], ["Organic", X.organicManure]].map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("");
  if (fcur) fn.value = fcur;
  $("tipsList").innerHTML = X.tips.map((s) => `<li>${esc(s)}</li>`).join("");
  const greet = $("chatGreeting"); if (greet) greet.textContent = X.chatHello;
  showOcrNote(); updatePHScale(); showOrganicSuggestion(); showCropCalendar();
  if ($("symptom").value) analyzeCrop(true);
  if (lastPlan) renderResult();
  renderSchedule(); renderDealerList(); if ($("costResult").dataset.total) $("costResult").innerText = fmt(X.costTotal, { x: Number($("costResult").dataset.total).toFixed(2) });
}

/* ---- form ---- */
function readForm() {
  const v = {}, bad = [], X = tt;
  const defs = [["N", "nitrogen"], ["P", "phosphorus"], ["K", "potassium"], ["pH", "ph"], ["OC", "organicCarbon"], ["area", "area"]];
  defs.forEach(([key, id]) => {
    const el = $(id), raw = el.value.trim(), val = parseFloat(raw), [lo, hi] = LIMITS[key];
    const ok = raw !== "" && !Number.isNaN(val) && val >= lo && val <= hi;
    el.setAttribute("aria-invalid", String(!ok));
    if (!ok) bad.push(`${key === "area" ? tt("areaLabel").replace(/\s*\(.*\)/, "") : key} (${lo}–${hi})`);
    v[key] = val;
  });
  if (!$("crop").value) { bad.unshift(tt("cropLabel")); $("crop").setAttribute("aria-invalid", "true"); } else $("crop").setAttribute("aria-invalid", "false");
  return { v, bad };
}

function recommend() {
  const { v, bad } = readForm();
  const err = $("formError");
  if (bad.length) {
    err.textContent = fmt(tt("fixErr"), { list: bad.join(", ") });
    const first = document.querySelector('[aria-invalid="true"]'); if (first) first.focus();
    return;
  }
  err.textContent = "";
  lastPlan = computePlan($("crop").value, { N: v.N, P: v.P, K: v.K, pH: v.pH, OC: v.OC }, v.area);
  lastPlan.location = $("location").value.trim();
  lastPlan.season = $("season").value;
  renderResult();
  prefillCost();
  showOrganicSuggestion();
  $("result").scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

function gaugeHtml(label, valueText, rating, pos) {
  const X = tt("ratings");
  return `<div class="nutrient-card rate-${rating}"><div class="nc-top"><h3>${esc(label)}</h3><span class="nc-rating">${esc(X[rating])}</span></div>
    <p class="nc-value">${esc(valueText)}</p>
    <div class="strip" aria-hidden="true"><i></i><i></i><i></i><span class="marker" style="left:${(pos * 100).toFixed(1)}%"></span></div></div>`;
}

function renderResult() {
  const p = lastPlan, L = lang(), X = T[L];
  if (!p) return;
  const s = p.soil;
  let h = `<h2>${X.dashTitle}</h2>`;
  if (p.rule) h += `<p><span class="badge ${p.rule.status === "source" ? "found" : "confirm"}">${p.rule.status === "source" ? X.srcFound : X.srcConfirm}</span></p>`;
  h += `<h3 class="inline">${X.crop} ${esc(cropName(L, p.crop))}</h3>`;
  if (p.season) h += `<p>${X.season} ${esc(p.season === "Kharif" ? X.kharif : X.rabi)}</p>`;
  h += `<div class="cards">`;
  h += gaugeHtml(X.N.split(" –")[0], `${num(s.N.value)} ${X.perHa}`, s.N.rating, gaugePos("N", s.N.value));
  h += gaugeHtml(X.P.split(" –")[0], `${num(s.P.value)} ${X.perHa}`, s.P.rating, gaugePos("P", s.P.value));
  h += gaugeHtml(X.K.split(" –")[0], `${num(s.K.value)} ${X.perHa}`, s.K.rating, gaugePos("K", s.K.value));
  h += gaugeHtml(X.OC.split(" –")[0], `${num(s.OC.value, 2)} %`, s.OC.rating, gaugePos("OC", s.OC.value));
  h += `</div><p>${X.land} ${num(p.area)} ${X.acres}</p>`;
  if (p.location) h += `<p>${X.locationShort} ${esc(p.location)}</p>`;
  h += `<p>${X.soilType} ${X["ph_" + p.phClass]} (pH ${num(p.values.pH, 2)})</p>`;

  if (!p.rule) {
    h += `<p class="notice">${esc(fmt(X.unsupported, { crop: cropName(L, p.crop) }))}</p>`;
  } else {
    h += `<h3>${X.needTitle}</h3><div class="rows">`;
    ["N", "P2O5", "K2O"].forEach((k) => {
      h += `<div class="row"><span class="r-name">${NUT_LABEL[L][k]}</span><span class="r-qty">${num(p.doses[k].final)} ${X.perHa}</span><p class="r-why">${esc(doseReason(L, p, k))}</p></div>`;
    });
    h += `</div><h3>${X.buyTitle}</h3><div class="table-wrap"><table><thead><tr><th>${X.fert}</th><th>${X.perAcre}</th><th>${X.total}</th><th>${X.why}</th></tr></thead><tbody>`;
    p.fert.forEach((f) => {
      h += `<tr><td>${esc(FERT_NAME[L][f.key])}</td><td>${num(f.perAcre)}</td><td>${num(f.total)}</td><td>${esc(fertReason(L, f))}</td></tr>`;
    });
    h += `</tbody></table></div>`;
    const o = p.organic;
    h += `<h3>${X.orgTitle}</h3><p>${esc(fmt(MSG[L].organicPlan, { pct: o.sharePct, n: nn(o.nReplaced) }))}</p><ul>`;
    o.sources.forEach((src) => { h += `<li><b>${esc(ORG_NAME[L][src.key])}:</b> ${num(src.perAcre, 0)} ${X.perAcreShort} (${num(src.total, 0)} ${X.totalShort})</li>`; });
    h += `</ul><p>${esc(fmt(X.orgUrea, { u: num(o.ureaPerAcre), t: num(o.ureaTotal) }))}</p><p class="note">${X.orgNote}</p>`;
  }
  h += `<h3>${X.careTitle}</h3><ul>${adviceList(L, p).map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`;
  if (p.rule) {
    h += `<details><summary>${X.howTitle}</summary><p><b>${X.method}</b> ${X.methodText}</p><p><b>${X.baseDose}</b> N ${p.rule.dose[0]}, P₂O₅ ${p.rule.dose[1]}, K₂O ${p.rule.dose[2]} ${X.perHa}. ${esc(p.rule.basis)}</p><p><b>${X.sources}</b></p><ul>`;
    p.rule.src.concat(["shc"]).forEach((id) => { h += `<li><a href="${SOURCES[id].url}" target="_blank" rel="noopener">${esc(SOURCES[id].title)}</a></li>`; });
    h += `</ul></details>`;
  }
  h += `<p class="note">${X.disclaimer}</p>`;
  if (p.rule) h += `<button type="button" class="inline alt" onclick="listen()">${X.listen}</button>`;
  $("result").innerHTML = h;
  $("result").hidden = false;
  $("resultPlaceholder").hidden = true;
}

/* ---- pH scale ---- */
function updatePHScale() {
  const input = $("ph"), ph = Number(input.value), marker = $("phMarker"), status = $("phStatus"), advice = $("phAdvice"), X = tt;
  if (input.value === "" || Number.isNaN(ph) || ph < 0 || ph > 14) {
    status.textContent = X("phEnter"); advice.textContent = X("phAdviceDefault"); marker.style.display = "none"; return;
  }
  marker.style.display = "block"; marker.style.left = (ph / 14 * 100) + "%";
  const cls = phClassOf(ph);
  status.textContent = `${tt("ph_" + cls)} – pH ${ph}`;
  advice.textContent = fmt(MSG[lang()]["ph_" + cls], { ph: String(ph) });
}

/* ---- report ---- */
function downloadReport() {
  if (!lastPlan) { toast(tt("noPlanYet")); return; }
  const p = lastPlan, L = lang(), X = T[L], lines = [X.reportHead, ""];
  lines.push(`${X.crop} ${cropName(L, p.crop)}`);
  if (p.season) lines.push(`${X.season} ${p.season}`);
  if (p.location) lines.push(`${X.locationShort} ${p.location}`);
  lines.push(`${X.land} ${p.area} ${X.acres}`, "");
  [["N", p.soil.N, X.perHa], ["P", p.soil.P, X.perHa], ["K", p.soil.K, X.perHa], ["OC", p.soil.OC, "%"]].forEach(([k, s, u]) => lines.push(`${X[k].split(" –")[0]}: ${s.value} ${u} (${X.ratings[s.rating]})`));
  lines.push(`${X.pH}: ${p.values.pH} (${X["ph_" + p.phClass]})`, "");
  if (!p.rule) lines.push(fmt(X.unsupported, { crop: cropName(L, p.crop) }), "");
  else {
    lines.push(X.needTitle);
    ["N", "P2O5", "K2O"].forEach((k) => { lines.push(`- ${NUT_LABEL[L][k]}: ${nn(p.doses[k].final)} ${X.perHa}. ${doseReason(L, p, k)}`); });
    lines.push("", X.buyTitle);
    p.fert.forEach((f) => lines.push(`- ${FERT_NAME[L][f.key]}: ${nn(f.perAcre)} ${X.perAcreShort}, ${nn(f.total)} ${X.totalShort}. ${fertReason(L, f)}`));
    lines.push("", X.orgTitle, fmt(MSG[L].organicPlan, { pct: p.organic.sharePct, n: nn(p.organic.nReplaced) }));
    p.organic.sources.forEach((s) => lines.push(`- ${ORG_NAME[L][s.key]}: ${num(s.perAcre, 0)} ${X.perAcreShort}, ${num(s.total, 0)} ${X.totalShort}`));
    lines.push("");
  }
  lines.push(X.careTitle); adviceList(L, p).forEach((a) => lines.push("- " + a));
  if (p.rule) { lines.push("", X.sources); p.rule.src.concat(["shc"]).forEach((id) => lines.push(`- ${SOURCES[id].title} ${SOURCES[id].url}`)); }
  lines.push("", X.disclaimer);
  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "Smart-Ferti-Report.txt";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---- soil card OCR ---- */
function showOcrNote() {
  const el = $("ocrResult");
  if (!ocrNote) { el.textContent = ""; return; }
  const X = T[lang()], v = ocrNote.vars || {};
  let msg = fmt(X[ocrNote.key], { n: v.n, list: (v.missing || []).map((k) => X[k].split(" –")[0]).join(", ") });
  if (ocrNote.extra) msg += " " + fmt(X[ocrNote.extra], { list: (v.missing || []).map((k) => X[k].split(" –")[0]).join(", ") });
  el.textContent = msg; el.className = "status " + (ocrNote.cls || "");
}
function onSoilCardChosen() {
  const file = $("soilCardInput").files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { ocrNote = { key: "notImage", cls: "err" }; showOcrNote(); return; }
  const preview = $("soilCardPreview");
  preview.src = URL.createObjectURL(file); preview.style.display = "block";
  readSoilCard();
}
async function readSoilCard() {
  const file = $("soilCardInput").files[0];
  if (!file) { ocrNote = { key: "ocrPickFirst", cls: "err" }; showOcrNote(); return; }
  if (typeof Tesseract === "undefined") { ocrNote = { key: "ocrNoLib", cls: "err" }; showOcrNote(); return; }
  ocrNote = { key: "ocrReading" }; showOcrNote();
  let worker = null;
  try {
    worker = await Tesseract.createWorker("eng");
    const { data: { text } } = await worker.recognize(file);
    const parsed = parseCardText(text), keys = Object.keys(parsed.values);
    Object.keys(FIELD_IDS).forEach((k) => $(FIELD_IDS[k]).classList.remove("from-photo"));
    keys.forEach((k) => { const el = $(FIELD_IDS[k]); el.value = parsed.values[k]; el.classList.add("from-photo"); });
    updatePHScale();
    ocrNote = keys.length
      ? { key: "ocrFound", cls: "ok", vars: { n: keys.length, missing: parsed.missing }, extra: parsed.missing.length ? "ocrMissing" : null }
      : { key: "ocrNone", cls: "err" };
  } catch (error) {
    console.error(error);
    ocrNote = { key: "ocrFail", cls: "err" };
  } finally {
    if (worker) { try { await worker.terminate(); } catch (e) { /* ignore */ } }
  }
  showOcrNote();
}

/* ---- voice input (crop) ---- */
function startVoiceInput(fieldId) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast(tt("voiceNo")); return; }
  const rec = new SR();
  rec.lang = lang() === "te" ? "te-IN" : "en-IN";
  rec.onresult = (event) => {
    let said = event.results[0][0].transcript.trim();
    if (fieldId !== "crop") return;
    const teMap = Object.fromEntries(CROPS.map(([en, te]) => [te, en]));
    said = teMap[said] || TELUGU_CROP_ALIASES[said] || said;
    const sel = $("crop"), opt = [...sel.options].find((o) => o.value.toLowerCase() === said.toLowerCase());
    if (opt) { sel.value = opt.value; } else toast(tt("cropNotHeard"));
  };
  rec.onerror = () => toast(tt("voiceFail"));
  rec.start();
}

/* ---- text to speech ---- */
function speak(text) {
  if (!window.speechSynthesis) { toast(tt("noVoice")); return; }
  const code = lang() === "te" ? "te-IN" : "en-IN", u = new SpeechSynthesisUtterance(text);
  u.lang = code;
  const voices = speechSynthesis.getVoices();
  if (voices.length && !voices.some((v) => v.lang.replace("_", "-").toLowerCase().startsWith(code.slice(0, 2)))) toast(tt("noVoice"));
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function listen() {
  if (!lastPlan || !lastPlan.rule) return;
  const L = lang(), p = lastPlan;
  const parts = p.fert.map((f) => `${FERT_NAME[L][f.key].replace(/\s*\(.*\)/, "")} ${nn(f.perAcre)} ${L === "te" ? "కిలోలు ఎకరాకు" : "kg per acre"}`);
  speak(`${cropName(L, p.crop)}. ${tt("listenIntro")}: ${parts.join(", ")}. ${fmt(MSG[L]["ph_" + p.phClass], { ph: String(p.values.pH) })}`);
}

/* ---- application schedule + reminders ---- */
const isoDate = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmtDate = (d) => d.toLocaleDateString(lang() === "te" ? "te-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });
function stagesOf(s) {
  return RULES[s.crop].stages.map(([day, fn, fp, fk], i) => ({ i, date: addDays(new Date(s.sow + "T00:00"), day), urea: s.urea * fn, dap: s.dap * fp, mop: s.mop * fk }));
}
function stageLabel(s) { return s.i === 0 ? tt("basal") : `${tt("top")} ${s.i}`; }
function stageDesc(s) {
  const L = lang(), out = [];
  [["urea", "urea"], ["dap", "dap"], ["mop", "mop"]].forEach(([k, f]) => { if (s[k] > 0.05) out.push(`${FERT_NAME[L][f].replace(/\s*\(.*\)/, "")} ${s[k].toFixed(1)} ${tt("kg")}`); });
  return out.join(", ");
}
function mkSched() {
  if (!lastPlan || !lastPlan.rule) { toast(tt("schedNeedPlan")); return; }
  if (!$("sowDate").value) { toast(tt("nodate")); return; }
  const f = Object.fromEntries(lastPlan.fert.map((x) => [x.key, x.perAcre]));
  schedule = { crop: lastPlan.crop, sow: $("sowDate").value, urea: f.urea || 0, dap: f.dap || 0, mop: f.mop || 0 };
  try { localStorage.setItem("sf_sched", JSON.stringify(schedule)); } catch (e) { /* ignore */ }
  renderSchedule();
}
function renderSchedule() {
  const ul = $("stages");
  if (!schedule) { ul.innerHTML = ""; return; }
  ul.innerHTML = stagesOf(schedule).map((s) => `<li><b>${esc(stageLabel(s))}: ${esc(fmtDate(s.date))}</b> (${esc(tt("rem"))}${esc(fmtDate(addDays(s.date, -1)))})<br>${esc(stageDesc(s))} <span class="note">${esc(tt("perAcreShort"))}</span></li>`).join("");
}
function askNotif() {
  if (!("Notification" in window)) { toast(tt("remNo")); return; }
  Notification.requestPermission().then((p) => toast(p === "granted" ? tt("remOn") : tt("remOff")));
}
function notifyStage(s) {
  const msg = tt("due") + stageLabel(s) + ": " + stageDesc(s);
  if ("Notification" in window && Notification.permission === "granted") new Notification("Smart Ferti", { body: msg }); else toast(msg);
}
function testReminder() { if (!schedule) { toast(tt("nodate")); return; } notifyStage(stagesOf(schedule)[0]); }
function checkReminders() {
  if (!schedule || !RULES[schedule.crop]) return;
  const today = isoDate(new Date());
  stagesOf(schedule).forEach((s) => {
    if (isoDate(addDays(s.date, -1)) !== today) return;
    const key = "sf_n_" + schedule.sow + "_" + s.i;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch (e) { /* ignore */ }
    notifyStage(s);
  });
}
function downloadIcs() {
  if (!schedule) { toast(tt("nodate")); return; }
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  let o = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//SmartFerti//EN\r\n";
  stagesOf(schedule).forEach((s) => {
    o += `BEGIN:VEVENT\r\nUID:sf-${schedule.sow}-${s.i}@smartferti\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${isoDate(s.date).replace(/-/g, "")}\r\nSUMMARY:Smart Ferti - ${stageLabel(s)}\r\nDESCRIPTION:${stageDesc(s)} per acre\r\nBEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:Fertilizer due tomorrow\r\nEND:VALARM\r\nEND:VEVENT\r\n`;
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([o + "END:VCALENDAR"], { type: "text/calendar" })); a.download = "smart-ferti.ics";
  document.body.appendChild(a); a.click(); a.remove();
}

/* ---- dealers map ---- */
function km(a, b, c, d) {
  const r = (x) => x * Math.PI / 180, h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
let userPos = null;
function renderDealerList() {
  let list = DEALERS.map(([n, a, b]) => ({ n, a, b }));
  if (userPos) { list.forEach((x) => { x.d = km(userPos[0], userPos[1], x.a, x.b); }); list.sort((x, y) => x.d - y.d); }
  $("dealerList").innerHTML = list.map((x) => `<li>${esc(x.n)}${x.d != null ? ` (${x.d.toFixed(1)} km)` : ""}</li>`).join("");
}
function initMap() {
  if (typeof L === "undefined") { $("map").innerHTML = `<p class="note pad">${esc(tt("mapMissing"))}</p>`; return; }
  map = L.map("map").setView([17.07, 82.13], 10);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map);
  DEALERS.forEach((x) => L.marker([x[1], x[2]]).addTo(map).bindPopup(x[0]));
}
function useMyLocation() {
  if (!navigator.geolocation) { toast(tt("noGps")); return; }
  navigator.geolocation.getCurrentPosition((p) => {
    userPos = [p.coords.latitude, p.coords.longitude];
    if (map) { if (meMarker) meMarker.remove(); meMarker = L.circleMarker(userPos, { radius: 8, color: "#b91c1c" }).addTo(map).bindPopup(tt("you")); map.setView(userPos, 11); }
    renderDealerList();
  }, () => toast(tt("locBlocked")));
}

/* ---- crop health check (symptom based; the photo is NOT analysed) ---- */
function previewCropImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { toast(tt("notImage")); return; }
  const preview = $("cropPreview");
  preview.src = URL.createObjectURL(file); preview.style.display = "block";
  healthPicked = true;
}
function analyzeCrop(quiet) {
  const key = $("symptom").value, out = $("diseaseResult"), L = lang(), X = T[L];
  if (!key) { if (!quiet) out.innerHTML = `<p class="err">${X.pickFirst}</p>`; return; }
  const s = SYMPTOMS[key];
  out.innerHTML = (healthPicked ? `<p class="note">${X.photoSaved}</p>` : "") +
    `<h3>${X.causesTitle}</h3><p>${esc(s.cause[L])}</p><h3>${X.checkNext}</h3><p>${esc(s.check[L])}</p><p class="note">${X.consult}</p>`;
}

/* ---- chatbot ---- */
function addChat(cls, text) {
  const p = document.createElement("p");
  p.className = cls; p.textContent = text;
  $("chatMessages").appendChild(p);
  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}
function sendMessage() {
  const input = $("chatInput"), raw = input.value.trim();
  if (!raw) return;
  const L = lang(), X = T[L], match = findTopic(raw);
  addChat("user-message", X.youSay + raw);
  addChat("bot-message", X.bot + (match ? match[L] : X.chatSorry));
  input.value = "";
}
function startChatMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast(tt("voiceNo")); return; }
  const rec = new SR();
  rec.lang = lang() === "te" ? "te-IN" : "en-IN"; rec.continuous = false; rec.interimResults = false;
  rec.onresult = (e) => { $("chatInput").value = e.results[0][0].transcript; sendMessage(); };
  rec.onerror = () => toast(tt("mic"));
  rec.start();
}

/* ---- cost calculator ---- */
function prefillCost() {
  if (!lastPlan || !lastPlan.rule) return;
  const map = { Urea: "urea", DAP: "dap", MOP: "mop" }, k = map[$("fertilizerName").value];
  const f = k && lastPlan.fert.find((x) => x.key === k);
  if (f) { $("fertilizerQuantity").value = Number(f.total.toFixed(1)); $("costHint").textContent = tt("qtyFromPlan"); } else $("costHint").textContent = "";
}
function calculateCost() {
  const q = Number($("fertilizerQuantity").value), pr = Number($("fertilizerPrice").value), out = $("costResult");
  if (!(q > 0) || !(pr > 0)) { out.innerText = tt("costBad"); delete out.dataset.total; return; }
  const total = q * pr;
  out.dataset.total = total;
  out.innerText = fmt(tt("costTotal"), { x: total.toFixed(2) });
}

/* ---- organic suggestions + crop calendar ---- */
function showOrganicSuggestion() {
  const type = $("organicType").value, out = $("organicResult"), L = lang();
  if (!type) { out.innerHTML = ""; return; }
  let h = `<h3>${tt("orgInfo")}</h3><p>${esc(ORGANIC_INFO[type][L])}</p>`;
  if (lastPlan && lastPlan.rule && ORGANIC_PLAN_KEY[type]) {
    const src = lastPlan.organic.sources.find((s) => s.key === ORGANIC_PLAN_KEY[type]);
    h += `<p><b>${esc(fmt(tt("orgForPlan"), { a: num(src.perAcre, 0), t: num(src.total, 0), ac: num(lastPlan.area) }))}</b></p>`;
  }
  out.innerHTML = h;
}
function showCropCalendar() {
  const crop = $("calendarCrop").value, out = $("calendarResul
