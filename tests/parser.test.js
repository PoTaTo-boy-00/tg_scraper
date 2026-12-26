import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTelegramPage } from "../src/parser.js";
import { ParseError } from "../src/errors.js";

const html = `
<div class="tgme_channel_info_header_title">
  Demo News
</div>

<div class="tgme_widget_message" data-post="demo_channel/101">

  <div class="tgme_widget_message_text">
    Education <mark>policy</mark> announced.
  </div>

  <div class="tgme_widget_message_date">
    <time datetime="2026-12-25T10:00:00Z"></time>
  </div>

  <span class="tgme_widget_message_views">1.5K</span>

</div>

<a class="tme_messages_more" data-before="101">
  Load more
</a>
`;

// Test 1
test("Channel title extraction", () => {
  const result = parseTelegramPage(html, "demo_channel");
  assert.equal(result.channelTitle, "Demo News");
});

// Test 2
test("Message count", () => {
  const result = parseTelegramPage(html, "demo_channel");
  assert.equal(result.messages.length, 1);
});

// Test 3
test("Message ID extraction", () => {
  const result = parseTelegramPage(html, "demo_channel");
  assert.equal(result.messages[0].messageId, "101");
});

// Test 4
test("Message text extraction", () => {
  const result = parseTelegramPage(html, "demo_channel");

  assert.equal(
    result.messages[0].text,
    "Education policy announced."
  );
});

// Test 5
test("Timestamp conversion", () => {
  const result = parseTelegramPage(html, "demo_channel");

  assert.equal(
    result.messages[0].timestamp,
    "2026-12-25T10:00:00.000Z"
  );
});

// Test 6
test("Views conversion", () => {
  const result = parseTelegramPage(html, "demo_channel");

  assert.equal(result.messages[0].views, 1500);
});

// Test 7
test("Message URL construction", () => {
  const result = parseTelegramPage(html, "demo_channel");

  assert.equal(
    result.messages[0].url,
    "https://t.me/demo_channel/101"
  );
});

// Test 8
test("Pagination cursor extraction", () => {
  const result = parseTelegramPage(html, "demo_channel");

  assert.equal(result.nextCursor, "101");
});

// Test 9
test("Empty HTML handling", () => {
  assert.throws(
    () => parseTelegramPage("", "demo_channel"),
    ParseError
  );
});

// Test 10
test("HTML without messages", () => {
  const result = parseTelegramPage(
    "<html><body>No messages</body></html>",
    "demo_channel"
  );

  assert.equal(result.messages.length, 0);
  assert.equal(result.nextCursor, null);
});