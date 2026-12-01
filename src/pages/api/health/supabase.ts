import type { APIRoute } from "astro";
import { getSupabaseAdmin } from "../../../utils/supabase";
import { jsonResponse } from "../../../utils/security";

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("blog_posts")
      .select("id")
      .limit(1);

    if (error) {
      return jsonResponse(
        {
          ok: false,
          database: "supabase",
          error: "Database check failed",
          timestamp: new Date().toISOString(),
        },
        503
      );
    }

    return jsonResponse({
      ok: true,
      database: "supabase",
      timestamp: new Date().toISOString(),
    });
  } catch {
    return jsonResponse(
      {
        ok: false,
        database: "supabase",
        error: "Database check exception",
        timestamp: new Date().toISOString(),
      },
      503
    );
  }
};
