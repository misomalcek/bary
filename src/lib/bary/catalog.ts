import type { Ledger, ProviderConfig, ProviderId, Settings, Usage } from "@/lib/bary/types";

/** Free-plan caps as checked 17 Dec 2026. The console wins — these are editable. */
export const CAPS = {
  groq: { rpm: 10, rpd: 100, tpm: 8000, tpd: 200_000 },
  openrouter: { rpm: 20, rpd: 50, rpdBoost: 1000 },
  cloudflare: { rpm: 300, neuronsPerDay: 10_000 },
} as const;

export const PROVIDER_LABEL: Record<ProviderId, string> = {
  groq: "Groq",
  openrouter: "OpenRouter",
  cloudflare: "Cloudflare",
  local: "Local",
};

export type ModelHint = { id: string; note: string; neuronInPerM?: number; neuronOutPerM?: number };

export const MODEL_HINTS: Record<ProviderId, ModelHint[]> = {
  groq: [
    { id: "openai/gpt-oss-20b", note: "Default. Fast enough for edits." },
    { id: "openai/gpt-oss-120b", note: "Heavier. Same free cap." },
    { id: "qwen/qwen3.8-27b", note: "Same free cap." },
  ],
  openrouter: [
    { id: "google/gemma-4-26b-a4b-it:free", note: "Follows short JSON well." },
    { id: "z-ai/glm-5.3:free", note: "Long context. Spend it on hard tasks." },
    { id: "scaledown/toolcall-fast:free", note: "Built to call tools." },
    { id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", note: "Reasoning, slower." },
  ],
  cloudflare: [
    {
      id: "@cf/openai/gpt-oss-20b",
      note: "Cheaper neurons than 120B.",
      neuronInPerM: 18182,
      neuronOutPerM: 27273,
    },
    {
      id: "@cf/openai/gpt-oss-120b",
      note: "Burns the 10k daily neurons quickly.",
      neuronInPerM: 31818,
      neuronOutPerM: 68182,
    },
    {
      id: "@cf/meta/llama-3.1-8b-instruct",
      note: "Small. Neuron rate is an estimate.",
      neuronInPerM: 12000,
      neuronOutPerM: 20000,
    },
  ],
  local: [{ id: "llama3.2", note: "Whatever your server actually serves." }],
};

/**
 * Next untried model on the same provider. Free-tier buckets are per-model
 * (verified against Groq's x-ratelimit headers: 100 req/day and 8,000 tok/min
 * per model), so a rate-limited model can fail over within its own provider.
 */
export function nextModelFallback(provider: ProviderId, current: string, tried: ReadonlySet<string>): string | null {
  return MODEL_HINTS[provider].map((hint) => hint.id).find((id) => id !== current && !tried.has(id)) ?? null;
}

/**
 * Per-model output clamp, from Groq's live headers/errors: Qwen models cap at
 * 1,000 output tokens/min, so requesting more 429s on the second round inside
 * a minute. GPT-OSS models instead spend output on hidden reasoning and can
 * return empty at 1,200 — they need the larger floor. Small utility calls
 * (Quinn/Shake/test, wanted < 1000) are left untouched.
 */
export function clampedMaxTokens(provider: ProviderId, model: string, wanted: number): number {
  if (provider !== "groq") return wanted;
  if (model.includes("qwen")) return Math.min(wanted, 1000);
  if (model.includes("gpt-oss") && wanted >= 1000) return Math.max(wanted, 2000);
  return wanted;
}

export function emptyUsage(): Usage {
  return { requests: 0, tokens: 0, neurons: 0, stamps: [] };
}

export function defaultProvider(id: ProviderId): ProviderConfig {
  const hint = MODEL_HINTS[id][0];
  if (id === "groq") {
    return {
      apiKey: "",
      accountId: "",
      baseUrl: "https://api.groq.com/openai/v1",
      model: hint.id,
      rpm: CAPS.groq.rpm,
      rpd: CAPS.groq.rpd,
      tpm: CAPS.groq.tpm,
      tpd: CAPS.groq.tpd,
      neuronsPerDay: 0,
      neuronInPerM: 0,
      neuronOutPerM: 0,
    };
  }
  if (id === "openrouter") {
    return {
      apiKey: "",
      accountId: "",
      baseUrl: "https://openrouter.ai/api/v1",
      model: hint.id,
      rpm: CAPS.openrouter.rpm,
      rpd: CAPS.openrouter.rpd,
      tpm: 0,
      tpd: 0,
      neuronsPerDay: 0,
      neuronInPerM: 0,
      neuronOutPerM: 0,
    };
  }
  if (id === "cloudflare") {
    const cf = hint;
    return {
      apiKey: "",
      accountId: "",
      baseUrl: "https://api.cloudflare.com/client/v4/accounts",
      model: cf.id,
      rpm: CAPS.cloudflare.rpm,
      rpd: 0,
      tpm: 0,
      tpd: 0,
      neuronsPerDay: CAPS.cloudflare.neuronsPerDay,
      neuronInPerM: cf.neuronInPerM ?? 18182,
      neuronOutPerM: cf.neuronOutPerM ?? 27273,
    };
  }
  return {
    apiKey: "",
    accountId: "",
    baseUrl: "",
    model: hint.id,
    rpm: 0,
    rpd: 0,
    tpm: 0,
    tpd: 0,
    neuronsPerDay: 0,
    neuronInPerM: 0,
    neuronOutPerM: 0,
  };
}

export function defaultProviders(): Record<ProviderId, ProviderConfig> {
  return {
    groq: defaultProvider("groq"),
    openrouter: defaultProvider("openrouter"),
    cloudflare: defaultProvider("cloudflare"),
    local: defaultProvider("local"),
  };
}

export function defaultSettings(): Settings {
  return {
    route: "weaver",
    maxRounds: 6,
    maxTokens: 2000,
    preferLocalForCode: true,
    openrouterBoost: false,
  };
}

export function defaultLedger(day = utcDay()): Ledger {
  return {
    day,
    providers: {
      groq: emptyUsage(),
      openrouter: emptyUsage(),
      cloudflare: emptyUsage(),
      local: emptyUsage(),
    },
  };
}

export function utcDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export const PROVIDER_ORDER: ProviderId[] = ["groq", "openrouter", "cloudflare", "local"];
