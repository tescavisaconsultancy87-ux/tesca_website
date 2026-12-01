import type { APIRoute } from "astro";
import { checkAdminAuth } from "../../../utils/adminAuth";
import { jsonResponse } from "../../../utils/security";
import { getLinkedInStatusSummary } from "../../../utils/linkedin";

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  const isAuthenticated = await checkAdminAuth(cookies);
  if (!isAuthenticated) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  try {
    const summary = await getLinkedInStatusSummary();
    return jsonResponse({ success: true, ...summary });
  } catch (err: any) {
    console.error("[LinkedIn Status] Error:", err?.message || err);
    return jsonResponse({ success: false, error: "Unable to load LinkedIn status." }, 500);
  }
};
