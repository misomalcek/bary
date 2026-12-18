import { callLocal, completeChat, type CompleteResult } from "@/lib/bary/complete";
import { clampedMaxTokens, nextModelFallback, PROVIDER_LABEL, utcDay } from "@/lib/bary/catalog";
import {
  allowCall,
  analyze,
  applyAction,
  bucketUsage,
  estimateNeurons,
  estimateTokens,
  isConfigured,
  manifest,
  nextReflex,
  parseActions,
  rankProviders,
  temperature,
  weightedGhost,
} from "@/lib/bary/policy";
import { useBary } from "@/lib/bary/store";
import type { ChatMessage, ProviderId, TraceEvent, VFile } from "@/lib/bary/types";

let controller: AbortController | null = null;

export function stopRun() {
  controller?.abort();
}

function uid(): string {
  return `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function push(event: TraceEvent) {
  useBary.setState((state) => ({ events: [...state.events, event].slice(-80), status: statusFor(event, state.status) }));
}

function statusFor(event: TraceEvent, previous: string): string {
  if (event.kind === "round") return `${PROVIDER_LABEL[event.provider]} · ${event.model}`;
  if (event.kind === "tool") return event.detail.slice(0, 80);
  if (event.kind === "halt" || event.kind === "done" || event.kind === "reflex" || event.kind === "note") {
    return event.text.slice(0, 80);
  }
  return previous;
}

function errText(error: unknown, secret: string): string {
  const message =
    error instanceof Error
      ? error.message
      : error && typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : "The call failed.";
  return secret ? message.split(secret).join("…") : message;
}

function parseRetryAfter(text: string): number | null {
  const match = /Retry after (\d+)s/i.exec(text);
  return match ? Number(match[1]) : null;
}

async function sleepAbortable(ms: number, signal: AbortSignal): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (signal.aborted) return false;
    await new Promise((resolve) => setTimeout(resolve, Math.min(250, end - Date.now())));
  }
  return !signal.aborted;
}

export async function runGoal() {
  const start = useBary.getState();
  if (start.running) return;
  const goal = start.goal.trim();
  if (!goal) {
    push({ id: uid(), kind: "halt", text: "Write a goal first." });
    return;
  }
  controller = new AbortController();
  useBary.setState({ running: true, status: "Routing" });
  push({ id: uid(), kind: "you", text: goal });
  if (/^\s*(always|never)\b/i.test(goal) || /\b(always|never)\s+(use|using|do|keep|avoid|write|build|include|forget)\b/i.test(goal)) {
    useBary.setState((state) => ({
      ghost: [
        ...state.ghost,
        { id: uid(), at: new Date().toISOString(), kind: "preference" as const, content: goal.slice(0, 200) },
      ].slice(-80),
    }));
  }
  try {
    await loop(goal, controller.signal);
  } catch (error) {
    if (!controller.signal.aborted) push({ id: uid(), kind: "halt", text: errText(error, "") });
  } finally {
    controller = null;
    useBary.setState({ running: false });
  }
}

async function loop(goal: string, signal: AbortSignal) {
  const history: ChatMessage[] = [{ role: "user", content: goal }];
  let nudged = false;
  let errors = 0;
  const down = new Set<ProviderId>();
  const triedModels = new Set<string>();
  let waitedOnce = false;
  let governorWaits = 0;
  const maxRounds = useBary.getState().settings.maxRounds;

  for (let round = 1; round <= maxRounds; round += 1) {
    if (signal.aborted) {
      push({ id: uid(), kind: "halt", text: "Stopped." });
      return;
    }
    const state = useBary.getState();
    const profile = analyze(goal, history.length);
    const configured = (Object.keys(state.providers) as ProviderId[]).filter((id) => isConfigured(id, state.providers[id]));
    if (!configured.length) {
      push({
        id: uid(),
        kind: "halt",
        text: "No provider is ready. Add a key under Keys, or rehearse the loop without a model.",
      });
      return;
    }
    const ranked = rankProviders(profile, state.settings.route, state.settings.preferLocalForCode, configured);
    const choice = pickAffordable(ranked.order.filter((id) => !down.has(id)), goal, history);
    if (!choice && governorWaits < 4) {
      // Per-minute cap only: wait for the window to clear instead of halting.
      // No request is spent while waiting, so the round is not consumed.
      const waitMs = governorWaitMs(ranked.order.filter((id) => !down.has(id)), goal, history);
      if (waitMs !== null && waitMs <= 65_000) {
        governorWaits += 1;
        push({ id: uid(), kind: "reflex", text: `Per-minute cap reached. Waiting ${Math.ceil(waitMs / 1000)}s for the window to clear — no request spent.` });
        if (!(await sleepAbortable(waitMs, signal))) {
          push({ id: uid(), kind: "halt", text: "Stopped." });
          return;
        }
        round -= 1;
        continue;
      }
    }
    if (!choice) {
      push({
        id: uid(),
        kind: "halt",
        text: down.size
          ? "Every ready provider failed this run or is at its cap. Counters reset at 00:00 UTC."
          : "Every ready provider is at its free-tier cap. Counters reset at 00:00 UTC.",
      });
      return;
    }
    const cfg = state.providers[choice.provider];
    triedModels.add(cfg.model);
    push({
      id: uid(),
      kind: "round",
      provider: choice.provider,
      model: cfg.model,
      zone: ranked.zone.toUpperCase(),
      temp: profile.temp.toUpperCase(),
      reason: choice.reason ? `${ranked.reason} ${choice.reason}` : ranked.reason,
    });

    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt(state.files, state.ghost, choice.provider, cfg.model) },
      ...compact(history),
    ];

    let result: CompleteResult;
    try {
      result = await dispatch(choice.provider, cfg, temperature(profile.temp), state.settings.maxTokens, messages, signal);
    } catch (error) {
      if (signal.aborted) {
        push({ id: uid(), kind: "halt", text: "Stopped." });
        return;
      }
      // Reflex ladder, cheapest first: another provider (separate account
      // bucket), then another model on this provider (separate per-model
      // bucket), then one short wait out for a per-minute window to reset.
      const text = errText(error, cfg.apiKey);
      const isRate = /rate limited|429|too many|per-minute|token cap/i.test(text);
      // GPT-OSS occasionally emits a harmony tool call despite having no tools
      // ("Tool choice is none, but model called a tool") — same remedy: switch model.
      const isToolFlake = /tool choice is none|model called a tool|parsing failed|failed_generation/i.test(text);
      down.add(choice.provider);
      const others = configured.filter((id) => !down.has(id));
      if (others.length) {
        push({ id: uid(), kind: "reflex", text: `${PROVIDER_LABEL[choice.provider]} failed (${text.slice(0, 120)}). Trying the next provider.` });
        continue;
      }
      triedModels.add(cfg.model);
      const fallback = isRate || isToolFlake ? nextModelFallback(choice.provider, cfg.model, triedModels) : null;
      if (fallback) {
        triedModels.add(fallback);
        useBary.getState().patchProvider(choice.provider, { model: fallback });
        down.delete(choice.provider);
        push({ id: uid(), kind: "reflex", text: isToolFlake && !isRate ? `${cfg.model} emitted a tool call it does not have. Retrying on ${fallback}.` : `${PROVIDER_LABEL[choice.provider]} rate-limited on ${cfg.model}. Retrying on ${fallback} — free-tier buckets are per model.` });
        continue;
      }
      const waitS = isRate && !waitedOnce ? parseRetryAfter(text) : null;
      if (waitS !== null && waitS <= 20) {
        waitedOnce = true;
        down.delete(choice.provider);
        push({ id: uid(), kind: "reflex", text: `Rate limited. Waiting ${waitS}s for the per-minute window, then retrying once.` });
        if (!(await sleepAbortable(waitS * 1000 + 500, signal))) {
          push({ id: uid(), kind: "halt", text: "Stopped." });
          return;
        }
        continue;
      }
      push({ id: uid(), kind: "halt", text });
      return;
    }

    record(choice.provider, cfg.model, result.promptTokens, result.completionTokens);
    const actions = parseActions(result.content);
    const reflex = nextReflex(actions.length, nudged, errors);
    if (reflex === "nudge") {
      nudged = true;
      const truncated = result.finishReason === "length";
      history.push({ role: "assistant", content: result.content.slice(0, 400) });
      history.push({
        role: "user",
        content: truncated
          ? "Reflex: your reply was cut off mid-file by the token cap, so no complete action arrived. Split the work: write the first half of the file now, ending with an obvious marker comment, then use edit_file to replace the marker with the second half. JSON actions only, no reasoning out loud."
          : "Reflex: no actions found. Reply with JSON actions only. Write the files, then done.",
      });
      push({ id: uid(), kind: "reflex", text: truncated ? "Reply was truncated mid-file. Nudging it to split the file into chunks." : "No actions in that reply. One nudge, then it stops." });
      continue;
    }
    if (reflex === "stop") {
      if (actions.length === 0 && errors < 3) {
        // This model will not produce actions (prose, or files too big for its
        // budget) — rotate to an untried model on the same provider instead
        // of ending a run the next model could finish.
        const fallback = nextModelFallback(choice.provider, cfg.model, triedModels);
        if (fallback && configured.includes(choice.provider)) {
          triedModels.add(fallback);
          useBary.getState().patchProvider(choice.provider, { model: fallback });
          nudged = false;
          push({ id: uid(), kind: "reflex", text: `No actions after the nudge on ${cfg.model}. Rotating to ${fallback} with a fresh nudge.` });
          continue;
        }
      }
      push({
        id: uid(),
        kind: "halt",
        text: errors >= 3 ? "Three tool errors in a row. Stopped so the daily cap survives." : "No actions after the nudge. Stopped.",
      });
      if (result.content.trim()) push({ id: uid(), kind: "note", text: result.content.trim().slice(0, 700) });
      return;
    }

    history.push({ role: "assistant", content: `actions:${actions.map((action) => action.tool).join(",")}` });
    let files = useBary.getState().files;
    let ghost = useBary.getState().ghost;
    let done = false;
    let wrote = false;
    const notes: string[] = [];
    for (const action of actions) {
      const applied = applyAction(files, ghost, action, new Date().toISOString());
      files = applied.files;
      ghost = applied.ghost;
      notes.push(applied.result.detail);
      errors = applied.result.ok ? 0 : errors + 1;
      if ((action.tool === "write_file" || action.tool === "edit_file") && applied.result.ok) wrote = true;
      if (applied.result.done) done = true;
      push({ id: uid(), kind: "tool", tool: action.tool, detail: applied.result.detail.slice(0, 500), ok: applied.result.ok });
      if (errors >= 3) break;
    }
    useBary.setState({ files, ghost, activePath: files.find((file) => file.path === "index.html")?.path ?? files[0]?.path ?? null });
    const clipped = result.finishReason === "length" ? " Output hit the token cap — continue with edit_file." : "";
    history.push({ role: "user", content: `Results:\n${notes.join("\n")}`.slice(0, 4000) + clipped });

    if (errors >= 3) {
      push({ id: uid(), kind: "halt", text: "Three tool errors in a row. Stopped so the daily cap survives." });
      return;
    }
    if (done && !wrote && files.length === 0 && !nudged && /build|page|html|app|site|tracker|write/i.test(goal)) {
      nudged = true;
      history.push({ role: "user", content: "Reflex: you called done but the project is empty. Write the files." });
      push({ id: uid(), kind: "reflex", text: "Done was called on an empty project. Sending it back once." });
      continue;
    }
    if (done) {
      const summary = [...actions].reverse().find((action) => action.tool === "done");
      const text = summary && summary.tool === "done" ? summary.summary || "Done." : "Done.";
      push({ id: uid(), kind: "done", text });
      useBary.setState((current) => ({
        ghost: [...current.ghost, { id: uid(), at: new Date().toISOString(), kind: "success" as const, content: text.slice(0, 240) }].slice(-80),
      }));
      return;
    }
  }
  push({ id: uid(), kind: "halt", text: "Round cap reached. Raise rounds only if you can spare the requests." });
}

function pickAffordable(order: ProviderId[], goal: string, history: ChatMessage[]) {
  const state = useBary.getState();
  let skipped = "";
  for (const provider of order) {
    const cfg = { ...state.providers[provider] };
    if (provider === "openrouter" && state.settings.openrouterBoost) cfg.rpd = Math.max(cfg.rpd, 1000);
    // +2600 chars allowance for the system prompt, ghost memory, file manifest
    // and provider template overhead (gpt-oss adds ~60 tokens before counting) —
    // under-counting here is what lets a call surprise the per-minute token cap.
    const chars = goal.length + history.reduce((sum, message) => sum + message.content.length, 0) + 2600;
    const estTokens = estimateTokens(chars, clampedMaxTokens(provider, cfg.model, state.settings.maxTokens));
    const gate = allowCall(effectiveUsage(provider, cfg.model), cfg, estTokens, estimateNeurons(cfg, estTokens, state.settings.maxTokens));
    if (gate.ok) return { provider, reason: provider === order[0] ? "" : skipped };
    skipped = `${PROVIDER_LABEL[provider]} skipped: ${gate.reason}`;
  }
  return null;
}

function usageFor(id: ProviderId) {
  const state = useBary.getState();
  if (state.ledger.day === utcDay()) return state.ledger.providers[id];
  return { requests: 0, tokens: 0, neurons: 0, stamps: [] };
}

/** Gate against the right bucket: per-model for Groq, per-provider otherwise. */
function effectiveUsage(provider: ProviderId, model: string) {
  return bucketUsage(provider, usageFor(provider), model);
}

/** If every candidate is blocked only by a per-minute cap, when does the earliest window clear? */
function governorWaitMs(order: ProviderId[], goal: string, history: ChatMessage[]): number | null {
  const state = useBary.getState();
  const now = Date.now();
  let best: number | null = null;
  for (const provider of order) {
    const cfg = { ...state.providers[provider] };
    if (provider === "openrouter" && state.settings.openrouterBoost) cfg.rpd = Math.max(cfg.rpd, 1000);
    const chars = goal.length + history.reduce((sum, message) => sum + message.content.length, 0) + 2600;
    const estTokens = estimateTokens(chars, clampedMaxTokens(provider, cfg.model, state.settings.maxTokens));
    const usage = effectiveUsage(provider, cfg.model);
    const gate = allowCall(usage, cfg, estTokens, estimateNeurons(cfg, estTokens, state.settings.maxTokens));
    if (gate.ok || !/per-minute|minute cap/i.test(gate.reason)) continue;
    const stamps = usage.stamps.filter((stamp) => stamp.t >= now - 60_000);
    if (!stamps.length) continue;
    const wait = Math.min(...stamps.map((stamp) => stamp.t)) + 60_000 - now + 300;
    if (wait > 0) best = best === null ? wait : Math.min(best, wait);
  }
  return best;
}

function record(provider: ProviderId, model: string, promptTokens: number, completionTokens: number) {
  const now = Date.now();
  useBary.setState((state) => {
    const day = utcDay();
    const blank = { requests: 0, tokens: 0, neurons: 0, stamps: [] as { t: number; tokens: number; neurons: number }[] };
    const providers = state.ledger.day === day ? state.ledger.providers : {
      groq: { ...blank },
      openrouter: { ...blank },
      cloudflare: { ...blank },
      local: { ...blank },
    };
    const usage = providers[provider];
    const tokens = promptTokens + completionTokens;
    const neurons = estimateNeurons(state.providers[provider], promptTokens, completionTokens);
    const stamps = [...usage.stamps.filter((stamp) => stamp.t >= now - 60_000), { t: now, tokens, neurons }];
    const modelUsage = usage.models?.[model] ?? { requests: 0, tokens: 0, neurons: 0, stamps: [] as typeof stamps };
    const modelStamps = [...modelUsage.stamps.filter((stamp) => stamp.t >= now - 60_000), { t: now, tokens, neurons }];
    return {
      ledger: {
        day,
        providers: {
          ...providers,
          [provider]: {
            requests: usage.requests + 1,
            tokens: usage.tokens + tokens,
            neurons: usage.neurons + neurons,
            stamps,
            models: {
              ...(usage.models ?? {}),
              [model]: { requests: modelUsage.requests + 1, tokens: modelUsage.tokens + tokens, neurons: modelUsage.neurons + neurons, stamps: modelStamps },
            },
          },
        },
      },
    };
  });
}

async function dispatch(
  provider: ProviderId,
  cfg: ReturnType<typeof useBary.getState>["providers"][ProviderId],
  temp: number,
  maxTokens: number,
  messages: ChatMessage[],
  signal?: AbortSignal,
): Promise<CompleteResult> {
  const out = clampedMaxTokens(provider, cfg.model, maxTokens);
  if (provider === "local") {
    return callLocal({ baseUrl: cfg.baseUrl, apiKey: cfg.apiKey, model: cfg.model, temperature: temp, maxTokens: out, messages, signal });
  }
  return completeChat({
    data: { provider, apiKey: cfg.apiKey, accountId: cfg.accountId, model: cfg.model, temperature: temp, maxTokens: out, messages },
    signal,
  });
}

function systemPrompt(files: VFile[], ghost: ReturnType<typeof useBary.getState>["ghost"], provider: ProviderId, model: string): string {
  return [
    "You are Bary, a file harness. Change the project only with JSON actions. No prose, no markdown. You have no tools available — never emit tool calls, JSON text only.",
    '{"tool":"write_file","path":"index.html","content":"..."}',
    '{"tool":"read_file","path":"..."} {"tool":"edit_file","path":"...","find":"exact","replace":"exact"}',
    '{"tool":"list_files"} {"tool":"grep","query":"..."}',
    '{"tool":"remember","kind":"decision","content":"..."} {"tool":"done","summary":"one line"}',
    "Remember kinds: decision, failure, emergence, preference. Before done, remember any durable decision or failure from this run. Finish in few rounds. Write complete files. find must match once.",
    `Using ${provider} / ${model}.`,
    weightedGhost(ghost, 500),
    `Files:\n${manifest(files)}`,
  ].join("\n");
}

function compact(history: ChatMessage[]): ChatMessage[] {
  if (history.length <= 8) return history;
  return [history[0], ...history.slice(-6)];
}

export function rehearse() {
  const state = useBary.getState();
  if (state.running) return;
  const goal = state.goal.trim() || "A quiet one-page site";
  const safe = goal.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch] ?? ch);
  const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rehearsal</title><body style="margin:0;background:#141210;color:#f3eadc;font-family:Georgia,serif"><main style="max-width:36rem;margin:0 auto;padding:3rem 1.25rem"><p style="letter-spacing:.14em;text-transform:uppercase;font:600 .72rem/1 sans-serif;color:#e08a4f">Rehearsal</p><h1 style="font-weight:500;font-size:2.4rem;line-height:1.05;margin:.4rem 0 1rem">The harness wrote this without calling a model.</h1><p style="font-size:1.05rem;line-height:1.5;color:#a39886">${safe}</p></main></body></html>`;
  push({ id: uid(), kind: "you", text: goal });
  push({ id: uid(), kind: "note", text: "Rehearsal. No provider was called. This is the shape of a run, not a model." });
  push({
    id: uid(),
    kind: "round",
    provider: "local",
    model: "rehearsal",
    zone: "LOCAL",
    temp: "STABILIZE",
    reason: "Dry run, so you can see the loop before spending a request.",
  });
  const applied = applyAction(state.files, state.ghost, { tool: "write_file", path: "index.html", content: page }, new Date().toISOString());
  useBary.setState({ files: applied.files, activePath: "index.html", preview: true, tab: "files" });
  push({ id: uid(), kind: "tool", tool: "write_file", detail: applied.result.detail, ok: true });
  push({ id: uid(), kind: "done", text: "Rehearsal page is in Files. Add a key and run the same goal for a real pass." });
}

export async function runQuinn() {
  await side("quinn");
}

export async function runShake() {
  await side("shake");
}

async function side(kind: "quinn" | "shake") {
  const state = useBary.getState();
  if (state.running) return;
  const configured = (Object.keys(state.providers) as ProviderId[]).filter((id) => isConfigured(id, state.providers[id]));
  if (!configured.length) {
    push({ id: uid(), kind: "halt", text: "Quinn and Shake need a ready provider." });
    return;
  }
  controller = new AbortController();
  useBary.setState({ running: true, status: kind === "quinn" ? "Quinn" : "Shake" });
  try {
    if (kind === "quinn") await quinn(configured, controller.signal);
    else await shake(configured, controller.signal);
  } catch (error) {
    if (!controller.signal.aborted) push({ id: uid(), kind: "halt", text: errText(error, "") });
  } finally {
    controller = null;
    useBary.setState({ running: false });
  }
}

async function quinn(configured: ProviderId[], signal: AbortSignal) {
  const state = useBary.getState();
  const profile = analyze(state.goal || "review the project", 2);
  const ranked = rankProviders(profile, state.settings.route, state.settings.preferLocalForCode, configured);
  const choice = pickAffordable(ranked.order, state.goal, []);
  if (!choice) {
    push({ id: uid(), kind: "halt", text: "No budget left for a Quinn pass." });
    return;
  }
  const cfg = state.providers[choice.provider];
  const files = state.files.slice(0, 3).map((file) => `## ${file.path}\n${file.content.slice(0, 1500)}`).join("\n");
  const result = await dispatch(choice.provider, cfg, 0.2, Math.min(400, state.settings.maxTokens), [
    {
      role: "system",
      content: 'You are Quinn, a QA pass. Do not rewrite files. Reply with one JSON object: {"tool":"done","summary":"..."} or {"tool":"remember","kind":"failure","content":"..."}.',
    },
    { role: "user", content: `Goal: ${state.goal.slice(0, 400)}\n${files || "(empty project)"}` },
  ], signal);
  record(choice.provider, cfg.model, result.promptTokens, result.completionTokens);
  const actions = parseActions(result.content);
  if (!actions.length) {
    push({ id: uid(), kind: "note", text: result.content.slice(0, 700) || "Quinn returned nothing usable." });
    return;
  }
  let ghost = useBary.getState().ghost;
  for (const action of actions) {
    if (action.tool !== "remember" && action.tool !== "done") continue;
    const applied = applyAction(useBary.getState().files, ghost, action, new Date().toISOString());
    ghost = applied.ghost;
    if (action.tool === "done") push({ id: uid(), kind: "done", text: applied.result.detail });
    else push({ id: uid(), kind: "tool", tool: "remember", detail: applied.result.detail, ok: true });
  }
  useBary.setState({ ghost });
}

async function shake(configured: ProviderId[], signal: AbortSignal) {
  if (configured.length < 2) {
    push({ id: uid(), kind: "halt", text: "Shake needs two ready providers. It spends one request on each." });
    return;
  }
  const state = useBary.getState();
  const affordable = configured.filter((id) => pickAffordable([id], state.goal, []));
  if (affordable.length < 2) {
    push({ id: uid(), kind: "halt", text: "Shake needs two providers that still have budget today." });
    return;
  }
  const [leftId, rightId] = affordable.slice(0, 2);
  const prompt = `In 70 words, which files would you create for this task and what is the risk? No code.\n${state.goal.slice(0, 500)}`;
  const messages: ChatMessage[] = [
    { role: "system", content: "Answer briefly. No JSON." },
    { role: "user", content: prompt },
  ];
  const [left, right] = await Promise.all([
    dispatch(leftId, state.providers[leftId], 0.4, 220, messages, signal),
    dispatch(rightId, state.providers[rightId], 0.4, 220, messages, signal),
  ]);
  record(leftId, state.providers[leftId].model, left.promptTokens, left.completionTokens);
  record(rightId, state.providers[rightId].model, right.promptTokens, right.completionTokens);
  push({
    id: uid(),
    kind: "globe",
    leftName: `${PROVIDER_LABEL[leftId]} · ${state.providers[leftId].model}`,
    rightName: `${PROVIDER_LABEL[rightId]} · ${state.providers[rightId].model}`,
    left: left.content.slice(0, 900),
    right: right.content.slice(0, 900),
    consensus: consensus(left.content, right.content),
  });
}

function consensus(a: string, b: string): string {
  const words = (text: string) => new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 4));
  const left = words(a);
  const shared = [...words(b)].filter((word) => left.has(word)).slice(0, 8);
  return shared.length ? `Shared themes: ${shared.join(", ")}` : "No shared theme words. Read both and pick.";
}

export async function testProvider(id: ProviderId): Promise<string> {
  const state = useBary.getState();
  if (state.running) return "A run is already going.";
  const cfg = state.providers[id];
  if (!isConfigured(id, cfg)) return "Finish the fields for this provider first.";
  const limits = { ...cfg };
  if (id === "openrouter" && state.settings.openrouterBoost) limits.rpd = Math.max(limits.rpd, 1000);
  const gate = allowCall(effectiveUsage(id, cfg.model), limits, 320, estimateNeurons(limits, 64, 256));
  if (!gate.ok) return gate.reason;
  useBary.setState({ running: true, status: "Testing key" });
  try {
    // 256, not 32: reasoning models (gpt-oss) can spend a tiny budget thinking and return nothing.
    const result = await dispatch(id, cfg, 0, 256, [{ role: "user", content: "Reply with exactly: ready" }]);
    record(id, cfg.model, result.promptTokens, result.completionTokens);
    const said = result.content.trim().slice(0, 140) || "(empty reply)";
    return `Reached ${cfg.model}. It said: ${said}`;
  } catch (error) {
    return errText(error, cfg.apiKey);
  } finally {
    useBary.setState({ running: false, status: "" });
  }
}
