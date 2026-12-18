import { createServerFn } from "@tanstack/react-start";
import type { ChatMessage } from "@/lib/bary/types";

export type RelayProvider = "groq" | "openrouter" | "cloudflare";

export type CompleteRequest = {
  provider: RelayProvider;
  apiKey: string;
  accountId: string;
  model: string;
  temperature: number;
  maxTokens: number;
  messages: ChatMessage[];
};

export type CompleteResult = {
  content: string;
  finishReason: string;
  promptTokens: number;
  completionTokens: number;
};

const MODEL_RE = /^[@a-zA-Z0-9_.:/-]{1,120}$/;

const ENV_KEY: Record<RelayProvider, string> = {
  groq: "GROQ_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  cloudflare: "CLOUDFLARE_API_TOKEN",
};

/**
 * Server-environment key for a provider. Server-only: call inside handlers.
 * Falls back to `.env.local` / `.env` because Vite's dev SSR does not inject
 * dotenv files into `process.env` — a key that only lives in a file would
 * otherwise be invisible here (a shell-exported key works either way).
 */
let envFileCache: Record<string, string> | null = null;

async function envFileVars(): Promise<Record<string, string>> {
  if (envFileCache) return envFileCache;
  const vars: Record<string, string> = {};
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    for (const name of [".env.local", ".env"]) {
      try {
        const text = fs.readFileSync(path.join(process.cwd(), name), "utf8");
        for (const line of text.split(/\r?\n/)) {
          const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
          if (!match) continue;
          const value = match[2].trim().replace(/^["']|["']$/g, "");
          if (!(match[1] in vars) && value) vars[match[1]] = value;
        }
      } catch {
        /* no env file — shell environment only */
      }
    }
  } catch {
    /* not a Node runtime */
  }
  envFileCache = vars;
  return vars;
}

async function envSecret(name: string): Promise<string> {
  if (typeof process === "undefined") return "";
  const fromProcess = (process.env[name] ?? "").trim();
  if (fromProcess) return fromProcess;
  return (await envFileVars())[name] ?? "";
}

/** Which providers the server can supply a key for, from its own environment. Booleans only — keys never reach the browser. */
export const serverKeyStatus = createServerFn({ method: "GET" }).handler(async (): Promise<Record<RelayProvider, boolean>> => ({
  groq: (await envSecret(ENV_KEY.groq)).length > 0,
  openrouter: (await envSecret(ENV_KEY.openrouter)).length > 0,
  cloudflare: (await envSecret(ENV_KEY.cloudflare)).length > 0,
}));

function fail(message: string): never {
  throw new Error(message);
}

export const completeChat = createServerFn({ method: "POST" })
  .validator((data: CompleteRequest): CompleteRequest => {
    if (!data || typeof data !== "object") fail("Missing request.");
    if (data.provider !== "groq" && data.provider !== "openrouter" && data.provider !== "cloudflare") {
      fail("That provider is not relayed.");
    }
    const apiKey = String(data.apiKey ?? "").trim();
    // Empty is allowed: the handler falls back to the server's own environment key.
    if ((apiKey.length > 0 && apiKey.length < 8) || apiKey.length > 400 || /[\r\n]/.test(apiKey)) fail("Key looks wrong.");
    const model = String(data.model ?? "").trim();
    if (!MODEL_RE.test(model)) fail("Model id is not allowed.");
    const accountId = String(data.accountId ?? "").trim();
    if (data.provider === "cloudflare" && !/^[a-f0-9]{32}$/i.test(accountId)) {
      fail("Cloudflare account id should be 32 hex characters.");
    }
    if (!Array.isArray(data.messages) || data.messages.length === 0 || data.messages.length > 24) {
      fail("Message list is the wrong size.");
    }
    const messages = data.messages.map((message) => {
      if (!message || (message.role !== "system" && message.role !== "user" && message.role !== "assistant")) {
        fail("Bad message role.");
      }
      const content = String(message.content ?? "");
      if (content.length > 14_000) fail("A message is too long for a free-tier call.");
      return { role: message.role, content };
    });
    const maxTokens = Math.min(2048, Math.max(64, Number(data.maxTokens) || 1200));
    const temperature = Math.min(1, Math.max(0, Number(data.temperature) || 0));
    return { provider: data.provider, apiKey, accountId, model, temperature, maxTokens, messages };
  })
  .handler(async ({ data }): Promise<CompleteResult> => {
    const apiKey = data.apiKey || (await envSecret(ENV_KEY[data.provider]));
    if (!apiKey) {
      fail(`No ${data.provider} key. Paste one under Keys, or set ${ENV_KEY[data.provider]} in the server environment.`);
    }
    const accountId = data.accountId || (await envSecret("CLOUDFLARE_ACCOUNT_ID"));
    if (data.provider === "cloudflare" && !/^[a-f0-9]{32}$/i.test(accountId)) {
      fail("Cloudflare account id should be 32 hex characters.");
    }
    const url =
      data.provider === "groq"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : data.provider === "openrouter"
          ? "https://openrouter.ai/api/v1/chat/completions"
          : `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
    if (data.provider === "openrouter") headers["X-Title"] = "Bary";

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: data.model,
          messages: data.messages,
          temperature: data.temperature,
          max_tokens: data.maxTokens,
        }),
        signal: AbortSignal.timeout(50_000),
      });
    } catch {
      fail("The provider did not answer in time.");
    }

    const raw = await response.text();
    let parsed: unknown = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      const retry = response.headers.get("retry-after");
      const detail = redact(readError(parsed) || `HTTP ${response.status}`, apiKey);
      const wait = retry ? ` Retry after ${retry}s.` : "";
      fail(response.status === 429 ? `Rate limited. ${detail}${wait}` : detail);
    }

    const choice = firstChoice(parsed);
    return {
      content: readContent(choice),
      finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : "",
      promptTokens: readUsage(parsed, "prompt"),
      completionTokens: readUsage(parsed, "completion"),
    };
  });

function firstChoice(parsed: unknown): { finish_reason?: string; message?: unknown } | null {
  if (!parsed || typeof parsed !== "object") return null;
  const choices = (parsed as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") return null;
  return choices[0] as { finish_reason?: string; message?: unknown };
}

function readContent(choice: { message?: unknown } | null): string {
  const message = choice?.message;
  if (!message || typeof message !== "object") return "";
  const content = (message as { content?: unknown }).content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string") {
          return (part as { text: string }).text;
        }
        return "";
      })
      .join("");
  }
  return "";
}

function readUsage(parsed: unknown, side: "prompt" | "completion"): number {
  if (!parsed || typeof parsed !== "object") return 0;
  const usage = (parsed as { usage?: unknown }).usage;
  if (!usage || typeof usage !== "object") return 0;
  const record = usage as Record<string, unknown>;
  const key = side === "prompt" ? record.prompt_tokens ?? record.input_tokens : record.completion_tokens ?? record.output_tokens;
  return typeof key === "number" && Number.isFinite(key) ? key : 0;
}

function readError(parsed: unknown): string {
  if (!parsed || typeof parsed !== "object") return "";
  const record = parsed as { error?: unknown; errors?: unknown };
  if (typeof record.error === "string") return record.error.slice(0, 300);
  if (record.error && typeof record.error === "object" && typeof (record.error as { message?: unknown }).message === "string") {
    return (record.error as { message: string }).message.slice(0, 300);
  }
  if (Array.isArray(record.errors) && record.errors[0] && typeof record.errors[0] === "object") {
    const message = (record.errors[0] as { message?: unknown }).message;
    if (typeof message === "string") return message.slice(0, 300);
  }
  return "";
}

function redact(text: string, secret: string): string {
  return secret ? text.split(secret).join("…") : text;
}

export async function callLocal(input: {
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  messages: ChatMessage[];
  signal?: AbortSignal;
}): Promise<CompleteResult> {
  const base = input.baseUrl.trim().replace(/\/$/, "");
  if (!/^https?:\/\//.test(base)) throw new Error("Local base URL must start with http:// or https://.");
  const url = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (input.apiKey.trim()) headers.Authorization = `Bearer ${input.apiKey.trim()}`;
  let response: Response;
  const timeout = AbortSignal.timeout(50_000);
  const signal = input.signal ? (typeof AbortSignal.any === "function" ? AbortSignal.any([input.signal, timeout]) : input.signal) : timeout;
  try {
    response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: input.model,
        messages: input.messages,
        temperature: input.temperature,
        max_tokens: input.maxTokens,
      }),
      signal,
    });
  } catch {
    throw new Error(
      "The browser could not reach that local endpoint. Use the computer’s LAN address, not localhost, if you are on a phone. Ollama also needs OLLAMA_ORIGINS to allow this site.",
    );
  }
  const raw = await response.text();
  let parsed: unknown = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  if (!response.ok) {
    throw new Error(readError(parsed) || `Local endpoint returned HTTP ${response.status}.`);
  }
  const choice = firstChoice(parsed);
  return {
    content: readContent(choice),
    finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : "",
    promptTokens: readUsage(parsed, "prompt"),
    completionTokens: readUsage(parsed, "completion"),
  };
}
