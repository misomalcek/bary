import { r as __toESM } from "../_runtime.mjs";
import { d as require_jsx_runtime, f as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Plus, c as Files, i as ScrollText, l as Download, n as Trash2, o as Play, r as Square, s as KeyRound, u as Crosshair } from "../_libs/lucide-react.mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { t as create } from "../_libs/zustand.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-BEk4xNZ8.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Mark({ className = "size-8" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 32 32",
		className,
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "9",
				cy: "16",
				r: "4",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.5"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "23",
				cy: "16",
				r: "4",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.5"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "16",
				cy: "16",
				r: "2.2",
				className: "fill-copper"
			})
		]
	});
}
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var button = cva("inline-flex items-center justify-center gap-2 rounded-md font-medium transition-opacity duration-200 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper", {
	variants: {
		variant: {
			solid: "bg-copper text-copper-ink hover:opacity-90",
			ghost: "bg-transparent text-fg hover:bg-surface-2",
			line: "border border-line bg-surface text-fg hover:border-copper",
			danger: "bg-transparent text-danger hover:bg-surface-2"
		},
		size: {
			md: "min-h-11 px-4 text-sm",
			sm: "min-h-11 px-3 text-sm"
		}
	},
	defaultVariants: {
		variant: "solid",
		size: "md"
	}
});
function Button({ className, variant, size, type = "button", ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type,
		className: cn(button({
			variant,
			size
		}), className),
		...props
	});
}
/** Free-plan caps as checked 17 Dec 2026. The console wins — these are editable. */
var CAPS = {
	groq: {
		rpm: 10,
		rpd: 100,
		tpm: 8e3,
		tpd: 2e5
	},
	openrouter: {
		rpm: 20,
		rpd: 50,
		rpdBoost: 1e3
	},
	cloudflare: {
		rpm: 300,
		neuronsPerDay: 1e4
	}
};
var PROVIDER_LABEL = {
	groq: "Groq",
	openrouter: "OpenRouter",
	cloudflare: "Cloudflare",
	local: "Local"
};
var MODEL_HINTS = {
	groq: [
		{
			id: "openai/gpt-oss-20b",
			note: "Default. Fast enough for edits."
		},
		{
			id: "openai/gpt-oss-120b",
			note: "Heavier. Same free cap."
		},
		{
			id: "qwen/qwen3.8-27b",
			note: "Same free cap."
		}
	],
	openrouter: [
		{
			id: "google/gemma-4-26b-a4b-it:free",
			note: "Follows short JSON well."
		},
		{
			id: "z-ai/glm-5.3:free",
			note: "Long context. Spend it on hard tasks."
		},
		{
			id: "scaledown/toolcall-fast:free",
			note: "Built to call tools."
		},
		{
			id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
			note: "Reasoning, slower."
		}
	],
	cloudflare: [
		{
			id: "@cf/openai/gpt-oss-20b",
			note: "Cheaper neurons than 120B.",
			neuronInPerM: 18182,
			neuronOutPerM: 27273
		},
		{
			id: "@cf/openai/gpt-oss-120b",
			note: "Burns the 10k daily neurons quickly.",
			neuronInPerM: 31818,
			neuronOutPerM: 68182
		},
		{
			id: "@cf/meta/llama-3.1-8b-instruct",
			note: "Small. Neuron rate is an estimate.",
			neuronInPerM: 12e3,
			neuronOutPerM: 2e4
		}
	],
	local: [{
		id: "llama3.2",
		note: "Whatever your server actually serves."
	}]
};
function emptyUsage() {
	return {
		requests: 0,
		tokens: 0,
		neurons: 0,
		stamps: []
	};
}
function defaultProvider(id) {
	const hint = MODEL_HINTS[id][0];
	if (id === "groq") return {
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
		neuronOutPerM: 0
	};
	if (id === "openrouter") return {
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
		neuronOutPerM: 0
	};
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
			neuronOutPerM: cf.neuronOutPerM ?? 27273
		};
	}
	return {
		apiKey: "",
		accountId: "",
		baseUrl: "http://127.0.0.1:11434/v1",
		model: hint.id,
		rpm: 0,
		rpd: 0,
		tpm: 0,
		tpd: 0,
		neuronsPerDay: 0,
		neuronInPerM: 0,
		neuronOutPerM: 0
	};
}
function defaultProviders() {
	return {
		groq: defaultProvider("groq"),
		openrouter: defaultProvider("openrouter"),
		cloudflare: defaultProvider("cloudflare"),
		local: defaultProvider("local")
	};
}
function defaultSettings() {
	return {
		route: "weaver",
		maxRounds: 6,
		maxTokens: 1200,
		preferLocalForCode: true,
		openrouterBoost: false
	};
}
function defaultLedger(day = utcDay()) {
	return {
		day,
		providers: {
			groq: emptyUsage(),
			openrouter: emptyUsage(),
			cloudflare: emptyUsage(),
			local: emptyUsage()
		}
	};
}
function utcDay(now = /* @__PURE__ */ new Date()) {
	return now.toISOString().slice(0, 10);
}
var PROVIDER_ORDER = [
	"groq",
	"openrouter",
	"cloudflare",
	"local"
];
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var MODEL_RE = /^[@a-zA-Z0-9_.:/-]{1,120}$/;
function fail(message) {
	throw new Error(message);
}
var completeChat = createServerFn({ method: "POST" }).validator((data) => {
	if (!data || typeof data !== "object") fail("Missing request.");
	if (data.provider !== "groq" && data.provider !== "openrouter" && data.provider !== "cloudflare") fail("That provider is not relayed.");
	const apiKey = String(data.apiKey ?? "").trim();
	if (apiKey.length < 8 || apiKey.length > 400 || /[\r\n]/.test(apiKey)) fail("Key looks wrong.");
	const model = String(data.model ?? "").trim();
	if (!MODEL_RE.test(model)) fail("Model id is not allowed.");
	const accountId = String(data.accountId ?? "").trim();
	if (data.provider === "cloudflare" && !/^[a-f0-9]{32}$/i.test(accountId)) fail("Cloudflare account id should be 32 hex characters.");
	if (!Array.isArray(data.messages) || data.messages.length === 0 || data.messages.length > 24) fail("Message list is the wrong size.");
	const messages = data.messages.map((message) => {
		if (!message || message.role !== "system" && message.role !== "user" && message.role !== "assistant") fail("Bad message role.");
		const content = String(message.content ?? "");
		if (content.length > 14e3) fail("A message is too long for a free-tier call.");
		return {
			role: message.role,
			content
		};
	});
	const maxTokens = Math.min(2048, Math.max(64, Number(data.maxTokens) || 1200));
	const temperature = Math.min(1, Math.max(0, Number(data.temperature) || 0));
	return {
		provider: data.provider,
		apiKey,
		accountId,
		model,
		temperature,
		maxTokens,
		messages
	};
}).handler(createSsrRpc("fbf3a5584a7fb5198be32cf2849bddaa29c370c00cf625774ae23384396990fb"));
function firstChoice(parsed) {
	if (!parsed || typeof parsed !== "object") return null;
	const choices = parsed.choices;
	if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") return null;
	return choices[0];
}
function readContent(choice) {
	const message = choice?.message;
	if (!message || typeof message !== "object") return "";
	const content = message.content;
	if (typeof content === "string") return content;
	if (Array.isArray(content)) return content.map((part) => {
		if (typeof part === "string") return part;
		if (part && typeof part === "object" && typeof part.text === "string") return part.text;
		return "";
	}).join("");
	return "";
}
function readUsage(parsed, side) {
	if (!parsed || typeof parsed !== "object") return 0;
	const usage = parsed.usage;
	if (!usage || typeof usage !== "object") return 0;
	const record = usage;
	const key = side === "prompt" ? record.prompt_tokens ?? record.input_tokens : record.completion_tokens ?? record.output_tokens;
	return typeof key === "number" && Number.isFinite(key) ? key : 0;
}
function readError(parsed) {
	if (!parsed || typeof parsed !== "object") return "";
	const record = parsed;
	if (typeof record.error === "string") return record.error.slice(0, 300);
	if (record.error && typeof record.error === "object" && typeof record.error.message === "string") return record.error.message.slice(0, 300);
	if (Array.isArray(record.errors) && record.errors[0] && typeof record.errors[0] === "object") {
		const message = record.errors[0].message;
		if (typeof message === "string") return message.slice(0, 300);
	}
	return "";
}
async function callLocal(input) {
	const base = input.baseUrl.trim().replace(/\/$/, "");
	if (!/^https?:\/\//.test(base)) throw new Error("Local base URL must start with http:// or https://.");
	const url = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
	const headers = { "Content-Type": "application/json" };
	if (input.apiKey.trim()) headers.Authorization = `Bearer ${input.apiKey.trim()}`;
	let response;
	try {
		response = await fetch(url, {
			method: "POST",
			headers,
			body: JSON.stringify({
				model: input.model,
				messages: input.messages,
				temperature: input.temperature,
				max_tokens: input.maxTokens
			}),
			signal: input.signal
		});
	} catch {
		throw new Error("The browser could not reach that local endpoint. Use the computer’s LAN address, not localhost, if you are on a phone. Ollama also needs OLLAMA_ORIGINS to allow this site.");
	}
	const raw = await response.text();
	let parsed = null;
	try {
		parsed = raw ? JSON.parse(raw) : null;
	} catch {
		parsed = null;
	}
	if (!response.ok) throw new Error(readError(parsed) || `Local endpoint returned HTTP ${response.status}.`);
	const choice = firstChoice(parsed);
	return {
		content: readContent(choice),
		finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : "",
		promptTokens: readUsage(parsed, "prompt"),
		completionTokens: readUsage(parsed, "completion")
	};
}
var LOCAL_CEILING = .25;
var CLOUD_FLOOR = .65;
var CRITICAL = [
	"decision",
	"failure",
	"emergence"
];
function analyze(goal, depth) {
	const lower = goal.toLowerCase();
	const signals = [
		goal.length > 500,
		depth > 6,
		/analyze|compare|design|architect|explain why|refactor/.test(lower),
		/implement|write a function|create a class|\bbuild\b/.test(lower),
		(goal.match(/\?/g) ?? []).length > 2,
		/best practice|trade-off|pros and cons/.test(lower),
		depth > 10,
		goal.includes("```")
	];
	const score = signals.filter(Boolean).length / signals.length;
	return {
		score,
		isCode: /code|function|implement|fix|debug|compile|syntax|html|css|component/.test(lower) || goal.includes("```"),
		isReasoning: /why|explain|analyze|compare|evaluate|strategy|design|plan|architecture/.test(lower),
		isCreative: /brainstorm|idea|creative|imagine|what if|alternative|explore/.test(lower),
		zone: score < LOCAL_CEILING ? "local" : score > CLOUD_FLOOR ? "cloud" : "weaver",
		temp: detectTemp(lower)
	};
}
function detectTemp(lower) {
	if (/fix|bug|error|compile|exact|specific/.test(lower)) return "stabilize";
	if (/brainstorm|idea|creative|explore|what if|imagine|alternative/.test(lower)) return "ignite";
	return "weave";
}
function temperature(mode) {
	if (mode === "stabilize") return .2;
	if (mode === "ignite") return .8;
	return .4;
}
function isConfigured(id, cfg) {
	if (!cfg.model.trim()) return false;
	if (id === "local") return /^https?:\/\//.test(cfg.baseUrl.trim());
	if (id === "cloudflare") return cfg.apiKey.trim().length >= 8 && /^[a-f0-9]{32}$/i.test(cfg.accountId.trim());
	return cfg.apiKey.trim().length >= 8;
}
function rankProviders(profile, route, preferLocalForCode, configured) {
	if (route !== "weaver") {
		const rest = configured.filter((id) => id !== route);
		return {
			order: configured.includes(route) ? [route, ...rest] : rest,
			zone: profile.zone,
			reason: configured.includes(route) ? `Pinned to ${route}.` : `Pinned provider is not ready, so the weaver will use whoever is.`
		};
	}
	const wantsLocal = configured.includes("local") && (profile.zone === "local" || profile.isCode && preferLocalForCode && profile.zone !== "cloud");
	const wantsLong = profile.zone === "cloud" || profile.isReasoning && !profile.isCode;
	const preferred = [];
	if (wantsLocal) preferred.push("local");
	preferred.push(...wantsLong ? [
		"openrouter",
		"cloudflare",
		"groq"
	] : [
		"groq",
		"cloudflare",
		"openrouter"
	]);
	if (!wantsLocal) preferred.push("local");
	const seen = /* @__PURE__ */ new Set();
	const order = preferred.filter((id) => {
		if (!configured.includes(id) || seen.has(id)) return false;
		seen.add(id);
		return true;
	});
	const reason = wantsLocal ? "Code task under the cloud floor — local first, then the free clouds." : wantsLong ? "This sits in the cloud zone — long-context free models first, Groq as the fast fallback." : "Ordinary edit — Groq first. It is the fastest free loop and the cap is per request.";
	return {
		order,
		zone: wantsLocal && profile.zone === "weaver" ? "local" : profile.zone,
		reason
	};
}
function allowCall(usage, cfg, estTokens, estNeurons, now = Date.now()) {
	const windowStart = now - 6e4;
	const recent = usage.stamps.filter((s) => s.t >= windowStart);
	if (cfg.rpm > 0 && recent.length >= cfg.rpm) return {
		ok: false,
		reason: `Minute cap reached (${cfg.rpm} requests). Wait under a minute.`
	};
	if (cfg.rpd > 0 && usage.requests >= cfg.rpd) return {
		ok: false,
		reason: `Daily request cap reached (${cfg.rpd}). Resets 00:00 UTC.`
	};
	const recentTokens = recent.reduce((n, s) => n + s.tokens, 0);
	if (cfg.tpm > 0 && recentTokens + estTokens > cfg.tpm) return {
		ok: false,
		reason: "This call would cross the per-minute token cap. Wait a minute, or shorten the project."
	};
	if (cfg.tpd > 0 && usage.tokens + estTokens > cfg.tpd) return {
		ok: false,
		reason: `Daily token cap reached (${cfg.tpd}). Resets 00:00 UTC.`
	};
	if (cfg.neuronsPerDay > 0 && usage.neurons + estNeurons > cfg.neuronsPerDay) return {
		ok: false,
		reason: "Cloudflare neuron budget for today is spent. Resets 00:00 UTC."
	};
	return {
		ok: true,
		reason: ""
	};
}
function estimateTokens(chars, maxTokens) {
	return Math.ceil(chars / 4) + maxTokens;
}
function estimateNeurons(cfg, promptTokens, completionTokens) {
	if (cfg.neuronInPerM <= 0 && cfg.neuronOutPerM <= 0) return 0;
	return promptTokens / 1e6 * cfg.neuronInPerM + completionTokens / 1e6 * cfg.neuronOutPerM;
}
function nextReflex(actionCount, alreadyNudged, consecutiveErrors) {
	if (consecutiveErrors >= 3) return "stop";
	if (actionCount === 0 && !alreadyNudged) return "nudge";
	if (actionCount === 0 && alreadyNudged) return "stop";
	return "proceed";
}
function weightedGhost(entries, maxChars) {
	let out = "Project memory:\n";
	const push = (entry) => {
		const line = `- ${entry.kind}: ${entry.content.trim()}\n`;
		if (out.length + line.length > maxChars) return false;
		out += line;
		return true;
	};
	for (const entry of entries) if (CRITICAL.includes(entry.kind) && !push(entry)) break;
	const recent = entries.filter((e) => !CRITICAL.includes(e.kind)).slice(-15);
	for (const entry of recent) if (!push(entry)) break;
	return out.trim();
}
function safePath(input) {
	const path = input.trim().replace(/^\/+/, "");
	if (!path || path.length > 120) return null;
	if (path.includes("..") || path.includes("\\") || path.includes("\0")) return null;
	if (!/^[a-zA-Z0-9._/-]+$/.test(path)) return null;
	return path;
}
var KINDS$1 = /* @__PURE__ */ new Set([
	"decision",
	"failure",
	"emergence",
	"preference",
	"success",
	"project"
]);
function asString(value, max) {
	if (typeof value !== "string") return "";
	return value.slice(0, max);
}
function parseActions(text) {
	const found = extractJson(text.replace(/<think>[\s\S]*?<\/think>/gi, ""));
	const actions = [];
	const visit = (value) => {
		if (Array.isArray(value)) {
			for (const item of value) visit(item);
			return;
		}
		if (!value || typeof value !== "object") return;
		const record = value;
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
function toAction(record) {
	const tool = record.tool;
	if (tool === "list_files") return { tool };
	if (tool === "read_file") return {
		tool,
		path: asString(record.path, 180)
	};
	if (tool === "write_file") return {
		tool,
		path: asString(record.path, 180),
		content: asString(record.content, 6e4)
	};
	if (tool === "edit_file") return {
		tool,
		path: asString(record.path, 180),
		find: asString(record.find, 8e3),
		replace: asString(record.replace, 2e4)
	};
	if (tool === "grep") return {
		tool,
		query: asString(record.query, 200)
	};
	if (tool === "remember") {
		const kind = record.kind;
		if (typeof kind !== "string" || !KINDS$1.has(kind)) return null;
		return {
			tool,
			kind,
			content: asString(record.content, 400)
		};
	}
	if (tool === "done") return {
		tool,
		summary: asString(record.summary, 400)
	};
	return null;
}
function extractJson(text) {
	const values = [];
	const fence = /```(?:json)?\s*([\s\S]*?)```/g;
	let match;
	while (match = fence.exec(text)) pushParsed(values, match[1] ?? "");
	for (let i = 0; i < text.length; i += 1) {
		if (text[i] !== "{") continue;
		const end = scanObject(text, i);
		if (end < 0) continue;
		pushParsed(values, text.slice(i, end + 1));
		i = end;
	}
	return values;
}
function pushParsed(out, raw) {
	try {
		out.push(JSON.parse(raw));
	} catch {}
}
function scanObject(text, start) {
	let depth = 0;
	let inString = false;
	let escape = false;
	for (let i = start; i < text.length; i += 1) {
		const ch = text[i];
		if (inString) {
			if (escape) escape = false;
			else if (ch === "\\") escape = true;
			else if (ch === "\"") inString = false;
			continue;
		}
		if (ch === "\"") inString = true;
		else if (ch === "{") depth += 1;
		else if (ch === "}") {
			depth -= 1;
			if (depth === 0) return i;
		}
	}
	return -1;
}
function applyAction(files, ghost, action, nowIso) {
	if (action.tool === "list_files") {
		const detail = files.length ? files.map((file) => `${file.path} (${file.content.length} chars)`).join(", ") : "Project is empty.";
		return {
			files,
			ghost,
			result: {
				ok: true,
				tool: action.tool,
				detail
			}
		};
	}
	if (action.tool === "grep") {
		const query = action.query.trim().toLowerCase();
		if (!query) return {
			files,
			ghost,
			result: {
				ok: false,
				tool: action.tool,
				detail: "Empty query."
			}
		};
		const hits = [];
		for (const file of files) file.content.split("\n").forEach((line, index) => {
			if (line.toLowerCase().includes(query) && hits.length < 20) hits.push(`${file.path}:${index + 1}: ${line.trim().slice(0, 160)}`);
		});
		return {
			files,
			ghost,
			result: {
				ok: true,
				tool: action.tool,
				detail: hits.length ? hits.join("\n") : "No matches."
			}
		};
	}
	if (action.tool === "remember") {
		const content = action.content.trim();
		if (!content) return {
			files,
			ghost,
			result: {
				ok: false,
				tool: action.tool,
				detail: "Nothing to remember."
			}
		};
		const entry = {
			id: `g-${ghost.length}-${content.length}`,
			at: nowIso,
			kind: action.kind,
			content
		};
		return {
			files,
			ghost: [...ghost, entry].slice(-80),
			result: {
				ok: true,
				tool: action.tool,
				detail: `Remembered a ${action.kind}.`
			}
		};
	}
	if (action.tool === "done") {
		const summary = action.summary.trim() || "Stopped.";
		return {
			files,
			ghost,
			result: {
				ok: true,
				tool: action.tool,
				detail: summary,
				done: true
			}
		};
	}
	const path = safePath("path" in action ? action.path : "");
	if (!path) return {
		files,
		ghost,
		result: {
			ok: false,
			tool: action.tool,
			detail: "Path is not allowed."
		}
	};
	if (action.tool === "read_file") {
		const file = files.find((item) => item.path === path);
		if (!file) return {
			files,
			ghost,
			result: {
				ok: false,
				tool: action.tool,
				detail: `${path} does not exist.`
			}
		};
		const body = file.content.length > 2500 ? `${file.content.slice(0, 2500)}\n…clipped` : file.content;
		return {
			files,
			ghost,
			result: {
				ok: true,
				tool: action.tool,
				detail: body || "(empty file)"
			}
		};
	}
	if (action.tool === "write_file") {
		const next = files.filter((item) => item.path !== path);
		next.push({
			path,
			content: action.content
		});
		next.sort((a, b) => a.path.localeCompare(b.path));
		return {
			files: next,
			ghost,
			result: {
				ok: true,
				tool: action.tool,
				detail: `Wrote ${path} (${action.content.length} chars).`
			}
		};
	}
	const file = files.find((item) => item.path === path);
	if (!file) return {
		files,
		ghost,
		result: {
			ok: false,
			tool: action.tool,
			detail: `${path} does not exist.`
		}
	};
	if (!action.find) return {
		files,
		ghost,
		result: {
			ok: false,
			tool: action.tool,
			detail: "find is empty."
		}
	};
	const count = file.content.split(action.find).length - 1;
	if (count === 0) return {
		files,
		ghost,
		result: {
			ok: false,
			tool: action.tool,
			detail: `find text is not in ${path}.`
		}
	};
	if (count > 1) return {
		files,
		ghost,
		result: {
			ok: false,
			tool: action.tool,
			detail: "find matched more than once. Include more context."
		}
	};
	const content = file.content.replace(action.find, action.replace);
	return {
		files: files.map((item) => item.path === path ? {
			path,
			content
		} : item),
		ghost,
		result: {
			ok: true,
			tool: action.tool,
			detail: `Edited ${path}.`
		}
	};
}
function manifest(files) {
	if (!files.length) return "(empty project)";
	return files.map((file) => `${file.path} ${file.content.length}c`).join("\n");
}
function previewDocument(files) {
	const htmlFile = files.find((file) => file.path === "index.html") ?? files.find((file) => file.path.endsWith(".html"));
	if (!htmlFile) {
		const md = files.find((file) => file.path.endsWith(".md"));
		if (!md) return null;
		const escaped = md.content.replace(/[&<>]/g, (ch) => ({
			"&": "&",
			"<": "<",
			">": ">"
		})[ch] ?? ch);
		return `<!doctype html><meta charset="utf-8"><title>${md.path}</title><body style="margin:0;background:#141210;color:#f3eadc;font:16px/1.5 Georgia,serif;padding:24px"><pre style="white-space:pre-wrap">${escaped}</pre>`;
	}
	let html = htmlFile.content;
	const css = files.find((file) => file.path === "style.css" || file.path === "styles.css");
	const js = files.find((file) => file.path === "script.js" || file.path === "main.js");
	if (css && html.includes("</head>") && !html.includes(css.content.slice(0, 24))) html = html.replace("</head>", `<style>${css.content}</style></head>`);
	if (js && html.includes("</body>") && !html.includes(js.content.slice(0, 24))) html = html.replace("</body>", `<script>${js.content}<\/script></body>`);
	return html;
}
var KEY = "bary.v1";
function emptyPersisted() {
	return {
		goal: "",
		settings: defaultSettings(),
		providers: defaultProviders(),
		ledger: defaultLedger(),
		ghost: [],
		files: [],
		events: [],
		activePath: null
	};
}
var useBary = create((set) => ({
	...emptyPersisted(),
	tab: "bench",
	running: false,
	status: "",
	preview: false,
	armReset: false,
	setTab: (tab) => set({ tab }),
	setGoal: (goal) => set({ goal }),
	patchSettings: (patch) => set((state) => ({ settings: {
		...state.settings,
		...patch
	} })),
	patchProvider: (id, patch) => set((state) => ({ providers: {
		...state.providers,
		[id]: {
			...state.providers[id],
			...patch
		}
	} })),
	setUsed: (id, requests) => set((state) => {
		const day = utcDay();
		const ledger = state.ledger.day === day ? state.ledger : defaultLedger(day);
		const safe = Math.max(0, Math.min(1e5, Math.floor(requests) || 0));
		return { ledger: {
			day,
			providers: {
				...ledger.providers,
				[id]: {
					...ledger.providers[id],
					requests: safe
				}
			}
		} };
	}),
	setFile: (path, content) => set((state) => ({ files: state.files.map((file) => file.path === path ? {
		path,
		content
	} : file) })),
	addFile: (path) => set((state) => {
		if (state.files.some((file) => file.path === path)) return {
			activePath: path,
			tab: "files"
		};
		return {
			files: [...state.files, {
				path,
				content: ""
			}],
			activePath: path,
			tab: "files"
		};
	}),
	removeFile: (path) => set((state) => {
		const files = state.files.filter((file) => file.path !== path);
		return {
			files,
			activePath: state.activePath === path ? files[0]?.path ?? null : state.activePath
		};
	}),
	setActive: (path) => set({
		activePath: path,
		tab: "files"
	}),
	setPreview: (preview) => set({ preview }),
	armOrReset: () => set((state) => {
		if (!state.armReset) return { armReset: true };
		return {
			...emptyPersisted(),
			providers: state.providers,
			settings: state.settings,
			ghost: state.ghost,
			ledger: state.ledger,
			armReset: false,
			tab: "bench"
		};
	}),
	clearTrace: () => set({ events: [] }),
	addGhost: (entry) => set((state) => ({ ghost: [...state.ghost, entry].slice(-80) })),
	removeGhost: (id) => set((state) => ({ ghost: state.ghost.filter((entry) => entry.id !== id) }))
}));
function hydrateBary() {
	if (typeof localStorage === "undefined") return;
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return;
		const parsed = JSON.parse(raw);
		const base = emptyPersisted();
		useBary.setState({
			goal: typeof parsed.goal === "string" ? parsed.goal : base.goal,
			settings: {
				...base.settings,
				...parsed.settings ?? {}
			},
			providers: mergeProviders(base.providers, parsed.providers),
			ledger: parsed.ledger?.day && parsed.ledger.providers ? parsed.ledger : base.ledger,
			ghost: Array.isArray(parsed.ghost) ? parsed.ghost.slice(-80) : [],
			files: Array.isArray(parsed.files) ? parsed.files.slice(0, 40) : [],
			events: Array.isArray(parsed.events) ? parsed.events.slice(-80) : [],
			activePath: typeof parsed.activePath === "string" ? parsed.activePath : null
		});
	} catch {}
}
function mergeProviders(base, incoming) {
	if (!incoming) return base;
	const next = { ...base };
	Object.keys(base).forEach((id) => {
		if (incoming[id]) next[id] = {
			...base[id],
			...incoming[id]
		};
	});
	return next;
}
function persistBary(state) {
	if (typeof localStorage === "undefined") return;
	const data = {
		goal: state.goal,
		settings: state.settings,
		providers: state.providers,
		ledger: state.ledger,
		ghost: state.ghost,
		files: state.files,
		events: state.events,
		activePath: state.activePath
	};
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
	} catch {}
}
var controller = null;
function stopRun() {
	controller?.abort();
}
function uid() {
	return `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
function push(event) {
	useBary.setState((state) => ({
		events: [...state.events, event].slice(-80),
		status: statusFor(event, state.status)
	}));
}
function statusFor(event, previous) {
	if (event.kind === "round") return `${PROVIDER_LABEL[event.provider]} · ${event.model}`;
	if (event.kind === "tool") return event.detail.slice(0, 80);
	if (event.kind === "halt" || event.kind === "done" || event.kind === "reflex" || event.kind === "note") return event.text.slice(0, 80);
	return previous;
}
function errText(error, secret) {
	const message = error instanceof Error ? error.message : error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : "The call failed.";
	return secret ? message.split(secret).join("…") : message;
}
async function runGoal() {
	const start = useBary.getState();
	if (start.running) return;
	const goal = start.goal.trim();
	if (!goal) {
		push({
			id: uid(),
			kind: "halt",
			text: "Write a goal first."
		});
		return;
	}
	controller = new AbortController();
	useBary.setState({
		running: true,
		status: "Routing"
	});
	push({
		id: uid(),
		kind: "you",
		text: goal
	});
	if (/\b(always|never)\b/i.test(goal)) useBary.setState((state) => ({ ghost: [...state.ghost, {
		id: uid(),
		at: (/* @__PURE__ */ new Date()).toISOString(),
		kind: "preference",
		content: goal.slice(0, 200)
	}].slice(-80) }));
	try {
		await loop(goal, controller.signal);
	} catch (error) {
		if (!controller.signal.aborted) push({
			id: uid(),
			kind: "halt",
			text: errText(error, "")
		});
	} finally {
		controller = null;
		useBary.setState({ running: false });
	}
}
async function loop(goal, signal) {
	const history = [{
		role: "user",
		content: goal
	}];
	let nudged = false;
	let errors = 0;
	const maxRounds = useBary.getState().settings.maxRounds;
	for (let round = 1; round <= maxRounds; round += 1) {
		if (signal.aborted) {
			push({
				id: uid(),
				kind: "halt",
				text: "Stopped."
			});
			return;
		}
		const state = useBary.getState();
		const profile = analyze(goal, history.length);
		const configured = Object.keys(state.providers).filter((id) => isConfigured(id, state.providers[id]));
		if (!configured.length) {
			push({
				id: uid(),
				kind: "halt",
				text: "No provider is ready. Add a key under Keys, or rehearse the loop without a model."
			});
			return;
		}
		const ranked = rankProviders(profile, state.settings.route, state.settings.preferLocalForCode, configured);
		const choice = pickAffordable(ranked.order, goal, history);
		if (!choice) {
			push({
				id: uid(),
				kind: "halt",
				text: "Every ready provider is at its free-tier cap. Counters reset at 00:00 UTC."
			});
			return;
		}
		const cfg = state.providers[choice.provider];
		push({
			id: uid(),
			kind: "round",
			provider: choice.provider,
			model: cfg.model,
			zone: ranked.zone.toUpperCase(),
			temp: profile.temp.toUpperCase(),
			reason: choice.reason ? `${ranked.reason} ${choice.reason}` : ranked.reason
		});
		const messages = [{
			role: "system",
			content: systemPrompt(state.files, state.ghost, choice.provider, cfg.model)
		}, ...compact(history)];
		let result;
		try {
			result = await dispatch(choice.provider, cfg, temperature(profile.temp), state.settings.maxTokens, messages, signal);
		} catch (error) {
			if (signal.aborted) {
				push({
					id: uid(),
					kind: "halt",
					text: "Stopped."
				});
				return;
			}
			push({
				id: uid(),
				kind: "halt",
				text: errText(error, cfg.apiKey)
			});
			return;
		}
		record(choice.provider, result.promptTokens, result.completionTokens);
		const actions = parseActions(result.content);
		const reflex = nextReflex(actions.length, nudged, errors);
		if (reflex === "nudge") {
			nudged = true;
			history.push({
				role: "assistant",
				content: result.content.slice(0, 400)
			});
			history.push({
				role: "user",
				content: "Reflex: no actions found. Reply with JSON actions only. Write the files, then done."
			});
			push({
				id: uid(),
				kind: "reflex",
				text: "No actions in that reply. One nudge, then it stops."
			});
			continue;
		}
		if (reflex === "stop") {
			push({
				id: uid(),
				kind: "halt",
				text: errors >= 3 ? "Three tool errors in a row. Stopped so the daily cap survives." : "No actions after the nudge. Stopped."
			});
			if (result.content.trim()) push({
				id: uid(),
				kind: "note",
				text: result.content.trim().slice(0, 700)
			});
			return;
		}
		history.push({
			role: "assistant",
			content: `actions:${actions.map((action) => action.tool).join(",")}`
		});
		let files = useBary.getState().files;
		let ghost = useBary.getState().ghost;
		let done = false;
		let wrote = false;
		const notes = [];
		for (const action of actions) {
			const applied = applyAction(files, ghost, action, (/* @__PURE__ */ new Date()).toISOString());
			files = applied.files;
			ghost = applied.ghost;
			notes.push(applied.result.detail);
			errors = applied.result.ok ? 0 : errors + 1;
			if ((action.tool === "write_file" || action.tool === "edit_file") && applied.result.ok) wrote = true;
			if (applied.result.done) done = true;
			push({
				id: uid(),
				kind: "tool",
				tool: action.tool,
				detail: applied.result.detail.slice(0, 500),
				ok: applied.result.ok
			});
			if (errors >= 3) break;
		}
		useBary.setState({
			files,
			ghost,
			activePath: files.find((file) => file.path === "index.html")?.path ?? files[0]?.path ?? null
		});
		const clipped = result.finishReason === "length" ? " Output hit the token cap — continue with edit_file." : "";
		history.push({
			role: "user",
			content: `Results:\n${notes.join("\n")}`.slice(0, 4e3) + clipped
		});
		if (errors >= 3) {
			push({
				id: uid(),
				kind: "halt",
				text: "Three tool errors in a row. Stopped so the daily cap survives."
			});
			return;
		}
		if (done && !wrote && files.length === 0 && !nudged && /build|page|html|app|site|tracker|write/i.test(goal)) {
			nudged = true;
			history.push({
				role: "user",
				content: "Reflex: you called done but the project is empty. Write the files."
			});
			push({
				id: uid(),
				kind: "reflex",
				text: "Done was called on an empty project. Sending it back once."
			});
			continue;
		}
		if (done) {
			const summary = [...actions].reverse().find((action) => action.tool === "done");
			const text = summary && summary.tool === "done" ? summary.summary || "Done." : "Done.";
			push({
				id: uid(),
				kind: "done",
				text
			});
			useBary.setState((current) => ({ ghost: [...current.ghost, {
				id: uid(),
				at: (/* @__PURE__ */ new Date()).toISOString(),
				kind: "success",
				content: text.slice(0, 240)
			}].slice(-80) }));
			return;
		}
	}
	push({
		id: uid(),
		kind: "halt",
		text: "Round cap reached. Raise rounds only if you can spare the requests."
	});
}
function pickAffordable(order, goal, history) {
	const state = useBary.getState();
	let skipped = "";
	for (const provider of order) {
		const cfg = { ...state.providers[provider] };
		if (provider === "openrouter" && state.settings.openrouterBoost) cfg.rpd = Math.max(cfg.rpd, 1e3);
		const estTokens = estimateTokens(goal.length + history.reduce((sum, message) => sum + message.content.length, 0) + 700, state.settings.maxTokens);
		const gate = allowCall(usageFor(provider), cfg, estTokens, estimateNeurons(cfg, estTokens, state.settings.maxTokens));
		if (gate.ok) return {
			provider,
			reason: provider === order[0] ? "" : skipped
		};
		skipped = `${PROVIDER_LABEL[provider]} skipped: ${gate.reason}`;
	}
	return null;
}
function usageFor(id) {
	const state = useBary.getState();
	if (state.ledger.day === utcDay()) return state.ledger.providers[id];
	return {
		requests: 0,
		tokens: 0,
		neurons: 0,
		stamps: []
	};
}
function record(provider, promptTokens, completionTokens) {
	const now = Date.now();
	useBary.setState((state) => {
		const day = utcDay();
		const blank = {
			requests: 0,
			tokens: 0,
			neurons: 0,
			stamps: []
		};
		const providers = state.ledger.day === day ? state.ledger.providers : {
			groq: { ...blank },
			openrouter: { ...blank },
			cloudflare: { ...blank },
			local: { ...blank }
		};
		const usage = providers[provider];
		const tokens = promptTokens + completionTokens;
		const neurons = estimateNeurons(state.providers[provider], promptTokens, completionTokens);
		const stamps = [...usage.stamps.filter((stamp) => stamp.t >= now - 6e4), {
			t: now,
			tokens,
			neurons
		}];
		return { ledger: {
			day,
			providers: {
				...providers,
				[provider]: {
					requests: usage.requests + 1,
					tokens: usage.tokens + tokens,
					neurons: usage.neurons + neurons,
					stamps
				}
			}
		} };
	});
}
async function dispatch(provider, cfg, temp, maxTokens, messages, signal) {
	if (provider === "local") return callLocal({
		baseUrl: cfg.baseUrl,
		apiKey: cfg.apiKey,
		model: cfg.model,
		temperature: temp,
		maxTokens,
		messages,
		signal
	});
	return completeChat({
		data: {
			provider,
			apiKey: cfg.apiKey,
			accountId: cfg.accountId,
			model: cfg.model,
			temperature: temp,
			maxTokens,
			messages
		},
		signal
	});
}
function systemPrompt(files, ghost, provider, model) {
	return [
		"You are Bary, a file harness. Change the project only with JSON actions. No prose, no markdown.",
		"{\"tool\":\"write_file\",\"path\":\"index.html\",\"content\":\"...\"}",
		"{\"tool\":\"read_file\",\"path\":\"...\"} {\"tool\":\"edit_file\",\"path\":\"...\",\"find\":\"exact\",\"replace\":\"exact\"}",
		"{\"tool\":\"list_files\"} {\"tool\":\"grep\",\"query\":\"...\"}",
		"{\"tool\":\"remember\",\"kind\":\"decision\",\"content\":\"...\"} {\"tool\":\"done\",\"summary\":\"one line\"}",
		"Remember kinds: decision, failure, emergence, preference. Finish in few rounds. Write complete files. find must match once.",
		`Using ${provider} / ${model}.`,
		weightedGhost(ghost, 500),
		`Files:\n${manifest(files)}`
	].join("\n");
}
function compact(history) {
	if (history.length <= 8) return history;
	return [history[0], ...history.slice(-6)];
}
function rehearse() {
	const state = useBary.getState();
	if (state.running) return;
	const goal = state.goal.trim() || "A quiet one-page site";
	const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rehearsal</title><body style="margin:0;background:#141210;color:#f3eadc;font-family:Georgia,serif"><main style="max-width:36rem;margin:0 auto;padding:3rem 1.25rem"><p style="letter-spacing:.14em;text-transform:uppercase;font:600 .72rem/1 sans-serif;color:#e08a4f">Rehearsal</p><h1 style="font-weight:500;font-size:2.4rem;line-height:1.05;margin:.4rem 0 1rem">The harness wrote this without calling a model.</h1><p style="font-size:1.05rem;line-height:1.5;color:#a39886">${goal.replace(/[&<>]/g, (ch) => ({
		"&": "&",
		"<": "<",
		">": ">"
	})[ch] ?? ch)}</p></main></body></html>`;
	push({
		id: uid(),
		kind: "you",
		text: goal
	});
	push({
		id: uid(),
		kind: "note",
		text: "Rehearsal. No provider was called. This is the shape of a run, not a model."
	});
	push({
		id: uid(),
		kind: "round",
		provider: "local",
		model: "rehearsal",
		zone: "LOCAL",
		temp: "STABILIZE",
		reason: "Dry run, so you can see the loop before spending a request."
	});
	const applied = applyAction(state.files, state.ghost, {
		tool: "write_file",
		path: "index.html",
		content: page
	}, (/* @__PURE__ */ new Date()).toISOString());
	useBary.setState({
		files: applied.files,
		activePath: "index.html",
		preview: true,
		tab: "files"
	});
	push({
		id: uid(),
		kind: "tool",
		tool: "write_file",
		detail: applied.result.detail,
		ok: true
	});
	push({
		id: uid(),
		kind: "done",
		text: "Rehearsal page is in Files. Add a key and run the same goal for a real pass."
	});
}
async function runQuinn() {
	await side("quinn");
}
async function runShake() {
	await side("shake");
}
async function side(kind) {
	const state = useBary.getState();
	if (state.running) return;
	const configured = Object.keys(state.providers).filter((id) => isConfigured(id, state.providers[id]));
	if (!configured.length) {
		push({
			id: uid(),
			kind: "halt",
			text: "Quinn and Shake need a ready provider."
		});
		return;
	}
	controller = new AbortController();
	useBary.setState({
		running: true,
		status: kind === "quinn" ? "Quinn" : "Shake"
	});
	try {
		if (kind === "quinn") await quinn(configured, controller.signal);
		else await shake(configured, controller.signal);
	} catch (error) {
		if (!controller.signal.aborted) push({
			id: uid(),
			kind: "halt",
			text: errText(error, "")
		});
	} finally {
		controller = null;
		useBary.setState({ running: false });
	}
}
async function quinn(configured, signal) {
	const state = useBary.getState();
	const choice = pickAffordable(rankProviders(analyze(state.goal || "review the project", 2), state.settings.route, state.settings.preferLocalForCode, configured).order, state.goal, []);
	if (!choice) {
		push({
			id: uid(),
			kind: "halt",
			text: "No budget left for a Quinn pass."
		});
		return;
	}
	const cfg = state.providers[choice.provider];
	const files = state.files.slice(0, 3).map((file) => `## ${file.path}\n${file.content.slice(0, 1500)}`).join("\n");
	const result = await dispatch(choice.provider, cfg, .2, Math.min(400, state.settings.maxTokens), [{
		role: "system",
		content: "You are Quinn, a QA pass. Do not rewrite files. Reply with one JSON object: {\"tool\":\"done\",\"summary\":\"...\"} or {\"tool\":\"remember\",\"kind\":\"failure\",\"content\":\"...\"}."
	}, {
		role: "user",
		content: `Goal: ${state.goal.slice(0, 400)}\n${files || "(empty project)"}`
	}], signal);
	record(choice.provider, result.promptTokens, result.completionTokens);
	const actions = parseActions(result.content);
	if (!actions.length) {
		push({
			id: uid(),
			kind: "note",
			text: result.content.slice(0, 700) || "Quinn returned nothing usable."
		});
		return;
	}
	let ghost = useBary.getState().ghost;
	for (const action of actions) {
		if (action.tool !== "remember" && action.tool !== "done") continue;
		const applied = applyAction(useBary.getState().files, ghost, action, (/* @__PURE__ */ new Date()).toISOString());
		ghost = applied.ghost;
		if (action.tool === "done") push({
			id: uid(),
			kind: "done",
			text: applied.result.detail
		});
		else push({
			id: uid(),
			kind: "tool",
			tool: "remember",
			detail: applied.result.detail,
			ok: true
		});
	}
	useBary.setState({ ghost });
}
async function shake(configured, signal) {
	if (configured.length < 2) {
		push({
			id: uid(),
			kind: "halt",
			text: "Shake needs two ready providers. It spends one request on each."
		});
		return;
	}
	const state = useBary.getState();
	const affordable = configured.filter((id) => pickAffordable([id], state.goal, []));
	if (affordable.length < 2) {
		push({
			id: uid(),
			kind: "halt",
			text: "Shake needs two providers that still have budget today."
		});
		return;
	}
	const [leftId, rightId] = affordable.slice(0, 2);
	const messages = [{
		role: "system",
		content: "Answer briefly. No JSON."
	}, {
		role: "user",
		content: `In 70 words, which files would you create for this task and what is the risk? No code.\n${state.goal.slice(0, 500)}`
	}];
	const [left, right] = await Promise.all([dispatch(leftId, state.providers[leftId], .4, 220, messages, signal), dispatch(rightId, state.providers[rightId], .4, 220, messages, signal)]);
	record(leftId, left.promptTokens, left.completionTokens);
	record(rightId, right.promptTokens, right.completionTokens);
	push({
		id: uid(),
		kind: "globe",
		leftName: `${PROVIDER_LABEL[leftId]} · ${state.providers[leftId].model}`,
		rightName: `${PROVIDER_LABEL[rightId]} · ${state.providers[rightId].model}`,
		left: left.content.slice(0, 900),
		right: right.content.slice(0, 900),
		consensus: consensus(left.content, right.content)
	});
}
function consensus(a, b) {
	const words = (text) => new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 4));
	const left = words(a);
	const shared = [...words(b)].filter((word) => left.has(word)).slice(0, 8);
	return shared.length ? `Shared themes: ${shared.join(", ")}` : "No shared theme words. Read both and pick.";
}
async function testProvider(id) {
	const state = useBary.getState();
	if (state.running) return "A run is already going.";
	const cfg = state.providers[id];
	if (!isConfigured(id, cfg)) return "Finish the fields for this provider first.";
	const limits = { ...cfg };
	if (id === "openrouter" && state.settings.openrouterBoost) limits.rpd = Math.max(limits.rpd, 1e3);
	const gate = allowCall(usageFor(id), limits, 64, estimateNeurons(limits, 32, 32));
	if (!gate.ok) return gate.reason;
	useBary.setState({
		running: true,
		status: "Testing key"
	});
	try {
		const result = await dispatch(id, cfg, 0, 32, [{
			role: "user",
			content: "Reply with exactly: ready"
		}]);
		record(id, result.promptTokens, result.completionTokens);
		const said = result.content.trim().slice(0, 140) || "(empty reply)";
		return `Reached ${cfg.model}. It said: ${said}`;
	} catch (error) {
		return errText(error, cfg.apiKey);
	} finally {
		useBary.setState({
			running: false,
			status: ""
		});
	}
}
var CHIPS = [
	{
		label: "Bakery page",
		goal: "Build a single index.html for a small bakery. Warm paper background, one serif headline, today’s hours, and a short menu. No external images, fonts, or libraries."
	},
	{
		label: "Habit tracker",
		goal: "Build one index.html habit tracker for three habits. Save checks in localStorage. No libraries. Quiet, high contrast, usable on a phone."
	},
	{
		label: "Field notes",
		goal: "Build index.html that lists three short field notes. Tapping one expands it. No libraries. Dark, warm, and readable."
	}
];
function Bench() {
	const goal = useBary((state) => state.goal);
	const setGoal = useBary((state) => state.setGoal);
	const events = useBary((state) => state.events);
	const running = useBary((state) => state.running);
	const status = useBary((state) => state.status);
	const rounds = useBary((state) => state.settings.maxRounds);
	const patchSettings = useBary((state) => state.patchSettings);
	const clearTrace = useBary((state) => state.clearTrace);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex min-h-0 flex-1 flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-h-0 flex-1 overflow-y-auto px-4 py-4",
			children: events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, { onPick: (text) => setGoal(text) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
				className: "mx-auto flex max-w-3xl flex-col gap-3",
				children: events.map((event) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trace, { event }, event.id))
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "border-t border-line bg-surface px-4 py-3",
			onSubmit: (event) => {
				event.preventDefault();
				runGoal();
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mx-auto block max-w-3xl",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only",
					children: "Goal"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					value: goal,
					onChange: (event) => setGoal(event.target.value),
					rows: 3,
					placeholder: "What should the harness build?",
					className: "w-full resize-none rounded-md border border-line bg-bg px-3 py-3 text-base text-fg outline-none focus:border-copper"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto mt-3 flex max-w-3xl flex-wrap items-center gap-2",
				children: [
					running ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						variant: "line",
						onClick: stopRun,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, {
							className: "size-4",
							"aria-hidden": "true"
						}), "Stop"]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "submit",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {
							className: "size-4",
							"aria-hidden": "true"
						}), "Run"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "line",
						onClick: rehearse,
						disabled: running,
						children: "Rehearse"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						onClick: () => void runQuinn(),
						disabled: running,
						children: "Quinn"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						onClick: () => void runShake(),
						disabled: running,
						children: "Shake"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1",
						role: "group",
						"aria-label": "Round cap",
						children: [
							4,
							6,
							8
						].map((value) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": rounds === value,
							onClick: () => patchSettings({ maxRounds: value }),
							className: `min-h-11 min-w-11 rounded-md text-sm ${rounds === value ? "bg-copper text-copper-ink" : "text-muted hover:bg-surface-2"}`,
							children: value
						}, value))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: clearTrace,
						className: "min-h-11 px-2 text-sm text-muted hover:text-fg",
						children: "Clear trace"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "min-h-6 w-full text-sm text-muted",
						"aria-live": "polite",
						children: running ? status || "Working" : "Rounds are requests. 6 is the default so a 100-request day still has room."
					})
				]
			})]
		})]
	});
}
function Empty({ onPick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-3xl pt-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-3xl leading-tight text-fg",
				children: "The loop writes files, then stops."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 max-w-xl text-base leading-relaxed text-muted",
				children: "It will not chat its way through a free-tier day. Paste a key, or rehearse to watch the shape of a run with no model attached."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
				className: "mt-6 flex flex-wrap gap-2 text-sm text-muted",
				children: [
					"Goal",
					"Weaver",
					"Model",
					"Tools",
					"Stop"
				].map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center gap-2",
					children: [index > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "size-1.5 rounded-full bg-copper",
						"aria-hidden": "true"
					}) : null, step]
				}, step))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 flex flex-wrap gap-2",
				children: CHIPS.map((chip) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onPick(chip.goal),
					className: "min-h-11 rounded-md border border-line bg-surface px-3 text-sm text-fg hover:border-copper",
					children: chip.label
				}, chip.label))
			})
		]
	});
}
function Trace({ event }) {
	if (event.kind === "you") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item, {
		kicker: "You",
		body: event.text
	});
	if (event.kind === "round") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item, {
		kicker: `${event.zone} · ${PROVIDER_LABEL[event.provider]} · ${event.temp}`,
		body: `${event.model}. ${event.reason}`
	});
	if (event.kind === "tool") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item, {
		kicker: event.ok ? event.tool : `${event.tool} failed`,
		body: event.detail,
		warn: !event.ok
	});
	if (event.kind === "reflex") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item, {
		kicker: "Reflex",
		body: event.text
	});
	if (event.kind === "halt") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item, {
		kicker: "Stop",
		body: event.text,
		warn: true
	});
	if (event.kind === "done") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item, {
		kicker: "Done",
		body: event.text
	});
	if (event.kind === "note") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item, {
		kicker: "Note",
		body: event.text
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "rounded-md border border-line bg-surface p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-copper",
				children: "Shake"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: event.leftName
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 whitespace-pre-wrap text-sm leading-relaxed",
				children: event.left
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: event.rightName
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 whitespace-pre-wrap text-sm leading-relaxed",
				children: event.right
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-copper",
				children: event.consensus
			})
		]
	});
}
function Item({ kicker, body, warn = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "rounded-md border border-line bg-bg px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: `text-sm ${warn ? "text-danger" : "text-copper"}`,
			children: kicker
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 whitespace-pre-wrap text-sm leading-relaxed text-fg",
			children: body
		})]
	});
}
function crc32(bytes) {
	let crc = 0xffffffff;
	for (const byte of bytes) {
		crc ^= byte;
		for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ crc >>> 1 : crc >>> 1;
	}
	return (crc ^ 0xffffffff) >>> 0;
}
function u16(view, offset, value) {
	view.setUint16(offset, value, true);
}
function u32(view, offset, value) {
	view.setUint32(offset, value, true);
}
function zipProject(files) {
	const encoder = new TextEncoder();
	const parts = [];
	const central = [];
	let offset = 0;
	for (const file of files) {
		const name = encoder.encode(file.path);
		const data = encoder.encode(file.content);
		const crc = crc32(data);
		const local = new Uint8Array(30 + name.length + data.length);
		const view = new DataView(local.buffer);
		u32(view, 0, 67324752);
		u16(view, 4, 20);
		u16(view, 8, 0);
		u32(view, 14, crc);
		u32(view, 18, data.length);
		u32(view, 22, data.length);
		u16(view, 26, name.length);
		local.set(name, 30);
		local.set(data, 30 + name.length);
		parts.push(local);
		const cen = new Uint8Array(46 + name.length);
		const cenView = new DataView(cen.buffer);
		u32(cenView, 0, 33639248);
		u16(cenView, 4, 20);
		u16(cenView, 6, 20);
		u32(cenView, 16, crc);
		u32(cenView, 20, data.length);
		u32(cenView, 24, data.length);
		u16(cenView, 28, name.length);
		u32(cenView, 42, offset);
		cen.set(name, 46);
		central.push(cen);
		offset += local.length;
	}
	const centralStart = offset;
	const centralSize = central.reduce((sum, part) => sum + part.length, 0);
	const end = /* @__PURE__ */ new Uint8Array(22);
	const endView = new DataView(end.buffer);
	u32(endView, 0, 0x6054b50);
	u16(endView, 8, files.length);
	u16(endView, 10, files.length);
	u32(endView, 12, centralSize);
	u32(endView, 16, centralStart);
	const blobParts = [
		...parts,
		...central,
		end
	].map((part) => {
		const copy = new Uint8Array(part.byteLength);
		copy.set(part);
		return copy;
	});
	return new Blob(blobParts, { type: "application/zip" });
}
function FilesPanel() {
	const files = useBary((state) => state.files);
	const activePath = useBary((state) => state.activePath);
	const preview = useBary((state) => state.preview);
	const setPreview = useBary((state) => state.setPreview);
	const setActive = useBary((state) => state.setActive);
	const setFile = useBary((state) => state.setFile);
	const addFile = useBary((state) => state.addFile);
	const removeFile = useBary((state) => state.removeFile);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [pathError, setPathError] = (0, import_react.useState)("");
	const active = files.find((file) => file.path === activePath) ?? files[0] ?? null;
	const doc = previewDocument(files);
	function createFile() {
		const path = safePath(draft);
		if (!path) {
			setPathError("Use a simple relative path, like index.html.");
			return;
		}
		setPathError("");
		setDraft("");
		addFile(path);
	}
	function download() {
		if (!files.length) return;
		const blob = zipProject(files);
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = "bary-project.zip";
		link.click();
		URL.revokeObjectURL(url);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex min-h-0 flex-1 flex-col lg:flex-row",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "border-b border-line lg:w-64 lg:border-r lg:border-b-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-xl",
						children: "Files"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: download,
						disabled: !files.length,
						className: "min-h-11 min-w-11 text-muted disabled:opacity-40",
						"aria-label": "Download project",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "mx-auto size-4" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "max-h-40 overflow-y-auto lg:max-h-none",
					children: [files.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "px-4 pb-3 text-sm text-muted",
						children: "Nothing written yet."
					}) : null, files.map((file) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setActive(file.path),
						className: `flex min-h-11 w-full items-center px-4 text-left text-sm ${active?.path === file.path ? "bg-surface-2 text-fg" : "text-muted"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: file.path
						})
					}) }, file.path))]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "flex gap-2 px-4 py-3",
					onSubmit: (event) => {
						event.preventDefault();
						createFile();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft,
						onChange: (event) => setDraft(event.target.value),
						placeholder: "notes.md",
						"aria-label": "New file path",
						className: "min-h-11 w-full rounded-md border border-line bg-bg px-3 text-base text-fg outline-none focus:border-copper"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "line",
						"aria-label": "Add file",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" })
					})]
				}),
				pathError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "px-4 pb-3 text-sm text-danger",
					children: pathError
				}) : null
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex min-h-0 min-w-0 flex-1 flex-col",
			children: active ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 px-4 py-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-sm text-muted",
					children: active.path
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setPreview(!preview),
						className: "min-h-11 px-2 text-sm text-copper",
						children: preview ? "Edit" : "Preview"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => removeFile(active.path),
						className: "min-h-11 min-w-11 text-muted",
						"aria-label": `Remove ${active.path}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "mx-auto size-4" })
					})]
				})]
			}), preview && doc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
				title: "Project preview",
				sandbox: "allow-scripts",
				srcDoc: doc,
				className: "min-h-80 w-full flex-1 border-0 bg-bg"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				value: active.content,
				onChange: (event) => setFile(active.path, event.target.value),
				spellCheck: false,
				"aria-label": `Edit ${active.path}`,
				className: "min-h-80 w-full flex-1 resize-none bg-bg px-4 py-3 font-mono text-sm leading-relaxed text-fg outline-none"
			})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "px-4 py-8 text-sm text-muted",
				children: "Run a goal and the files land here. You can also add one yourself."
			})
		})]
	});
}
var inputClass = "w-full min-h-11 rounded-md border border-line bg-bg px-3 text-base text-fg outline-none focus:border-copper";
function KeysPanel() {
	const settings = useBary((state) => state.settings);
	const patchSettings = useBary((state) => state.patchSettings);
	const providers = useBary((state) => state.providers);
	const ledger = useBary((state) => state.ledger);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: "min-h-0 flex-1 overflow-y-auto px-4 py-5",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex max-w-3xl flex-col gap-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-3xl",
					children: "Keys"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm leading-relaxed text-muted",
					children: "Keys stay in this browser. Cloud calls are relayed so the browser is allowed to reach the provider; the key is forwarded once and not saved on the server. A local model is called directly from this page."
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "Route"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 flex flex-wrap gap-2",
						children: ["weaver", ...PROVIDER_ORDER].map((route) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": settings.route === route,
							onClick: () => patchSettings({ route }),
							className: `min-h-11 rounded-md px-3 text-sm ${settings.route === route ? "bg-copper text-copper-ink" : "border border-line text-muted"}`,
							children: route === "weaver" ? "Weaver" : PROVIDER_LABEL[route]
						}, route))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-3 flex min-h-11 items-center gap-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: settings.preferLocalForCode,
							onChange: (event) => patchSettings({ preferLocalForCode: event.target.checked }),
							className: "size-4 accent-copper"
						}), "Prefer a local model for code when one is configured"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex min-h-11 items-center gap-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: settings.openrouterBoost,
							onChange: (event) => patchSettings({ openrouterBoost: event.target.checked }),
							className: "size-4 accent-copper"
						}), "OpenRouter account has bought $10 of credits (1,000 free requests/day, not 50)"]
					})
				] }),
				PROVIDER_ORDER.map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProviderCard, {
					id,
					used: ledger.day === (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) ? ledger.providers[id].requests : 0,
					model: providers[id].model
				}, id)),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm leading-relaxed text-muted",
					children: [
						"Caps checked 17 Dec 2026. Groq’s free plan is ",
						CAPS.groq.rpm,
						" requests/min, ",
						CAPS.groq.rpd,
						"/day, ",
						CAPS.groq.tpm.toLocaleString(),
						" tokens/min and ",
						CAPS.groq.tpd.toLocaleString(),
						" tokens/day on gpt-oss and Qwen. OpenRouter free models are ",
						CAPS.openrouter.rpm,
						"/min and ",
						CAPS.openrouter.rpd,
						"/day. Cloudflare is ",
						CAPS.cloudflare.rpm,
						"/min and ",
						CAPS.cloudflare.neuronsPerDay.toLocaleString(),
						" neurons/day, resetting 00:00 UTC. If your console still shows older numbers, edit the caps. The same governor — zones, ghost weight, one reflex — is the Rust harness that travels with this project."
					]
				})
			]
		})
	});
}
function ProviderCard({ id, used, model }) {
	const patchProvider = useBary((state) => state.patchProvider);
	const setUsed = useBary((state) => state.setUsed);
	const cfg = useBary((state) => state.providers[id]);
	const running = useBary((state) => state.running);
	const [show, setShow] = (0, import_react.useState)(false);
	const [message, setMessage] = (0, import_react.useState)("");
	const [openCaps, setOpenCaps] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "rounded-md border border-line bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "font-display text-2xl",
				children: PROVIDER_LABEL[id]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm leading-relaxed text-muted",
				children: blurb(id)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-col gap-2",
				children: [
					id !== "local" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-muted",
						children: ["API key", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-1 flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: show ? "text" : "password",
								value: cfg.apiKey,
								autoComplete: "off",
								spellCheck: false,
								onChange: (event) => patchProvider(id, { apiKey: event.target.value }),
								className: inputClass
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setShow((value) => !value),
								className: "min-h-11 min-w-16 rounded-md border border-line text-sm",
								children: show ? "Hide" : "Show"
							})]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-muted",
						children: ["Optional key", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: show ? "text" : "password",
							value: cfg.apiKey,
							autoComplete: "off",
							onChange: (event) => patchProvider(id, { apiKey: event.target.value }),
							className: `${inputClass} mt-1`
						})]
					}),
					id === "cloudflare" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-muted",
						children: ["Account id", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: cfg.accountId,
							onChange: (event) => patchProvider(id, { accountId: event.target.value.trim() }),
							className: `${inputClass} mt-1`,
							spellCheck: false,
							autoComplete: "off"
						})]
					}) : null,
					id === "local" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-muted",
						children: ["Base URL", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: cfg.baseUrl,
							onChange: (event) => patchProvider(id, { baseUrl: event.target.value }),
							className: `${inputClass} mt-1`,
							spellCheck: false,
							autoComplete: "off"
						})]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-muted",
						children: [
							"Model",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: model,
								onChange: (event) => patchProvider(id, { model: event.target.value.trim() }),
								className: `${inputClass} mt-1`,
								spellCheck: false,
								list: `models-${id}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("datalist", {
								id: `models-${id}`,
								children: MODEL_HINTS[id].map((hint) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: hint.id,
									children: hint.note
								}, hint.id))
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: MODEL_HINTS[id].map((hint) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => patchProvider(id, {
								model: hint.id,
								...hint.neuronInPerM ? {
									neuronInPerM: hint.neuronInPerM,
									neuronOutPerM: hint.neuronOutPerM ?? 0
								} : {}
							}),
							className: "min-h-11 rounded-md border border-line px-3 text-left text-sm text-muted hover:border-copper",
							children: hint.id
						}, hint.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "text-sm text-muted",
						children: ["Requests already used today", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							value: used,
							onChange: (event) => setUsed(id, Number(event.target.value)),
							className: `${inputClass} mt-1 max-w-40`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setOpenCaps((value) => !value),
						className: "min-h-11 self-start text-sm text-copper",
						children: openCaps ? "Hide caps" : "Edit caps"
					}),
					openCaps ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cap, {
								label: "Per minute",
								value: cfg.rpm,
								onChange: (rpm) => patchProvider(id, { rpm })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cap, {
								label: "Per day",
								value: cfg.rpd,
								onChange: (rpd) => patchProvider(id, { rpd })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cap, {
								label: "Tokens / min",
								value: cfg.tpm,
								onChange: (tpm) => patchProvider(id, { tpm })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cap, {
								label: "Tokens / day",
								value: cfg.tpd,
								onChange: (tpd) => patchProvider(id, { tpd })
							}),
							id === "cloudflare" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cap, {
								label: "Neurons / day",
								value: cfg.neuronsPerDay,
								onChange: (neuronsPerDay) => patchProvider(id, { neuronsPerDay })
							}) : null
						]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: running,
						onClick: () => {
							setMessage("Calling… this spends one request.");
							testProvider(id).then(setMessage);
						},
						className: "min-h-11 self-start rounded-md border border-line px-4 text-sm disabled:opacity-40",
						children: "Test key"
					}),
					message ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm leading-relaxed text-fg",
						children: message
					}) : null
				]
			})
		]
	});
}
function Cap({ label, value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "text-sm text-muted",
		children: [label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "number",
			min: 0,
			value,
			onChange: (event) => onChange(Math.max(0, Number(event.target.value) || 0)),
			className: `${inputClass} mt-1`
		})]
	});
}
function blurb(id) {
	if (id === "groq") return "Fastest free loop. Default model is gpt-oss-20b. A test or a round both count against the daily 100.";
	if (id === "openrouter") return "Use a model id that ends in :free. Fifty requests a day unless you have bought credits.";
	if (id === "cloudflare") return "Workers AI token plus the 32-character account id. gpt-oss-20b spends fewer neurons than 120b.";
	return "OpenAI-compatible URL. From a phone, use the computer’s LAN address — localhost is the phone itself. Ollama needs OLLAMA_ORIGINS to allow this site.";
}
var KINDS = [
	"decision",
	"failure",
	"emergence",
	"preference",
	"success",
	"project"
];
function MemoryPanel() {
	const ghost = useBary((state) => state.ghost);
	const addGhost = useBary((state) => state.addGhost);
	const removeGhost = useBary((state) => state.removeGhost);
	const [kind, setKind] = (0, import_react.useState)("preference");
	const [content, setContent] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: "min-h-0 flex-1 overflow-y-auto px-4 py-5",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-3xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-3xl",
					children: "Ghost"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 max-w-xl text-sm leading-relaxed text-muted",
					children: "Decisions, failures, and emergence stay in the prompt. Preferences fade to the latest fifteen. Nothing here is deleted unless you remove a line."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-5 flex flex-col gap-2",
					onSubmit: (event) => {
						event.preventDefault();
						const text = content.trim();
						if (!text) return;
						addGhost({
							id: `g${Date.now().toString(36)}`,
							at: (/* @__PURE__ */ new Date()).toISOString(),
							kind,
							content: text.slice(0, 400)
						});
						setContent("");
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: KINDS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": kind === item,
								onClick: () => setKind(item),
								className: `min-h-11 rounded-md px-3 text-sm ${kind === item ? "bg-copper text-copper-ink" : "border border-line text-muted"}`,
								children: item
							}, item))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							value: content,
							onChange: (event) => setContent(event.target.value),
							rows: 3,
							placeholder: "Always use a warm paper background.",
							"aria-label": "Memory",
							className: "w-full resize-none rounded-md border border-line bg-surface px-3 py-3 text-base text-fg outline-none focus:border-copper"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "min-h-11 self-start rounded-md bg-copper px-4 text-sm font-medium text-copper-ink",
							children: "Remember"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-6 flex flex-col gap-2",
					children: [ghost.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "text-sm text-muted",
						children: "No memory yet. A goal that says always or never is kept on its own."
					}) : null, [...ghost].reverse().map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-md border border-line px-3 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-copper",
								children: entry.kind
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => removeGhost(entry.id),
								className: "min-h-11 text-sm text-muted",
								children: "Remove"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm leading-relaxed",
							children: entry.content
						})]
					}, entry.id))]
				})
			]
		})
	});
}
var TABS = [
	{
		id: "bench",
		label: "Bench",
		icon: Crosshair
	},
	{
		id: "files",
		label: "Files",
		icon: Files
	},
	{
		id: "memory",
		label: "Ghost",
		icon: ScrollText
	},
	{
		id: "keys",
		label: "Keys",
		icon: KeyRound
	}
];
function BaryApp() {
	(0, import_react.useEffect)(() => {
		hydrateBary();
		return useBary.subscribe((state) => persistBary(state));
	}, []);
	const tab = useBary((state) => state.tab);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-dvh flex-col overflow-hidden bg-bg text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Header, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					className: "hidden w-20 shrink-0 flex-col gap-1 border-r border-line p-2 lg:flex",
					"aria-label": "Sections",
					children: TABS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabButton, {
						item,
						current: tab
					}, item.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
					className: "flex min-w-0 flex-1 flex-col",
					children: [
						tab === "bench" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bench, {}) : null,
						tab === "files" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilesPanel, {}) : null,
						tab === "memory" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemoryPanel, {}) : null,
						tab === "keys" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeysPanel, {}) : null
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "tabbar flex border-t border-line bg-surface lg:hidden",
				"aria-label": "Sections",
				children: TABS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabButton, {
					item,
					current: tab,
					wide: true
				}, item.id))
			})
		]
	});
}
function Header() {
	const providers = useBary((state) => state.providers);
	const ledger = useBary((state) => state.ledger);
	const settings = useBary((state) => state.settings);
	const running = useBary((state) => state.running);
	const armOrReset = useBary((state) => state.armOrReset);
	const armReset = useBary((state) => state.armReset);
	const ready = PROVIDER_ORDER.filter((id) => isConfigured(id, providers[id]));
	const focus = ready.includes("groq") ? "groq" : ready[0];
	let meter = "No key";
	let warn = false;
	if (focus === "local") meter = "Local";
	else if (focus) {
		const usage = ledger.day === utcDay() ? ledger.providers[focus] : {
			requests: 0,
			neurons: 0
		};
		const cap = focus === "openrouter" && settings.openrouterBoost ? Math.max(providers[focus].rpd, 1e3) : providers[focus].rpd;
		if (cap > 0) {
			const left = Math.max(0, cap - usage.requests);
			meter = `${PROVIDER_LABEL[focus]} ${left} left`;
			warn = left < 8;
		} else if (providers[focus].neuronsPerDay > 0) {
			const left = Math.max(0, Math.round(providers[focus].neuronsPerDay - usage.neurons));
			meter = `${left.toLocaleString()} neurons`;
			warn = left < 1e3;
		} else meter = PROVIDER_LABEL[focus];
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "flex items-center gap-3 border-b border-line px-4 py-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, { className: "size-8 shrink-0 text-fg" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-2xl leading-none",
					children: "Bary"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "reflexive builder"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ml-auto flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: `text-sm ${warn ? "text-danger" : "text-muted"}`,
					children: [running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "bary-live mr-2 inline-block size-2 rounded-full bg-copper",
						"aria-hidden": "true"
					}) : null, meter]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: armOrReset,
					className: "min-h-11 px-2 text-sm text-muted",
					children: armReset ? "Confirm clear" : "New"
				})]
			})
		]
	});
}
function TabButton({ item, current, wide = false }) {
	const setTab = useBary((state) => state.setTab);
	const Icon = item.icon;
	const on = current === item.id;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		"aria-current": on ? "page" : void 0,
		onClick: () => setTab(item.id),
		className: `${wide ? "flex-1" : ""} flex min-h-11 flex-col items-center justify-center gap-1 rounded-md text-sm ${on ? "text-copper" : "text-muted"}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
			className: "size-5",
			"aria-hidden": "true"
		}), item.label]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BaryApp, {});
}
export { Home as component };
