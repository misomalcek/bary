import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/complete-BdJnmyv1.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var MODEL_RE = /^[@a-zA-Z0-9_.:/-]{1,120}$/;
function fail(message) {
	throw new Error(message);
}
var completeChat_createServerFn_handler = createServerRpc({
	id: "fbf3a5584a7fb5198be32cf2849bddaa29c370c00cf625774ae23384396990fb",
	name: "completeChat",
	filename: "src/lib/bary/complete.ts"
}, (opts) => completeChat.__executeServer(opts));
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
}).handler(completeChat_createServerFn_handler, async ({ data }) => {
	const url = data.provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : data.provider === "openrouter" ? "https://openrouter.ai/api/v1/chat/completions" : `https://api.cloudflare.com/client/v4/accounts/${data.accountId}/ai/v1/chat/completions`;
	const headers = {
		Authorization: `Bearer ${data.apiKey}`,
		"Content-Type": "application/json"
	};
	if (data.provider === "openrouter") headers["X-Title"] = "Bary";
	let response;
	try {
		response = await fetch(url, {
			method: "POST",
			headers,
			body: JSON.stringify({
				model: data.model,
				messages: data.messages,
				temperature: data.temperature,
				max_tokens: data.maxTokens
			}),
			signal: AbortSignal.timeout(5e4)
		});
	} catch {
		fail("The provider did not answer in time.");
	}
	const raw = await response.text();
	let parsed = null;
	try {
		parsed = raw ? JSON.parse(raw) : null;
	} catch {
		parsed = null;
	}
	if (!response.ok) {
		const retry = response.headers.get("retry-after");
		const detail = redact(readError(parsed) || `HTTP ${response.status}`, data.apiKey);
		const wait = retry ? ` Retry after ${retry}s.` : "";
		fail(response.status === 429 ? `Rate limited. ${detail}${wait}` : detail);
	}
	const choice = firstChoice(parsed);
	return {
		content: readContent(choice),
		finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : "",
		promptTokens: readUsage(parsed, "prompt"),
		completionTokens: readUsage(parsed, "completion")
	};
});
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
function redact(text, secret) {
	return secret ? text.split(secret).join("…") : text;
}
export { completeChat_createServerFn_handler };
