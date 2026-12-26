import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const channels = JSON.parse(
  readFileSync(
    new URL("../channels.json", import.meta.url),
    "utf8"
  )
);

// Test 1: Total channel count
test("Total channel count", () => {
  assert.equal(channels.length, 11);
});

// Test 2: Required fields
test("Required fields", () => {
  for (const channel of channels) {
    for (const field of [
      "id",
      "tier",
      "handle",
      "status",
      "replacement_channel"
    ]) {
      assert.ok(Object.hasOwn(channel, field));
    }
  }
});

// Test 3: Unique channel handles
test("Unique channel handles", () => {
  const handles = channels.map(
    channel => channel.handle.toLowerCase()
  );

  assert.equal(
    new Set(handles).size,
    channels.length
  );
});

// Test 4: Tier-wise channel count
test("Tier-wise channel count", () => {
  const tier2 = channels.filter(c => c.tier === 2);
  const tier4 = channels.filter(c => c.tier === 4);

  assert.equal(tier2.length, 7);
  assert.equal(tier4.length, 4);
});

// Test 5: Replacement metadata
test("Replacement channel metadata", () => {
  for (const channel of channels) {
    if (channel.status === "ok") {
      assert.equal(channel.replacement_channel, null);
    } else {
      assert.ok(
        typeof channel.replacement_channel === "string"
      );

      assert.ok(
        channel.replacement_channel.trim().length > 0
      );

      assert.equal(channel.replacement_status, "ok");
    }
  }
});