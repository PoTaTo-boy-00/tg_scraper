import { test } from "node:test";
import assert from "node:assert/strict";
import { TelegramScraper } from "../src/index.js";

const html = `
<div class="tgme_channel_info_header_title">
  Demo News
</div>

<div class="tgme_widget_message" data-post="demo_channel/1">
  <div class="tgme_widget_message_text">
    New education policy announced.
  </div>
  <time datetime="2026-12-25T10:00:00Z"></time>
  <span class="tgme_widget_message_views">1.2K</span>
</div>

<div class="tgme_widget_message" data-post="demo_channel/2">
  <div class="tgme_widget_message_text">
    Today's weather forecast.
  </div>
  <time datetime="2026-12-25T11:00:00Z"></time>
</div>
`;

function createScraper(body = html, status = 200) {
  return new TelegramScraper({
    fetchImpl: async () =>
      new Response(body, { status }),
    maxRetries: 0,
    minRequestIntervalMs: 0
  });
}

// Test 1: Complete successful processing
test("Successful integration", async () => {
  const scraper = createScraper();

  const result = await scraper.searchChannel(
    "demo_channel",
    {
      keywords: ["education"],
      maxPages: 1
    }
  );

  assert.equal(result.status, "success");
  assert.equal(result.telegramPostsSeen, 2);
  assert.equal(result.matchingPosts, 1);
  assert.equal(result.results[0].views, 1200);
});

// Test 2: No matching posts
test("No matching posts", async () => {
  const scraper = createScraper();

  const result = await scraper.searchChannel(
    "demo_channel",
    {
      keywords: ["gardening"],
      maxPages: 1
    }
  );

  assert.equal(result.status, "empty");
  assert.equal(result.matchingPosts, 0);
});

// Test 3: Public-preview structure unavailable
test("Unavailable preview handling", async () => {
  const scraper = createScraper(
    "<html><body>Unavailable</body></html>"
  );

  await assert.rejects(
    () => scraper.searchChannel("demo_channel"),
    { name: "ParseError" }
  );
});

// Test 4: Rate-limited HTTP response
test("Rate-limited response propagation", async () => {
  const scraper = createScraper("", 429);

  await assert.rejects(
    () => scraper.searchChannel("demo_channel"),
    {
      name: "HttpStatusError",
      status: 429
    }
  );
});

// Test 5: Structured JSON response
test("JSON output serialization", async () => {
  const scraper = createScraper();

  const result = await scraper.searchChannel(
    "demo_channel",
    {
      keywords: ["education"],
      maxPages: 1
    }
  );

  const output = JSON.parse(JSON.stringify(result));

  assert.equal(output.channel, "demo_channel");
  assert.ok(Array.isArray(output.results));
  assert.equal(output.status, "success");
  assert.equal(typeof output.durationMs, "number");
});