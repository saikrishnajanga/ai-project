import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import app from "../src/app.js";

async function requestApi(run) {
  const server = app.listen(0);
  await once(server, "listening");
  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
    await once(server, "close");
  }
}

test("health endpoint reports API, database, and optional AI configuration", async () => {
  await requestApi(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, "ok");
    assert.equal(body.database, "disconnected");
    assert.equal(body.aiConfigured, Boolean(process.env.GEMINI_API_KEY));
  });
});

test("prompt routes reject invalid input before database operations", async () => {
  await requestApi(async (baseUrl) => {
    const invalidPrompt = await fetch(`${baseUrl}/api/prompts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: " " })
    });
    assert.equal(invalidPrompt.status, 400);
    assert.match((await invalidPrompt.json()).error.message, /title is required/i);

    const invalidFilter = await fetch(`${baseUrl}/api/prompts?category=unknown`);
    assert.equal(invalidFilter.status, 400);

    const invalidId = await fetch(`${baseUrl}/api/prompts/not-an-id`, { method: "DELETE" });
    assert.equal(invalidId.status, 400);
  });
});

test("AI optimization explains when no provider key is configured", async () => {
  const originalKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    await requestApi(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/prompts/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Explain {{topic}} clearly." })
      });
      assert.equal(response.status, 503);
      assert.match((await response.json()).error.message, /GEMINI_API_KEY/);
    });
  } finally {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  }
});

test("unknown API routes return a JSON 404", async () => {
  await requestApi(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: { message: "Route not found." } });
  });
});
