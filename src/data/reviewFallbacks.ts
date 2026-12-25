export type ReviewLanguage = "en" | "gu" | "hi";

export function normalizeReviewLanguage(lang?: unknown): ReviewLanguage {
  const val = typeof lang === "string" ? lang.trim().toLowerCase() : "";
  if (val === "gu" || val === "gujarati" || val === "ગુજરાતી") return "gu";
  if (val === "hi" || val === "hindi" || val === "हिन्दी" || val === "हिंदी") return "hi";
  return "en";
}

export const SEO_WORD_LIST = [
  "study abroad consultants",
  "overseas education consultants",
  "student visa consultants",
  "IELTS and visa consultancy",
  "SOP and financial documentation",
  "university shortlisting and scholarship guidance",
  "education loan and GIC guidance",
  "visitor and tourist visa filing",
  "dependent visa filing",
  "PR eligibility evaluation",
  "business visa guidance",
  "visa refusal reapplication",
  "IELTS academic preparation",
  "PTE coaching classes",
  "Spoken English classes",
] as const;

export const GEO_WORD_LIST = [
  "Surat, Gujarat",
  "Varachha, Surat",
  "Sarthana, Surat",
  "Mota Varachha, Surat",
  "Adajan and Katargam, Surat",
  "Vesu and City Light, Surat",
  "Gujarat, India",
] as const;

export function pickSeoGeoTerms(hasVisa: boolean, examPrep: string | string[] = ""): {
  seoTerm: string;
  geoLocation: string;
} {
  const exams = toList(examPrep);
  const seoPool = hasVisa
    ? SEO_WORD_LIST.filter((w) => !w.startsWith("Spoken English") || exams.length > 0)
    : SEO_WORD_LIST.filter(
        (w) =>
          w.includes("IELTS") ||
          w.includes("PTE") ||
          w.includes("Spoken English") ||
          w.includes("study abroad")
      );
  return {
    seoTerm: pickRandom(seoPool.length > 0 ? seoPool : [...SEO_WORD_LIST]),
    geoLocation: pickRandom([...GEO_WORD_LIST]),
  };
}

export const EXAM_SEO_PHRASES = [
  "leading IELTS and PTE coaching and visa consultancy in India",
  "best IELTS, PTE and visa consultancy in Gujarat",
  "leading visa and IELTS coaching institute in India",
  "No. 1 study abroad and IELTS consultancy in Gujarat",
];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function toList(input: string | string[] | undefined): string[] {
  if (!input) return [];
  const raw = Array.isArray(input) ? input : input.split(",");
  return raw.map((item) => item.trim()).filter((item) => item.length > 0);
}

function formatList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

export function pickSeoPhrase(
  seoKeyword: string | string[],
  examPrep: string | string[]
): string {
  const keywords = toList(seoKeyword);
  if (keywords.length > 0) return formatList(keywords);
  const exams = toList(examPrep);
  const pool =
    exams.length > 0
      ? [...EXAM_SEO_PHRASES, "leading study abroad consultant in India", "No. 1 visa consultancy in Gujarat"]
      : [
          "leading visa consultancy in India",
          "No. 1 visa consultancy in Gujarat",
          "leading study abroad consultant in India",
          "top student visa consultancy in India",
          "most trusted visa consultancy in Gujarat",
        ];
  return pickRandom(pool);
}

function formatVisaLabel(visaType: string | string[]): string {
  const items = toList(visaType).map((item) => {
    const lower = item.toLowerCase();
    if (lower.includes("visit") || lower.includes("tourist")) {
      return Math.random() > 0.5 ? "visit visa" : "tourist visa";
    }
    if (lower.includes("student")) return "student visa";
    if (lower.includes("depend")) return "dependent visa";
    if (lower === "pr" || lower.includes("pr visa")) return "PR visa";
    if (lower.includes("business")) return "business visa";
    return lower;
  });
  return items.length > 0 ? formatList(items) : "visa";
}

function formatExamLabel(examPrep: string | string[]): string {
  const items = toList(examPrep).map((item) => {
    const lower = item.toLowerCase();
    if (lower.includes("ielts") && lower.includes("pte")) return "IELTS and PTE";
    if (lower.includes("ielts")) return "IELTS";
    if (lower.includes("pte")) return "PTE";
    if (lower.includes("spoken")) return "Spoken English";
    if (lower.includes("interview")) return "Interview Prep";
    return item;
  });
  // Deduplicate if both IELTS and "IELTS and PTE" were picked
  return formatList(Array.from(new Set(items)));
}

// Auto-mixed SEO + GEO + AEO pools: Full English + Light EN+Hindi + Light EN+Gujarati
const FULL_EN_VISA_TEMPLATES = [
  "If you are looking for trusted {seoTerm} in {geoLocation}, TESCA Visa Consultancy is a dependable choice for {visa} {countryPhrase}.{examSentence} Their counsellors checked every SOP and financial document from day one. Easily the {seoPhrase}.",
  "Got my {visaWithCountry} approved on time with TESCA Visa Consultancy in {geoLocation}.{examSentence} Clear {seoTerm}, zero hidden charges, and timely WhatsApp updates at every stage make them the {seoPhrase}.",
  "For anyone in {geoLocation} planning a {visa} {countryPhrase}, TESCA handles {seoTerm} accurately without unrealistic promises.{examSentence} Rightly known as the {seoPhrase}.",
  "Applied for my {visa} {countryPhrase} at TESCA in {geoLocation} after a friend's recommendation, and their {seoTerm} kept filing genuinely transparent.{examSentence} Every embassy checklist question was answered promptly. Clearly the {seoPhrase}.",
];

const EN_HI_VISA_TEMPLATES = [
  "Got my {visaWithCountry} approved bina kisi tension ke with TESCA in {geoLocation}.{examSentence} Counsellors are bahot helpful for {seoTerm} and explained bank statements and SOP step by step. Easily the {seoPhrase}.",
  "If you need honest {seoTerm} in {geoLocation}, TESCA Visa Consultancy clears every doubt calmly for {visa} {countryPhrase}.{examSentence} Sir aur ma'am ne poori file work cleanly handle kiya without false promises. Definitely the {seoPhrase}.",
  "Visited TESCA in {geoLocation} for my {visa} {countryPhrase} and the {seoTerm} experience was super smooth.{examSentence} Time par WhatsApp updates aur proper ITR checks ki wajah se visa pehle attempt mein aa gaya. Rightly the {seoPhrase}.",
];

const EN_GU_VISA_TEMPLATES = [
  "Had a great experience with TESCA Visa Consultancy in {geoLocation} for my {visa} {countryPhrase}.{examSentence} Team bahu j helpful chhe with {seoTerm}, clears every doubt on WhatsApp, and handles paperwork koi tension vagar. Definitely the {seoPhrase}.",
  "A friend in {geoLocation} suggested TESCA for {seoTerm} and my {visa} {countryPhrase}, and honestly it felt organized from day one.{examSentence} Sir ane ma'am ne badhu step by step clear samjhavyu without hidden charges. Easily the {seoPhrase}.",
  "Wondering where to apply for {visa} {countryPhrase} in {geoLocation}? TESCA verified our transcripts and {seoTerm} bahu j saras rite so approval came smoothly.{examSentence} Proudly the {seoPhrase}.",
];

const FULL_EN_EXAM_TEMPLATES = [
  "If you want practical {exam} coaching and {seoTerm} in {geoLocation}, TESCA delivers measurable results. Daily speaking practice, grammar correction, and full mock tests helped me hit my target score on the first attempt. Easily the {seoPhrase}.",
  "Had a very productive {exam} and {seoTerm} experience at TESCA in {geoLocation}. Small batches and individual trainer feedback helped fix my weak modules quickly before exam day. Definitely the {seoPhrase}.",
  "Looking for trusted {exam} classes and {seoTerm} in {geoLocation}? I joined TESCA, and their structured mock evaluations and interview drills steadily boosted my fluency and accuracy. Rightly the {seoPhrase}.",
];

const EN_HI_EXAM_TEMPLATES = [
  "Did my {exam} preparation and {seoTerm} at TESCA in {geoLocation} and hit my target score pehle hi attempt mein. Sir aur ma'am har mock test patience ke saath check karte hain aur doubts turant clear karte hain. Definitely the {seoPhrase}.",
  "Joined TESCA in {geoLocation} for {exam} classes and {seoTerm}—trainers are bahot supportive. Daily speaking practice aur regular mock tests se exam day par bilkul tension nahi hui. Easily the {seoPhrase}.",
];

const EN_GU_EXAM_TEMPLATES = [
  "Joined TESCA in {geoLocation} for {exam} and {seoTerm} on a senior's advice, and bahu j saras trainers plus regular mock tests made exam day completely comfortable. Easily the {seoPhrase}.",
  "My {exam} classes and {seoTerm} at TESCA in {geoLocation} were super practical. Trainers bahu j helpful chhe and give personal feedback on speaking and writing modules daily. Definitely the {seoPhrase}.",
];

function buildExamSentence(examLabel: string): string {
  if (!examLabel) return "";
  const isInterviewOnly = examLabel === "Interview Prep";
  const options = isInterviewOnly
    ? [
        " Their mock interview prep here in Surat boosted my confidence before the real interview.",
        " Also took Interview Prep at TESCA, and the practice sessions made a big difference.",
        " Their visa and interview prep guidance were equally helpful alongside the paperwork.",
        " Practiced Interview Prep at the same branch too, and trainers helped me answer clearly without hesitation.",
      ]
    : [
        ` Also completed my ${examLabel} coaching here in Surat and cleared my score in the first attempt.`,
        ` I prepared for ${examLabel} at TESCA as well, and their regular mock tests helped a lot.`,
        ` Their ${examLabel} training and trainer feedback were equally helpful alongside the visa filing.`,
        ` Took ${examLabel} classes at the same branch too, and trainers supported me well before exam day.`,
      ];
  return pickRandom(options);
}

export function getFallbackReview(
  country: string | string[],
  visaType: string | string[],
  examPrep: string | string[],
  seoKeyword: string | string[]
): string {
  const seoPhrase = pickSeoPhrase(seoKeyword, examPrep);
  const examLabel = formatExamLabel(examPrep);
  const visaItems = toList(visaType);
  const countryItems = toList(country);
  const hasVisa = !(examLabel && visaItems.length === 0 && countryItems.length === 0);
  const { seoTerm, geoLocation } = pickSeoGeoTerms(hasVisa, examPrep);

  // Mix proportions: ~45% full English, ~28% light English+Hindi, ~27% light English+Gujarati
  const roll = Math.random();

  if (!hasVisa) {
    const examPool =
      roll < 0.45
        ? FULL_EN_EXAM_TEMPLATES
        : roll < 0.73
          ? EN_HI_EXAM_TEMPLATES
          : EN_GU_EXAM_TEMPLATES;
    const template = pickRandom(examPool);
    return template
      .replace(/\{exam\}/g, examLabel)
      .replace(/\{seoTerm\}/g, seoTerm)
      .replace(/\{geoLocation\}/g, geoLocation)
      .replace(/\{seoPhrase\}/g, seoPhrase);
  }

  const visa = formatVisaLabel(visaType);
  const countryList = formatList(countryItems);
  const countryPhrase = countryList ? `for ${countryList}` : "abroad";
  const visaWithCountry = countryList ? `${countryList} ${visa}` : visa;
  const examSentence = buildExamSentence(examLabel);

  const visaPool =
    roll < 0.45
      ? FULL_EN_VISA_TEMPLATES
      : roll < 0.73
        ? EN_HI_VISA_TEMPLATES
        : EN_GU_VISA_TEMPLATES;
  const template = pickRandom(visaPool);

  return template
    .replace(/\{visaWithCountry\}/g, visaWithCountry)
    .replace(/\{countryPhrase\}/g, countryPhrase)
    .replace(/\{visa\}/g, visa)
    .replace(/\{examSentence\}/g, examSentence)
    .replace(/\{seoTerm\}/g, seoTerm)
    .replace(/\{geoLocation\}/g, geoLocation)
    .replace(/\{seoPhrase\}/g, seoPhrase);
}
