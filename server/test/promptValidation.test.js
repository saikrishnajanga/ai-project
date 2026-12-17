import test from "node:test";
import assert from "node:assert/strict";
import { InputError, validateOptimizeInput, validatePromptInput } from "../src/utils/promptValidation.js";

test("valid prompt input is trimmed and tags are deduplicated", () => {
  const prompt = validatePromptInput({
    title: "  Clear explainer  ",
    content: "  Explain {{topic}} simply.  ",
    category: "Writing",
    tags: [" clear ", "clear", "", "beginner"]
  });

  assert.equal(prompt.title, "Clear explainer");
  assert.equal(prompt.content, "Explain {{topic}} simply.");
  assert.deepEqual(prompt.tags, ["clear", "beginner"]);
});

test("partial prompt update accepts a single field", () => {
  assert.deepEqual(validatePromptInput({ favorite: true }, { partial: true }), { favorite: true });
});

test("rejects missing prompt content, excessive tags, and unsupported fields", () => {
  assert.throws(() => validatePromptInput({ title: "Prompt", content: " " }), /content is required/i);
  assert.throws(() => validatePromptInput({
    title: "Prompt",
    content: "Write",
    tags: Array(9).fill("tag")
  }), /no more than 8/);
  assert.throws(() => validatePromptInput({ title: "Prompt", content: "Write", owner: "someone" }), /unsupported field/);
});

test("optimization validates prompt size and optional goal", () => {
  assert.deepEqual(
    validateOptimizeInput({ content: "  Draft this  ", goal: "Be concise" }),
    { content: "Draft this", goal: "Be concise" }
  );
  assert.throws(() => validateOptimizeInput({ content: "" }), InputError);
  assert.throws(() => validateOptimizeInput({ content: "Draft", goal: "x".repeat(301) }), /300 characters/);
});
