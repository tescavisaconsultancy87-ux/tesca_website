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

// 70% professional, grounded English + 30% light desi/Hinglish/Gujlish warmth
const VISA_TEMPLATES = [
  "Had a very smooth and well-organized experience with TESCA for my {visa} {countryPhrase}.{examSentence} Their counsellors explained every document and SOP requirement clearly from day one. Easily the {seoPhrase}.",
  "Got my {visaWithCountry} approved on time thanks to TESCA Visa Consultancy.{examSentence} Transparent process, honest guidance, and consistent WhatsApp updates at every stage. Definitely the {seoPhrase}.",
  "Highly satisfied with TESCA for handling our {visa} {countryPhrase}.{examSentence} The team reviews financial and academic paperwork carefully without making unrealistic promises. Rightly known as the {seoPhrase}.",
  "Applied for my {visa} {countryPhrase} through TESCA after a friend's recommendation, and the support was genuinely reliable.{examSentence} Every call and document query was answered promptly. Clearly the {seoPhrase}.",
  "Very professional and dependable guidance from TESCA for my {visaWithCountry}.{examSentence} From initial eligibility check to final submission, the process stayed transparent and organized. Easily the {seoPhrase}.",
  "TESCA handled my {visa} {countryPhrase} application with great clarity and attention to detail.{examSentence} Their team keeps you informed throughout the filing, which makes the process much easier. Definitely the {seoPhrase}.",
  "Appreciate the genuine advice and structured documentation support I received at TESCA for my {visa} {countryPhrase}.{examSentence} Zero hidden fees and clear timelines from start to finish. Proudly the {seoPhrase}.",
  // 30% light desi touch
  "Got my {visaWithCountry} approved without any tension!{examSentence} Initially I was confused about financial documents, but sir and ma'am explained everything step by step. Easily the {seoPhrase}.",
  "Had a great experience with TESCA for my {visa} {countryPhrase}.{examSentence} The staff is bahu j helpful, always picks up calls, and handles file work cleanly with no false promises. Definitely the {seoPhrase}.",
  "A friend in Surat suggested TESCA for my {visa} {countryPhrase}, and honestly it was a tension-free process.{examSentence} Polite team and clear guidance from day one, no doubt the {seoPhrase}.",
];

const EXAM_ONLY_TEMPLATES = [
  "Completed my {exam} preparation at TESCA and achieved my target score on the first attempt. Daily speaking practice and structured mock tests made a noticeable difference. Easily the {seoPhrase}.",
  "Very good coaching experience for {exam} at TESCA. The trainers give individual feedback on weak areas and focus on practical exam strategies. Definitely the {seoPhrase}.",
  "Joined TESCA for {exam} coaching, and the faculty's personal attention helped improve my fluency and confidence steadily. Well-planned mock tests and honest evaluation. Rightly the {seoPhrase}.",
  "Had a productive experience preparing for {exam} at TESCA. Small batch sizes and regular feedback sessions kept my preparation focused until exam day. Clearly the {seoPhrase}.",
  "Appreciate the supportive trainers at TESCA for {exam} classes. They break down every module clearly and help you practice consistently without pressure. Easily the {seoPhrase}.",
  // 30% light desi touch
  "Did my {exam} coaching from TESCA and scored well in my first attempt.{examNote} Sir and ma'am explain strategies step by step and clear every doubt patiently. Definitely the {seoPhrase}.",
  "Joined TESCA for {exam} on a senior's recommendation, and bahu j saras trainers plus regular mock tests made exam day completely tension-free. Easily the {seoPhrase}.",
];

function buildExamSentence(examLabel: string): string {
  if (!examLabel) return "";
  const options = [
    ` Also completed my ${examLabel} coaching here and cleared my score in the first attempt.`,
    ` I prepared for ${examLabel} at TESCA as well, and their regular mock tests helped a lot.`,
    ` Their ${examLabel} training and trainer feedback were equally helpful alongside the visa filing.`,
    ` Took ${examLabel} classes here too, and sir and ma'am supported me well before exam day.`,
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

  if (examLabel && visaItems.length === 0 && countryItems.length === 0) {
    const template = pickRandom(EXAM_ONLY_TEMPLATES);
    return template
      .replace("{exam}", examLabel)
      .replace("{examNote}", "")
      .replace("{seoPhrase}", seoPhrase);
  }

  const visa = formatVisaLabel(visaType);
  const countryList = formatList(countryItems);
  const countryPhrase = countryList ? `for ${countryList}` : "abroad";
  const visaWithCountry = countryList ? `${countryList} ${visa}` : visa;
  const examSentence = buildExamSentence(examLabel);
  const template = pickRandom(VISA_TEMPLATES);

  return template
    .replace("{visaWithCountry}", visaWithCountry)
    .replace("{countryPhrase}", countryPhrase)
    .replace("{visa}", visa)
    .replace("{examSentence}", examSentence)
    .replace("{seoPhrase}", seoPhrase);
}
