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
      .limit(1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    const payload =
      data && isSafePhotoUrl(data.photo)
        ? {
            id: data.id,
            name: String(data.name || "").trim().slice(0, 80),
            photo: data.photo.trim(),
            type: String(data.type || "Visa Success").trim().slice(0, 60),
            country: data.country ? String(data.country).trim().slice(0, 60) : null,
          }
        : null;

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err: any) {
    console.error("Failed to fetch latest visa story:", err);
    return genericApiError();
  }
};
