import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { withOllamaKeepAlive } from "../src/services/ai/providers.ts";

describe("withOllamaKeepAlive", () => {
  it("injects keep_alive when missing from JSON request body", async () => {
    let capturedBody;
    const mockFetch = async (_input, init) => {
      capturedBody = JSON.parse(init.body);
      return new Response("{}", { status: 200 });
    };

    const wrapped = withOllamaKeepAlive("3m", mockFetch);
    await wrapped("http://localhost:11434/v1/chat/completions", {
      method: "POST",
      body: JSON.stringify({ model: "qwen2.5:3b", messages: [] }),
    });

    assert.equal(capturedBody.keep_alive, "3m");
  });

  it("preserves explicit keep_alive if already set", async () => {
    let capturedBody;
    const mockFetch = async (_input, init) => {
      capturedBody = JSON.parse(init.body);
      return new Response("{}", { status: 200 });
    };

    const wrapped = withOllamaKeepAlive("3m", mockFetch);
    await wrapped("http://127.0.0.1:11434/v1/chat/completions", {
      method: "POST",
      body: JSON.stringify({ model: "qwen2.5:3b", keep_alive: "10m" }),
    });

    assert.equal(capturedBody.keep_alive, "10m");
  });
});
