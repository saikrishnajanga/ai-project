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

test("health endpoint reports API availability without a database connection", async () => {
  await requestApi(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok", database: "disconnected" });
  });
});

test("task routes reject invalid input before attempting database operations", async () => {
  await requestApi(async (baseUrl) => {
    const invalidTask = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: " " })
    });
    assert.equal(invalidTask.status, 400);
    assert.match((await invalidTask.json()).error.message, /title is required/i);

    const invalidFilter = await fetch(`${baseUrl}/api/tasks?status=unknown`);
    assert.equal(invalidFilter.status, 400);

    const invalidId = await fetch(`${baseUrl}/api/tasks/not-an-id`, { method: "DELETE" });
    assert.equal(invalidId.status, 400);
  });
});

test("unknown API routes return a JSON 404", async () => {
  await requestApi(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: { message: "Route not found." } });
  });
});
