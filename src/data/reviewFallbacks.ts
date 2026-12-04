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

export function pickSeoPhrase(seoKeyword: string, examPrep: string): string {
  if (seoKeyword) return seoKeyword;
  const pool = examPrep ? [...EXAM_SEO_PHRASES, ...GENERAL_SEO_PHRASES] : GENERAL_SEO_PHRASES;
  return pickRandom(pool);
}

function formatVisaLabel(visaType: string): string {
  const lower = visaType.toLowerCase();
  if (!lower) return "visa";
  if (lower.includes("visitor") || lower.includes("tourist")) {
    return Math.random() > 0.5 ? "visitor visa" : "tourist visa";
  }
  if (lower.includes("student")) return "student visa";
  if (lower.includes("dependent")) return "dependent visa";
  return lower;
}

function formatExamLabel(examPrep: string): string {
  const lower = examPrep.toLowerCase();
  if (!lower) return "";
  if (lower.includes("ielts") && lower.includes("pte")) return "IELTS and PTE";
  if (lower.includes("ielts")) return "IELTS";
  if (lower.includes("pte")) return "PTE";
  if (lower.includes("spoken")) return "Spoken English";
  return examPrep;
}

const VISA_DESI_TEMPLATES = [
  "Got my {visaWithCountry} approved without any tension!{examSentence} Initially I was very confused about documents and SOP, but the TESCA staff explained everything step by step. Easily the {seoPhrase}.",
  "Honestly had a very genuine experience at TESCA for my {visa} {countryPhrase}.{examSentence} No false promises, no hidden charges, just clean file work and quick replies on WhatsApp. Definitely the {seoPhrase}.",
  "A friend in Surat suggested TESCA for my {visa} {countryPhrase}, and I am so glad I went here.{examSentence} Counsellors always pick up calls and clear even small doubts patiently. 100% the {seoPhrase}.",
  "Big thanks to the whole TESCA team for helping me get my {visa} {countryPhrase} on time.{examSentence} From shortlisting to final filing, sir and ma'am handled everything properly. No doubt the {seoPhrase}.",
  "Mera {visa} {countryPhrase} ka process TESCA se karwaya tha and honestly experience bahot accha raha.{examSentence} Pura staff cooperative hai and har step pe sahi guide kiya. Definitely the {seoPhrase}.",
  "If you want tension-free {visa} work {countryPhrase}, just visit TESCA once.{examSentence} My family was worried about the paperwork, par yaha ke counsellors ne sab kuch ekdum properly manage kar liya. Easily the {seoPhrase}.",
  "Finally got my {visaWithCountry} in one go!{examSentence} Earlier I had so many doubts about financial documents, but TESCA team guided me honestly from day one. Honestly the {seoPhrase}.",
  "Applied for {visa} {countryPhrase} through TESCA and everything went smooth from start to finish.{examSentence} They don't rush you and give proper personal attention to every file. For me, the {seoPhrase}.",
  "Sach bolu toh {visa} {countryPhrase} ke liye TESCA se better jagah nahi mili.{examSentence} Unhone bina kisi jhanjhat ke pura documentation ready karwaya and time pe file lagai. Easily the {seoPhrase}.",
  "Very happy with TESCA Visa Consultancy for our {visa} {countryPhrase}.{examSentence} Staff is polite, knowledgeable, and always updates you on time so you never feel stuck. Definitely the {seoPhrase}.",
  "Got my {visa} {countryPhrase} done through TESCA after hearing good reviews from seniors.{examSentence} Zero extra drama, straight and honest advice throughout the process. No doubt they are the {seoPhrase}.",
  "Dil se thank you TESCA team! My {visa} {countryPhrase} got approved smoothly.{examSentence} Unke counsellors har call pe available rehte hain and paperwork ekdum neat rakhte hain. No wonder they are the {seoPhrase}.",
  "TESCA ma maro {visa} {countryPhrase} no experience bahu j saras rahyo!{examSentence} Pehla documents mate bahu confusion hatu, pan sir ane ma'am e badhu step by step samjhavyu. Easily the {seoPhrase}.",
  "Koi pan tension vagar maru {visaWithCountry} nu kaam thai gayu.{examSentence} Surat ma TESCA no staff bahu j helpful chhe ane khota promise nathi aapta. Definitely the {seoPhrase}.",
  "Mara friend e Surat ma TESCA suggest karyu hatu ane sachhe j best decision rahyo.{examSentence} Mara {visa} {countryPhrase} mate ekdum sachi ane genuine advice aapi. 100% the {seoPhrase}.",
  "Family sathe {visa} {countryPhrase} apply karyu hatu TESCA thi, badhu time par ane proper guidance sathe thai gayu.{examSentence} Call ane WhatsApp par pan turant reply aape chhe. No doubt they are the {seoPhrase}.",
];

const EXAM_ONLY_DESI_TEMPLATES = [
  "Joined TESCA for {exam} coaching and cleared my target score in the first attempt itself. Daily speaking practice and regular mock tests really boosted my confidence. Easily the {seoPhrase}.",
  "Best decision to join TESCA for {exam}! Trainers give personal feedback on every weak area and never get tired of clearing doubts. 100% the {seoPhrase}.",
  "Did my {exam} preparation from TESCA and the faculty here is super supportive. Sir and ma'am focus on actual exam tricks instead of just rushing the syllabus. Definitely the {seoPhrase}.",
  "Meri {exam} prep TESCA se ki thi and result expectations se better aaya! Daily practice sessions and honest feedback ne bahot help ki. No doubt the {seoPhrase}.",
  "If you are nervous about {exam}, just join TESCA once. Small batch size, proper mock tests, and genuine guidance from trainers helped me score well without stress. Easily the {seoPhrase}.",
  "Completed my {exam} classes at TESCA recently. Atmosphere is very friendly and trainers push you daily to improve fluency and accuracy. Really the {seoPhrase}.",
  "TESCA ma {exam} ni taiyari kari ane first attempt ma j target score aavi gayo! Trainers bahu j dhyan aape chhe ane daily speaking practice karave chhe. Easily the {seoPhrase}.",
  "Mitro jo tamare {exam} clear karvu hoy toh ek var TESCA jarur visit karjo. Bahu j saras mock tests ane personal feedback madi jaay chhe. Definitely the {seoPhrase}.",
];

function buildExamSentence(examLabel: string): string {
  if (!examLabel) return "";
  const options = [
    ` Also did my ${examLabel} coaching here and got my score in the first attempt.`,
    ` Took ${examLabel} classes from TESCA as well and daily mock tests helped a lot.`,
    ` Side by side ${examLabel} ki taiyari bhi yahi se ki and faculty bahot helpful thi.`,
    ` Sathe ${examLabel} coaching pan ahiya j kari ane faculty bahu j supportive chhe.`,
    ` I also prepared for ${examLabel} here with great trainer support.`,
  ];
  return pickRandom(options);
}

export function getFallbackReview(
  country: string,
  visaType: string,
  examPrep: string,
  seoKeyword: string
): string {
  const seoPhrase = pickSeoPhrase(seoKeyword, examPrep);
  const examLabel = formatExamLabel(examPrep);

  if (examLabel && !visaType) {
    const template = pickRandom(EXAM_ONLY_DESI_TEMPLATES);
    return template
      .replace("{exam}", examLabel)
      .replace("{seoPhrase}", seoPhrase);
  }

  const visa = formatVisaLabel(visaType);
  const countryPhrase = country ? `for ${country}` : "abroad";
  const visaWithCountry = country ? `${country} ${visa}` : visa;
  const examSentence = buildExamSentence(examLabel);
  const template = pickRandom(VISA_DESI_TEMPLATES);

  return template
    .replace("{visaWithCountry}", visaWithCountry)
    .replace("{countryPhrase}", countryPhrase)
    .replace("{visa}", visa)
    .replace("{examSentence}", examSentence)
    .replace("{seoPhrase}", seoPhrase);
}
