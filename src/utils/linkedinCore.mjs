/**
 * Shared LinkedIn OAuth 2.0 + REST Posts API Core (ESM, zero Node-only deps).
 * Works in both Cloudflare Workers (Astro SSR) and Node.js 22 (GitHub Actions midnight cron).
 *
 * Verified Microsoft Learn endpoints & headers:
 *   - Authorize:  GET  https://www.linkedin.com/oauth/v2/authorization
 *   - Token:      POST https://www.linkedin.com/oauth/v2/accessToken
 *   - UserInfo:   GET  https://api.linkedin.com/v2/userinfo
 *   - Images:     POST https://api.linkedin.com/rest/images?action=initializeUpload
 *   - Posts:      POST https://api.linkedin.com/rest/posts
 *   - Headers:    X-Restli-Protocol-Version: 2.0.0, LinkedIn-Version: 202611
 */

import {
  pickUniqueBlogThumbnail,
  resolvePostsWithUniqueThumbnails,
} from "./blogImages.mjs";

export const LINKEDIN_API_VERSION = "202611";
export const LINKEDIN_SCOPES = ["openid", "profile", "w_member_social"];
export const DEFAULT_SITE_URL = "https://tescavisa.com";
export const DEFAULT_REDIRECT_URI = "https://tescavisa.com/api/linkedin/callback";

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importAesKey(secret) {
  if (!secret || typeof secret !== "string" || secret.trim().length < 16) {
    throw new Error("LINKEDIN_TOKEN_ENCRYPTION_KEY is missing or too short (min 16 chars).");
  }
  const trimmed = secret.trim();
  let rawKey;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    rawKey = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      rawKey[i] = parseInt(trimmed.slice(i * 2, i * 2 + 2), 16);
    }
  } else {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", TEXT_ENCODER.encode(trimmed));
    rawKey = new Uint8Array(digest);
  }
  return globalThis.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptSecret(plaintext, encryptionKey) {
  if (!plaintext) return null;
  const key = await importAesKey(encryptionKey);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    TEXT_ENCODER.encode(plaintext)
  );
  return `v1.${toBase64(iv)}.${toBase64(new Uint8Array(encrypted))}`;
}

export async function decryptSecret(ciphertext, encryptionKey) {
  if (!ciphertext) return null;
  const parts = String(ciphertext).split(".");
  if (parts.length !== 3 || parts[0] !== "v1") {
    throw new Error("Unsupported encrypted token format.");
  }
  const key = await importAesKey(encryptionKey);
  const iv = fromBase64(parts[1]);
  const data = fromBase64(parts[2]);
  const decrypted = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return TEXT_DECODER.decode(decrypted);
}

export async function signOAuthState(stateValue, secret) {
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    TEXT_ENCODER.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, TEXT_ENCODER.encode(stateValue));
  const hex = Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${stateValue}.${hex}`;
}

export async function verifySignedOAuthState(signedCookieValue, expectedState, secret) {
  if (!signedCookieValue || !expectedState || !secret) return false;
  const parts = String(signedCookieValue).split(".");
  if (parts.length !== 2) return false;
  const [cookieState, sig] = parts;
  if (cookieState !== expectedState) return false;

  const expectedSigned = await signOAuthState(cookieState, secret);
  const expectedSig = expectedSigned.split(".")[1] || "";
  if (sig.length !== expectedSig.length) return false;

  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
  }
  return diff === 0;
}

export function buildHashtagsForBlog(post) {
  const combined = `${post.tag || ""} ${post.title || ""} ${post.description || ""}`.toLowerCase();
  const tags = [];

  if (/\bgerman|germany|chancenkarte|sperrkonto|aps\b/.test(combined)) {
    tags.push("#StudyInGermany", "#GermanyVisa");
  }
  if (/\bcanada|canadian|ircc|pgwp|express entry|dli\b/.test(combined)) {
    tags.push("#StudyInCanada", "#CanadaStudentVisa");
  }
  if (/\buk\b|united kingdom|ukvi|graduate route|cas\b/.test(combined)) {
    tags.push("#StudyInUK", "#UKStudentVisa");
  }
  if (/\baustralia|subclass 500|cricos\b/.test(combined)) {
    tags.push("#StudyInAustralia", "#AustraliaVisa");
  }
  if (/\busa|united states|f-1|f1|opt|sevis\b/.test(combined)) {
    tags.push("#StudyInUSA", "#F1Visa");
  }
  if (/\bireland|europe|schengen|france|italy|finland\b/.test(combined)) {
    tags.push("#StudyInEurope");
  }
  if (/\bielts|pte|toefl\b/.test(combined)) {
    tags.push("#IELTSPrep");
  }
  if (/\bscholarship\b/.test(combined)) {
    tags.push("#Scholarships");
  }

  tags.push("#StudyAbroad", "#StudentVisa", "#TESCAVisa");
  return Array.from(new Set(tags)).slice(0, 5);
}

const LINKEDIN_MAX_CHARS = 2900;

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;|&#8217;|&#8216;/g, "'")
    .replace(/&ldquo;|&rdquo;|&#8220;|&#8221;/g, '"')
    .replace(/&mdash;|&#8212;/g, " - ")
    .replace(/&ndash;|&#8211;/g, "-")
    .replace(/&nbsp;/g, " ");
}

function stripHtmlTags(html) {
  return decodeHtmlEntities(String(html || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .trim();
}

function hashString(input) {
  let hash = 2166136261;
  const s = String(input || "");
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

function normalizeFaqs(faqRaw) {
  if (!faqRaw) return [];
  let parsed = faqRaw;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => {
      if (typeof item === "string") {
        try {
          item = JSON.parse(item);
        } catch {
          return null;
        }
      }
      if (!item || typeof item !== "object") return null;
      const q = stripHtmlTags(item.q || item.question || "");
      const a = stripHtmlTags(item.a || item.answer || "");
      return q && a ? { q, a } : null;
    })
    .filter(Boolean);
}

function isBoilerplateText(text) {
  const lower = text.toLowerCase();
  return (
    lower.startsWith("official source:") ||
    lower.startsWith("need a file review") ||
    lower.startsWith("read our complete") ||
    lower.includes("book a free counselling session") ||
    lower.includes("next steps with tesca")
  );
}

function cleanLeadParagraph(text) {
  return String(text || "")
    .replace(/^(?:Official|Latest)\s+Update\s*\([^)]+\)\s*:\s*/i, "")
    .trim();
}

function extractBlogDigest(post) {
  const html = String(post?.content || "");
  const paragraphs = [];
  const pMatches = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) || [];
  for (const raw of pMatches) {
    const cleaned = cleanLeadParagraph(stripHtmlTags(raw));
    if (cleaned.length >= 35 && !isBoilerplateText(cleaned)) {
      paragraphs.push(cleaned);
    }
  }

  const sections = [];
  const headingMatches = [...html.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)];
  for (let i = 0; i < headingMatches.length; i++) {
    const heading = stripHtmlTags(headingMatches[i][1]);
    if (!heading || isBoilerplateText(heading)) continue;
    const startIdx = headingMatches[i].index + headingMatches[i][0].length;
    const endIdx = i + 1 < headingMatches.length ? headingMatches[i + 1].index : html.length;
    const chunk = html.slice(startIdx, endIdx);

    const bullets = [];
    const liMatches = chunk.match(/<li\b[^>]*>([\s\S]*?)<\/li>/gi) || [];
    for (const li of liMatches) {
      const txt = stripHtmlTags(li);
      if (txt.length >= 12 && !isBoilerplateText(txt)) {
        bullets.push(txt);
      }
    }

    const secParagraphs = [];
    const secPMatches = chunk.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) || [];
    for (const p of secPMatches) {
      const txt = cleanLeadParagraph(stripHtmlTags(p));
      if (txt.length >= 30 && !isBoilerplateText(txt)) {
        secParagraphs.push(txt);
      }
    }

    if (bullets.length > 0 || secParagraphs.length > 0) {
      sections.push({ heading, bullets, paragraphs: secParagraphs });
    }
  }

  const allBullets = [];
  const seenBullets = new Set();
  const liAll = html.match(/<li\b[^>]*>([\s\S]*?)<\/li>/gi) || [];
  for (const li of liAll) {
    const txt = stripHtmlTags(li);
    const key = txt.toLowerCase();
    if (txt.length >= 12 && !isBoilerplateText(txt) && !seenBullets.has(key)) {
      seenBullets.add(key);
      allBullets.push(txt);
    }
  }

  return {
    paragraphs,
    sections,
    allBullets,
    faqs: normalizeFaqs(post?.faq),
  };
}

function truncateCleanly(text, maxLen) {
  const clean = String(text || "").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 3);
  const lastNewline = slice.lastIndexOf("\n");
  const lastSentence = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
  const cut = lastNewline > maxLen * 0.7 ? lastNewline : lastSentence > maxLen * 0.65 ? lastSentence + 1 : slice.lastIndexOf(" ");
  return `${slice.slice(0, cut > 0 ? cut : maxLen - 3).trimEnd()}...`;
}

function formatChecklist(items, style = "bullet", limit = 5) {
  const numIcons = ["1.", "2.", "3.", "4.", "5.", "6."];
  return items.slice(0, limit).map((item, idx) => {
    const cleaned = item.replace(/\.+$/, "").trim();
    if (style === "numbered") return `${numIcons[idx] || `${idx + 1}.`} ${cleaned}`;
    if (style === "check") return `✅ ${cleaned}`;
    if (style === "arrow") return `→ ${cleaned}`;
    return `• ${cleaned}`;
  }).join("\n");
}

export function buildLinkedInCommentary(post, siteUrl = DEFAULT_SITE_URL) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const articleUrl = `${baseUrl}/blog/${post.slug}`;
  const title = String(post.title || "").trim();
  const desc = String(post.description || "").trim();
  const tagLabel = String(post.tag || "Study Abroad").trim();
  const hashtags = buildHashtagsForBlog(post).join(" ");

  const digest = extractBlogDigest(post);
  const seed = hashString(`${post.slug || ""}:${title}:${post.id || ""}`);
  const formatIndex = seed % 6;

  const ctaOptions = [
    `Read the full breakdown & checklist here:\n${articleUrl}`,
    `Full step-by-step guide + FAQs:\n${articleUrl}`,
    `Bookmark the complete article for your prep:\n${articleUrl}`,
    `Check the full guide & key takeaways:\n${articleUrl}`,
    `Explore the complete guide on our blog:\n${articleUrl}`,
  ];
  const isPrepPost = /\b(ielts|pte|toefl|study prep|spoken english)\b/i.test(`${tagLabel} ${title}`);
  const engagementPrompts = isPrepPost
    ? [
        "Which module feels most challenging right now — Listening, Reading, Writing, or Speaking?",
        "Are you targeting IELTS Academic or PTE for your upcoming intake?",
        "Save this post if you are preparing for your English proficiency test this month.",
        "What target band or score do you need for your shortlisted universities?",
      ]
    : [
        "Which intake are you planning for — Fall or Spring?",
        "Have questions about eligibility or financial docs? Drop them in the comments.",
        "Share this with someone preparing their overseas application this month.",
        "What part of the visa or admission process feels most confusing right now?",
        "Save this post if you are shortlisting universities or preparing documents.",
      ];

  const cta = ctaOptions[(seed >>> 3) % ctaOptions.length];
  const promptLine = engagementPrompts[(seed >>> 6) % engagementPrompts.length];

  const leadBody =
    digest.paragraphs[0] && digest.paragraphs[0] !== desc
      ? digest.paragraphs[0]
      : desc;
  const secondaryPara = digest.paragraphs[1] || "";

  const bulletSections = digest.sections.filter((s) => s.bullets.length > 0);
  const primarySection = bulletSections[0] || null;
  const secondarySection = bulletSections[1] || null;

  const topPoints = primarySection ? primarySection.bullets : digest.allBullets.slice(0, 4);
  const usedSet = new Set(topPoints.map((b) => b.toLowerCase()));
  const rawExtra = secondarySection
    ? secondarySection.bullets
    : digest.allBullets.filter((b) => !usedSet.has(b.toLowerCase()));
  const extraPoints = rawExtra.filter((b) => !usedSet.has(b.toLowerCase()));

  const topFaq = digest.faqs[0] || null;
  const blocks = [];

  if (formatIndex === 0) {
    // Deep-Dive Breakdown
    blocks.push(title);
    if (leadBody) blocks.push(leadBody);
    if (topPoints.length > 0) {
      const heading = primarySection?.heading || "Key points every applicant should check:";
      blocks.push(`${heading}\n${formatChecklist(topPoints, "bullet", 4)}`);
    }
    if (extraPoints.length > 0) {
      const heading2 = secondarySection?.heading || "Before you submit your file:";
      blocks.push(`${heading2}\n${formatChecklist(extraPoints, "check", 4)}`);
    } else if (secondaryPara) {
      blocks.push(secondaryPara);
    }
  } else if (formatIndex === 1) {
    // Reality Check / Mistake Prevention
    blocks.push(`Most applicants focus only on getting an offer letter — and overlook the details that actually decide visa speed and approval.\n\n${title}`);
    if (leadBody) blocks.push(leadBody);
    if (topPoints.length > 0) {
      blocks.push(`What to verify early:\n${formatChecklist(topPoints, "check", 5)}`);
    }
    if (topFaq) {
      blocks.push(`Quick FAQ — ${topFaq.q}\n${topFaq.a}`);
    } else if (secondaryPara) {
      blocks.push(secondaryPara);
    }
  } else if (formatIndex === 2) {
    // Numbered Playbook
    const opener = isPrepPost
      ? "Preparing for IELTS, PTE, or Spoken English soon? Save this breakdown 📌"
      : "Planning ahead for upcoming intakes? Save this breakdown 📌";
    blocks.push(`${opener}\n\n${title}`);
    if (leadBody) blocks.push(leadBody);
    const listPool = digest.allBullets.length > 0 ? digest.allBullets : topPoints;
    if (listPool.length > 0) {
      blocks.push(`Key takeaways from our latest guide:\n${formatChecklist(listPool, "numbered", 5)}`);
    }
    if (extraPoints.length > 0 && listPool !== extraPoints) {
      blocks.push(`Checklist essentials:\n${formatChecklist(extraPoints, "arrow", 3)}`);
    }
  } else if (formatIndex === 3) {
    // Policy & Benchmark Executive Brief
    blocks.push(`[${tagLabel}] ${title}`);
    if (leadBody) blocks.push(leadBody);
    const benchmarkSection = digest.sections.find((s) => /requirement|benchmark|core/i.test(s.heading)) || secondarySection || primarySection;
    if (benchmarkSection && benchmarkSection.bullets.length > 0) {
      blocks.push(`${benchmarkSection.heading}:\n${formatChecklist(benchmarkSection.bullets, "arrow", 4)}`);
    }
    const checklistSection = digest.sections.find((s) => /checklist|document/i.test(s.heading));
    if (checklistSection && checklistSection !== benchmarkSection && checklistSection.bullets.length > 0) {
      blocks.push(`${checklistSection.heading}:\n${formatChecklist(checklistSection.bullets, "bullet", 4)}`);
    } else if (topFaq) {
      blocks.push(`Common question: ${topFaq.q}\n→ ${topFaq.a}`);
    }
  } else if (formatIndex === 4) {
    // Q&A Spotlight
    if (topFaq) {
      blocks.push(`"${topFaq.q}"\n\nWe get asked this regularly by students and parents preparing for upcoming intakes.\n\nShort answer: ${topFaq.a}`);
      blocks.push(`Here is the broader picture from our new guide — ${title}:`);
    } else {
      blocks.push(`${title}\n\nHere is what Indian applicants need to know right now:`);
      if (leadBody) blocks.push(leadBody);
    }
    if (digest.allBullets.length > 0) {
      blocks.push(`Important highlights:\n${formatChecklist(digest.allBullets, "bullet", 5)}`);
    }
    if (secondaryPara && topFaq && !secondaryPara.endsWith(":")) {
      blocks.push(secondaryPara);
    }
  } else {
    // Counselling Desk Field Note
    blocks.push(`From our counselling desk in Surat — a key update for students and families planning abroad:\n\n${title}`);
    if (leadBody) blocks.push(leadBody);
    if (topPoints.length > 0) {
      blocks.push(`Practical checklist:\n${formatChecklist(topPoints, "check", 4)}`);
    }
    if (extraPoints.length > 0) {
      blocks.push(`Key benchmarks to keep in mind:\n${formatChecklist(extraPoints, "bullet", 3)}`);
    } else if (topFaq) {
      blocks.push(`${topFaq.q}\n${topFaq.a}`);
    }
  }

  blocks.push(promptLine);
  blocks.push(cta);
  blocks.push(hashtags);

  const combined = blocks.filter(Boolean).join("\n\n");
  if (combined.length <= LINKEDIN_MAX_CHARS) {
    return combined;
  }

  // Preserve CTA + hashtags if trimming long body
  const footer = `\n\n${promptLine}\n\n${cta}\n\n${hashtags}`;
  const maxBodyLen = Math.max(400, LINKEDIN_MAX_CHARS - footer.length);
  const bodyOnly = blocks.slice(0, -3).filter(Boolean).join("\n\n");
  return `${truncateCleanly(bodyOnly, maxBodyLen)}${footer}`;
}

export async function buildLinkedInCommentaryWithAI({ post, siteUrl = DEFAULT_SITE_URL, groqApiKey = "" }) {
  const fallback = buildLinkedInCommentary(post, siteUrl);
  if (!groqApiKey) return fallback;

  const baseUrl = siteUrl.replace(/\/+$/, "");
  const articleUrl = `${baseUrl}/blog/${post.slug}`;
  const hashtags = buildHashtagsForBlog(post).join(" ");
  const digest = extractBlogDigest(post);

  const bodyContextParts = [
    post.description ? `Summary: ${post.description}` : "",
    digest.paragraphs.length > 0 ? `Key Paragraphs:\n${digest.paragraphs.slice(0, 3).join("\n")}` : "",
    digest.allBullets.length > 0 ? `Key Points & Checklist:\n- ${digest.allBullets.slice(0, 8).join("\n- ")}` : "",
    digest.faqs.length > 0 ? `FAQs:\n${digest.faqs.slice(0, 2).map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n")}` : "",
  ].filter(Boolean);

  if (bodyContextParts.length === 0) return fallback;

  const angles = [
    "Start with a crisp reality check or common mistake applicants make, then share concrete takeaways from the article.",
    "Start with a strong question students/parents ask, answer it clearly, and list 4 practical action steps.",
    "Write like an experienced study-abroad advisor sharing field insights and key benchmarks (numbers, rules, timelines) from the guide.",
    "Structure as a skimmable mini-playbook with a bold opening hook, 4-5 concise bullet points, and a thoughtful discussion question.",
  ];
  const chosenAngle = angles[hashString(post.slug || post.title || "") % angles.length];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqApiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.8,
        max_tokens: 450,
        messages: [
          {
            role: "system",
            content: `You write high-engagement LinkedIn posts for TESCA Visa Consultancy (Surat, India) based on their full blog articles.

Rules:
- Length: 180 to 260 words (substantial, informative, easy to scan on LinkedIn — NOT a 2-line stub).
- Angle for this post: ${chosenAngle}
- Use short paragraphs (1-2 lines) and clean bullet points (• or ✅ or 1. 2. 3.) with concrete facts/rules from the blog.
- CRITICAL: LinkedIn does NOT render Markdown. NEVER use **bold**, ## headings, or [text](url). Output clean plain text only.
- Avoid repetitive AI clichés ("In today's fast-paced world", "game changer", "delve", "unlock your future", "look no further", em-dashes).
- End with one natural engagement question, then the article URL (${articleUrl}) on its own line, then the hashtags (${hashtags}).
- Output ONLY the final LinkedIn post text.`,
          },
          {
            role: "user",
            content: `Title: ${post.title}\nCategory: ${post.tag || "Study Abroad"}\n\n${bodyContextParts.join("\n\n").slice(0, 3200)}`,
          },
        ],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) return fallback;
    const data = await res.json();
    let text = String(data?.choices?.[0]?.message?.content || "").trim();
    text = text.replace(/\*\*(.*?)\*\*/g, "$1").replace(/^["']+|["']+$/g, "").trim();
    if (!text || text.length < 350) return fallback;

    if (!text.includes(articleUrl)) {
      text = `${text}\n\nRead the full guide:\n${articleUrl}`;
    }
    if (!/#[A-Za-z0-9]+/.test(text)) {
      text = `${text}\n\n${hashtags}`;
    }
    return text.length > LINKEDIN_MAX_CHARS ? truncateCleanly(text, LINKEDIN_MAX_CHARS) : text;
  } catch {
    clearTimeout(timer);
    return fallback;
  }
}

export function selectThumbnailImageUrl(post, siteUrl = DEFAULT_SITE_URL, usedUrls = new Set()) {
  return pickUniqueBlogThumbnail(post, usedUrls, siteUrl);
}

export async function exchangeAuthCode({ code, redirectUri, clientId, clientSecret }) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !payload.access_token) {
    const errMsg = payload.error_description || payload.error || `HTTP ${res.status}`;
    throw new Error(`LinkedIn token exchange failed: ${errMsg}`);
  }

  return payload;
}

export async function refreshLinkedInToken({ refreshToken, clientId, clientSecret }) {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !payload.access_token) {
    const errMsg = payload.error_description || payload.error || `HTTP ${res.status}`;
    return { ok: false, error: errMsg };
  }
  return { ok: true, tokenData: payload };
}

export async function fetchLinkedInMemberInfo(accessToken) {
  const res = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.sub) {
    const errMsg = data.message || data.error_description || `HTTP ${res.status}`;
    throw new Error(`LinkedIn userinfo failed: ${errMsg}`);
  }
  return {
    memberId: String(data.sub),
    memberUrn: `urn:li:person:${data.sub}`,
    memberName: data.name || [data.given_name, data.family_name].filter(Boolean).join(" ") || "LinkedIn Member",
    memberPicture: data.picture || null,
  };
}

async function uploadThumbnailAsset({ accessToken, memberUrn, imageUrl }) {
  try {
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) return null;
    const contentType = imgRes.headers.get("content-type") || "image/png";
    if (!/^image\/(png|jpeg|jpg|gif)$/i.test(contentType)) {
      return null;
    }
    const imgBytes = await imgRes.arrayBuffer();
    if (!imgBytes || imgBytes.byteLength === 0 || imgBytes.byteLength > 5 * 1024 * 1024) {
      return null;
    }

    const initRes = await fetch("https://api.linkedin.com/rest/images?action=initializeUpload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
        "LinkedIn-Version": LINKEDIN_API_VERSION,
      },
      body: JSON.stringify({
        initializeUploadRequest: { owner: memberUrn },
      }),
    });

    if (!initRes.ok) return null;
    const initJson = await initRes.json().catch(() => ({}));
    const uploadUrl = initJson?.value?.uploadUrl;
    const imageUrn = initJson?.value?.image;
    if (!uploadUrl || !imageUrn) return null;

    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": contentType,
      },
      body: imgBytes,
    });

    return putRes.ok ? imageUrn : null;
  } catch {
    return null;
  }
}

export async function createLinkedInArticlePost({
  accessToken,
  memberUrn,
  post,
  siteUrl = DEFAULT_SITE_URL,
  groqApiKey = "",
}) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const canonicalUrl = `${baseUrl}/blog/${post.slug}`;
  const commentary = await buildLinkedInCommentaryWithAI({
    post,
    siteUrl: baseUrl,
    groqApiKey,
  });
  const thumbUrl = selectThumbnailImageUrl(post, baseUrl);
  const thumbnailUrn = await uploadThumbnailAsset({
    accessToken,
    memberUrn,
    imageUrl: thumbUrl,
  });

  const articlePayload = {
    source: canonicalUrl,
    title: String(post.title || "").slice(0, 200),
    description: String(post.description || "").slice(0, 350),
  };
  if (thumbnailUrn) {
    articlePayload.thumbnail = thumbnailUrn;
  }

  const body = {
    author: memberUrn,
    commentary,
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content: {
      article: articlePayload,
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };

  const res = await fetch("https://api.linkedin.com/rest/posts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
      "LinkedIn-Version": LINKEDIN_API_VERSION,
    },
    body: JSON.stringify(body),
  });

  if (res.status === 401) {
    return { ok: false, statusCode: 401, reauthRequired: true, error: "LinkedIn access token expired or revoked." };
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return {
      ok: false,
      statusCode: res.status,
      reauthRequired: res.status === 403 && /expired|revoked|unauthorized/i.test(errText),
      error: `LinkedIn API error (${res.status}): ${errText.slice(0, 300)}`,
    };
  }

  const postUrn = res.headers.get("x-restli-id") || res.headers.get("x-linkedin-id") || "";
  return {
    ok: true,
    statusCode: res.status,
    postId: postUrn,
    canonicalUrl,
  };
}

/**
 * Shared orchestration used by both Astro API routes (/api/linkedin/publish)
 * and midnight cron (scripts/auto-publish-blog.mjs).
 */
export async function shareBlogPostWithSupabase({
  supabase,
  post,
  clientId,
  clientSecret,
  encryptionKey,
  siteUrl = DEFAULT_SITE_URL,
  allowRetry = true,
  groqApiKey = "",
}) {
  if (!post?.id || !post?.slug) {
    return { ok: false, error: "Invalid blog post payload." };
  }

  // 1. Duplicate-post check
  const { data: existingShare } = await supabase
    .from("blog_social_shares")
    .select("*")
    .eq("blog_id", post.id)
    .eq("platform", "linkedin")
    .maybeSingle();

  if (existingShare?.status === "published") {
    return {
      ok: true,
      skipped: true,
      reason: "already_published",
      externalPostId: existingShare.external_post_id,
    };
  }

  if (existingShare && !allowRetry && existingShare.status === "failed") {
    return { ok: false, skipped: true, reason: "retry_disabled", error: existingShare.error_message };
  }

  // 2. Load connection record
  const { data: conn, error: connErr } = await supabase
    .from("linkedin_connections")
    .select("*")
    .eq("id", "primary")
    .maybeSingle();

  if (connErr || !conn || conn.status === "disconnected" || !conn.encrypted_access_token || !conn.member_urn) {
    return { ok: false, notConnected: true, error: "LinkedIn account is not connected." };
  }

  if (conn.status === "reauth_required") {
    return {
      ok: false,
      reauthRequired: true,
      error: conn.last_error || "LinkedIn authorization expired. Reconnect in Admin.",
    };
  }

  const recordShareResult = async (fields) => {
    const nowIso = new Date().toISOString();
    const attempts = (existingShare?.attempts || 0) + 1;
    await supabase.from("blog_social_shares").upsert(
      {
        blog_id: post.id,
        platform: "linkedin",
        attempts,
        updated_at: nowIso,
        ...fields,
      },
      { onConflict: "blog_id,platform" }
    );
  };

  let accessToken = await decryptSecret(conn.encrypted_access_token, encryptionKey);
  const nowMs = Date.now();
  const expiresMs = conn.expires_at ? new Date(conn.expires_at).getTime() : 0;
  const isExpired = expiresMs > 0 && nowMs >= expiresMs - 5 * 60 * 1000;

  // 3. Token expiry & eligible refresh-token handling
  if (isExpired) {
    if (conn.encrypted_refresh_token && clientId && clientSecret) {
      const refreshToken = await decryptSecret(conn.encrypted_refresh_token, encryptionKey);
      const refreshRes = await refreshLinkedInToken({ refreshToken, clientId, clientSecret });
      if (refreshRes.ok) {
        const td = refreshRes.tokenData;
        accessToken = td.access_token;
        const newExpiresAt = new Date(Date.now() + (Number(td.expires_in) || 5184000) * 1000).toISOString();
        const encAccess = await encryptSecret(accessToken, encryptionKey);
        await supabase
          .from("linkedin_connections")
          .update({
            encrypted_access_token: encAccess,
            expires_at: newExpiresAt,
            status: "connected",
            last_error: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", "primary");
      } else {
        const msg = "LinkedIn access token expired and refresh failed. Please reconnect LinkedIn.";
        await supabase
          .from("linkedin_connections")
          .update({ status: "reauth_required", last_error: msg, updated_at: new Date().toISOString() })
          .eq("id", "primary");
        await recordShareResult({ status: "reauth_required", error_message: msg });
        return { ok: false, reauthRequired: true, error: msg };
      }
    } else {
      const msg = "LinkedIn 60-day access token expired (refresh token unavailable). Please reconnect in Admin.";
      await supabase
        .from("linkedin_connections")
        .update({ status: "reauth_required", last_error: msg, updated_at: new Date().toISOString() })
        .eq("id", "primary");
      await recordShareResult({ status: "reauth_required", error_message: msg });
      return { ok: false, reauthRequired: true, error: msg };
    }
  }

  // 4. Resolve a unique, non-repeating content-matched thumbnail across existing blog posts
  let postForShare = post;
  try {
    let allPosts = [];
    const withThumb = await supabase
      .from("blog_posts")
      .select("id, slug, title, description, tag, created_at, thumbnail_url")
      .is("deleted_at", null)
      .order("id", { ascending: true })
      .limit(250);

    if (withThumb.error) {
      const coreOnly = await supabase
        .from("blog_posts")
        .select("id, slug, title, description, tag, created_at")
        .is("deleted_at", null)
        .order("id", { ascending: true })
        .limit(250);
      allPosts = coreOnly.data || [];
    } else {
      allPosts = withThumb.data || [];
    }

    if (allPosts.length > 0) {
      const thumbMap = resolvePostsWithUniqueThumbnails(allPosts, siteUrl);
      const uniqueThumb = thumbMap.get(post.slug) || selectThumbnailImageUrl(post, siteUrl, new Set(thumbMap.values()));
      postForShare = { ...post, thumbnail_url: uniqueThumb };

      if (!post.thumbnail_url && uniqueThumb && !withThumb.error) {
        await supabase
          .from("blog_posts")
          .update({ thumbnail_url: uniqueThumb })
          .eq("id", post.id)
          .is("thumbnail_url", null);
      }
    }
  } catch {
    // Non-fatal: createLinkedInArticlePost will pick a content-matched thumbnail on its own
  }

  // 5. Mark pending to guard against concurrent runs
  await recordShareResult({ status: "pending", error_message: null });

  const publishRes = await createLinkedInArticlePost({
    accessToken,
    memberUrn: conn.member_urn,
    post: postForShare,
    siteUrl,
    groqApiKey,
  });

  const nowIso = new Date().toISOString();
  if (publishRes.ok) {
    await recordShareResult({
      status: "published",
      external_post_id: publishRes.postId || null,
      post_url: publishRes.canonicalUrl,
      published_at: nowIso,
      error_message: null,
    });
    await supabase
      .from("linkedin_connections")
      .update({
        last_published_at: nowIso,
        last_error: null,
        updated_at: nowIso,
      })
      .eq("id", "primary");

    return {
      ok: true,
      externalPostId: publishRes.postId,
      postUrl: publishRes.canonicalUrl,
    };
  }

  if (publishRes.reauthRequired) {
    await supabase
      .from("linkedin_connections")
      .update({
        status: "reauth_required",
        last_error: publishRes.error,
        updated_at: nowIso,
      })
      .eq("id", "primary");
    await recordShareResult({
      status: "reauth_required",
      error_message: publishRes.error,
    });
    return { ok: false, reauthRequired: true, error: publishRes.error };
  }

  await supabase
    .from("linkedin_connections")
    .update({
      last_error: publishRes.error,
      updated_at: nowIso,
    })
    .eq("id", "primary");
  await recordShareResult({
    status: "failed",
    error_message: publishRes.error,
  });

  return { ok: false, error: publishRes.error };
}
