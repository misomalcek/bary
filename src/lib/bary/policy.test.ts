import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { applyAction, isConfigured, parseActions } from "./policy.ts";
import { defaultProvider } from "./catalog.ts";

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
