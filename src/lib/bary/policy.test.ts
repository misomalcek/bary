import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { applyAction, bucketUsage, estimateTokens, isConfigured, parseActions } from "./policy.ts";
import { clampedMaxTokens, defaultProvider, nextModelFallback } from "./catalog.ts";

describe("parseActions", () => {
  test("fenced JSON actions are applied once, not twice", () => {
    const text = '```json\n{"tool":"write_file","path":"index.html","content":"hi"}\n```';
    const actions = parseActions(text);
    assert.equal(actions.length, 1);
    assert.equal(actions[0].tool, "write_file");
  });

  test("a fenced edit_file is not duplicated into a failing second find", () => {
    const text = '```json\n{"tool":"edit_file","path":"a.txt","find":"one","replace":"two"}\n```';
    const actions = parseActions(text);
    assert.equal(actions.length, 1);
    const first = applyAction([{ path: "a.txt", content: "one" }], [], actions[0], new Date().toISOString());
    assert.equal(first.result.ok, true);
    assert.equal(first.files[0].content, "two");
  });

  test("unfenced objects and action arrays still parse", () => {
    assert.equal(parseActions('{"tool":"list_files"}').length, 1);
    const wrapped = parseActions('{"actions":[{"tool":"done","summary":"ok"}]}');
    assert.equal(wrapped.length, 1);
    assert.equal(wrapped[0].tool, "done");
  });

  test("think blocks are stripped before parsing", () => {
    const text = '<think>{"tool":"write_file","path":"x.txt","content":"draft"}</think>{"tool":"done","summary":"ok"}';
    const actions = parseActions(text);
    assert.equal(actions.length, 1);
    assert.equal(actions[0].tool, "done");
  });
});

describe("clampedMaxTokens", () => {
  test("Qwen output is clamped to its 1,000/min OTPM bucket", () => {
    assert.equal(clampedMaxTokens("groq", "qwen/qwen3.8-27b", 2000), 1000);
    assert.equal(clampedMaxTokens("groq", "qwen/qwen3.8-27b", 400), 400);
  });

  test("GPT-OSS reasoning models get a floor, small utility calls do not", () => {
    assert.equal(clampedMaxTokens("groq", "openai/gpt-oss-20b", 1200), 4096);
    assert.equal(clampedMaxTokens("groq", "openai/gpt-oss-120b", 256), 256);
    assert.equal(clampedMaxTokens("openrouter", "openai/gpt-oss-20b", 1200), 1200);
  });
});

describe("nextModelFallback", () => {
  test("rate-limited Qwen falls over to another Groq model", () => {
    assert.equal(nextModelFallback("groq", "qwen/qwen3.8-27b", new Set(["qwen/qwen3.8-27b"])), "openai/gpt-oss-20b");
  });

  test("tried models are skipped, and local has nowhere to fall over to", () => {
    const tried = new Set(["openai/gpt-oss-20b", "openai/gpt-oss-120b"]);
    assert.equal(nextModelFallback("groq", "openai/gpt-oss-20b", tried), "qwen/qwen3.8-27b");
    assert.equal(nextModelFallback("local", "llama3.2", new Set(["llama3.2"])), null);
  });
});

describe("estimateTokens", () => {
  test("estimates expected spend, not the full output cap", () => {
    assert.equal(estimateTokens(4000, 2600), 1000 + 1430);
    assert.equal(estimateTokens(0, 1000), 550);
  });
});

describe("bucketUsage", () => {
  const usage = {
    requests: 40,
    tokens: 9000,
    neurons: 0,
    stamps: [{ t: 1, tokens: 9000, neurons: 0 }],
    models: {
      "openai/gpt-oss-20b": { requests: 40, tokens: 9000, neurons: 0, stamps: [{ t: 1, tokens: 9000, neurons: 0 }] },
    },
  };

  test("Groq gates per model: a fresh model after failover starts with clean buckets", () => {
    const fresh = bucketUsage("groq", usage, "openai/gpt-oss-120b");
    assert.equal(fresh.requests, 0);
    assert.equal(fresh.tokens, 0);
    assert.equal(bucketUsage("groq", usage, "openai/gpt-oss-20b").tokens, 9000);
  });

  test("other providers and legacy ledgers stay on the provider aggregate", () => {
    assert.equal(bucketUsage("openrouter", usage, "z-ai/glm-5.3:free").tokens, 9000);
    const legacy = { requests: 7, tokens: 700, neurons: 0, stamps: [] };
    assert.equal(bucketUsage("groq", legacy, "openai/gpt-oss-120b").tokens, 700);
  });
});

describe("isConfigured", () => {
  test("a server-environment key counts as configured", () => {
    const groq = { ...defaultProvider("groq"), serverEnv: true };
    assert.equal(groq.apiKey, "");
    assert.equal(isConfigured("groq", groq), true);
  });

  test("without a key or a server key, a cloud provider is not configured", () => {
    assert.equal(isConfigured("groq", defaultProvider("groq")), false);
    assert.equal(isConfigured("cloudflare", defaultProvider("cloudflare")), false);
  });
});
