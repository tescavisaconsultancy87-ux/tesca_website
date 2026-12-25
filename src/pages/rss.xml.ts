import type { APIRoute } from "astro";
import { getSupabase } from "../utils/supabase";
import { blogPosts as staticBlogPosts } from "../data/blog";

export const prerender = false;

const SITE = "https://tescavisa.com";

function escapeXml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc822(dateInput?: string | null): string {
  if (!dateInput) return new Date().toUTCString();
  const parsed = new Date(dateInput);
  return isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString();
}

export const GET: APIRoute = async () => {
  const posts: { slug: string; title: string; desc: string; tag: string; date: string }[] = [];
  const seen = new Set<string>();

  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("blog_posts")
      .select("slug, title, description, tag, date, created_at")
      .eq("is_published", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && data) {
      for (const row of data) {
        if (!row.slug || seen.has(row.slug)) continue;
        seen.add(row.slug);
        posts.push({
          slug: row.slug,
          title: row.title || row.slug,
          desc: row.description || "",
          tag: row.tag || "Study Abroad",
          date: row.created_at || row.date || new Date().toISOString(),
        });
      }
    }
  } catch (err) {
    console.error("[RSS] Failed to fetch blog posts:", err);
  }

  for (const p of staticBlogPosts) {
    if (seen.has(p.slug)) continue;
    seen.add(p.slug);
    posts.push({
      slug: p.slug,
      title: p.title,
      desc: p.desc,
      tag: p.tag,
      date: p.date,
    });
  }

  const lastBuildDate = posts.length > 0 ? toRfc822(posts[0].date) : new Date().toUTCString();

  const itemsXml = posts
    .slice(0, 50)
    .map(
      (post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${SITE}/blog/${escapeXml(post.slug)}</link>
      <guid isPermaLink="true">${SITE}/blog/${escapeXml(post.slug)}</guid>
      <description>${escapeXml(post.desc)}</description>
      <category>${escapeXml(post.tag)}</category>
      <pubDate>${toRfc822(post.date)}</pubDate>
    </item>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TESCA Visa Consultancy Blog — Study Abroad &amp; Visa Guides</title>
    <link>${SITE}/blog</link>
    <description>Latest study abroad updates, student visa guides, PR pathways, and IELTS/PTE insights from TESCA Visa Consultancy (Surat, Gujarat).</description>
    <language>en-in</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
};
