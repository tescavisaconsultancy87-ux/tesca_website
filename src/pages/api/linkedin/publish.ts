import type { APIRoute } from "astro";
import { checkAdminAuth } from "../../../utils/adminAuth";
import { validateAdminCsrf } from "../../../utils/csrf";
import {
  checkRateLimit,
  getClientIP,
  jsonResponse,
  rateLimitResponse,
  rejectOversizedJson,
} from "../../../utils/security";
import { publishBlogIdToLinkedIn } from "../../../utils/linkedin";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  const isAuthenticated = await checkAdminAuth(cookies);
  if (!isAuthenticated) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const csrfError = await validateAdminCsrf(request, cookies);
  if (csrfError) return csrfError;

  const oversized = rejectOversizedJson(request);
  if (oversized) return oversized;

  const clientIP = getClientIP(request);
  if (await checkRateLimit(`linkedin-publish:${clientIP}`, 10, 10 * 60 * 1000)) {
    return rateLimitResponse();
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ success: false, error: "Invalid JSON payload." }, 400);
  }

  const blogId = Number(body?.blogId);
  if (!Number.isInteger(blogId) || blogId <= 0) {
    return jsonResponse({ success: false, error: "Valid blogId is required." }, 400);
  }

  try {
    const result = await publishBlogIdToLinkedIn(blogId);
    if (!result.ok) {
      const status = result.reauthRequired ? 401 : result.notConnected ? 400 : 502;
      return jsonResponse({ success: false, ...result }, status);
    }
    return jsonResponse({ success: true, ...result });
  } catch (err: any) {
    console.error("[LinkedIn Publish] Error:", err?.message || err);
    return jsonResponse({ success: false, error: "Failed to publish blog to LinkedIn." }, 500);
  }
};
