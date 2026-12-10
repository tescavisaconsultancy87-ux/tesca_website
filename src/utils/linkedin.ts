import { getEnv } from "./env";
import { getSupabaseAdmin } from "./supabase";
import {
  DEFAULT_REDIRECT_URI,
  DEFAULT_SITE_URL,
  LINKEDIN_SCOPES,
  encryptSecret,
  exchangeAuthCode,
  fetchLinkedInMemberInfo,
  shareBlogPostWithSupabase,
  signOAuthState,
  verifySignedOAuthState,
} from "./linkedinCore.mjs";

export function getLinkedInConfig() {
  const clientId = getEnv("LINKEDIN_CLIENT_ID") || "";
  const clientSecret = getEnv("LINKEDIN_CLIENT_SECRET") || "";
  const redirectUri = getEnv("LINKEDIN_REDIRECT_URI") || DEFAULT_REDIRECT_URI;
  const encryptionKey = getEnv("LINKEDIN_TOKEN_ENCRYPTION_KEY") || "";
  const siteUrl = getEnv("PUBLIC_SITE_URL") || DEFAULT_SITE_URL;

  return {
    clientId,
    clientSecret,
    redirectUri,
    encryptionKey,
    siteUrl,
    isConfigured: Boolean(clientId && clientSecret && encryptionKey),
  };
}

export function buildAuthorizationUrl(signedStateOnlyToken: string, redirectUriOverride?: string): string {
  const cfg = getLinkedInConfig();
  if (!cfg.clientId) {
    throw new Error("LINKEDIN_CLIENT_ID is not configured.");
  }
  const params = new URLSearchParams({
    response_type: "code",
    client_id: cfg.clientId,
    redirect_uri: redirectUriOverride || cfg.redirectUri,
    state: signedStateOnlyToken,
    scope: LINKEDIN_SCOPES.join(" "),
  });
  return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
}

export async function createSignedOAuthState(rawState: string): Promise<string> {
  const cfg = getLinkedInConfig();
  const hmacSecret = cfg.encryptionKey || cfg.clientSecret;
  if (!hmacSecret) {
    throw new Error("Missing LINKEDIN_TOKEN_ENCRYPTION_KEY or LINKEDIN_CLIENT_SECRET.");
  }
  return signOAuthState(rawState, hmacSecret);
}

export async function verifyOAuthState(signedCookie: string | undefined, queryState: string | null): Promise<boolean> {
  if (!signedCookie || !queryState) return false;
  const cfg = getLinkedInConfig();
  const hmacSecret = cfg.encryptionKey || cfg.clientSecret;
  if (!hmacSecret) return false;
  return verifySignedOAuthState(signedCookie, queryState, hmacSecret);
}

export async function completeLinkedInOAuth(code: string, redirectUriOverride?: string) {
  const cfg = getLinkedInConfig();
  if (!cfg.isConfigured) {
    throw new Error("Missing LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, or LINKEDIN_TOKEN_ENCRYPTION_KEY.");
  }

  const tokenData = await exchangeAuthCode({
    code,
    redirectUri: redirectUriOverride || cfg.redirectUri,
    clientId: cfg.clientId,
    clientSecret: cfg.clientSecret,
  });

  const member = await fetchLinkedInMemberInfo(tokenData.access_token);
  const encryptedAccess = await encryptSecret(tokenData.access_token, cfg.encryptionKey);
  const encryptedRefresh = tokenData.refresh_token
    ? await encryptSecret(tokenData.refresh_token, cfg.encryptionKey)
    : null;

  const expiresInSec = Number(tokenData.expires_in) || 5184000; // 60 days default
  const expiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();
  const refreshExpiresAt = tokenData.refresh_token_expires_in
    ? new Date(Date.now() + Number(tokenData.refresh_token_expires_in) * 1000).toISOString()
    : null;

  const nowIso = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.from("linkedin_connections").upsert(
    {
      id: "primary",
      member_urn: member.memberUrn,
      member_id: member.memberId,
      member_name: member.memberName,
      member_picture: member.memberPicture,
      encrypted_access_token: encryptedAccess,
      encrypted_refresh_token: encryptedRefresh,
      scopes: tokenData.scope || LINKEDIN_SCOPES.join(" "),
      expires_at: expiresAt,
      refresh_expires_at: refreshExpiresAt,
      status: "connected",
      last_error: null,
      connected_at: nowIso,
      updated_at: nowIso,
    },
    { onConflict: "id" }
  );

  if (error) {
    throw new Error(`Failed to store LinkedIn connection: ${error.message}`);
  }

  return {
    memberName: member.memberName,
    memberUrn: member.memberUrn,
    expiresAt,
    hasRefreshToken: Boolean(encryptedRefresh),
  };
}

export async function getLinkedInStatusSummary() {
  const cfg = getLinkedInConfig();
  const supabase = getSupabaseAdmin();

  const { data: conn } = await supabase
    .from("linkedin_connections")
    .select("id, member_urn, member_name, member_picture, scopes, expires_at, refresh_expires_at, status, last_error, last_published_at, connected_at, updated_at, encrypted_refresh_token")
    .eq("id", "primary")
    .maybeSingle();

  const { data: shares } = await supabase
    .from("blog_social_shares")
    .select("id, blog_id, platform, status, external_post_id, post_url, published_at, error_message, attempts, updated_at, blog_posts(title, slug, date)")
    .eq("platform", "linkedin")
    .order("updated_at", { ascending: false })
    .limit(12);

  let effectiveStatus = conn?.status || "disconnected";
  if (conn?.status === "connected" && conn.expires_at) {
    const expMs = new Date(conn.expires_at).getTime();
    if (Date.now() >= expMs - 5 * 60 * 1000 && !conn.encrypted_refresh_token) {
      effectiveStatus = "reauth_required";
    }
  }

  return {
    configured: cfg.isConfigured,
    missingEnv: [
      !cfg.clientId ? "LINKEDIN_CLIENT_ID" : null,
      !cfg.clientSecret ? "LINKEDIN_CLIENT_SECRET" : null,
      !cfg.encryptionKey ? "LINKEDIN_TOKEN_ENCRYPTION_KEY" : null,
    ].filter(Boolean) as string[],
    redirectUri: cfg.redirectUri,
    connection: conn
      ? {
          status: effectiveStatus,
          memberName: conn.member_name,
          memberUrn: conn.member_urn,
          memberPicture: conn.member_picture,
          scopes: conn.scopes,
          expiresAt: conn.expires_at,
          hasRefreshToken: Boolean(conn.encrypted_refresh_token),
          lastPublishedAt: conn.last_published_at,
          lastError: conn.last_error,
          connectedAt: conn.connected_at,
        }
      : { status: "disconnected" },
    recentShares: shares || [],
  };
}

export async function disconnectLinkedInAccount() {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("linkedin_connections")
    .upsert(
      {
        id: "primary",
        encrypted_access_token: null,
        encrypted_refresh_token: null,
        status: "disconnected",
        last_error: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    throw new Error(`Failed to disconnect LinkedIn: ${error.message}`);
  }
}

export async function publishBlogIdToLinkedIn(blogId: number) {
  const cfg = getLinkedInConfig();
  if (!cfg.encryptionKey) {
    return { ok: false, error: "LINKEDIN_TOKEN_ENCRYPTION_KEY is not configured." };
  }

  const supabase = getSupabaseAdmin();
  const { data: post, error } = await supabase
    .from("blog_posts")
    .select("id, slug, title, description, tag, date, content, faq, is_published")
    .eq("id", blogId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !post) {
    return { ok: false, error: "Blog post not found." };
  }
  if (!post.is_published) {
    return { ok: false, error: "Only published blog posts can be shared to LinkedIn." };
  }

  return shareBlogPostWithSupabase({
    supabase,
    post,
    clientId: cfg.clientId,
    clientSecret: cfg.clientSecret,
    encryptionKey: cfg.encryptionKey,
    siteUrl: cfg.siteUrl,
    allowRetry: true,
    groqApiKey: getEnv("GROQ_API_KEY") || "",
  });
}
