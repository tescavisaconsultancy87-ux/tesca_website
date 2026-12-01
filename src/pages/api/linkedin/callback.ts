import type { APIRoute } from "astro";
import { checkAdminAuth } from "../../../utils/adminAuth";
import { completeLinkedInOAuth, verifyOAuthState } from "../../../utils/linkedin";

export const prerender = false;

const OAUTH_STATE_COOKIE = "linkedin_oauth_state";

function mutableRedirect(location: string): Response {
  return new Response(null, { status: 302, headers: { Location: location } });
}

export const GET: APIRoute = async ({ cookies, url }) => {
  const isAuthenticated = await checkAdminAuth(cookies);
  if (!isAuthenticated) {
    return mutableRedirect(`${url.origin}/admin`);
  }

  const oauthError = url.searchParams.get("error");
  const oauthErrorDesc = url.searchParams.get("error_description");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const signedCookie = cookies.get(OAUTH_STATE_COOKIE)?.value;

  // Always clear one-time state cookie immediately
  cookies.delete(OAUTH_STATE_COOKIE, { path: "/" });

  if (oauthError) {
    const msg = oauthErrorDesc || oauthError || "LinkedIn authorization was cancelled.";
    return mutableRedirect(
      `${url.origin}/admin/linkedin?li_error=${encodeURIComponent(msg.slice(0, 180))}`
    );
  }

  const stateValid = await verifyOAuthState(signedCookie, state);
  if (!stateValid || !code) {
    return mutableRedirect(
      `${url.origin}/admin/linkedin?li_error=${encodeURIComponent(
        "Invalid or expired OAuth state. Please try connecting LinkedIn again."
      )}`
    );
  }

  try {
    const result = await completeLinkedInOAuth(code);
    return mutableRedirect(
      `${url.origin}/admin/linkedin?li_connected=1&li_name=${encodeURIComponent(result.memberName)}`
    );
  } catch (err: any) {
    console.error("[LinkedIn Callback] Error:", err?.message || err);
    return mutableRedirect(
      `${url.origin}/admin/linkedin?li_error=${encodeURIComponent(
        err?.message || "Failed to verify LinkedIn account."
      )}`
    );
  }
};
