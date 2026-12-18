import assert from "node:assert/strict";
import test from "node:test";
import { splitMessage } from "./messageChunks";

test("keeps messages at or below Discord's limit and preserves content", () => {
  for (const value of ["a".repeat(2000), "a".repeat(2001), "hello\n\nworld".repeat(500), "😀".repeat(1200)]) {
    const chunks = splitMessage(value);
    assert.ok(chunks.every((chunk) => chunk.length <= 2000));
    assert.equal(chunks.join(""), value);
  }
});

test("returns no chunks for an empty translation", () => {
  assert.deepEqual(splitMessage(""), []);
});

test("splits at a nearby natural boundary", () => {
  const first = "a".repeat(1800) + "\n\n";
  const second = "b".repeat(500);
  assert.deepEqual(splitMessage(first + second), [first, second]);
});

test("does not split a surrogate pair at the limit", () => {
  const first = "a".repeat(1999);
  assert.deepEqual(splitMessage(first + "😀"), [first, "😀"]);
});
