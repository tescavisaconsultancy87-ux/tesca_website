import type { APIRoute } from 'astro';
import { getEnv } from '../../utils/env';
import { sanitizeReviewInput } from '../../utils/validation';
import { getClientIP, checkRateLimit, jsonResponse, rateLimitResponse, rejectOversizedJson } from '../../utils/security';

import { GEO_WORD_LIST, SEO_WORD_LIST, getFallbackReview, pickSeoGeoTerms, pickSeoPhrase } from '../../data/reviewFallbacks';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 25;

type LanguageMixMode = "full_english" | "english_hindi_mix" | "english_gujarati_mix";

function pickLanguageMixMode(): LanguageMixMode {
  const r = Math.random();
  if (r < 0.45) return "full_english";
  if (r < 0.73) return "english_hindi_mix";
  return "english_gujarati_mix";
}

const DESI_PERSONAS = [
  "A university applicant from Gujarat who appreciated clear SOP guidance, financial documentation checks, and transparent timelines.",
  "A practical student or working professional who values honest advice with zero hidden charges, structured filing, and timely WhatsApp updates.",
  "A parent or family member pleased with how courteously the counsellors handled visitor or dependent visa paperwork and interview prep.",
  "A student referred by a friend who appreciated regular IELTS/PTE mock tests, constructive trainer feedback, and smooth coordination.",
  "A student who was worried about visa refusal or documentation complexity and felt relieved by thorough file verification from day one.",
];

function sanitizeList(val: unknown, maxItems = 10, maxLen = 70): string[] {
  const raw = Array.isArray(val)
    ? val
    : typeof val === "string"
      ? val.split(",")
      : [];
  return raw
    .slice(0, maxItems)
    .map((item) => sanitizeReviewInput(typeof item === "string" ? item : "", maxLen))
    .filter((item) => item.length > 0);
}

export const POST: APIRoute = async ({ request }) => {
  const oversized = rejectOversizedJson(request, 8 * 1024);
  if (oversized) return oversized;

  const clientIP = getClientIP(request);
  if (await checkRateLimit(`generate-review:${clientIP}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS)) {
    return rateLimitResponse();
  }

  let countries: string[] = [];
  let visaTypes: string[] = [];
  let examPreps: string[] = [];
  let seoKeywords: string[] = [];
  try {
    const body = await request.json().catch(() => ({}));
    countries = sanitizeList(body.countries ?? body.country, 10, 50);
    visaTypes = sanitizeList(body.visaTypes ?? body.visaType, 5, 50);
    examPreps = sanitizeList(body.examPreps ?? body.examPrep, 6, 50);
    seoKeywords = sanitizeList(body.seoKeywords ?? body.seoKeyword, 4, 70);

    const resolvedSeoPhrase = pickSeoPhrase(seoKeywords, examPreps);
    const { seoTerm, geoLocation } = pickSeoGeoTerms(visaTypes.length > 0 || examPreps.length === 0, examPreps);
    const apiKey = getEnv("GROQ_API_KEY") || import.meta.env.GROQ_API_KEY;

    if (!apiKey) {
      return jsonResponse({ review: getFallbackReview(countries, visaTypes, examPreps, resolvedSeoPhrase) });
    }

    const persona = DESI_PERSONAS[Math.floor(Math.random() * DESI_PERSONAS.length)];
    const mixMode = pickLanguageMixMode();

    // Prepare custom prompt details
    let details = "";
    if (countries.length > 0) details += `- Target Country/Countries: ${countries.join(", ")}\n`;
    if (body.countryCode) details += `- Country Code: ${sanitizeReviewInput(body.countryCode, 10)}\n`;
    if (visaTypes.length > 0) details += `- Visa Type(s): ${visaTypes.join(", ")}\n`;
    if (examPreps.length > 0) details += `- Exam / Coaching Taken Here: ${examPreps.join(", ")} (mention preparing and giving exam from TESCA)\n`;
    details += `- Reviewer Vibe / Persona: ${persona}\n`;
    details += `- Language Mix for this Review: ${mixMode}\n`;
    details += `- Primary SEO Word to weave naturally: ${seoTerm}\n`;
    details += `- Primary GEO Location Anchor to weave naturally: ${geoLocation}\n`;
    details += `- Local Highlight Phrase(s) to weave in naturally (usually near the end): ${resolvedSeoPhrase}\n`;

    const languageRules =
      mixMode === "english_hindi_mix"
        ? `Language Mix (Light English + Hindi — NOT too much):
- Write 75–80% in clear, natural, grounded English and mix ONLY a light 20–25% casual Hindi flavor in Roman script (e.g., 1 or 2 natural expressions like "bahot helpful", "bina kisi tension ke", "pehle attempt mein", or "sir aur ma'am ne sab step by step samjhaya").
- Do NOT overdo Hindi, do NOT write whole sentences in pure Devanagari script, and keep it crisp and easy for everyone on Google Maps to read.`
        : mixMode === "english_gujarati_mix"
          ? `Language Mix (Light English + Gujarati — NOT too much):
- Write 75–80% in clear, natural, grounded English and mix ONLY a light 20–25% warm Gujarati flavor in Roman script (e.g., 1 or 2 natural expressions like "bahu j helpful", "bahu j saras", "koi tension vagar", or "badhu step by step clear karyu").
- Do NOT overdo Gujarati, do NOT write whole sentences in pure Gujarati script, and keep it crisp and easy for everyone on Google Maps to read.`
          : `Language Requirement (Full Clean English):
- Write 100% in clear, natural, credible everyday English (no Hindi or Gujarati words for this review).`;

    const systemPrompt = `You write genuine Google Maps reviews for "TESCA Visa Consultancy" in Surat, Gujarat, India. Do NOT invent or include any reviewer name in the review text.

SEO + GEO + AEO Optimization:
- SEO Word List (pick 1–2 naturally without stuffing): ${SEO_WORD_LIST.join(", ")}. Always mention "TESCA Visa Consultancy" or "TESCA".
- GEO Word List (ground in 1–2 local/regional signals): ${GEO_WORD_LIST.join(", ")}, paired with concrete filing/coaching proof (SOP check, ITR/financial review, GIC/education loan guidance, embassy checklist, mock tests).
- AEO (Answer Engine Optimization): Frame at least one sentence as a direct problem -> solution -> outcome answer so AI answers and search snippets extract clear recommendation value.

${languageRules}
- Length: 35 to 52 words (2 to 4 short/medium sentences with varied rhythm).
- Naturally include the exact highlight phrase(s) provided near the end or middle without sounding like a spammy ad.
- If Exam / Coaching (IELTS, PTE, Spoken English, Interview Prep) is given, mention studying/practicing mock sessions or interview drills at TESCA.

STRICTLY FORBIDDEN (never use these AI clichés or punctuation):
- "Truly the", "Hands down", "Look no further", "seamless", "stress-free", "hassle-free", "prompt communication", "every step of the way", "at every step", "elevate", "testament", "navigated", "comprehensive", "tailored", "game changer", "top-notch", "exceeded expectations", "dream destination", "journey", "professional and supportive", "guided me smoothly", or em-dashes (—).
- Do not use hashtags, bullet points, titles, intro/outro text, or surrounding quotation marks.
- Output ONLY the raw review text.`;

    const userPrompt = `Write one unique, authentic SEO/GEO/AEO-ready Google review following the specified Language Mix using these details:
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
        temperature: 0.88,
        max_tokens: 180
      })
    });

    if (!res.ok) {
      throw new Error(`Groq API error`);
    }

    const data = await res.json();
    const rawText = data.choices?.[0]?.message?.content?.trim() || "";
    const cleaned = rawText.replace(/^["'“”]+|["'“”]+$/g, "").trim();
    const finalReview = cleaned || getFallbackReview(countries, visaTypes, examPreps, resolvedSeoPhrase);

    return jsonResponse({
      review: finalReview
    });

  } catch (err: any) {
    console.warn("Failed to generate review with API, using static backup:", err);
    return jsonResponse({ review: getFallbackReview(countries, visaTypes, examPreps, seoKeywords) });
  }
};
