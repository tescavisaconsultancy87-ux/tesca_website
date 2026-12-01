/**
 * Shared LinkedIn OAuth 2.0 + REST Posts API Core (ESM, zero Node-only deps).
 * Works in both Cloudflare Workers (Astro SSR) and Node.js 22 (GitHub Actions midnight cron).
 *
 * Verified Microsoft Learn endpoints & headers:
 *   - Authorize:  GET  https://www.linkedin.com/oauth/v2/authorization
 *   - Token:      POST https://www.linkedin.com/oauth/v2/accessToken
 *   - UserInfo:   GET  https://api.linkedin.com/v2/userinfo
 *   - Images:     POST https://api.linkedin.com/rest/images?action=initializeUpload
 *   - Posts:      POST https://api.linkedin.com/rest/posts
 *   - Headers:    X-Restli-Protocol-Version: 2.0.0, LinkedIn-Version: 202611
 */

export const LINKEDIN_API_VERSION = "202611";
export const LINKEDIN_SCOPES = ["openid", "profile", "w_member_social"];
export const DEFAULT_SITE_URL = "https://tescavisa.com";
export const DEFAULT_REDIRECT_URI = "https://tescavisa.com/api/linkedin/callback";

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importAesKey(secret) {
  if (!secret || typeof secret !== "string" || secret.trim().length < 16) {
    throw new Error("LINKEDIN_TOKEN_ENCRYPTION_KEY is missing or too short (min 16 chars).");
  }
  const trimmed = secret.trim();
  let rawKey;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    rawKey = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      rawKey[i] = parseInt(trimmed.slice(i * 2, i * 2 + 2), 16);
    }
  } else {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", TEXT_ENCODER.encode(trimmed));
    rawKey = new Uint8Array(digest);
  }
  return globalThis.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptSecret(plaintext, encryptionKey) {
  if (!plaintext) return null;
  const key = await importAesKey(encryptionKey);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    TEXT_ENCODER.encode(plaintext)
  );
  return `v1.${toBase64(iv)}.${toBase64(new Uint8Array(encrypted))}`;
}

export async function decryptSecret(ciphertext, encryptionKey) {
  if (!ciphertext) return null;
  const parts = String(ciphertext).split(".");
  if (parts.length !== 3 || parts[0] !== "v1") {
    throw new Error("Unsupported encrypted token format.");
  }
  const key = await importAesKey(encryptionKey);
  const iv = fromBase64(parts[1]);
  const data = fromBase64(parts[2]);
  const decrypted = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return TEXT_DECODER.decode(decrypted);
}

export async function signOAuthState(stateValue, secret) {
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    TEXT_ENCODER.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, TEXT_ENCODER.encode(stateValue));
  const hex = Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${stateValue}.${hex}`;
}

export async function verifySignedOAuthState(signedCookieValue, expectedState, secret) {
  if (!signedCookieValue || !expectedState || !secret) return false;
  const parts = String(signedCookieValue).split(".");
  if (parts.length !== 2) return false;
  const [cookieState, sig] = parts;
  if (cookieState !== expectedState) return false;

  const expectedSigned = await signOAuthState(cookieState, secret);
  const expectedSig = expectedSigned.split(".")[1] || "";
  if (sig.length !== expectedSig.length) return false;

  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
  }
  return diff === 0;
}

export function buildHashtagsForBlog(post) {
  const combined = `${post.tag || ""} ${post.title || ""} ${post.description || ""}`.toLowerCase();
  const tags = [];

  if (/\bgerman|germany|chancenkarte|sperrkonto|aps\b/.test(combined)) {
    tags.push("#StudyInGermany", "#GermanyVisa");
  }
  if (/\bcanada|canadian|ircc|pgwp|express entry|dli\b/.test(combined)) {
    tags.push("#StudyInCanada", "#CanadaStudentVisa");
  }
  if (/\buk\b|united kingdom|ukvi|graduate route|cas\b/.test(combined)) {
    tags.push("#StudyInUK", "#UKStudentVisa");
  }
  if (/\baustralia|subclass 500|cricos\b/.test(combined)) {
    tags.push("#StudyInAustralia", "#AustraliaVisa");
  }
  if (/\busa|united states|f-1|f1|opt|sevis\b/.test(combined)) {
    tags.push("#StudyInUSA", "#F1Visa");
  }
  if (/\bireland|europe|schengen|france|italy|finland\b/.test(combined)) {
    tags.push("#StudyInEurope");
  }
  if (/\bielts|pte|toefl\b/.test(combined)) {
    tags.push("#IELTSPrep");
  }
  if (/\bscholarship\b/.test(combined)) {
    tags.push("#Scholarships");
  }

  tags.push("#StudyAbroad", "#StudentVisa", "#TESCAVisa");
  return Array.from(new Set(tags)).slice(0, 5);
}

export function buildLinkedInCommentary(post, siteUrl = DEFAULT_SITE_URL) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const articleUrl = `${baseUrl}/blog/${post.slug}`;
  const title = String(post.title || "").trim();
  const desc = String(post.description || "").trim();
  const hashtags = buildHashtagsForBlog(post).join(" ");

  const trimmedDesc = desc.length > 360 ? `${desc.slice(0, 357).trimEnd()}...` : desc;
  return `${title}\n\n${trimmedDesc}\n\nRead the full article:\n${articleUrl}\n\n${hashtags}`;
}

export function selectThumbnailImageUrl(post, siteUrl = DEFAULT_SITE_URL) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const rawThumb = post.thumbnail_url ? String(post.thumbnail_url).trim() : "";
  if (rawThumb && /^https?:\/\//i.test(rawThumb)) {
    return rawThumb;
  }
  const combined = `${post.tag || ""} ${post.title || ""}`.toLowerCase();
  if (/\bvisa|update|bulletin|embassy|ircc|ukvi\b/.test(combined)) {
    return `${baseUrl}/images/visa_updates_banner.png`;
  }
  if (/\bgraduat|university|admission|scholarship\b/.test(combined)) {
    return `${baseUrl}/images/graduating_students.png`;
  }
  return `${baseUrl}/images/caps_in_air.png`;
}

export async function exchangeAuthCode({ code, redirectUri, clientId, clientSecret }) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !payload.access_token) {
    const errMsg = payload.error_description || payload.error || `HTTP ${res.status}`;
    throw new Error(`LinkedIn token exchange failed: ${errMsg}`);
  }

  return payload;
}

export async function refreshLinkedInToken({ refreshToken, clientId, clientSecret }) {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !payload.access_token) {
    const errMsg = payload.error_description || payload.error || `HTTP ${res.status}`;
    return { ok: false, error: errMsg };
  }
  return { ok: true, tokenData: payload };
}

export async function fetchLinkedInMemberInfo(accessToken) {
  const res = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.sub) {
    const errMsg = data.message || data.error_description || `HTTP ${res.status}`;
    throw new Error(`LinkedIn userinfo failed: ${errMsg}`);
  }
  return {
    memberId: String(data.sub),
    memberUrn: `urn:li:person:${data.sub}`,
    memberName: data.name || [data.given_name, data.family_name].filter(Boolean).join(" ") || "LinkedIn Member",
    memberPicture: data.picture || null,
  };
}

async function uploadThumbnailAsset({ accessToken, memberUrn, imageUrl }) {
  try {
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) return null;
    const contentType = imgRes.headers.get("content-type") || "image/png";
    if (!/^image\/(png|jpeg|jpg|gif)$/i.test(contentType)) {
      return null;
    }
    const imgBytes = await imgRes.arrayBuffer();
    if (!imgBytes || imgBytes.byteLength === 0 || imgBytes.byteLength > 5 * 1024 * 1024) {
      return null;
    }

    const initRes = await fetch("https://api.linkedin.com/rest/images?action=initializeUpload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
        "LinkedIn-Version": LINKEDIN_API_VERSION,
      },
      body: JSON.stringify({
        initializeUploadRequest: { owner: memberUrn },
      }),
    });

    if (!initRes.ok) return null;
    const initJson = await initRes.json().catch(() => ({}));
    const uploadUrl = initJson?.value?.uploadUrl;
    const imageUrn = initJson?.value?.image;
    if (!uploadUrl || !imageUrn) return null;

    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": contentType,
      },
      body: imgBytes,
    });

    return putRes.ok ? imageUrn : null;
  } catch {
    return null;
  }
}

export async function createLinkedInArticlePost({
  accessToken,
  memberUrn,
  post,
  siteUrl = DEFAULT_SITE_URL,
}) {
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const canonicalUrl = `${baseUrl}/blog/${post.slug}`;
  const commentary = buildLinkedInCommentary(post, baseUrl);
  const thumbUrl = selectThumbnailImageUrl(post, baseUrl);
  const thumbnailUrn = await uploadThumbnailAsset({
    accessToken,
    memberUrn,
    imageUrl: thumbUrl,
  });

  const articlePayload = {
    source: canonicalUrl,
    title: String(post.title || "").slice(0, 200),
    description: String(post.description || "").slice(0, 350),
  };
  if (thumbnailUrn) {
    articlePayload.thumbnail = thumbnailUrn;
  }

  const body = {
    author: memberUrn,
    commentary,
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content: {
      article: articlePayload,
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };

  const res = await fetch("https://api.linkedin.com/rest/posts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
      "LinkedIn-Version": LINKEDIN_API_VERSION,
    },
    body: JSON.stringify(body),
  });

  if (res.status === 401) {
    return { ok: false, statusCode: 401, reauthRequired: true, error: "LinkedIn access token expired or revoked." };
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return {
      ok: false,
      statusCode: res.status,
      reauthRequired: res.status === 403 && /expired|revoked|unauthorized/i.test(errText),
      error: `LinkedIn API error (${res.status}): ${errText.slice(0, 300)}`,
    };
  }

  const postUrn = res.headers.get("x-restli-id") || res.headers.get("x-linkedin-id") || "";
  return {
    ok: true,
    statusCode: res.status,
    postId: postUrn,
    canonicalUrl,
  };
}

/**
 * Shared orchestration used by both Astro API routes (/api/linkedin/publish)
 * and midnight cron (scripts/auto-publish-blog.mjs).
 */
export async function shareBlogPostWithSupabase({
  supabase,
  post,
  clientId,
  clientSecret,
  encryptionKey,
  siteUrl = DEFAULT_SITE_URL,
  allowRetry = true,
}) {
  if (!post?.id || !post?.slug) {
    return { ok: false, error: "Invalid blog post payload." };
  }

  // 1. Duplicate-post check
  const { data: existingShare } = await supabase
    .from("blog_social_shares")
    .select("*")
    .eq("blog_id", post.id)
    .eq("platform", "linkedin")
    .maybeSingle();

  if (existingShare?.status === "published") {
    return {
      ok: true,
      skipped: true,
      reason: "already_published",
      externalPostId: existingShare.external_post_id,
    };
  }

  if (existingShare && !allowRetry && existingShare.status === "failed") {
    return { ok: false, skipped: true, reason: "retry_disabled", error: existingShare.error_message };
  }

  // 2. Load connection record
  const { data: conn, error: connErr } = await supabase
    .from("linkedin_connections")
    .select("*")
    .eq("id", "primary")
    .maybeSingle();

  if (connErr || !conn || conn.status === "disconnected" || !conn.encrypted_access_token || !conn.member_urn) {
    return { ok: false, notConnected: true, error: "LinkedIn account is not connected." };
  }

  if (conn.status === "reauth_required") {
    return {
      ok: false,
      reauthRequired: true,
      error: conn.last_error || "LinkedIn authorization expired. Reconnect in Admin.",
    };
  }

  const recordShareResult = async (fields) => {
    const nowIso = new Date().toISOString();
    const attempts = (existingShare?.attempts || 0) + 1;
    await supabase.from("blog_social_shares").upsert(
      {
        blog_id: post.id,
        platform: "linkedin",
        attempts,
        updated_at: nowIso,
        ...fields,
      },
      { onConflict: "blog_id,platform" }
    );
  };

  let accessToken = await decryptSecret(conn.encrypted_access_token, encryptionKey);
  const nowMs = Date.now();
  const expiresMs = conn.expires_at ? new Date(conn.expires_at).getTime() : 0;
  const isExpired = expiresMs > 0 && nowMs >= expiresMs - 5 * 60 * 1000;

  // 3. Token expiry & eligible refresh-token handling
  if (isExpired) {
    if (conn.encrypted_refresh_token && clientId && clientSecret) {
      const refreshToken = await decryptSecret(conn.encrypted_refresh_token, encryptionKey);
      const refreshRes = await refreshLinkedInToken({ refreshToken, clientId, clientSecret });
      if (refreshRes.ok) {
        const td = refreshRes.tokenData;
        accessToken = td.access_token;
        const newExpiresAt = new Date(Date.now() + (Number(td.expires_in) || 5184000) * 1000).toISOString();
        const encAccess = await encryptSecret(accessToken, encryptionKey);
        await supabase
          .from("linkedin_connections")
          .update({
            encrypted_access_token: encAccess,
            expires_at: newExpiresAt,
            status: "connected",
            last_error: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", "primary");
      } else {
        const msg = "LinkedIn access token expired and refresh failed. Please reconnect LinkedIn.";
        await supabase
          .from("linkedin_connections")
          .update({ status: "reauth_required", last_error: msg, updated_at: new Date().toISOString() })
          .eq("id", "primary");
        await recordShareResult({ status: "reauth_required", error_message: msg });
        return { ok: false, reauthRequired: true, error: msg };
      }
    } else {
      const msg = "LinkedIn 60-day access token expired (refresh token unavailable). Please reconnect in Admin.";
      await supabase
        .from("linkedin_connections")
        .update({ status: "reauth_required", last_error: msg, updated_at: new Date().toISOString() })
        .eq("id", "primary");
      await recordShareResult({ status: "reauth_required", error_message: msg });
      return { ok: false, reauthRequired: true, error: msg };
    }
  }

  // 4. Mark pending to guard against concurrent runs
  await recordShareResult({ status: "pending", error_message: null });

  const publishRes = await createLinkedInArticlePost({
    accessToken,
    memberUrn: conn.member_urn,
    post,
    siteUrl,
  });

  const nowIso = new Date().toISOString();
  if (publishRes.ok) {
    await recordShareResult({
      status: "published",
      external_post_id: publishRes.postId || null,
      post_url: publishRes.canonicalUrl,
      published_at: nowIso,
      error_message: null,
    });
    await supabase
      .from("linkedin_connections")
      .update({
        last_published_at: nowIso,
        last_error: null,
        updated_at: nowIso,
      })
      .eq("id", "primary");

    return {
      ok: true,
      externalPostId: publishRes.postId,
      postUrl: publishRes.canonicalUrl,
    };
  }

  if (publishRes.reauthRequired) {
    await supabase
      .from("linkedin_connections")
      .update({
        status: "reauth_required",
        last_error: publishRes.error,
        updated_at: nowIso,
      })
      .eq("id", "primary");
    await recordShareResult({
      status: "reauth_required",
      error_message: publishRes.error,
    });
    return { ok: false, reauthRequired: true, error: publishRes.error };
  }

  await supabase
    .from("linkedin_connections")
    .update({
      last_error: publishRes.error,
      updated_at: nowIso,
    })
    .eq("id", "primary");
  await recordShareResult({
    status: "failed",
    error_message: publishRes.error,
  });

  return { ok: false, error: publishRes.error };
}
