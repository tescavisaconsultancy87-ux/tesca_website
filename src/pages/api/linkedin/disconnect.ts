import type { APIRoute } from "astro";
import { checkAdminAuth } from "../../../utils/adminAuth";
import { validateAdminCsrf } from "../../../utils/csrf";
import { jsonResponse } from "../../../utils/security";
import { disconnectLinkedInAccount } from "../../../utils/linkedin";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  const isAuthenticated = await checkAdminAuth(cookies);
  if (!isAuthenticated) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const csrfError = await validateAdminCsrf(request, cookies);
  if (csrfError) return csrfError;

  try {
    await disconnectLinkedInAccount();
    return jsonResponse({ success: true, message: "LinkedIn account disconnected." });
  } catch (err: any) {
    console.error("[LinkedIn Disconnect] Error:", err?.message || err);
    return jsonResponse({ success: false, error: "Failed to disconnect LinkedIn." }, 500);
  }
};
