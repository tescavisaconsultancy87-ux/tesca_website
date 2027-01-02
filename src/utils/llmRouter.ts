import { getEnv } from "./env";

export interface LlmChatOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  groqModel?: string;
}

interface ProviderTarget {
  name: string;
  url: string;
  apiKey: string;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const DEFAULT_AGENTROUTER_MODEL = "gpt-4o-mini";
const DEFAULT_NVIDIA_MODEL = "meta/llama-3.3-70b-instruct";
const PROVIDER_TIMEOUT_MS = 12_000;

function readEnv(key: string): string {
  const fromRuntime = getEnv(key);
  const fromBuild = (import.meta.env as Record<string, string | undefined>)[key];
  return String(fromRuntime || fromBuild || "").trim();
}

function buildProviderChain(opts: LlmChatOptions): ProviderTarget[] {
  const messages = [
    { role: "system", content: opts.systemPrompt },
    { role: "user", content: opts.userPrompt },
  ];
  const temperature = opts.temperature ?? 0.85;
  const maxTokens = opts.maxTokens ?? 600;
  const targets: ProviderTarget[] = [];

  const groqKey = readEnv("GROQ_API_KEY");
  if (groqKey) {
    targets.push({
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: groqKey,
      body: {
        model: opts.groqModel || DEFAULT_GROQ_MODEL,
        messages,
        temperature,
        max_tokens: maxTokens,
      },
    });
  }

  const agentRouterKey = readEnv("AGENTROUTER_API_KEY");
  if (agentRouterKey) {
    targets.push({
      name: "agentrouter",
      url: "https://co.agentrouter.org/v1/chat/completions",
      apiKey: agentRouterKey,
      body: {
        model: readEnv("AGENTROUTER_MODEL") || DEFAULT_AGENTROUTER_MODEL,
        messages,
        temperature,
        max_tokens: maxTokens,
      },
    });
  }

  const nvidiaKey = readEnv("NVIDIA_NIM_API_KEY");
  if (nvidiaKey) {
    targets.push({
      name: "nvidia-nim",
      url: "https://integrate.api.nvidia.com/v1/chat/completions",
      apiKey: nvidiaKey,
      body: {
        model: readEnv("NVIDIA_NIM_MODEL") || DEFAULT_NVIDIA_MODEL,
        messages,
        temperature,
        max_tokens: maxTokens,
      },
    });
  }

  return targets;
}

/**
 * Generates a chat completion trying providers in order:
 * Groq -> AgentRouter -> NVIDIA NIM.
 * Returns null if no provider succeeds so callers can fall back cleanly.
 */
export async function generateWithFallback(
  opts: LlmChatOptions
): Promise<{ text: string; provider: string } | null> {
  const providers = buildProviderChain(opts);
  if (providers.length === 0) return null;

  for (const target of providers) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
    try {
      const res = await fetch(target.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${target.apiKey}`,
          ...(target.headers || {}),
        },
        body: JSON.stringify(target.body),
        signal: controller.signal,
      });

      if (!res.ok) {
        console.warn(`[LLM Router] ${target.name} returned HTTP ${res.status}, trying next provider.`);
        continue;
      }

      const data = await res.json().catch(() => null);
      const raw = String(data?.choices?.[0]?.message?.content || "").trim();
      const cleaned = raw.replace(/^["'“”]+|["'“”]+$/g, "").trim();
      if (cleaned) {
        return { text: cleaned, provider: target.name };
      }
    } catch (err: any) {
      console.warn(`[LLM Router] ${target.name} failed:`, err?.message || err);
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}
