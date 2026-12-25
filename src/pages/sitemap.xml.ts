import type { APIRoute } from "astro";
import { getSupabase } from "../utils/supabase";
import { blogPosts as staticBlogPosts } from "../data/blog";
import { documents } from "../data/documents";

export const prerender = false;

const SITE = "https://tescavisa.com";

/**
 * Static pages and their sitemap metadata.
 * Ordered by priority (homepage first). Only public, crawlable pages —
 * /admin, /api, /review-generator are intentionally excluded.
 */
const STATIC_PAGES: { url: string; changefreq: string; priority: string; lastmod: string }[] = [
  // Core pages — lastmod reflects actual content update date
  { url: "/", changefreq: "daily", priority: "1.0", lastmod: "dynamic" },
  { url: "/countries", changefreq: "weekly", priority: "0.9", lastmod: "2026-09-15" },
  { url: "/services", changefreq: "weekly", priority: "0.9", lastmod: "2026-09-10" },
  { url: "/universities", changefreq: "weekly", priority: "0.8", lastmod: "dynamic" },
  { url: "/eligibility", changefreq: "weekly", priority: "0.8", lastmod: "2026-09-20" },
  { url: "/gallery", changefreq: "weekly", priority: "0.7", lastmod: "dynamic" },
  { url: "/updates", changefreq: "weekly", priority: "0.7", lastmod: "dynamic" },
  { url: "/partner-with-us", changefreq: "monthly", priority: "0.7", lastmod: "2026-08-15" },
  { url: "/contact", changefreq: "monthly", priority: "0.8", lastmod: "2026-09-01" },
  { url: "/connect", changefreq: "monthly", priority: "0.7", lastmod: "2026-08-01" },
  { url: "/inquiry", changefreq: "monthly", priority: "0.5", lastmod: "2026-08-01" },

  // Service sub-pages
  { url: "/services/testprep", changefreq: "weekly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/services/counselling", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/admission", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/sop", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/scholarships", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/visa", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/insurance", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/financial", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/accommodation", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/departure", changefreq: "monthly", priority: "0.6", lastmod: "2026-08-20" },
  { url: "/services/passport", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-10" },
  { url: "/services/tickets", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-10" },

  // Study-abroad country pages
  { url: "/study-abroad/canada", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/uk", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/australia", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/germany", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/usa", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/new-zealand", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/ireland", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/europe", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/singapore", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/dubai", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/malaysia", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },
  { url: "/study-abroad/switzerland", changefreq: "monthly", priority: "0.7", lastmod: "2026-09-15" },

  // Visa-specific landing pages
  { url: "/visitor-visa", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/dependent-visa", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/work-permit", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/tourist-visa-schengen", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/uk-visitor-visa", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/usa-visitor-visa", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/uk-graduate-route", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/visa-refusal-help", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/canada-pr", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/canada-express-entry", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/australia-pr", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },
  { url: "/germany-opportunity-card", changefreq: "monthly", priority: "0.6", lastmod: "2026-09-01" },

  // SEO local landing pages
  { url: "/visa-consultant-in-surat", changefreq: "monthly", priority: "0.8", lastmod: "2026-09-10" },
  { url: "/visa-consultant-varachha-surat", changefreq: "monthly", priority: "0.8", lastmod: "2026-09-10" },
  { url: "/ielts-classes-in-surat", changefreq: "monthly", priority: "0.8", lastmod: "2026-09-10" },

  // Trust & legal pages
  { url: "/visa-success-sla", changefreq: "monthly", priority: "0.5", lastmod: "2026-08-01" },
  { url: "/security-audit", changefreq: "monthly", priority: "0.4", lastmod: "2026-08-01" },
  { url: "/privacy-policy", changefreq: "monthly", priority: "0.4", lastmod: "2026-07-15" },
  { url: "/terms-of-service", changefreq: "monthly", priority: "0.4", lastmod: "2026-07-15" },
];

const STUDY_ABROAD_PATHWAY_COUNTRIES = [
  "canada",
  "uk",
  "australia",
  "usa",
  "germany",
  "ireland",
];

const STUDY_ABROAD_PATHWAY_COURSES = [
  "data-science",
  "nursing",
  "computer-science",
  "business-analytics",
  "cyber-security",
  "engineering",
  "mba",
];

function escapeXml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export const GET: APIRoute = async () => {
  // ── Fetch published blog posts from Supabase + combine with static fallback ─
  const blogMap = new Map<string, { slug: string; lastmod?: string }>();

  // Add static fallback blog posts first
  for (const p of staticBlogPosts) {
    blogMap.set(p.slug, { slug: p.slug });
  }

  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("blog_posts")
      .select("slug, created_at")
      .eq("is_published", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (!error && data) {
      for (const post of data) {
        blogMap.set(post.slug, {
          slug: post.slug,
          lastmod: post.created_at
            ? new Date(post.created_at).toISOString().split("T")[0]
            : undefined,
        });
      }
    }
  } catch (err) {
    console.error("[Sitemap] Failed to fetch blog posts from Supabase:", err);
  }

  const blogEntries = Array.from(blogMap.values());

  // ── Build XML ───────────────────────────────────────────────────────
  const today = new Date().toISOString().split("T")[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

  // Static pages
  for (const page of STATIC_PAGES) {
    xml += `  <url>\n`;
    xml += `    <loc>${SITE}${escapeXml(page.url)}</loc>\n`;
    xml += `    <lastmod>${page.lastmod === "dynamic" ? today : page.lastmod}</lastmod>\n`;
    xml += `    <changefreq>${page.changefreq}</changefreq>\n`;
    xml += `    <priority>${page.priority}</priority>\n`;
    xml += `  </url>\n`;
  }

  // Blog index page — use newest post date when available
  const latestBlogLastmod = blogEntries.find((p) => p.lastmod)?.lastmod || today;
  xml += `  <url>\n`;
  xml += `    <loc>${SITE}/blog</loc>\n`;
  xml += `    <lastmod>${latestBlogLastmod}</lastmod>\n`;
  xml += `    <changefreq>daily</changefreq>\n`;
  xml += `    <priority>0.9</priority>\n`;
  xml += `  </url>\n`;

  // Individual blog posts
  for (const post of blogEntries) {
    xml += `  <url>\n`;
    xml += `    <loc>${SITE}/blog/${escapeXml(post.slug)}</loc>\n`;
    if (post.lastmod) {
      xml += `    <lastmod>${post.lastmod}</lastmod>\n`;
    }
    xml += `    <changefreq>weekly</changefreq>\n`;
    xml += `    <priority>0.7</priority>\n`;
    xml += `  </url>\n`;
  }

  // Document guides
  for (const doc of documents) {
    xml += `  <url>\n`;
    xml += `    <loc>${SITE}/document/${escapeXml(doc.slug)}</loc>\n`;
    const docLastmod = doc.updatedAt
      ? (() => { const m = doc.updatedAt.match(/(\w+)\s+(\d{4})/); return m ? `${m[2]}-${String(['January','February','March','April','May','June','July','August','September','October','November','December'].indexOf(m[1]) + 1).padStart(2, '0')}-01` : today; })()
      : today;
    xml += `    <lastmod>${docLastmod}</lastmod>\n`;
    xml += `    <changefreq>monthly</changefreq>\n`;
    xml += `    <priority>0.7</priority>\n`;
    xml += `  </url>\n`;
  }

  // Study-abroad country-course pathway pages (42 programmatic SEO landing pages)
  for (const country of STUDY_ABROAD_PATHWAY_COUNTRIES) {
    for (const course of STUDY_ABROAD_PATHWAY_COURSES) {
      xml += `  <url>\n`;
      xml += `    <loc>${SITE}/study-abroad/${escapeXml(country)}/${escapeXml(course)}</loc>\n`;
      xml += `    <lastmod>${today}</lastmod>\n`;
      xml += `    <changefreq>monthly</changefreq>\n`;
      xml += `    <priority>0.7</priority>\n`;
      xml += `  </url>\n`;
    }
  }

  xml += `</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
};
