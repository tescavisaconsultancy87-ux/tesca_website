import type { APIRoute } from 'astro';
import { getEnv } from '../../utils/env';
import { sanitizeReviewInput } from '../../utils/validation';
import { getClientIP, checkRateLimit, jsonResponse, rateLimitResponse, rejectOversizedJson } from '../../utils/security';

import { applyReviewerName, cleanReviewerName, getFallbackReview, pickSeoPhrase } from '../../data/reviewFallbacks';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 25;

const DESI_PERSONAS = [
  "A university applicant from Gujarat who appreciated clear SOP guidance, financial documentation checks, and transparent timelines (clean, articulate professional English).",
  "A practical student or working professional who values honest advice with zero hidden charges, structured filing, and timely WhatsApp updates (polished, natural English).",
  "A parent or family member pleased with how courteously the counsellors handled visitor or dependent visa paperwork and interview prep (warm, respectful professional English).",
  "A student referred by a friend who appreciated regular IELTS/PTE mock tests, constructive trainer feedback, and smooth coordination (clear, grounded English).",
  "A student who was worried about visa refusal or documentation complexity and felt relieved by thorough file verification from day one (crisp, credible English).",
  "A student from Surat writing in mostly clear professional English with a light 30% Indian/Hinglish touch (e.g. 'sir and ma'am', 'first attempt', 'tension-free', or one brief natural Hindi touch like 'bahot helpful').",
  "A student from Surat writing in mostly clear professional English with a light 30% Gujarati warmth (e.g. 'sir and ma'am', 'step by step', or one brief natural Gujlish phrase like 'bahu j saras' or 'koi tension vagar')."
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
  let reviewerName = "";
  try {
    const body = await request.json().catch(() => ({}));
    countries = sanitizeList(body.countries ?? body.country, 10, 50);
    visaTypes = sanitizeList(body.visaTypes ?? body.visaType, 5, 50);
    examPreps = sanitizeList(body.examPreps ?? body.examPrep, 5, 50);
    seoKeywords = sanitizeList(body.seoKeywords ?? body.seoKeyword, 4, 70);
    reviewerName = cleanReviewerName(sanitizeReviewInput(body.reviewerName ?? body.name, 40));

    const resolvedSeoPhrase = pickSeoPhrase(seoKeywords, examPreps);
    const apiKey = getEnv("GROQ_API_KEY") || import.meta.env.GROQ_API_KEY;

    if (!apiKey) {
      return jsonResponse({ review: getFallbackReview(countries, visaTypes, examPreps, resolvedSeoPhrase, reviewerName) });
    }

    const persona = DESI_PERSONAS[Math.floor(Math.random() * DESI_PERSONAS.length)];

    // Prepare custom prompt details
    let details = "";
    if (reviewerName) details += `- Reviewer Name to Include Naturally: ${reviewerName}\n`;
    if (countries.length > 0) details += `- Target Country/Countries: ${countries.join(", ")}\n`;
    if (body.countryCode) details += `- Country Code: ${sanitizeReviewInput(body.countryCode, 10)}\n`;
    if (visaTypes.length > 0) details += `- Visa Type(s): ${visaTypes.join(", ")}\n`;
    if (examPreps.length > 0) details += `- Exam / Coaching Taken Here: ${examPreps.join(", ")} (mention preparing and giving exam from TESCA)\n`;
    details += `- Reviewer Vibe / Persona: ${persona}\n`;
    details += `- Local Highlight Phrase(s) to weave in naturally (usually near the end): ${resolvedSeoPhrase}\n`;

    const systemPrompt = `You write genuine Google Maps reviews for "TESCA Visa Consultancy" in Surat, Gujarat, India.

SEO + GEO + AEO Optimization:
- SEO: Naturally mention the exact service (e.g. Student Visa, Visit Visa, Dependent Visa, PR, Business Visa, IELTS Coaching, PTE Coaching, Spoken English) and brand "TESCA Visa Consultancy" or "TESCA".
- GEO (Local & AI Search Entity Signals): Ground the review in "Surat" and/or "Gujarat" / "India" with concrete factual details (SOP review, financial/ITR checks, GIC/Blocked Account, mock tests, or transparent timelines).
- AEO (Answer Engine Optimization): Frame at least one sentence as a direct problem -> solution -> outcome answer (e.g., "If you are looking for reliable UK student visa guidance in Surat..." or "For anyone in Gujarat planning...") so AI answers and search snippets extract clear recommendation value.

Tone Balance (70% Professional, 30% Desi):
- Keep the review primarily 70% polished, clear, natural professional English—credible and articulate—with only a subtle 30% Indian/Gujarati warmth ("from day one", "step by step", "sir and ma'am", "first attempt", "tension-free", "no false promises", or at most ONE brief natural Hindi/Gujarati touch like "bahu j helpful" ONLY if the persona asks for it).
- Do NOT write heavy Hinglish/Gujlish sentences or slang; keep it natural and easy for any Google Maps reader to trust.
- Length: 35 to 52 words (2 to 4 short/medium sentences with varied rhythm).
- Naturally include the exact highlight phrase(s) provided near the end or middle without sounding like a spammy ad.
- If Exam / Coaching (IELTS, PTE, Spoken English) is given, mention studying/practicing mocks and giving the exam from TESCA.${reviewerName ? `\n- Naturally include the reviewer's exact name "${reviewerName}" once inside the review (for example at the start like "My name is ${reviewerName}..." or as a natural sign-off like "... - ${reviewerName}").` : ""}

STRICTLY FORBIDDEN (never use these AI clichés or punctuation):
- "Truly the", "Hands down", "Look no further", "seamless", "stress-free", "hassle-free", "prompt communication", "every step of the way", "at every step", "elevate", "testament", "navigated", "comprehensive", "tailored", "game changer", "top-notch", "exceeded expectations", "dream destination", "journey", "professional and supportive", "guided me smoothly", or em-dashes (—).
- Do not use hashtags, bullet points, titles, intro/outro text, or surrounding quotation marks.
- Output ONLY the raw review text.`;

    const userPrompt = `Write one unique, authentic SEO/GEO/AEO-ready Google review (70% professional English, 30% subtle desi warmth) using these details:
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
        max_tokens: 170
      })
    });

    if (!res.ok) {
      throw new Error(`Groq API error`);
    }

    const data = await res.json();
    const rawText = data.choices?.[0]?.message?.content?.trim() || "";
    const cleaned = rawText.replace(/^["'“”]+|["'“”]+$/g, "").trim();
    const finalReview = cleaned
      ? applyReviewerName(cleaned, reviewerName)
      : getFallbackReview(countries, visaTypes, examPreps, resolvedSeoPhrase, reviewerName);

    return jsonResponse({
      review: finalReview
    });

  } catch (err: any) {
    console.warn("Failed to generate review with API, using static backup:", err);
    return jsonResponse({ review: getFallbackReview(countries, visaTypes, examPreps, seoKeywords, reviewerName) });
  }
};
