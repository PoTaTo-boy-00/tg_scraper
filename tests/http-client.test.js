import { test } from "node:test";
import assert from "node:assert/strict";
import { TelegramHttpClient } from "../src/http-client.js";
import { HttpStatusError } from "../src/errors.js";

function createClient(fetchImpl) {
  return new TelegramHttpClient({
    fetchImpl,
    maxRetries: 0,
    minRequestIntervalMs: 0
  });
}

// Test 1: Successful response
test("HTTP 200 successful response", async () => {
  const client = createClient(async () =>
    new Response("<html>Success</html>", {
      status: 200
    })
  );

  const result = await client.getPage("demo_channel");

  assert.equal(result.html, "<html>Success</html>");
});

// Test 2: Channel not found
test("HTTP 404 not found", async () => {
  const client = createClient(async () =>
    new Response("", { status: 404 })
  );

  await assert.rejects(
    () => client.getPage("demo_channel"),
    {
      name: "HttpStatusError",
      status: 404
    }
  );
});

// Test 3: Rate limit handling
test("HTTP 429 stops when retries are disabled", async () => {
  let requests = 0;

  const client = createClient(async () => {
    requests++;
    return new Response("", { status: 429 });
  });

  await assert.rejects(
    () => client.getPage("demo_channel"),
    {
      name: "HttpStatusError",
      status: 429
    }
  );

  assert.equal(requests, 1);
});

// Test 4: Server error
test("HTTP 500 server error", async () => {
  const client = createClient(async () =>
    new Response("", { status: 500 })
  );

  await assert.rejects(
    () => client.getPage("demo_channel"),
    {
      name: "HttpStatusError",
      status: 500
    }
  );
});

// Test 5: Network failure
test("Network connection failure", async () => {
  const client = createClient(async () => {
    throw new Error("Network connection failed");
  });

  await assert.rejects(
    () => client.getPage("demo_channel"),
    /Network connection failed/
  );
});

// Test 6: Request cancellation
test("Aborted request handling", async () => {
  const controller = new AbortController();
  controller.abort();

  const client = createClient(async (url, options) => {
    options.signal.throwIfAborted();
  });

  await assert.rejects(
    () => client.getPage("demo_channel", {
      signal: controller.signal
    }),
    { name: "AbortError" }
  );
});

// Test 7: Forbidden response
test("HTTP 403 forbidden", async () => {
  const client = createClient(async () =>
    new Response("", { status: 403 })
  );

  await assert.rejects(
    () => client.getPage("demo_channel"),
    HttpStatusError
  );
});