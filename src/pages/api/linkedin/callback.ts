import type { APIRoute } from "astro";
import { completeLinkedInOAuth, verifyOAuthState } from "../../../utils/linkedin";

export const prerender = false;

const OAUTH_STATE_COOKIE = "linkedin_oauth_state";

function mutableRedirect(location: string): Response {
  return new Response(null, { status: 302, headers: { Location: location } });
}

export const GET: APIRoute = async ({ cookies, url }) => {
  const isTescaDomain = url.hostname === "tescavisa.com" || url.hostname.endsWith(".tescavisa.com");
  const adminBaseOrigin = isTescaDomain ? "https://admin.tescavisa.com" : url.origin;

  const oauthError = url.searchParams.get("error");
  const oauthErrorDesc = url.searchParams.get("error_description");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const signedCookie = cookies.get(OAUTH_STATE_COOKIE)?.value;

  // Always clear one-time state cookie immediately
  cookies.delete(OAUTH_STATE_COOKIE, { path: "/" });
  if (isTescaDomain) {
    cookies.delete(OAUTH_STATE_COOKIE, { path: "/", domain: ".tescavisa.com" });
  }

  if (oauthError) {
    const msg = oauthErrorDesc || oauthError || "LinkedIn authorization was cancelled.";
    return mutableRedirect(
      `${adminBaseOrigin}/admin/linkedin?li_error=${encodeURIComponent(msg.slice(0, 180))}`
    );
  }

  // Signed HttpOnly OAuth state cookie is only minted by an authenticated admin in /api/linkedin/connect
  const stateValid = await verifyOAuthState(signedCookie, state);
  if (!stateValid || !code) {
    return mutableRedirect(
      `${adminBaseOrigin}/admin/linkedin?li_error=${encodeURIComponent(
        "Invalid or expired OAuth state. Please try connecting LinkedIn again."
      )}`
    );
  }

  try {
    const result = await completeLinkedInOAuth(code);
    return mutableRedirect(
      `${adminBaseOrigin}/admin/linkedin?li_connected=1&li_name=${encodeURIComponent(result.memberName)}`
    );
  } catch (err: any) {
    console.error("[LinkedIn Callback] Error:", err?.message || err);
    return mutableRedirect(
      `${adminBaseOrigin}/admin/linkedin?li_error=${encodeURIComponent(
        err?.message || "Failed to verify LinkedIn account."
      )}`
    );
  }
};
