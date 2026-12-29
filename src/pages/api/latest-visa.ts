import type { APIRoute } from "astro";
import { getSupabaseAdmin } from "../../utils/supabase";
import { genericApiError } from "../../utils/security";

export const prerender = false;

function isSafePhotoUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
}

export const GET: APIRoute = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("success_stories")
      .select("id, name, photo, type, country")
      .ilike("type", "%visa%")
      .is("deleted_at", null)
      .not("photo", "is", null)
      .order("id", { ascending: false })
      .limit(6);

    if (error) {
      throw error;
    }

    const items = (data || [])
      .filter((row) => row && isSafePhotoUrl(row.photo))
      .map((row) => ({
        id: row.id,
        name: String(row.name || "").trim().slice(0, 80),
        photo: row.photo.trim(),
        type: String(row.type || "Visa Success").trim().slice(0, 60),
        country: row.country ? String(row.country).trim().slice(0, 60) : null,
      }));

    return new Response(JSON.stringify(items), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err: any) {
    console.error("Failed to fetch latest visa stories:", err);
    return genericApiError();
  }
};
