import type { APIRoute } from "astro";
import { checkAdminAuth } from "../../../utils/adminAuth";
import { validateAdminCsrf } from "../../../utils/csrf";
import { getEnv } from "../../../utils/env";
import { sanitizeReviewInput } from "../../../utils/validation";
import {
  checkRateLimit,
  getClientIP,
  jsonResponse,
  rateLimitResponse,
  rejectOversizedJson,
} from "../../../utils/security";
import { normalizeReviewLanguage, type ReviewLanguage } from "../../../data/reviewFallbacks";
import {
  cleanOwnerReplyName,
  getFallbackOwnerReply,
  getRandomReplyWaitWindow,
} from "../../../data/reviewReplies";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 40;

const REPLY_ANGLES = [
  "Warm, appreciative opening thanking the reviewer by name first, highlighting clear visa/coaching support in Surat, and wishing them success.",
  "Respectful and encouraging opening acknowledging their trust in TESCA Visa Consultancy (Gujarat), referencing the service/guidance they took, and closing warmly.",
  "Personal, human-sounding owner reply from Surat expressing gratitude for their recommendation and inviting them to stay in touch anytime.",
  "Concise, sincere thank-you focused on transparent guidance and hard work from both student/client and counsellors.",
];

export const POST: APIRoute = async ({ request, cookies }) => {
  const isAuthenticated = await checkAdminAuth(cookies);
  if (!isAuthenticated) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const csrfError = await validateAdminCsrf(request, cookies);
  if (csrfError) return csrfError;

  const oversized = rejectOversizedJson(request, 8 * 1024);
  if (oversized) return oversized;

  const ip = getClientIP(request);
  if (await checkRateLimit(`admin-review-reply:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS)) {
    return rateLimitResponse();
  }

  let reviewerName = "";
  let topic = "";
  let reviewSnippet = "";
  let language: ReviewLanguage = "en";

  try {
    const body = await request.json().catch(() => ({}));
    reviewerName = cleanOwnerReplyName(body.reviewerName) || "";
    topic = sanitizeReviewInput(body.topic, 80);
    reviewSnippet = sanitizeReviewInput(body.reviewSnippet, 400);
    language = normalizeReviewLanguage(body.language);

    const waitSuggestion = getRandomReplyWaitWindow();
    const apiKey = getEnv("GROQ_API_KEY") || import.meta.env.GROQ_API_KEY;

    if (!apiKey) {
      return jsonResponse({
        reply: getFallbackOwnerReply({ reviewerName, topic, reviewSnippet, language }),
        waitSuggestion,
      });
    }

    const hasName = Boolean(reviewerName);
    const angle = REPLY_ANGLES[Math.floor(Math.random() * REPLY_ANGLES.length)];
    const langInstruction =
      language === "gu"
        ? `Write the ENTIRE owner reply in native Gujarati script (ગુજરાતી Unicode). Keep brand/service nouns like "TESCA Visa Consultancy", "IELTS", "PTE", or "Student Visa" natural where helpful${hasName ? `, and address "${reviewerName}" warmly.` : "."}`
        : language === "hi"
          ? `Write the ENTIRE owner reply in native Hindi Devanagari script (हिन्दी Unicode). Keep brand/service nouns like "TESCA Visa Consultancy", "IELTS", "PTE", or "Student Visa" natural where helpful${hasName ? `, and address "${reviewerName}" warmly.` : "."}`
          : `Write the owner reply in natural, warm, professional Indian English (concise and genuine, NOT stiff corporate PR).`;

    const nameGoal = hasName
      ? `- Address the reviewer directly by exact name ("${reviewerName}"), e.g. thanking ${reviewerName} warmly right in the opening or second clause.`
      : `- Do NOT invent a name or write "Dear Customer"/"Dear Friend"; thank them directly and warmly.`;

    const systemPrompt = `You write Google Business Profile owner replies on behalf of "TESCA Visa Consultancy" in Surat, Gujarat, India.

Goal:
${nameGoal}
- Vary structure across calls so consecutive replies never sound templated or identical.
- Acknowledge the user's specific review topic or snippet if provided, without inventing false facts.
- Subtly reinforce local relevance (TESCA Visa Consultancy, Surat / Gujarat) naturally for SEO/GEO trust.
- ${langInstruction}
- Length: 30 to 50 words (2 to 3 clear sentences).
- Style variation cue: ${angle}

STRICTLY FORBIDDEN:
- Generic clichés like "We strive to exceed expectations", "Thank you for your valuable feedback", "Your satisfaction is our top priority", hashtags, bullet points, or em-dashes (—).
- Do not include placeholders or quotation marks. Output ONLY the ready-to-paste owner reply text.`;

    let userPrompt = `${hasName ? `Reviewer Name: ${reviewerName}\n` : ""}Language: ${language === "gu" ? "Gujarati (ગુજરાતી)" : language === "hi" ? "Hindi (हिन्दी)" : "English"}`;
    if (topic) userPrompt += `\nService / Topic: ${topic}`;
    if (reviewSnippet) userPrompt += `\nWhat the reviewer wrote: "${reviewSnippet}"`;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.9,
        max_tokens: 220,
      }),
    });

    if (!res.ok) {
      throw new Error("Groq API error");
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content?.trim() || "";
    const cleaned = raw.replace(/^["'“”]+|["'“”]+$/g, "").trim();

    const finalReply =
      cleaned && (!hasName || cleaned.toLowerCase().includes(reviewerName.toLowerCase()))
        ? cleaned
        : getFallbackOwnerReply({ reviewerName, topic, reviewSnippet, language });

    return jsonResponse({
      reply: finalReply,
      waitSuggestion,
    });
  } catch (err: any) {
    console.warn("[Admin Review Reply] API fallback used:", err?.message || err);
    return jsonResponse({
      reply: getFallbackOwnerReply({ reviewerName, topic, reviewSnippet, language }),
      waitSuggestion: getRandomReplyWaitWindow(),
    });
  }
};
