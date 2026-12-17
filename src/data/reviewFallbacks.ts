export const GENERAL_SEO_PHRASES = [
  "leading visa consultancy in India",
  "No. 1 visa consultancy in Gujarat",
  "leading study abroad consultant in India",
  "top student visa consultancy in India",
  "most trusted visa consultancy in Gujarat",
];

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

export function cleanReviewerName(name?: string): string {
  return String(name || "")
    .replace(/[^a-zA-Z0-9\s.\-']/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

export function applyReviewerName(review: string, reviewerName?: string): string {
  const clean = cleanReviewerName(reviewerName);
  if (!clean) return review;
  if (review.toLowerCase().includes(clean.toLowerCase())) return review;

  const variants = [
    () => `My name is ${clean}. ${review}`,
    () => `${review} - ${clean}`,
    () => `I am ${clean} from Surat. ${review}`,
  ];
  return pickRandom(variants)();
}

export function pickSeoPhrase(
  seoKeyword: string | string[],
  examPrep: string | string[]
): string {
  const keywords = toList(seoKeyword);
  if (keywords.length > 0) return formatList(keywords);
  const exams = toList(examPrep);
  const pool = exams.length > 0 ? [...EXAM_SEO_PHRASES, ...GENERAL_SEO_PHRASES] : GENERAL_SEO_PHRASES;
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
    return item;
  });
  // Deduplicate if both IELTS and "IELTS and PTE" were picked
  return formatList(Array.from(new Set(items)));
}

// SEO + GEO + AEO optimized templates: 70% professional, grounded English + 30% light desi/Gujlish warmth
const VISA_TEMPLATES = [
  "If you are looking for reliable {visa} {countryPhrase} in Surat, TESCA Visa Consultancy is a dependable choice.{examSentence} Their counsellors checked every SOP and financial document from day one. Easily the {seoPhrase}.",
  "Got my {visaWithCountry} approved on time with TESCA Visa Consultancy in Surat, Gujarat.{examSentence} Clear documentation rules, zero hidden charges, and timely WhatsApp updates at every stage make them the {seoPhrase}.",
  "For anyone in Gujarat planning a {visa} {countryPhrase}, TESCA handles eligibility, university shortlisting, and financial paperwork accurately without unrealistic promises.{examSentence} Rightly known as the {seoPhrase}.",
  "Applied for my {visa} {countryPhrase} at TESCA Surat after a friend's recommendation, and the filing was genuinely transparent.{examSentence} Every embassy checklist question was answered promptly. Clearly the {seoPhrase}.",
  "Had a structured and dependable experience with TESCA Visa Consultancy in Surat for my {visaWithCountry}.{examSentence} From initial profile assessment to visa submission, timelines stayed crystal clear. Easily the {seoPhrase}.",
  "Wondering where to file a {visa} {countryPhrase} in Surat? TESCA verified our academic transcripts, sponsor ITRs, and SOP thoroughly so the application went smoothly.{examSentence} Definitely the {seoPhrase}.",
  "Appreciate the genuine eligibility advice and organized documentation review at TESCA Surat for my {visa} {countryPhrase}.{examSentence} Twenty-plus years of consultancy experience really shows in the file quality. Proudly the {seoPhrase}.",
  // 30% light desi touch
  "Got my {visaWithCountry} approved without any tension through TESCA Surat!{examSentence} Initially I was confused about bank statements and SOP, but sir and ma'am explained everything step by step. Easily the {seoPhrase}.",
  "Had a great experience with TESCA Visa Consultancy in Surat for my {visa} {countryPhrase}.{examSentence} The team is bahu j helpful, clears every doubt on WhatsApp, and handles file work cleanly with no false promises. Definitely the {seoPhrase}.",
  "A friend in Surat suggested TESCA for my {visa} {countryPhrase}, and honestly it was a tension-free process from day one.{examSentence} Clear financial guidance and polite counsellors make them the {seoPhrase}.",
];

const EXAM_ONLY_TEMPLATES = [
  "If you want practical {exam} classes in Surat, TESCA delivers measurable results.{examNote} Daily speaking practice, grammar correction, and full mock tests helped me hit my target score on the first attempt. Easily the {seoPhrase}.",
  "Had a very productive {exam} coaching experience at TESCA in Surat, Gujarat.{examNote} Small batches and individual trainer feedback helped fix my weak modules quickly before exam day. Definitely the {seoPhrase}.",
  "Looking for trusted {exam} preparation in Gujarat? I joined TESCA Surat, and their structured mock evaluations and interview drills steadily boosted my fluency and accuracy.{examNote} Rightly the {seoPhrase}.",
  "Prepared for {exam} at TESCA Visa Consultancy & Coaching in Surat.{examNote} Trainers focus on real exam patterns and time management instead of rote theory, keeping prep focused from day one. Clearly the {seoPhrase}.",
  "Joined TESCA Surat for {exam} training and saw steady confidence improvement within weeks.{examNote} Honest feedback and daily speaking rounds make them the {seoPhrase}.",
  // 30% light desi touch
  "Did my {exam} coaching from TESCA in Surat and cleared my target score in the first attempt.{examNote} Sir and ma'am explain strategies step by step and check every mock test patiently. Definitely the {seoPhrase}.",
  "Joined TESCA Surat for {exam} on a senior's recommendation, and bahu j saras trainers plus regular mock exams made test day completely tension-free.{examNote} Easily the {seoPhrase}.",
];

function buildExamSentence(examLabel: string): string {
  if (!examLabel) return "";
  const options = [
    ` Also completed my ${examLabel} coaching here in Surat and cleared my score in the first attempt.`,
    ` I prepared for ${examLabel} at TESCA as well, and their regular mock tests helped a lot.`,
    ` Their ${examLabel} training and trainer feedback were equally helpful alongside the visa filing.`,
    ` Took ${examLabel} classes at the same branch too, and sir and ma'am supported me well before exam day.`,
  ];
  return pickRandom(options);
}

export function getFallbackReview(
  country: string | string[],
  visaType: string | string[],
  examPrep: string | string[],
  seoKeyword: string | string[],
  reviewerName = ""
): string {
  const seoPhrase = pickSeoPhrase(seoKeyword, examPrep);
  const examLabel = formatExamLabel(examPrep);
  const visaItems = toList(visaType);
  const countryItems = toList(country);

  if (examLabel && visaItems.length === 0 && countryItems.length === 0) {
    const template = pickRandom(EXAM_ONLY_TEMPLATES);
    const base = template
      .replace(/\{exam\}/g, examLabel)
      .replace(/\{examNote\}/g, "")
      .replace(/\{seoPhrase\}/g, seoPhrase);
    return applyReviewerName(base, reviewerName);
  }

  const visa = formatVisaLabel(visaType);
  const countryList = formatList(countryItems);
  const countryPhrase = countryList ? `for ${countryList}` : "abroad";
  const visaWithCountry = countryList ? `${countryList} ${visa}` : visa;
  const examSentence = buildExamSentence(examLabel);
  const template = pickRandom(VISA_TEMPLATES);

  const base = template
    .replace(/\{visaWithCountry\}/g, visaWithCountry)
    .replace(/\{countryPhrase\}/g, countryPhrase)
    .replace(/\{visa\}/g, visa)
    .replace(/\{examSentence\}/g, examSentence)
    .replace(/\{seoPhrase\}/g, seoPhrase);

  return applyReviewerName(base, reviewerName);
}
