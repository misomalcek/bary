import type {
  Action,
  ActionResult,
  GhostEntry,
  GhostKind,
  Profile,
  ProviderConfig,
  ProviderId,
  TempMode,
  Usage,
  VFile,
  Zone,
} from "@/lib/bary/types";

const LOCAL_CEILING = 0.25;
const CLOUD_FLOOR = 0.65;

const CRITICAL: GhostKind[] = ["decision", "failure", "emergence"];

export function analyze(goal: string, depth: number): Profile {
  const lower = goal.toLowerCase();
  const signals = [
    goal.length > 500,
    depth > 6,
    /analyze|compare|design|architect|explain why|refactor/.test(lower),
    /implement|write a function|create a class|\bbuild\b/.test(lower),
    (goal.match(/\?/g) ?? []).length > 2,
    /best practice|trade-off|pros and cons/.test(lower),
    depth > 10,
    goal.includes("```"),
  ];
  const score = signals.filter(Boolean).length / signals.length;
  const isCode =
    /code|function|implement|fix|debug|compile|syntax|html|css|component/.test(lower) ||
    goal.includes("```");
  const isReasoning =
    /why|explain|analyze|compare|evaluate|strategy|design|plan|architecture/.test(lower);
  const isCreative = /brainstorm|idea|creative|imagine|what if|alternative|explore/.test(lower);
  const zone: Zone = score < LOCAL_CEILING ? "local" : score > CLOUD_FLOOR ? "cloud" : "weaver";
  return { score, isCode, isReasoning, isCreative, zone, temp: detectTemp(lower) };
}

export function detectTemp(lower: string): TempMode {
  if (/fix|bug|error|compile|exact|specific/.test(lower)) return "stabilize";
  if (/brainstorm|idea|creative|explore|what if|imagine|alternative/.test(lower)) return "ignite";
  return "weave";
}

export function temperature(mode: TempMode): number {
  if (mode === "stabilize") return 0.2;
  if (mode === "ignite") return 0.8;
  return 0.4;
}

/** Mirrors bary-harness weave_decision. Cloud when weight >= 0.5. */
export function weavePrefersCloud(profile: Profile, preferLocalForCode: boolean): boolean {
  let cloud = 0;
  const range = CLOUD_FLOOR - LOCAL_CEILING;
  if (range > 0) cloud += ((profile.score - LOCAL_CEILING) / range) * 0.4;
  if (profile.isCode && preferLocalForCode) cloud -= 0.15;
  if (profile.isReasoning) cloud += 0.15;
  if (profile.isCreative) cloud += 0.1;
  return cloud >= 0.5;
}

export function isConfigured(id: ProviderId, cfg: ProviderConfig): boolean {
  if (!cfg.model.trim()) return false;
  if (id === "local") return /^https?:\/\//.test(cfg.baseUrl.trim());
  if (id === "cloudflare") {
    return (cfg.apiKey.trim().length >= 8 || cfg.serverEnv === true) && (cfg.serverEnv === true || /^[a-f0-9]{32}$/i.test(cfg.accountId.trim()));
  }
  return cfg.apiKey.trim().length >= 8 || cfg.serverEnv === true;
}

export function rankProviders(
  profile: Profile,
  route: "weaver" | ProviderId,
  preferLocalForCode: boolean,
  configured: ProviderId[],
): { order: ProviderId[]; zone: Zone; reason: string } {
  if (route !== "weaver") {
    const rest = configured.filter((id) => id !== route);
    const order = configured.includes(route) ? [route, ...rest] : rest;
    return {
      order,
      zone: profile.zone,
      reason: configured.includes(route)
        ? `Pinned to ${route}.`
        : `Pinned provider is not ready, so the weaver will use whoever is.`,
    };
  }

  const wantsLocal =
    configured.includes("local") &&
    (profile.zone === "local" || (profile.isCode && preferLocalForCode && profile.zone !== "cloud"));
  const wantsLong = profile.zone === "cloud" || (profile.isReasoning && !profile.isCode);
  const preferred: ProviderId[] = [];
  if (wantsLocal) preferred.push("local");
  preferred.push(...(wantsLong ? (["openrouter", "cloudflare", "groq"] as const) : (["groq", "cloudflare", "openrouter"] as const)));
  if (!wantsLocal) preferred.push("local");

  const seen = new Set<ProviderId>();
  const order = preferred.filter((id) => {
    if (!configured.includes(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const reason = wantsLocal
    ? "Code task under the cloud floor — local first, then the free clouds."
    : wantsLong
      ? "This sits in the cloud zone — long-context free models first, Groq as the fast fallback."
      : "Ordinary edit — Groq first. It is the fastest free loop and the cap is per request.";

  return { order, zone: wantsLocal && profile.zone === "weaver" ? "local" : profile.zone, reason };
}

/**
 * The usage bucket a call should be gated against. Groq's free buckets are
 * per-model, so after a model failover the new model starts fresh; other
 * providers are account-wide. Pre-existing ledgers without per-model data
 * fall back to the provider aggregate.
 */
export function bucketUsage(provider: ProviderId, usage: Usage, model: string): Usage {
  if (provider !== "groq" || !usage.models) return usage;
  return usage.models[model] ?? { requests: 0, tokens: 0, neurons: 0, stamps: [] };
}

export function allowCall(
  usage: Usage,
  cfg: ProviderConfig,
  estTokens: number,
  estNeurons: number,
  now = Date.now(),
): { ok: boolean; reason: string } {
  const windowStart = now - 60_000;
  const recent = usage.stamps.filter((s) => s.t >= windowStart);
  if (cfg.rpm > 0 && recent.length >= cfg.rpm) {
    return { ok: false, reason: `Minute cap reached (${cfg.rpm} requests). Wait under a minute.` };
  }
  if (cfg.rpd > 0 && usage.requests >= cfg.rpd) {
    return { ok: false, reason: `Daily request cap reached (${cfg.rpd}). Resets 00:00 UTC.` };
  }
  const recentTokens = recent.reduce((n, s) => n + s.tokens, 0);
  if (cfg.tpm > 0 && recentTokens + estTokens > cfg.tpm) {
    return { ok: false, reason: "This call would cross the per-minute token cap. Wait a minute, or shorten the project." };
  }
  if (cfg.tpd > 0 && usage.tokens + estTokens > cfg.tpd) {
    return { ok: false, reason: `Daily token cap reached (${cfg.tpd}). Resets 00:00 UTC.` };
  }
  if (cfg.neuronsPerDay > 0 && usage.neurons + estNeurons > cfg.neuronsPerDay) {
    return { ok: false, reason: "Cloudflare neuron budget for today is spent. Resets 00:00 UTC." };
  }
  return { ok: true, reason: "" };
}

export function estimateTokens(chars: number, maxTokens: number): number {
  // Expected completion is well under the cap on write rounds (~55% observed);
  // gating on the full cap false-halts long runs. A real 429 is recoverable
  // via the reflex ladder, so the governor estimates the mean, not the max.
  return Math.ceil(chars / 4) + Math.ceil((maxTokens * 55) / 100);
}

export function estimateNeurons(cfg: ProviderConfig, promptTokens: number, completionTokens: number): number {
  if (cfg.neuronInPerM <= 0 && cfg.neuronOutPerM <= 0) return 0;
  return (promptTokens / 1_000_000) * cfg.neuronInPerM + (completionTokens / 1_000_000) * cfg.neuronOutPerM;
}

export type Reflex = "proceed" | "nudge" | "stop";

export function nextReflex(actionCount: number, alreadyNudged: boolean, consecutiveErrors: number): Reflex {
  if (consecutiveErrors >= 3) return "stop";
  if (actionCount === 0 && !alreadyNudged) return "nudge";
  if (actionCount === 0 && alreadyNudged) return "stop";
  return "proceed";
}

export function weightedGhost(entries: GhostEntry[], maxChars: number): string {
  const header = "Project memory:\n";
  let out = header;
  const push = (entry: GhostEntry) => {
    const line = `- ${entry.kind}: ${entry.content.trim()}\n`;
    if (out.length + line.length > maxChars) return false;
    out += line;
    return true;
  };
  for (const entry of entries) {
    if (CRITICAL.includes(entry.kind) && !push(entry)) break;
  }
  const recent = entries.filter((e) => !CRITICAL.includes(e.kind)).slice(-15);
  for (const entry of recent) {
    if (!push(entry)) break;
  }
  return out.trim();
}

export function safePath(input: string): string | null {
  const path = input.trim().replace(/^\/+/, "");
  if (!path || path.length > 120) return null;
  if (path.includes("..") || path.includes("\\") || path.includes("\0")) return null;
  if (!/^[a-zA-Z0-9._/-]+$/.test(path)) return null;
  return path;
}

const KINDS = new Set<GhostKind>(["decision", "failure", "emergence", "preference", "success", "project"]);

function asString(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.slice(0, max);
}

export function parseActions(text: string): Action[] {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, "");
  const found = extractJson(cleaned);
  const actions: Action[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.actions)) {
      visit(record.actions);
      return;
    }
    const action = toAction(record);
    if (action) actions.push(action);
  };
  for (const value of found) visit(value);
  return actions.slice(0, 6);
}

function toAction(record: Record<string, unknown>): Action | null {
  const tool = record.tool;
  if (tool === "list_files") return { tool };
  if (tool === "read_file") return { tool, path: asString(record.path, 180) };
  if (tool === "write_file") {
    return { tool, path: asString(record.path, 180), content: asString(record.content, 60_000) };
  }
  if (tool === "edit_file") {
    return {
      tool,
      path: asString(record.path, 180),
      find: asString(record.find, 8_000),
      replace: asString(record.replace, 20_000),
    };
  }
  if (tool === "grep") return { tool, query: asString(record.query, 200) };
  if (tool === "remember") {
    const kind = record.kind;
    if (typeof kind !== "string" || !KINDS.has(kind as GhostKind)) return null;
    return { tool, kind: kind as GhostKind, content: asString(record.content, 400) };
  }
  if (tool === "done") return { tool, summary: asString(record.summary, 400) };
  return null;
}

function extractJson(text: string): unknown[] {
  const values: unknown[] = [];
  const fenced: Array<[number, number]> = [];
  const fence = /```(?:json)?\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fence.exec(text))) {
    fenced.push([match.index, match.index + match[0].length]);
    pushParsed(values, match[1] ?? "");
  }
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== "{") continue;
    // Fenced blocks already parsed above — scanning them again would apply
    // every fenced action twice (a repeated edit_file then fails its own find).
    if (fenced.some(([start, end]) => i >= start && i < end)) continue;
    const end = scanObject(text, i);
    if (end < 0) continue;
    pushParsed(values, text.slice(i, end + 1));
    i = end;
  }
  return values;
}

function pushParsed(out: unknown[], raw: string) {
  try {
    out.push(JSON.parse(raw));
  } catch {
    /* ignore prose */
  }
}

function scanObject(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function applyAction(
  files: VFile[],
  ghost: GhostEntry[],
  action: Action,
  nowIso: string,
): { files: VFile[]; ghost: GhostEntry[]; result: ActionResult } {
  if (action.tool === "list_files") {
    const detail = files.length
      ? files.map((file) => `${file.path} (${file.content.length} chars)`).join(", ")
      : "Project is empty.";
    return { files, ghost, result: { ok: true, tool: action.tool, detail } };
  }

  if (action.tool === "grep") {
    const query = action.query.trim().toLowerCase();
    if (!query) return { files, ghost, result: { ok: false, tool: action.tool, detail: "Empty query." } };
    const hits: string[] = [];
    for (const file of files) {
      const lines = file.content.split("\n");
      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(query) && hits.length < 20) {
          hits.push(`${file.path}:${index + 1}: ${line.trim().slice(0, 160)}`);
        }
      });
    }
    return {
      files,
      ghost,
      result: { ok: true, tool: action.tool, detail: hits.length ? hits.join("\n") : "No matches." },
    };
  }

  if (action.tool === "remember") {
    const content = action.content.trim();
    if (!content) return { files, ghost, result: { ok: false, tool: action.tool, detail: "Nothing to remember." } };
    const entry: GhostEntry = { id: `g-${ghost.length}-${content.length}`, at: nowIso, kind: action.kind, content };
    return {
      files,
      ghost: [...ghost, entry].slice(-80),
      result: { ok: true, tool: action.tool, detail: `Remembered a ${action.kind}.` },
    };
  }

  if (action.tool === "done") {
    const summary = action.summary.trim() || "Stopped.";
    return { files, ghost, result: { ok: true, tool: action.tool, detail: summary, done: true } };
  }

  const path = safePath("path" in action ? action.path : "");
  if (!path) {
    return { files, ghost, result: { ok: false, tool: action.tool, detail: "Path is not allowed." } };
  }

  if (action.tool === "read_file") {
    const file = files.find((item) => item.path === path);
    if (!file) return { files, ghost, result: { ok: false, tool: action.tool, detail: `${path} does not exist.` } };
    const clipped = file.content.length > 2500;
    const body = clipped ? `${file.content.slice(0, 2500)}\n…clipped` : file.content;
    return { files, ghost, result: { ok: true, tool: action.tool, detail: body || "(empty file)" } };
  }

  if (action.tool === "write_file") {
    const next = files.filter((item) => item.path !== path);
    next.push({ path, content: action.content });
    next.sort((a, b) => a.path.localeCompare(b.path));
    return {
      files: next,
      ghost,
      result: { ok: true, tool: action.tool, detail: `Wrote ${path} (${action.content.length} chars).` },
    };
  }

  const file = files.find((item) => item.path === path);
  if (!file) return { files, ghost, result: { ok: false, tool: action.tool, detail: `${path} does not exist.` } };
  if (!action.find) return { files, ghost, result: { ok: false, tool: action.tool, detail: "find is empty." } };
  const count = file.content.split(action.find).length - 1;
  if (count === 0) return { files, ghost, result: { ok: false, tool: action.tool, detail: `find text is not in ${path}.` } };
  if (count > 1) {
    return { files, ghost, result: { ok: false, tool: action.tool, detail: "find matched more than once. Include more context." } };
  }
  const content = file.content.replace(action.find, action.replace);
  const next = files.map((item) => (item.path === path ? { path, content } : item));
  return {
    files: next,
    ghost,
    result: { ok: true, tool: action.tool, detail: `Edited ${path}.` },
  };
}

export function manifest(files: VFile[]): string {
  if (!files.length) return "(empty project)";
  return files.map((file) => `${file.path} ${file.content.length}c`).join("\n");
}

export function previewDocument(files: VFile[]): string | null {
  const htmlFile =
    files.find((file) => file.path === "index.html") ?? files.find((file) => file.path.endsWith(".html"));
  if (!htmlFile) {
    const md = files.find((file) => file.path.endsWith(".md"));
    if (!md) return null;
    const escaped = md.content.replace(/[&<>]/g, (ch) => ({ "&": "&", "<": "<", ">": ">" })[ch] ?? ch);
    return `<!doctype html><meta charset="utf-8"><title>${md.path}</title><body style="margin:0;background:#141210;color:#f3eadc;font:16px/1.5 Georgia,serif;padding:24px"><pre style="white-space:pre-wrap">${escaped}</pre>`;
  }
  let html = htmlFile.content;
  const css = files.find((file) => file.path === "style.css" || file.path === "styles.css");
  const js = files.find((file) => file.path === "script.js" || file.path === "main.js");
  if (css && html.includes("</head>") && !html.includes(css.content.slice(0, 24))) {
    html = html.replace("</head>", `<style>${css.content}</style></head>`);
  }
  if (js && html.includes("</body>") && !html.includes(js.content.slice(0, 24))) {
    html = html.replace("</body>", `<script>${js.content}</script></body>`);
  }
  return html;
}
