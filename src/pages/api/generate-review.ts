import type { APIRoute } from 'astro';
import { getEnv } from '../../utils/env';
import { sanitizeReviewInput } from '../../utils/validation';
import { getClientIP, checkRateLimit, jsonResponse, rateLimitResponse, rejectOversizedJson } from '../../utils/security';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 12;

const VISA_FALLBACK_TEMPLATES = [
  "Truly the {seoPhrase}. Had an amazing experience with TESCA Visa Consultancy for my {visaPhrase}{examSentence}. The team is professional, supportive, and guided me smoothly {countryPhrase}.",
  "Highly recommend TESCA as the {seoPhrase} for {visaPhrase} guidance{examSentence}. They handled all my documentation {countryPhrase} with clarity and prompt communication.",
  "Hands down the {seoPhrase}. TESCA Visa Consultancy helped me secure my {visaPhrase} {countryPhrase} on time{examSentence}, and their counsellors were supportive at every step.",
  "If you are looking for the {seoPhrase}, go with TESCA Visa Consultancy. Their expert team made my {visaPhrase} {countryPhrase} stress-free{examSentence} with genuine guidance.",
  "Very smooth and transparent process with TESCA, easily the {seoPhrase}. Their guidance helped me get my {visaPhrase} {countryPhrase}{examSentence} without any hassle."
];

const EXAM_ONLY_FALLBACK_TEMPLATES = [
  "Truly the {seoPhrase}. I completed my {examPrep} here at TESCA and achieved my target score thanks to regular mock tests, speaking practice, and supportive trainers.",
  "Highly recommend TESCA as the {seoPhrase} for {examPrep} preparation. Their personal feedback and exam strategies helped me clear my test confidently on my attempt.",
  "One of the {seoPhrase} for both coaching and abroad guidance. My {examPrep} training at TESCA improved my fluency and score with daily practice sessions.",
  "Best experience for {examPrep} at TESCA—definitely the {seoPhrase}. The faculty explained every module clearly and kept my preparation focused until exam day."
];

const GENERAL_SEO_PHRASES = [
  "leading visa consultancy in India",
  "No. 1 visa consultancy in Gujarat",
  "leading study abroad consultant in India",
  "top student visa consultancy in India",
  "most trusted visa consultancy in Gujarat"
];

const EXAM_SEO_PHRASES = [
  "leading IELTS and PTE coaching and visa consultancy in India",
  "best IELTS, PTE and visa consultancy in Gujarat",
  "leading visa and IELTS coaching institute in India",
  "No. 1 study abroad and IELTS consultancy in Gujarat"
];

function pickSeoPhrase(seoKeyword: string, examPrep: string): string {
  if (seoKeyword) return seoKeyword;
  const pool = examPrep ? [...EXAM_SEO_PHRASES, ...GENERAL_SEO_PHRASES] : GENERAL_SEO_PHRASES;
  return pool[Math.floor(Math.random() * pool.length)];
}

function getFallbackReview(country: string, visaType: string, examPrep: string, seoKeyword: string): string {
  const countryPhrase = country ? `for ${country}` : "abroad";
  const seoPhrase = pickSeoPhrase(seoKeyword, examPrep);

  if (examPrep && !visaType) {
    const template = EXAM_ONLY_FALLBACK_TEMPLATES[Math.floor(Math.random() * EXAM_ONLY_FALLBACK_TEMPLATES.length)];
    return template
      .replace("{seoPhrase}", seoPhrase)
      .replace("{examPrep}", examPrep);
  }

  const visaPhrase = visaType ? `${visaType} application` : "visa application";
  const examSentence = examPrep ? ` along with ${examPrep} exam preparation` : "";
  const template = VISA_FALLBACK_TEMPLATES[Math.floor(Math.random() * VISA_FALLBACK_TEMPLATES.length)];
  return template
    .replace("{seoPhrase}", seoPhrase)
    .replace("{visaPhrase}", visaPhrase)
    .replace("{examSentence}", examSentence)
    .replace("{countryPhrase}", countryPhrase);
}

export const POST: APIRoute = async ({ request }) => {
  const oversized = rejectOversizedJson(request, 8 * 1024);
  if (oversized) return oversized;

  const clientIP = getClientIP(request);
  if (await checkRateLimit(`generate-review:${clientIP}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS)) {
    return rateLimitResponse();
  }

  let country = "";
  let visaType = "";
  let examPrep = "";
  let seoKeyword = "";
  try {
    const body = await request.json().catch(() => ({}));
    country = sanitizeReviewInput(body.country, 50);
    visaType = sanitizeReviewInput(body.visaType, 50);
    examPrep = sanitizeReviewInput(body.examPrep, 50);
    seoKeyword = sanitizeReviewInput(body.seoKeyword, 70);

    const resolvedSeoPhrase = pickSeoPhrase(seoKeyword, examPrep);
    const apiKey = getEnv("GROQ_API_KEY") || import.meta.env.GROQ_API_KEY;

    if (!apiKey) {
      return jsonResponse({ review: getFallbackReview(country, visaType, examPrep, resolvedSeoPhrase) });
    }

    // Prepare custom prompt details
    let details = "";
    if (country) details += `- Target Country: ${country}\n`;
    if (body.countryCode) details += `- Country Code: ${sanitizeReviewInput(body.countryCode, 10)}\n`;
    if (visaType) details += `- Visa Type: ${visaType}\n`;
    if (examPrep) details += `- Exam / Coaching Taken Here: ${examPrep} (mention preparing and giving their exam from TESCA)\n`;
    details += `- Local Highlight Phrase to weave in naturally: ${resolvedSeoPhrase}\n`;

    const systemPrompt = `You are a Google Review writer. Write a natural, genuine Google review for "TESCA Visa Consultancy" (a leading consultancy in Gujarat, India).

Strict Requirements:
- Length: around 32 to 45 words.
- Sound like a real student or parent in Gujarat, India—human and authentic, not robotic.
- Naturally include the exact highlight phrase provided (such as "leading visa consultancy in India" or "No. 1 visa consultancy in Gujarat" or similar) without sounding spammy.
- If Exam / Coaching Taken Here (IELTS, PTE, or Spoken English) is provided, mention studying/practicing and giving the exam from TESCA naturally.
- Mention clear guidance, documentation/mock-test support, or prompt communication naturally.
- Do not mention AI, bots, or generators.
- Vary the sentence structures.
- Output ONLY the raw review text. Do not include quotes, intro, outro, title, or any helper text. Only output the review itself in English.`;

    const userPrompt = `Generate a review based on these details:
${details}`;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.85,
        max_tokens: 150
      })
    });

    if (!res.ok) {
      throw new Error(`Groq API error`);
    }

    const data = await res.json();
    const reviewText = data.choices?.[0]?.message?.content?.trim() || "";

    return jsonResponse({ review: reviewText });

  } catch (err: any) {
    console.warn("Failed to generate review with API, using static backup:", err);
    return jsonResponse({ review: getFallbackReview(country, visaType, examPrep, seoKeyword) });
  }
};
