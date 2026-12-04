import type { APIRoute } from 'astro';
import { getEnv } from '../../utils/env';
import { sanitizeReviewInput } from '../../utils/validation';
import { getClientIP, checkRateLimit, jsonResponse, rateLimitResponse, rejectOversizedJson } from '../../utils/security';

import { getFallbackReview, pickSeoPhrase } from '../../data/reviewFallbacks';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 12;

const DESI_PERSONAS = [
  "A first-time student from Surat who was confused about college selection and SOP, relieved that sir and ma'am explained everything step by step without rushing.",
  "A practical Indian student who hates fake hype and appreciates transparent fees, no false promises, honest advice, and quick WhatsApp replies.",
  "A grateful parent or family member happy about how politely the TESCA staff handled paperwork, financial docs, and interview prep without any tension.",
  "A student who joined through a friend's reference in Gujarat and loved that counsellors always pick up calls and keep every document neat.",
  "A young Gujarati/Indian student writing in warm casual Hinglish (Hindi + English in Roman script, like 'tension-free', 'first attempt', 'bahot helpful', 'ekdum proper', or 'dil se thank you') while staying super easy to read.",
  "A student from Surat writing in natural Gujlish (Gujarati + English in Roman script, like 'bahu j saras', 'koi tension vagar', 'badhu properly samjhavyu', 'staff bahu helpful chhe', 'khota promise nathi aapta', 'ek j var ma') while staying clear and authentic.",
  "A Gujarati parent or family member writing warmly in Gujlish + English about how respectfully the team handled paperwork and calls without stress.",
  "A student who was nervous about visa refusal or gap justification, got genuine guidance from day one, and finally got approval in one go.",
  "A working-class / middle-class student who values value-for-money service, regular mock tests or speaking practice, and supportive trainers who push you daily."
];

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

    const persona = DESI_PERSONAS[Math.floor(Math.random() * DESI_PERSONAS.length)];

    // Prepare custom prompt details
    let details = "";
    if (country) details += `- Target Country: ${country}\n`;
    if (body.countryCode) details += `- Country Code: ${sanitizeReviewInput(body.countryCode, 10)}\n`;
    if (visaType) details += `- Visa Type: ${visaType}\n`;
    if (examPrep) details += `- Exam / Coaching Taken Here: ${examPrep} (mention preparing and giving their exam from TESCA)\n`;
    details += `- Reviewer Vibe / Persona: ${persona}\n`;
    details += `- Local Highlight Phrase to weave in naturally (usually near the end): ${resolvedSeoPhrase}\n`;

    const systemPrompt = `You write genuine Google Maps reviews for "TESCA Visa Consultancy" in Surat, Gujarat, India, sounding exactly like a real Indian/Gujarati student or parent typing on their phone.

Voice & Desi Style Rules:
- Sound 100% human, warm, and authentic to Surat/Gujarat, India. Depending on the Reviewer Vibe / Persona, write in either:
  1) Natural Indian English ("from day one", "step by step", "no tension", "first attempt", "file work", "sir and ma'am", "always pick up calls", "quick reply on WhatsApp", "no false promises"),
  2) Light Hinglish (Hindi + English in Roman script, e.g. "bahot accha", "bina tension ke", "dil se thank you"), OR
  3) Light Gujlish (Gujarati + English in Roman script, e.g. "bahu j saras", "koi tension vagar", "badhu samjhavyu", "helpful chhe", "turant reply aape chhe", "khota promise nathi aapta").
- Length: 30 to 48 words (2 to 4 short/medium sentences with varied rhythm—never uniform robotic sentences).
- Mention 1-2 real specifics relevant to the inputs (like SOP, financial docs, offer letter, interview prep, mock tests, speaking practice, or visa filing).
- Naturally include the exact highlight phrase provided (e.g. near the end like "Easily the ..." or "Definitely the ...") without making it sound like a spammy ad.
- If Exam / Coaching (IELTS, PTE, Spoken English) is given, mention studying/practicing mocks and giving the exam from TESCA.

STRICTLY FORBIDDEN (never use these AI clichés or punctuation):
- "Truly the", "Hands down", "Look no further", "seamless", "stress-free", "hassle-free", "prompt communication", "every step of the way", "at every step", "elevate", "testament", "navigated", "comprehensive", "tailored", "game changer", "top-notch", "exceeded expectations", "dream destination", "journey", "professional and supportive", "guided me smoothly", or em-dashes (—).
- Do not use hashtags, bullet points, titles, intro/outro text, or surrounding quotation marks.
- Output ONLY the raw review text.`;

    const userPrompt = `Write one unique, natural desi-style Google review using these details:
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
        temperature: 0.92,
        max_tokens: 160
      })
    });

    if (!res.ok) {
      throw new Error(`Groq API error`);
    }

    const data = await res.json();
    const rawText = data.choices?.[0]?.message?.content?.trim() || "";
    const reviewText = rawText.replace(/^["'“”]+|["'“”]+$/g, "").trim();

    return jsonResponse({
      review: reviewText || getFallbackReview(country, visaType, examPrep, resolvedSeoPhrase)
    });

  } catch (err: any) {
    console.warn("Failed to generate review with API, using static backup:", err);
    return jsonResponse({ review: getFallbackReview(country, visaType, examPrep, seoKeyword) });
  }
};
