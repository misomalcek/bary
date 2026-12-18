export type ProviderId = "groq" | "openrouter" | "cloudflare" | "local";

export type GhostKind =
  | "decision"
  | "failure"
  | "emergence"
  | "preference"
  | "success"
  | "project";

export type GhostEntry = {
  id: string;
  at: string;
  kind: GhostKind;
  content: string;
};

export type VFile = { path: string; content: string };

export type Stamp = { t: number; tokens: number; neurons: number };

export type Usage = {
  requests: number;
  tokens: number;
  neurons: number;
  stamps: Stamp[];
  /** Per-model buckets (Groq limits are per model). Absent on pre-existing persisted ledgers. */
  models?: Record<string, Usage>;
};

export type Ledger = { day: string; providers: Record<ProviderId, Usage> };

export type ProviderConfig = {
  apiKey: string;
  /** True when the server itself holds a key in its environment (e.g. GROQ_API_KEY). The key never reaches the browser. */
  serverEnv?: boolean;
  accountId: string;
  baseUrl: string;
  model: string;
  rpm: number;
  rpd: number;
  tpm: number;
  tpd: number;
  neuronsPerDay: number;
  neuronInPerM: number;
  neuronOutPerM: number;
};

export type Settings = {
  route: "weaver" | ProviderId;
  maxRounds: number;
  maxTokens: number;
  preferLocalForCode: boolean;
  openrouterBoost: boolean;
};

export type TraceEvent =
  | { id: string; kind: "you"; text: string }
  | {
      id: string;
      kind: "round";
      provider: ProviderId;
      model: string;
      zone: string;
      temp: string;
      reason: string;
    }
  | { id: string; kind: "tool"; tool: string; detail: string; ok: boolean }
  | { id: string; kind: "reflex"; text: string }
  | { id: string; kind: "note"; text: string }
  | { id: string; kind: "halt"; text: string }
  | { id: string; kind: "done"; text: string }
  | {
      id: string;
      kind: "globe";
      leftName: string;
      rightName: string;
      left: string;
      right: string;
      consensus: string;
    };

export type Action =
  | { tool: "list_files" }
  | { tool: "read_file"; path: string }
  | { tool: "write_file"; path: string; content: string }
  | { tool: "edit_file"; path: string; find: string; replace: string }
  | { tool: "grep"; query: string }
  | { tool: "remember"; kind: GhostKind; content: string }
  | { tool: "done"; summary: string };

export type ActionResult = { ok: boolean; tool: string; detail: string; done?: boolean };

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type Zone = "local" | "weaver" | "cloud";
export type TempMode = "stabilize" | "weave" | "ignite";

export type Profile = {
  score: number;
  isCode: boolean;
  isReasoning: boolean;
  isCreative: boolean;
  zone: Zone;
  temp: TempMode;
};
