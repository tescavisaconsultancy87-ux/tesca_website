export type ReviewLanguage = "en" | "gu" | "hi";

export function normalizeReviewLanguage(lang?: unknown): ReviewLanguage {
  const val = typeof lang === "string" ? lang.trim().toLowerCase() : "";
  if (val === "gu" || val === "gujarati" || val === "ગુજરાતી") return "gu";
  if (val === "hi" || val === "hindi" || val === "हिन्दी" || val === "हिंदी") return "hi";
  return "en";
}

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

const GUJARATI_SEO_PHRASES = [
  "No. 1 visa consultancy in Gujarat",
  "leading visa consultancy in India",
  "સુરત અને ગુજરાતની સૌથી વિશ્વસનીય visa consultancy",
  "leading IELTS and PTE coaching and visa consultancy in India",
];

const HINDI_SEO_PHRASES = [
  "No. 1 visa consultancy in Gujarat",
  "leading visa consultancy in India",
  "भारत की leading study abroad और visa consultancy",
  "leading IELTS and PTE coaching and visa consultancy in India",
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
  examPrep: string | string[],
  language: ReviewLanguage = "en"
): string {
  const keywords = toList(seoKeyword);
  if (keywords.length > 0) return formatList(keywords);
  if (language === "gu") return pickRandom(GUJARATI_SEO_PHRASES);
  if (language === "hi") return pickRandom(HINDI_SEO_PHRASES);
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

// Native Gujarati SEO + GEO + AEO templates
const GUJARATI_VISA_TEMPLATES = [
  "જો તમે સુરત, ગુજરાતમાં વિશ્વસનીય {visa} {countryPhrase} માર્ગદર્શન શોધી રહ્યા હોવ, તો TESCA Visa Consultancy શ્રેષ્ઠ પસંદગી છે.{examSentence} પહેલા જ દિવસથી SOP અને ફાઇનાન્શિયલ ડોક્યુમેન્ટ્સની ચોકસાઈપૂર્વક તપાસ કરવામાં આવી. ખરેખર {seoPhrase}.",
  "સુરતમાં TESCA Visa Consultancy દ્વારા મારો {visaWithCountry} સમયસર અને કોઈ પણ ટેન્શન વગર મંજૂર થયો.{examSentence} સ્પષ્ટ નિયમો, શૂન્ય છુપાયેલા ચાર્જ અને WhatsApp પર નિયમિત અપડેટ્સ તેમને {seoPhrase} બનાવે છે.",
  "ગુજરાતમાંથી {visa} {countryPhrase} માટે અરજી કરવા માંગતા લોકો માટે TESCA યોગ્ય વિકલ્પ છે.{examSentence} કોઈ ખોટા વાયદા વગર દરેક એમ્બેસી ચેકલિસ્ટ અને ITR ફાઇલિંગ સમજાવવામાં આવ્યું. ચોક્કસપણે {seoPhrase}.",
  "મિત્રના સૂચનથી સુરતની TESCA બ્રાન્ચમાં મારા {visa} {countryPhrase} ની પ્રોસેસ કરાવી અને અનુભવ ખૂબ જ સરળ રહ્યો.{examSentence} સર અને મેડમે દરેક સ્ટેપ શાંતિથી સમજાવ્યું. ખરેખર {seoPhrase}.",
];

const GUJARATI_EXAM_ONLY_TEMPLATES = [
  "જો તમે સુરતમાં પ્રેક્ટિકલ {exam} કોચિંગ શોધી રહ્યા હોવ, તો TESCA ઉત્તમ પરિણામ આપે છે. રોજની સ્પીકિંગ પ્રેક્ટિસ, ગ્રામર સુધારા અને ફુલ મોક ટેસ્ટથી પહેલા જ પ્રયત્નમાં સારો સ્કોર આવ્યો. ખરેખર {seoPhrase}.",
  "સુરત, ગુજરાતમાં TESCA ખાતે {exam} ની તૈયારીનો અનુભવ ખૂબ જ ઉપયોગી રહ્યો. નાની બેચ અને ટ્રેનર્સના વ્યક્તિગત માર્ગદર્શનથી મારા નબળા મોડ્યુલ્સ ઝડપથી સુધર્યા. ચોક્કસપણે {seoPhrase}.",
  "ગુજરાતમાં વિશ્વસનીય {exam} ક્લાસ માટે TESCA સુરત બેસ્ટ છે. પરીક્ષાની પેટર્ન મુજબની પ્રેક્ટિસ અને મોક ટેસ્ટથી આત્મવિશ્વાસ વધ્યો. ખરેખર {seoPhrase}.",
];

// Native Hindi SEO + GEO + AEO templates
const HINDI_VISA_TEMPLATES = [
  "अगर आप सूरत, गुजरात में भरोसेमंद {visa} {countryPhrase} मार्गदर्शन ढूँढ रहे हैं, तो TESCA Visa Consultancy सबसे बेहतरीन विकल्प है.{examSentence} पहले ही दिन से SOP और फाइनेंशियल डॉक्यूमेंट्स की बारीकी से जाँच की गई. सच में {seoPhrase}.",
  "सूरत में TESCA Visa Consultancy की मदद से मेरा {visaWithCountry} समय पर और बिना किसी टेंशन के अप्रूव हो गया.{examSentence} साफ़ नियम, कोई छिपा हुआ चार्ज नहीं और WhatsApp पर समय पर अपडेट इन्हें {seoPhrase} बनाते हैं.",
  "गुजरात से {visa} {countryPhrase} के लिए फाइलिंग करने वालों के लिए TESCA एक भरोसेमंद नाम है.{examSentence} बिना किसी झूठे वादे के हर एम्बेसी चेकलिस्ट और ITR डॉक्यूमेंट सही से तैयार कराया गया. निस्संदेह {seoPhrase}.",
  "एक दोस्त की सलाह पर सूरत की TESCA ब्रांच से अपना {visa} {countryPhrase} प्रोसेस कराया और अनुभव बेहद पारदर्शी रहा.{examSentence} सर और मैडम ने हर स्टेप आसान भाषा में समझाया. सच में {seoPhrase}.",
];

const HINDI_EXAM_ONLY_TEMPLATES = [
  "अगर आप सूरत में प्रैक्टिकल {exam} कोचिंग चाहते हैं, तो TESCA से बेहतर परिणाम मिलते हैं. रोज़ाना स्पीकिंग प्रैक्टिस और फुल मॉक टेस्ट की वजह से पहले ही प्रयास में मेरा टारगेट स्कोर आ गया. सच में {seoPhrase}.",
  "सूरत, गुजरात में TESCA में {exam} की तैयारी का अनुभव काफी शानदार रहा. छोटे बैच और ट्रेनर्स के व्यक्तिगत फीडबैक से मेरी कमज़ोरियाँ परीक्षा से पहले ही दूर हो गईं. निस्संदेह {seoPhrase}.",
  "गुजरात में भरोसेमंद {exam} तैयारी के लिए TESCA सूरत सबसे सही जगह है. असली परीक्षा पैटर्न के अनुसार मॉक टेस्ट और टाइम मैनेजमेंट ने आत्मविश्वास बढ़ाया. सच में {seoPhrase}.",
];

function buildExamSentence(examLabel: string, language: ReviewLanguage = "en"): string {
  if (!examLabel) return "";
  if (language === "gu") {
    const guOptions = [
      ` સાથે અહીં સુરતમાં ${examLabel} કોચિંગ પણ લીધું અને પહેલા જ પ્રયત્નમાં ટાર્ગેટ સ્કોર મેળવ્યો.`,
      ` મેં TESCA ખાતે ${examLabel} ની તૈયારી પણ કરી હતી અને નિયમિત મોક ટેસ્ટથી ઘણો ફાયદો થયો.`,
      ` વિઝા ફાઇલિંગ ઉપરાંત તેમની ${examLabel} ટ્રેનિંગ અને ટ્રેનર ફીડબેક ખૂબ મદદરૂપ રહ્યા.`,
    ];
    return pickRandom(guOptions);
  }
  if (language === "hi") {
    const hiOptions = [
      ` साथ ही यहीं सूरत में ${examLabel} की कोचिंग भी ली और पहले ही प्रयास में अच्छा स्कोर पाया.`,
      ` मैंने TESCA में ${examLabel} की तैयारी भी की और उनके नियमित मॉक टेस्ट काफी मददगार रहे.`,
      ` वीज़ा फाइलिंग के साथ उनकी ${examLabel} ट्रेनिंग और सही मार्गदर्शन भी बेहद उपयोगी रहा.`,
    ];
    return pickRandom(hiOptions);
  }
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
  languageInput: ReviewLanguage | string = "en"
): string {
  const language = normalizeReviewLanguage(languageInput);
  const seoPhrase = pickSeoPhrase(seoKeyword, examPrep, language);
  const examLabel = formatExamLabel(examPrep);
  const visaItems = toList(visaType);
  const countryItems = toList(country);

  if (examLabel && visaItems.length === 0 && countryItems.length === 0) {
    const examPool =
      language === "gu"
        ? GUJARATI_EXAM_ONLY_TEMPLATES
        : language === "hi"
          ? HINDI_EXAM_ONLY_TEMPLATES
          : EXAM_ONLY_TEMPLATES;
    const template = pickRandom(examPool);
    return template
      .replace(/\{exam\}/g, examLabel)
      .replace(/\{examNote\}/g, "")
      .replace(/\{seoPhrase\}/g, seoPhrase);
  }

  const visa = formatVisaLabel(visaType);
  const countryList = formatList(countryItems);
  const countryPhrase =
    language === "gu"
      ? countryList
        ? `${countryList} માટે`
        : "વિદેશ માટે"
      : language === "hi"
        ? countryList
          ? `${countryList} के लिए`
          : "विदेश के लिए"
        : countryList
          ? `for ${countryList}`
          : "abroad";
  const visaWithCountry = countryList ? `${countryList} ${visa}` : visa;
  const examSentence = buildExamSentence(examLabel, language);

  const visaPool =
    language === "gu"
      ? GUJARATI_VISA_TEMPLATES
      : language === "hi"
        ? HINDI_VISA_TEMPLATES
        : VISA_TEMPLATES;
  const template = pickRandom(visaPool);

  return template
    .replace(/\{visaWithCountry\}/g, visaWithCountry)
    .replace(/\{countryPhrase\}/g, countryPhrase)
    .replace(/\{visa\}/g, visa)
    .replace(/\{examSentence\}/g, examSentence)
    .replace(/\{seoPhrase\}/g, seoPhrase);
}
