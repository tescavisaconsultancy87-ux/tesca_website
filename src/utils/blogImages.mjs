// Shared content-matched, non-repeating blog & LinkedIn cover image selector.
// Uses Edge-safe Web/ES2020 code only (no Node built-ins) so it runs in both
// Cloudflare Workers SSR and Node CLI automation scripts.

const DEFAULT_SITE_URL = "https://tescavisa.com";

/**
 * Verified 200 image/jpeg stock photos + local landmark JPEGs organized by study-abroad & visa topics.
 * Every remote URL uses ?fm=jpg&q=80&w=1200&fit=crop or Pexels ?auto=compress&cs=tinysrgb&w=1200
 * so LinkedIn /rest/images upload and Open Graph scrapers always receive clean image/jpeg bytes.
 */
export const BLOG_IMAGE_BANK = [
  // --- UK / London / Oxford / UKVI ---
  {
    url: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["uk", "campus", "university", "policy"],
    keywords: ["uk", "united kingdom", "britain", "british", "ukvi", "university", "ban", "student", "oxford", "cambridge"],
  },
  {
    url: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["uk", "visa", "policy"],
    keywords: ["uk", "london", "united kingdom", "britain", "ukvi", "graduate route", "england", "visa"],
  },
  {
    url: "https://images.unsplash.com/photo-1526129318478-62ed807ebdf9?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["uk", "work", "campus"],
    keywords: ["uk", "london", "thames", "financial", "skilled worker", "career", "post-study", "job"],
  },
  {
    url: "https://images.unsplash.com/photo-1486299267070-83823f5448dd?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["uk", "policy", "visa"],
    keywords: ["uk", "westminster", "policy", "rule", "home office", "parliament", "regulation", "ban"],
  },
  {
    url: "https://images.unsplash.com/photo-1520986606214-8b456906c813?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["uk", "campus"],
    keywords: ["uk", "london", "street", "scotland", "edinburgh", "manchester", "cas", "intake"],
  },
  {
    url: "/images/landmarks/uk.jpg",
    topics: ["uk", "travel"],
    keywords: ["uk", "united kingdom", "britain", "london", "ukvi", "student visa"],
  },

  // --- Canada / IRCC / PGWP / GIC ---
  {
    url: "https://images.unsplash.com/photo-1517935706615-2717063c2225?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["canada", "work", "visa"],
    keywords: ["canada", "canadian", "toronto", "ircc", "pgwp", "study permit", "ontario", "express entry"],
  },
  {
    url: "https://images.unsplash.com/photo-1503614472-8c93d56e92ce?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["canada", "campus"],
    keywords: ["canada", "alberta", "calgary", "banff", "pr", "residency", "immigration"],
  },
  {
    url: "https://images.unsplash.com/photo-1542704792-e30dac463c90?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["canada", "policy", "campus"],
    keywords: ["canada", "toronto", "dli", "pal", "attestation", "cap", "permit"],
  },
  {
    url: "https://images.unsplash.com/photo-1559511260-66a654ae982a?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["canada", "work"],
    keywords: ["canada", "vancouver", "british columbia", "ubc", "work", "co-op", "gic"],
  },
  {
    url: "/images/landmarks/canada.jpg",
    topics: ["canada", "visa"],
    keywords: ["canada", "ircc", "sds", "gic", "pgwp", "dli"],
  },

  // --- USA / F-1 / STEM OPT / Universities ---
  {
    url: "https://images.unsplash.com/photo-1562774053-701939374585?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["usa", "campus"],
    keywords: ["usa", "us", "united states", "america", "university", "ivy", "f1", "f-1", "i-20", "campus"],
  },
  {
    url: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["usa", "work", "finance"],
    keywords: ["usa", "new york", "manhattan", "opt", "stem", "job", "salary", "h1b", "career"],
  },
  {
    url: "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["usa", "work"],
    keywords: ["usa", "california", "san francisco", "tech", "engineering", "silicon valley", "masters"],
  },
  {
    url: "https://images.unsplash.com/photo-1534430480872-3498386e7856?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["usa", "policy", "visa"],
    keywords: ["usa", "uscis", "sevis", "embassy", "interview", "slot", "b1", "b2", "f1"],
  },
  {
    url: "/images/landmarks/usa.jpg",
    topics: ["usa", "visa"],
    keywords: ["usa", "america", "f1", "sevis", "opt", "united states"],
  },

  // --- Australia & New Zealand ---
  {
    url: "https://images.unsplash.com/photo-1544717305-2782549b5136?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["australia", "campus", "admission"],
    keywords: ["australia", "australian", "subclass 500", "cricos", "student", "melbourne", "sydney"],
  },
  {
    url: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["australia", "work"],
    keywords: ["australia", "sydney", "harbour", "485", "post-study", "oshc", "visa"],
  },
  {
    url: "https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["australia", "policy"],
    keywords: ["australia", "melbourne", "home affairs", "genuine student", "gs", "tuition"],
  },
  {
    url: "/images/landmarks/australia.jpg",
    topics: ["australia", "visa"],
    keywords: ["australia", "sydney", "subclass 500", "oshc", "cricos"],
  },
  {
    url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["new-zealand", "ielts", "classroom"],
    keywords: ["new zealand", "nz", "nzqa", "auckland", "classroom", "study", "school", "ielts"],
  },
  {
    url: "/images/landmarks/new-zealand.jpg",
    topics: ["new-zealand", "visa"],
    keywords: ["new zealand", "nz", "auckland", "fts", "immigration new zealand"],
  },

  // --- Germany / Ireland / Europe / Schengen ---
  {
    url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["germany", "europe", "campus"],
    keywords: ["germany", "german", "university", "public university", "tuition", "europe", "engineering"],
  },
  {
    url: "https://images.unsplash.com/photo-1560969184-10fe8719e047?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["germany", "work"],
    keywords: ["germany", "berlin", "chancenkarte", "opportunity card", "aps", "sperrkonto", "blocked account"],
  },
  {
    url: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["germany", "europe"],
    keywords: ["germany", "frankfurt", "munich", "uni-assist", "schengen", "europe", "work"],
  },
  {
    url: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["europe", "travel"],
    keywords: ["europe", "european", "france", "paris", "schengen", "campus", "tourist"],
  },
  {
    url: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["europe", "visa"],
    keywords: ["europe", "schengen", "italy", "netherlands", "poland", "hungary", "visa"],
  },
  {
    url: "/images/landmarks/germany.jpg",
    topics: ["germany", "visa"],
    keywords: ["germany", "aps", "sperrkonto", "chancenkarte", "opportunity card"],
  },
  {
    url: "/images/landmarks/ireland.jpg",
    topics: ["ireland", "europe"],
    keywords: ["ireland", "irish", "dublin", "stamp 2", "third level graduate"],
  },
  {
    url: "/images/landmarks/europe.jpg",
    topics: ["europe", "visa"],
    keywords: ["europe", "schengen", "france", "finland", "eu"],
  },

  // --- Dubai / Singapore ---
  {
    url: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["dubai", "work"],
    keywords: ["dubai", "uae", "abu dhabi", "khda", "golden visa", "business"],
  },
  {
    url: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["singapore", "work"],
    keywords: ["singapore", "asia", "nus", "ntu", "management", "finance"],
  },

  // --- Visa / Passport / Travel / Embassy Processing ---
  {
    url: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["visa", "travel"],
    keywords: ["flight", "airport", "departure", "intake", "travel", "fly", "abroad", "ticket"],
  },
  {
    url: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["visa", "travel"],
    keywords: ["passport", "boarding", "airport", "visitor visa", "tourist visa", "travel"],
  },
  {
    url: "https://images.unsplash.com/photo-1569154941061-e231b4725ef1?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["visa", "processing"],
    keywords: ["passport", "luggage", "departure", "visa approval", "embassy", "entry clearance"],
  },
  {
    url: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["processing", "finance", "policy"],
    keywords: ["document", "checklist", "filing", "refusal", "sop", "affidavit", "audit", "compliance"],
  },
  {
    url: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["policy", "visa", "processing"],
    keywords: ["policy", "official", "rule", "agreement", "sponsor", "compliance", "law", "ban"],
  },

  // --- Finance / Tuition / Scholarships / GIC / Blocked Account ---
  {
    url: "https://images.unsplash.com/photo-1554224154-26032ffc0d07?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["finance"],
    keywords: ["fund", "bank", "financial", "budget", "tuition", "cost", "fee", "gic", "sperrkonto", "loan"],
  },
  {
    url: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["finance", "scholarship"],
    keywords: ["scholarship", "saving", "money", "tuition", "grant", "waiver", "living cost", "itr"],
  },

  // --- IELTS / PTE / Spoken English / SOP / Study Prep ---
  {
    url: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["ielts", "spoken", "admission"],
    keywords: ["ielts", "pte", "toefl", "duolingo", "reading", "writing", "sop", "essay", "band", "book"],
  },
  {
    url: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["ielts", "pte", "admission"],
    keywords: ["exam", "writing", "ielts", "mock", "notes", "sop", "preparation", "score"],
  },
  {
    url: "https://images.pexels.com/photos/4145153/pexels-photo-4145153.jpeg?auto=compress&cs=tinysrgb&w=1200",
    topics: ["ielts", "spoken"],
    keywords: ["online", "english", "speaking", "coaching", "listening", "class", "band"],
  },
  {
    url: "https://images.pexels.com/photos/3762800/pexels-photo-3762800.jpeg?auto=compress&cs=tinysrgb&w=1200",
    topics: ["campus", "admission"],
    keywords: ["university", "admission", "graduate", "library", "scholarship", "students"],
  },
  {
    url: "https://images.pexels.com/photos/1438072/pexels-photo-1438072.jpeg?auto=compress&cs=tinysrgb&w=1200",
    topics: ["campus", "spoken"],
    keywords: ["students", "campus", "group", "indian", "college", "intake", "orientation"],
  },
  {
    url: "https://images.pexels.com/photos/5212702/pexels-photo-5212702.jpeg?auto=compress&cs=tinysrgb&w=1200",
    topics: ["ielts", "spoken"],
    keywords: ["teacher", "trainer", "coaching", "counselling", "speaking", "ielts", "pte"],
  },

  // --- Careers / Post-Study Work / PR / Counselling ---
  {
    url: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["campus", "work", "admission"],
    keywords: ["team", "students", "workshop", "shortlist", "course", "project", "collaborate"],
  },
  {
    url: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["campus", "admission"],
    keywords: ["friends", "university", "college", "international", "degree", "bachelor", "master"],
  },
  {
    url: "https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["campus", "spoken"],
    keywords: ["student", "discussion", "seminar", "orientation", "admission", "abroad"],
  },
  {
    url: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["admission", "ielts", "campus"],
    keywords: ["lecture", "hall", "university", "seminar", "course", "class", "professor"],
  },
  {
    url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["pte", "work", "processing"],
    keywords: ["portal", "application", "online", "laptop", "computer", "pte", "slot", "embassy"],
  },
  {
    url: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["work", "spoken"],
    keywords: ["office", "career", "post-study", "job", "skilled", "work", "interview", "pr"],
  },
  {
    url: "https://images.unsplash.com/photo-1552664730-d307ca884978?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["work", "admission"],
    keywords: ["counselling", "strategy", "plan", "meeting", "roadmap", "profile", "evaluation"],
  },
  {
    url: "https://images.unsplash.com/photo-1531482615713-2afd69097998?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["work", "pte"],
    keywords: ["tech", "data science", "computer science", "ai", "cyber", "it", "stem"],
  },
  {
    url: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["ielts", "campus", "admission"],
    keywords: ["library", "research", "university", "books", "study", "academic", "scholarship"],
  },
  {
    url: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["work", "pte"],
    keywords: ["remote", "digital", "research", "shortlist", "universities", "application"],
  },
  {
    url: "https://images.unsplash.com/photo-1507537297725-24a1c029d3ca?fm=jpg&q=80&w=1200&fit=crop",
    topics: ["spoken", "work"],
    keywords: ["counsellor", "interview", "visa interview", "mentorship", "advisor", "guidance"],
  },
];

const TOPIC_KEYWORDS = {
  uk: /\b(uk|united kingdom|britain|british|ukvi|graduate route|cas|london|oxford|cambridge|england|scotland)\b/i,
  canada: /\b(canada|canadian|ircc|pgwp|study permit|dli|pal|toronto|vancouver|express entry|gic)\b/i,
  usa: /\b(usa|u\.s\.|united states|america|american|f-1|f1|sevis|i-20|opt|stem opt|uscis)\b/i,
  australia: /\b(australia|australian|subclass 500|cricos|oshc|melbourne|sydney|home affairs)\b/i,
  germany: /\b(germany|german|aps|sperrkonto|blocked account|chancenkarte|opportunity card|uni-assist|berlin)\b/i,
  ireland: /\b(ireland|irish|dublin|stamp 2|third level graduate)\b/i,
  "new-zealand": /\b(new zealand|nz|nzqa|auckland|fts)\b/i,
  europe: /\b(europe|european|schengen|france|italy|finland|poland|netherlands|hungary)\b/i,
  dubai: /\b(dubai|uae|united arab emirates|abu dhabi|khda)\b/i,
  singapore: /\b(singapore|nus|ntu)\b/i,
  finance: /\b(fee|cost|fund|gic|blocked|sperrkonto|bank|loan|tuition|scholarship|financial|itr)\b/i,
  work: /\b(work|psw|pgwp|graduate route|job|career|pr |residency|express entry|skilled worker|stem)\b/i,
  ielts: /\b(ielts|pte|toefl|duolingo|band score|speaking|writing|listening|reading|spoken english)\b/i,
  policy: /\b(rule|policy|cap|limit|change|reform|ban|restrict|official|embassy|abuse|update)\b/i,
  processing: /\b(refus|reject|delay|backlog|slot|interview|checklist|sop|document)\b/i,
};

function fnv1aHash(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function stripHtml(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeImageUrl(url, siteUrl = DEFAULT_SITE_URL) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = siteUrl.replace(/\/+$/, "");
  return `${base}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

function isLegacyDefaultBanner(url) {
  return /\/images\/(visa_updates_banner|graduating_students|caps_in_air|Tesca_logo)\.png$/i.test(
    String(url || "")
  );
}

/**
 * Picks a unique content-matched cover image for a blog post, avoiding any URL already in `usedUrls`.
 */
export function pickUniqueBlogThumbnail(post, usedUrls = new Set(), siteUrl = DEFAULT_SITE_URL) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const explicitRaw = post?.thumbnail_url || post?.image_url || "";
  const explicitUrl = normalizeImageUrl(explicitRaw, baseUrl);
  if (explicitUrl && !isLegacyDefaultBanner(explicitUrl) && !usedUrls.has(explicitUrl)) {
    return explicitUrl;
  }

  const titleText = String(post?.title || "");
  const tagText = String(post?.tag || "");
  const descText = String(post?.description || post?.desc || "");
  const bodySnippet = stripHtml(post?.content || "").slice(0, 600);
  const fullText = `${titleText} ${tagText} ${descText} ${bodySnippet}`.toLowerCase();
  const titleAndTag = `${titleText} ${tagText}`.toLowerCase();

  // Detect primary topics weighted strongly by title + tag
  const activeTopics = new Set();
  for (const [topic, regex] of Object.entries(TOPIC_KEYWORDS)) {
    if (regex.test(titleAndTag) || regex.test(descText.toLowerCase())) {
      activeTopics.add(topic);
    }
  }

  const seed = fnv1aHash(post?.slug || post?.topic_key || titleText || "tesca");

  const scored = BLOG_IMAGE_BANK.map((item, idx) => {
    const absUrl = normalizeImageUrl(item.url, baseUrl);
    let score = 0;

    for (const t of item.topics) {
      if (activeTopics.has(t)) score += 10;
    }
    for (const kw of item.keywords) {
      if (titleAndTag.includes(kw)) score += 6;
      else if (fullText.includes(kw)) score += 2;
    }

    // Small deterministic tie-breaker so similar topics rotate across different images
    const tie = ((seed + idx * 2654435761) >>> 0) % 1000;
    return { absUrl, score, tie };
  });

  // Sort highest relevance first, then deterministic tie-breaker
  scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : b.tie - a.tie));

  // First try unused candidates; prioritize relevant ones (score > 0), then any unused
  const unusedRelevant = scored.find((c) => c.score > 0 && !usedUrls.has(c.absUrl));
  if (unusedRelevant) return unusedRelevant.absUrl;

  const anyUnused = scored.find((c) => !usedUrls.has(c.absUrl));
  if (anyUnused) return anyUnused.absUrl;

  // All pool images already used: return top content-matched image
  return scored[0]?.absUrl || normalizeImageUrl(BLOG_IMAGE_BANK[0].url, baseUrl);
}

/**
 * Assigns deterministic, non-repeating thumbnails across a list of posts.
 * Chronologically older posts lock their images first so existing URLs remain stable as new posts arrive.
 */
export function resolvePostsWithUniqueThumbnails(posts = [], siteUrl = DEFAULT_SITE_URL) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const orderedOldestFirst = [...posts].sort((a, b) => {
    const idA = Number(a?.id) || 0;
    const idB = Number(b?.id) || 0;
    if (idA && idB && idA !== idB) return idA - idB;
    const timeA = a?.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b?.created_at ? new Date(b.created_at).getTime() : 0;
    if (timeA !== timeB) return timeA - timeB;
    return String(a?.slug || "").localeCompare(String(b?.slug || ""));
  });

  const usedUrls = new Set();
  const map = new Map();

  for (const post of orderedOldestFirst) {
    if (!post?.slug) continue;
    const chosen = pickUniqueBlogThumbnail(post, usedUrls, baseUrl);
    usedUrls.add(chosen);
    map.set(post.slug, chosen);
  }

  return map;
}
