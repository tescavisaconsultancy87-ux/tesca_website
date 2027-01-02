/// <reference types="astro/client" />

interface Env {
  DB: any; // Using any for local database operations to bypass wrangler types dependency
  tesca_db: any;
  GOOGLE_SHEET_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  GROQ_API_KEY?: string;
  AGENTROUTER_API_KEY?: string;
  AGENTROUTER_MODEL?: string;
  NVIDIA_NIM_API_KEY?: string;
  NVIDIA_NIM_MODEL?: string;
  OWNER_EMAIL?: string;
  STRICT_RATE_LIMITS?: string;
  PUBLIC_SUPABASE_URL?: string;
  PUBLIC_SUPABASE_ANON_KEY?: string;
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
  PUBLIC_SITE_URL?: string;
  LINKEDIN_CLIENT_ID?: string;
  LINKEDIN_CLIENT_SECRET?: string;
  LINKEDIN_REDIRECT_URI?: string;
  LINKEDIN_TOKEN_ENCRYPTION_KEY?: string;
}

declare module "cloudflare:workers" {
  const env: Env;
  export { env };
}
