import type { ReviewLanguage } from "./reviewFallbacks";

export interface OwnerReplyOptions {
  reviewerName: string;
  topic?: string;
  reviewSnippet?: string;
  language?: ReviewLanguage | string;
}

export interface OwnerReplyTimingSuggestion {
  windowLabel: string;
  tip: string;
}

const WAIT_WINDOWS: OwnerReplyTimingSuggestion[] = [
  {
    windowLabel: "Wait 4 to 9 hours",
    tip: "Avoid instant replies so your Google Business Profile response feels personal and genuinely reviewed by the team.",
  },
  {
    windowLabel: "Wait 7 to 14 hours",
    tip: "Replying later the same day looks organic to prospective students and search algorithms.",
  },
  {
    windowLabel: "Wait 12 to 24 hours",
    tip: "A next-day reply keeps a steady, authentic response cadence across reviews.",
  },
  {
    windowLabel: "Wait 18 to 36 hours",
    tip: "Staggering replies by a day or two prevents patterned timestamps when multiple clients post on the same day.",
  },
];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function cleanOwnerReplyName(name?: unknown): string {
  return String(name || "")
    .replace(/[^\p{L}\p{N}\s.'-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

export function getRandomReplyWaitWindow(): OwnerReplyTimingSuggestion {
  return pickRandom(WAIT_WINDOWS);
}

function buildTopicClause(topic: string, language: ReviewLanguage): string {
  const clean = topic.trim();
  if (!clean) {
    if (language === "gu") return "તમારા વિઝા અને અભ્યાસની સફર";
    if (language === "hi") return "आपके वीज़ा और पढ़ाई के सफर";
    return "your visa and study abroad process";
  }
  if (language === "gu") return `તમારા ${clean}`;
  if (language === "hi") return `आपके ${clean}`;
  return `your ${clean}`;
}

export function getFallbackOwnerReply(opts: OwnerReplyOptions): string {
  const name = cleanOwnerReplyName(opts.reviewerName);
  const lang: ReviewLanguage =
    opts.language === "gu" || opts.language === "hi" ? opts.language : "en";
  const topic = String(opts.topic || "").trim();
  const topicPhrase = buildTopicClause(topic, lang);
  const nameSuffix = name ? `, ${name}` : "";
  const nameMid = name ? `, ${name},` : "";
  const namePrefix = name ? `${name}, ` : "";

  if (lang === "gu") {
    const guTemplates = [
      `તમારા પ્રોત્સાહક શબ્દો બદલ ખૂબ ખૂબ આભાર${nameSuffix}! ${topicPhrase} માટે TESCA Visa Consultancy (સુરત) પર વિશ્વાસ મૂક્યો તેનો અમને આનંદ છે. અમારી ટીમ હંમેશા પારદર્શક માર્ગદર્શન આપવા માટે પ્રતિબદ્ધ છે. તમને ભવિષ્યની સફળતા માટે શુભેચ્છાઓ!`,
      `${namePrefix}તમારો હૃદયપૂર્વક આભાર! ${topicPhrase} દરમિયાન અમારા કાઉન્સેલર્સ અને ટ્રેનર્સ સાથેનો તમારો અનુભવ સરળ રહ્યો તે જાણીને ખુશી થઈ. સુરત અને ગુજરાતના વિદ્યાર્થીઓને સાચું માર્ગદર્શન આપવું એ જ અમારો ધ્યેય છે. આગળની ઉજ્જવળ કારકિર્દી માટે શુભકામનાઓ!`,
      `ખૂબ ખૂબ ધન્યવાદ${nameSuffix}! ${topicPhrase} વિશે તમારા વિશ્વાસ અને પ્રતિભાવ માટે TESCA સુરત ટીમ વતી આભાર. કોઈ પણ નવા પ્રશ્ન કે ડોક્યુમેન્ટ મદદ માટે અમારો સંપર્ક નિઃસંકોચ કરી શકો છો. ખૂબ પ્રગતિ કરો!`,
      `${namePrefix}તમારી સકારાત્મક સમીક્ષા બદલ આભાર! ${topicPhrase} માટે તમે અમારી ગુજરાતની ટીમ પર વિશ્વાસ રાખ્યો તે બદલ અમે આભારી છીએ. અમારી સમગ્ર TESCA Visa Consultancy ટીમ તરફથી તમને આગળની સફર માટે અનેક શુભેચ્છાઓ!`,
    ];
    return pickRandom(guTemplates);
  }

  if (lang === "hi") {
    const hiTemplates = [
      `आपके स्नेहपूर्ण शब्दों के लिए बहुत-बहुत धन्यवाद${nameSuffix}! ${topicPhrase} के लिए सूरत में TESCA Visa Consultancy पर भरोसा करने के लिए हम आभारी हैं. हमारी टीम हमेशा स्पष्ट और सही मार्गदर्शन देने के लिए तत्पर है. आपके उज्ज्वल भविष्य की शुभकामनाएँ!`,
      `${namePrefix}आपका दिल से शुक्रिया! यह जानकर बहुत खुशी हुई कि ${topicPhrase} में हमारे काउंसलर्स और ट्रेनर्स की गाइडेंस आपके लिए मददगार रही. सूरत और गुजरात के छात्रों को पारदर्शी सेवा देना हमारी प्राथमिकता है. आगे के सफर के लिए ढेरों शुभकामनाएँ!`,
      `बहुत धन्यवाद${nameSuffix}! ${topicPhrase} के अपने अनुभव को साझा करने के लिए TESCA सूरत टीम की ओर से आभार. भविष्य में भी किसी सहायता या सलाह के लिए आप हमसे कभी भी जुड़ सकते हैं. आपकी सफलता के लिए शुभकामनाएँ!`,
      `${namePrefix}इस बेहतरीन रिव्यू के लिए धन्यवाद! ${topicPhrase} के दौरान हमारे साथ जुड़ने के लिए TESCA Visa Consultancy, सूरत की पूरी टीम आपका आभार व्यक्त करती है. ईश्वर करे आप अपने लक्ष्य में खूब आगे बढ़ें!`,
    ];
    return pickRandom(hiTemplates);
  }

  const enTemplates = [
    `Thank you${nameMid} for your generous feedback and kind words! We are glad our guidance around ${topicPhrase} made the process clear and reassuring for you. Wishing you great success ahead from the entire TESCA Visa Consultancy team in Surat.`,
    `We sincerely appreciate your review${nameSuffix}! Supporting you through ${topicPhrase} was a pleasure for our counsellors and faculty here in Surat, Gujarat. Thank you for trusting TESCA Visa Consultancy, and stay in touch anytime you need assistance.`,
    `Thank you so much for sharing this${nameSuffix}! Your trust in TESCA for ${topicPhrase} motivates our whole team to keep delivering honest, thorough guidance in Gujarat. Wishing you the very best in your upcoming journey!`,
    `Grateful for your kind note${nameSuffix}! Hearing that our team's work on ${topicPhrase} helped you move forward confidently means a lot to everyone at TESCA Visa Consultancy, Surat. Congratulations and best wishes for what comes next!`,
    `Many thanks for the thoughtful review${nameSuffix}! It was wonderful assisting you with ${topicPhrase}, and we truly value your recommendation among students and families across Surat and India. Reach out anytime our team can support you again.`,
  ];
  return pickRandom(enTemplates);
}
