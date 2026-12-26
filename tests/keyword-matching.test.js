import { test } from "node:test";
import assert from "node:assert/strict";
import { matchKeywords } from "../src/matching.js";

// Test 1: Exact keyword matching
test("Exact keyword matching", () => {
  const result = matchKeywords(
    "New education policy announced",
    ["education"]
  );

  assert.equal(result.matched, true);
  assert.deepEqual(result.matches, ["education"]);
});

// Test 2: Case-insensitive matching
test("Case-insensitive matching", () => {
  const result = matchKeywords(
    "EDUCATION POLICY",
    ["education"]
  );

  assert.equal(result.matched, true);
});

// Test 3: Multiword phrase matching
test("Multiword phrase matching", () => {
  const result = matchKeywords(
    "A new climate policy was announced",
    ["climate policy"]
  );

  assert.equal(result.matched, true);
});

// Test 4: Hashtag matching
test("Hashtag matching", () => {
  const result = matchKeywords(
    "Latest updates about #Education",
    ["education"]
  );

  assert.equal(result.matched, true);
});

// Test 5: False substring prevention
test("False substring prevention in phrase mode", () => {
  const result = matchKeywords(
    "The department released a report",
    ["art"],
    "phrase"
  );

  assert.equal(result.matched, false);
});

// Test 6: Unrelated text
test("Unrelated text", () => {
  const result = matchKeywords(
    "Today is a sunny day",
    ["education"]
  );

  assert.equal(result.matched, false);
});

// Test 7: Explicit alternative keywords
test("Alternative keyword matching", () => {
  const result = matchKeywords(
    "New university established",
    ["school", "university"]
  );

  assert.equal(result.matched, true);
  assert.deepEqual(result.matches, ["university"]);
});

// Test 8: Empty keyword list
test("Empty keyword list disables filtering", () => {
  const result = matchKeywords(
    "General announcement",
    []
  );

  assert.equal(result.matched, true);
  assert.deepEqual(result.matches, []);
});