import type { APIRoute } from "astro";
import { checkAdminAuth } from "../../../utils/adminAuth";
import { jsonResponse } from "../../../utils/security";
import {
  buildAuthorizationUrl,
  createSignedOAuthState,
  getLinkedInConfig,
} from "../../../utils/linkedin";

export const prerender = false;

const OAUTH_STATE_COOKIE = "linkedin_oauth_state";

function mutableRedirect(location: string): Response {
  return new Response(null, { status: 302, headers: { Location: location } });
}

export const GET: APIRoute = async ({ cookies, url }) => {
  const isAuthenticated = await checkAdminAuth(cookies);
  if (!isAuthenticated) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const cfg = getLinkedInConfig();
  if (!cfg.isConfigured) {
    return mutableRedirect(
      `${url.origin}/admin/linkedin?li_error=${encodeURIComponent(
        "LinkedIn environment variables are missing on the server."
      )}`
    );
  }

  try {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const rawState = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const signedCookieValue = await createSignedOAuthState(rawState);

    const isSecure = url.protocol === "https:" || import.meta.env.PROD;
    const isTescaDomain = url.hostname === "tescavisa.com" || url.hostname.endsWith(".tescavisa.com");
    const cookieOpts: Record<string, any> = {
      path: "/",
      httpOnly: true,
      secure: isSecure,
      sameSite: "lax",
      maxAge: 600,
    };
    if (isTescaDomain) {
      cookieOpts.domain = ".tescavisa.com";
    }
    cookies.set(OAUTH_STATE_COOKIE, signedCookieValue, cookieOpts);

    const authUrl = buildAuthorizationUrl(rawState);
    return mutableRedirect(authUrl);
  } catch (err: any) {
    console.error("[LinkedIn Connect] Error:", err?.message || err);
    return mutableRedirect(
      `${url.origin}/admin/linkedin?li_error=${encodeURIComponent(
        "Unable to initiate LinkedIn authorization."
      )}`
    );
  }
};
