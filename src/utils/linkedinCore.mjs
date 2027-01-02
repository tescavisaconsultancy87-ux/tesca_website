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

const SIMPLE_WORD_REPLACEMENTS = [
  [/\bseasoned liquid funds\b/gi, "ready bank balance money"],
  [/\b28-day bank statement seasoning\b/gi, "28-day bank statement rule"],
  [/\bbank statement seasoning\b/gi, "bank statement rule"],
  [/\bannual living funds\b/gi, "yearly living money"],
  [/\bBlocked Account \(Sperrkonto\)/gi, "a blocked account (Sperrkonto)"],
  [/\bdepending on current threshold\b/gi, "based on the latest rule"],
  [/\bliquid sponsor funds\b/gi, "ready bank balance money"],
  [/\bliquid sponsor financial documents\b/gi, "bank balance papers"],
  [/\bliquid living-cost proof\b/gi, "ready money proof for living costs"],
  [/\bliquid funds\b/gi, "ready money in your bank"],
  [/\bmaintenance funds\b/gi, "living cost money"],
  [/\bliving-cost proof\b/gi, "proof of living money"],
  [/\bliving-expense proof\b/gi, "proof of living money"],
  [/\bliving-capacity proof\b/gi, "proof of living money"],
  [/\bfinancial capacity proofs?\b/gi, "money proof papers"],
  [/\bfinancial sufficiency\b/gi, "having enough money"],
  [/\bfinancial seasoning\b/gi, "keeping money in the bank for the needed days"],
  [/\bseasoned bank statement\b/gi, "bank statement with money kept for enough days"],
  [/\bseasoned savings\b/gi, "savings kept in the bank for enough days"],
  [/\bsanctioned education loan letter\b/gi, "approved education loan letter"],
  [/\bProvincial Attestation Letters?\s*\(PAL\)/gi, "province approval letter (PAL)"],
  [/\bProvincial Attestation Letters?\b/gi, "province approval letter (PAL)"],
  [/\bConfirmation of Acceptance for Studies\s*\(CAS\)/gi, "college study letter (CAS)"],
  [/\bConfirmation of Acceptance for Studies\b/gi, "college study letter (CAS)"],
  [/\bConfirmation of Enrolment\s*\(CoE\)/gi, "college admission letter (CoE)"],
  [/\bConfirmation of Enrolment\b/gi, "college admission letter (CoE)"],
  [/\b(?:a\s+|an\s+)?(?:recognized\s+)?Designated Learning Institutions?\s*\(DLI\)/gi, "an approved college (DLI)"],
  [/\b(?:recognized\s+)?Designated Learning Institutions?\b/gi, "approved college (DLI)"],
  [/\bOverseas Student Health Cover\s*\(OSHC\)/gi, "student health insurance (OSHC)"],
  [/\bLetter of Acceptance\s*\(LOA\)/gi, "college offer letter (LOA)"],
  [/\bPost-Graduation Work Permit\s*\(PGWP\)/gi, "after-study work permit (PGWP)"],
  [/\bGraduate Route\s*\(PSW\)/gi, "Graduate Route work visa"],
  [/\bunconditional offer\b/gi, "final offer letter"],
  [/\btuition balance\b/gi, "remaining college fees"],
  [/\btuition payment receipt\b/gi, "college fee payment receipt"],
  [/\btuition payment\b/gi, "college fee payment"],
  [/\btuition fees?\b/gi, "college fees"],
  [/\bconsecutive days\b/gi, "days in a row"],
  [/\bprior to\b/gi, "before"],
  [/\bregulatory and admission shifts\b/gi, "rule and admission changes"],
  [/\bdecision-ready file\b/gi, "complete file"],
  [/\btransition cut-off dates\b/gi, "last dates before new rules start"],
  [/\bnon-refundable deposits?\b/gi, "fees you cannot get back"],
  [/\bnew visa lodgements?\b/gi, "new visa applications"],
  [/\bvisa lodgements?\b/gi, "visa applications"],
  [/\blodgements?\b/gi, "applications"],
  [/\bacademic rationale\b/gi, "reason for choosing the course"],
  [/\beconomic circumstances\b/gi, "family income and savings"],
  [/\bverifiable evidence\b/gi, "real proof"],
  [/\bgenuine study intent\b/gi, "real plan to study"],
  [/\bcareer progression\b/gi, "career growth"],
  [/\bcareer outcomes\b/gi, "job options"],
  [/\bEnglish proficiency\b/gi, "English score"],
  [/\bproficiency\b/gi, "skill"],
  [/\bper fortnight\b/gi, "every 2 weeks"],
  [/\bpost-study work rights\b/gi, "work options after study"],
  [/\bpost-study pathway\b/gi, "stay and work option after study"],
  [/\bpost-graduation\b/gi, "after study"],
  [/\bpost-study\b/gi, "after study"],
  [/\btransitioning to\b/gi, "moving to"],
  [/\bwhere eligible\b/gi, "if allowed"],
  [/\beligible graduates\b/gi, "students who finish their course"],
  [/\beligible applicants\b/gi, "students who can apply"],
  [/\beligible DLI programs\b/gi, "approved college programs"],
  [/\beligible\b/gi, "qualified"],
  [/\bprogram requirements\b/gi, "course rules"],
  [/\brecognized\b/gi, "approved"],
  [/\baccredited\b/gi, "approved"],
  [/\bsanctioned\b/gi, "approved"],
  [/\bto benchmark\b/gi, "to check"],
  [/\bbenchmarks?\b/gi, "rules"],
  [/\bprerequisites?\b/gi, "needed steps"],
  [/\bdocumentation\b/gi, "documents"],
  [/\bscrutiny\b/gi, "strict checking"],
  [/\bscoring bottlenecks?\b/gi, "scoring mistakes"],
  [/\bbottlenecks?\b/gi, "problems"],
  [/\blexical range\b/gi, "word choice"],
  [/\bcoherence\b/gi, "clear flow"],
  [/\bapostilled\b/gi, "officially stamped"],
  [/\blegalized translations\b/gi, "verified translations"],
  [/\bresidence permit\b/gi, "stay permit"],
  [/\bconsular interview\b/gi, "visa interview"],
  [/\bembassy checklist notes\b/gi, "embassy checklist"],
  [/\bstatement of purpose\b/gi, "SOP letter"],
  [/\bsuits candidates comfortable with\b/gi, "is better for students who like"],
  [/\bsuits students who prefer\b/gi, "is better for students who like"],
  [/\bcomputer-evaluated\b/gi, "computer-checked"],
  [/\bcandidates\b/gi, "students"],
  [/\bcomprehensive\b/gi, "full"],
  [/\bmandatory\b/gi, "required"],
  [/\bcommencing?\b/gi, "starting"],
  [/\bcommence\b/gi, "start"],
  [/\butilizing\b/gi, "using"],
  [/\butilize\b/gi, "use"],
  [/\bdemonstrate\b/gi, "show"],
  [/\bapproximately\b/gi, "about"],
  [/\bapprox\.\s*/gi, "about "],
  [/\bsufficient\b/gi, "enough"],
  [/\bregarding\b/gi, "about"],
  [/\bassistance\b/gi, "help"],
  [/\bobtain\b/gi, "get"],
  [/\bacquire\b/gi, "get"],
  [/\bverify\b/gi, "check"],
  [/\bessential\b/gi, "important"],
  [/\bcrucial\b/gi, "important"],
  [/\bdramatically\b/gi, "a lot"],
  [/\bsignificantly\b/gi, "much"],
  [/\bconsequently\b/gi, "so"],
  [/\btherefore\b/gi, "so"],
  [/\bfurthermore\b/gi, "also"],
  [/\bmoreover\b/gi, "also"],
  [/\badditionally\b/gi, "also"],
  [/\bhowever\b/gi, "but"],
  [/\bnevertheless\b/gi, "but"],
  [/\bnumerous\b/gi, "many"],
  [/\bimmediately\b/gi, "right away"],
  [/\btypically\b/gi, "usually"],
  [/\blegitimate\b/gi, "real"],
  [/\bjustification\b/gi, "clear reason"],
  [/\btransparency\b/gi, "trust"],
  [/\btransparent\b/gi, "clear"],
  [/\bthreshold\b/gi, "minimum amount"],
  [/\bduration\b/gi, "length"],
  [/\bvacations\b/gi, "holidays"],
  [/\bindividuals\b/gi, "people"],
  [/\bapplicants\b/gi, "students"],
  [/\bapplicant\b/gi, "student"],
  [/\bunexplained\b/gi, "sudden"],
  [/\bremittance\b/gi, "money transfer"],
  [/\bupfront\b/gi, "from the start"],
  [/\bconcisely\b/gi, "clearly"],
  [/\bsubsequent\b/gi, "next"],
  [/\brequirements?\b/gi, "rules"],
  [/\s*—\s*/g, ", "],
  [/\bfrom a an approved\b/gi, "from an approved"],
  [/\bapproved approved\b/gi, "approved"],
  [/\b([A-Z]{2,5})\s*\(([^()]*?)\s*\(\1\)\)/g, "$2 ($1)"],
  [/\(([A-Z]{2,5})\)\s*\(\1\)/g, "($1)"],
  [/\b(\w+)\s+\1\b/gi, "$1"],
];

function lowerFirstPreservingAcronym(text) {
  const s = String(text || "").trim();
  if (!s) return "";
  // Preserve acronyms like IELTS, PTE, GIC, CAS, PAL, USA, UK, SOP, DS-160, CAD, etc.
  if (/^[A-Z]{2,}/.test(s) || /^[a-z][A-Z]/.test(s) || /^(IELTS|PTE|TOEFL|GIC|CAS|PAL|LOA|CoE|DLI|OSHC|PGWP|APS|SOP|UKVI|IRCC|UK|USA|UAE|CAD|NZD)\b/.test(s)) {
    return s;
  }
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function simplifyEnglish(text) {
  let out = String(text || "");
  for (const [pattern, replacement] of SIMPLE_WORD_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out
    .replace(/\benglish\b/g, "English")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .trim();
}

function ensureSentence(text) {
  const clean = simplifyEnglish(text).replace(/[;:,]+$/, "").trim();
  if (!clean) return "";
  const capped = clean.charAt(0).toUpperCase() + clean.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}

function joinNaturalList(items, limit = 3) {
  const clean = items
    .map((item) => simplifyEnglish(item).replace(/^[A-Za-z0-9 &()/-]+:\s*/, "").replace(/\.+$/, "").trim())
    .filter((s) => s.length >= 10)
    .slice(0, limit);
  if (clean.length === 0) return "";
  const cased = clean.map((s) => lowerFirstPreservingAcronym(s));
  if (cased.length === 1) return cased[0];
  if (cased.length === 2) return `${cased[0]} and ${cased[1]}`;
  return `${cased.slice(0, -1).join(", ")}, and ${cased[cased.length - 1]}`;
}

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

function countWords(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

function stripLeadingGlyphs(text) {
  return String(text || "")
    .replace(/^[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D\u2713\u2714\u2705\u2022\u25CF\u25AA\u2192\s-]+/u, "")
    .trim();
}

function formatParagraphFromPoints(points, fallbackText = "") {
  const cleanPoints = points
    .map((p) => simplifyEnglish(stripLeadingGlyphs(p)).replace(/\.+$/, "").trim())
    .filter((p) => p.length >= 8);
  if (cleanPoints.length === 0) return ensureSentence(fallbackText);

  const sentencePieces = [];
  const shortFragments = [];
  for (const raw of cleanPoints.slice(0, 5)) {
    const labelMatch = raw.match(/^([^:]{2,35}):\s+(.+)$/);
    if (labelMatch) {
      const label = labelMatch[1].trim().toLowerCase().replace(/\benglish\b/g, "English");
      const body = lowerFirstPreservingAcronym(labelMatch[2].trim().replace(/\.+$/, ""));
      if (/work|job|stay/i.test(label)) {
        sentencePieces.push(`For work rules, students are allowed ${body}.`);
      } else {
        sentencePieces.push(`For ${label}, you need ${body}.`);
      }
    } else if (countWords(raw) <= 6) {
      shortFragments.push(lowerFirstPreservingAcronym(raw));
    } else {
      sentencePieces.push(ensureSentence(raw));
    }
  }
  if (shortFragments.length === 1) {
    sentencePieces.push(`One key area to check is ${shortFragments[0]}.`);
  } else if (shortFragments.length === 2) {
    sentencePieces.push(`Key points to check include ${shortFragments[0]} and ${shortFragments[1]}.`);
  } else if (shortFragments.length >= 3) {
    sentencePieces.push(
      `Key points to check include ${shortFragments.slice(0, -1).join(", ")}, and ${shortFragments[shortFragments.length - 1]}.`
    );
  }
  return sentencePieces.join(" ");
}

function buildSimpleParagraphPost(post, digest, seed) {
  const rawTitle = String(post.title || "").trim();
  const title = simplifyEnglish(rawTitle).replace(/\s*[-–|]\s*Key Takeaways for Indian Students$/i, "").trim();
  const tagLabel = String(post.tag || "Study Abroad").trim();
  const isPrepPost = /\b(ielts|pte|toefl|study prep|spoken english)\b/i.test(`${tagLabel} ${rawTitle}`);
  const isRefusalPost = /\b(refus|reject|214\(b\))\b/i.test(`${tagLabel} ${rawTitle}`);
  const isFinancePost = /\b(fund|bank|loan|fee|cost|gic|blocked|sperrkonto|28-day)\b/i.test(`${tagLabel} ${rawTitle}`);

  const cleanParas = digest.paragraphs
    .map((p) =>
      simplifyEnglish(stripLeadingGlyphs(p))
        .replace(/\bAt TESCA Visa Consultancy\b[\s\S]*$/i, "")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter((p) => p.length >= 25 && p.toLowerCase() !== title.toLowerCase());

  const usedParas = new Set();
  const usedBullets = new Set();

  // Paragraph 1: Clear, simple intro explaining what this topic is about and why it matters
  const introOpeners = isPrepPost
    ? [
        `If you are preparing for ${title}, here is a simple way to understand it.`,
        `Many students feel stressed about ${title}, but the main idea is actually very simple.`,
        `Planning your English test soon? Let us break down ${title} in plain words.`,
      ]
    : [
        `Thinking about studying abroad? Here is a simple update about ${title}.`,
        `Many students and parents ask us about ${title}, so here is the easy explanation.`,
        `If you are planning your next intake, this simple guide on ${title} will help you stay ready.`,
      ];

  const introLine = introOpeners[seed % introOpeners.length];
  const para1Parts = [introLine];
  if (cleanParas.length > 0) {
    para1Parts.push(ensureSentence(cleanParas[0]));
    usedParas.add(0);
  } else if (post.description) {
    para1Parts.push(ensureSentence(post.description));
  }
  for (let i = 1; i < cleanParas.length && countWords(para1Parts.join(" ")) < 50; i++) {
    para1Parts.push(ensureSentence(cleanParas[i]));
    usedParas.add(i);
  }
  const para1 = para1Parts.join(" ");

  // Paragraph 2: The main rules / key facts written in smooth, detailed sentences (no 1-line stubs)
  const bulletSections = digest.sections.filter((s) => s.bullets.length > 0);
  const coreSection = bulletSections.find((s) => /requirement|benchmark|core|what changed|financial|work/i.test(s.heading)) || bulletSections[0] || null;
  const checklistSection = bulletSections.find((s) => s !== coreSection && /checklist|document/i.test(s.heading)) || bulletSections[1] || null;

  const coreBullets = (coreSection ? coreSection.bullets : digest.allBullets).slice(0, 5);
  coreBullets.forEach((b) => usedBullets.add(b.toLowerCase()));

  const para2Parts = [];
  if (coreBullets.length > 0) {
    para2Parts.push(formatParagraphFromPoints(coreBullets));
  }
  for (let i = 0; i < cleanParas.length && countWords(para2Parts.join(" ")) < 65; i++) {
    if (usedParas.has(i)) continue;
    para2Parts.push(ensureSentence(cleanParas[i]));
    usedParas.add(i);
  }
  if (countWords(para2Parts.join(" ")) < 50) {
    const moreBullets = digest.allBullets.filter((b) => !usedBullets.has(b.toLowerCase())).slice(0, 4);
    if (moreBullets.length > 0) {
      moreBullets.forEach((b) => usedBullets.add(b.toLowerCase()));
      para2Parts.push(formatParagraphFromPoints(moreBullets));
    }
  }
  if (countWords(para2Parts.join(" ")) < 45 && digest.faqs[0]?.a) {
    para2Parts.push(ensureSentence(digest.faqs[0].a));
  }
  const para2 = para2Parts.filter(Boolean).join(" ");

  // Paragraph 3: Helpful, practical next steps in friendly everyday English
  const extraBullets = (checklistSection ? checklistSection.bullets : digest.allBullets)
    .filter((b) => !usedBullets.has(b.toLowerCase()))
    .slice(0, 4);

  const para3Parts = [];
  if (extraBullets.length > 0) {
    const docsList = joinNaturalList(
      extraBullets.map((b) => stripLeadingGlyphs(b)),
      4
    );
    if (docsList) {
      const lead =
        checklistSection && /checklist|document/i.test(checklistSection.heading)
          ? "Before you apply, keep these ready"
          : "Also keep in mind";
      para3Parts.push(`${lead}: ${docsList}.`);
    }
  }
  for (let i = 0; i < cleanParas.length && countWords(para3Parts.join(" ")) < 45; i++) {
    if (usedParas.has(i)) continue;
    para3Parts.push(ensureSentence(cleanParas[i]));
    usedParas.add(i);
  }
  if (countWords(para3Parts.join(" ")) < 35 && digest.faqs[0]?.q && digest.faqs[0]?.a) {
    const aSimple = ensureSentence(digest.faqs[0].a);
    if (!para2.includes(aSimple)) {
      para3Parts.push(`${ensureSentence(digest.faqs[0].q)} ${aSimple}`);
    }
  }

  if (isPrepPost) {
    para3Parts.push("Practice a little every day, work on your weak section first, and give full mock tests so you reach your target score on your first try.");
  } else if (isRefusalPost) {
    para3Parts.push("Do not rush to apply again with the same papers. Check the exact refusal reason first, fix the weak points, and send a stronger file.");
  } else if (isFinancePost) {
    para3Parts.push("Plan your bank papers early and avoid sudden large cash deposits before you apply, because clean and simple money proof always helps your visa.");
  } else {
    para3Parts.push("Starting 4 to 6 months early gives you enough time to keep your papers clean, avoid small mistakes, and apply with confidence.");
  }

  const para3 = para3Parts.join(" ");

  return [para1, para2, para3].filter((p) => p && p.trim().length > 0);
}

export function buildLinkedInCommentary(post, siteUrl = DEFAULT_SITE_URL) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const articleUrl = `${baseUrl}/blog/${post.slug}`;
  const hashtags = buildHashtagsForBlog(post).join(" ");
  const digest = extractBlogDigest(post);
  const seed = hashString(`${post.slug || ""}:${post.title || ""}:${post.id || ""}`);

  const paragraphs = buildSimpleParagraphPost(post, digest, seed);

  const ctaOptions = [
    `Read the full guide in simple steps here:\n${articleUrl}`,
    `See the complete checklist and easy answers here:\n${articleUrl}`,
    `Read the full article on our website:\n${articleUrl}`,
  ];
  const cta = ctaOptions[(seed >>> 3) % ctaOptions.length];

  const blocks = [...paragraphs, cta, hashtags];
  const combined = blocks.filter(Boolean).join("\n\n");
  if (combined.length <= LINKEDIN_MAX_CHARS) {
    return combined;
  }

  const footer = `\n\n${cta}\n\n${hashtags}`;
  const maxBodyLen = Math.max(500, LINKEDIN_MAX_CHARS - footer.length);
  const bodyOnly = paragraphs.filter(Boolean).join("\n\n");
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
    post.description ? `Summary: ${simplifyEnglish(post.description)}` : "",
    digest.paragraphs.length > 0 ? `Main Details:\n${digest.paragraphs.slice(0, 3).map((p) => simplifyEnglish(p)).join("\n")}` : "",
    digest.allBullets.length > 0 ? `Key Points:\n- ${digest.allBullets.slice(0, 6).map((b) => simplifyEnglish(b)).join("\n- ")}` : "",
    digest.faqs.length > 0 ? `Common Questions:\n${digest.faqs.slice(0, 2).map((f) => `Q: ${simplifyEnglish(f.q)}\nA: ${simplifyEnglish(f.a)}`).join("\n")}` : "",
  ].filter(Boolean);

  if (bodyContextParts.length === 0) return fallback;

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
        temperature: 0.6,
        max_tokens: 550,
        messages: [
          {
            role: "system",
            content: `You write friendly, easy-to-read LinkedIn posts for TESCA Visa Consultancy (Surat, India) based on their blog articles.

Strict style rules:
- Write 2 to 3 clean, medium-length paragraphs (about 180 to 250 words total before the link). Not too short, and do not stretch it long or make it boring.
- Use the SIMPLEST everyday English possible (Grade 6-7 reading level). A normal student or parent should understand every single sentence on the first read.
- NEVER use hard or formal words like "regulatory", "proficiency", "benchmarks", "utilization", "rationale", "scrutiny", "seasoned liquid funds", "consecutive", "lodgement", "eligibility criteria", "subsequent", "commence", "demonstrate", "verifiable", "apostilled", or "transition". Replace them with simple words like "rules", "English level", "money kept in your bank", "days in a row", "apply", "start", "show", "proof", "stamped".
- If you mention a short form like CAS, GIC, PAL, CoE, or APS, add 2-3 simple words explaining it right away (example: "GIC (living cost deposit)").
- Do NOT use bullet lists. Keep it as 2 to 3 smooth, helpful paragraphs with real facts and numbers from the blog:
  Paragraph 1: What this topic or update is about and why it matters to students.
  Paragraph 2: The important rules, amounts, scores, or steps explained simply.
  Paragraph 3: A practical, helpful tip on what students should do next.
- CRITICAL: LinkedIn does NOT support Markdown. NEVER use **bold**, ## headings, [text](url), or em-dashes (—). Output plain text only.
- Avoid robotic AI lines ("In today's fast-paced world", "game changer", "delve", "unlock your future", "look no further").
- After the 2-3 paragraphs, put the article link on its own line:
Read the full guide in simple steps here:
${articleUrl}
Then add these hashtags on the last line:
${hashtags}
- Output ONLY the final LinkedIn post text.`,
          },
          {
            role: "user",
            content: `Title: ${simplifyEnglish(post.title)}\nCategory: ${post.tag || "Study Abroad"}\n\n${bodyContextParts.join("\n\n").slice(0, 3000)}`,
          },
        ],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) return fallback;
    const data = await res.json();
    let text = String(data?.choices?.[0]?.message?.content || "").trim();
    text = text.replace(/\*\*(.*?)\*\*/g, "$1").replace(/^["']+|["']+$/g, "").trim();
    if (!text || countWords(text) < 130) return fallback;

    if (!text.includes(articleUrl)) {
      text = `${text}\n\nRead the full guide in simple steps here:\n${articleUrl}`;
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
