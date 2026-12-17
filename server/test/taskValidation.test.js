import test from "node:test";
import assert from "node:assert/strict";
import { InputError, validateTaskInput } from "../src/utils/taskValidation.js";

test("valid task input is trimmed and normalized", () => {
  const task = validateTaskInput({
    title: "  Ship the first version  ",
    description: "  Check the build  ",
    dueDate: "2026-12-31",
    priority: "high"
  });

  assert.equal(task.title, "Ship the first version");
  assert.equal(task.description, "Check the build");
  assert.equal(task.dueDate.toISOString(), "2026-12-31T00:00:00.000Z");
  assert.equal(task.priority, "high");
});

test("partial update accepts a single editable field", () => {
  assert.deepEqual(validateTaskInput({ status: "done" }, { partial: true }), { status: "done" });
});

test("rejects blank titles and empty partial updates", () => {
  assert.throws(() => validateTaskInput({ title: "   " }), InputError);
  assert.throws(() => validateTaskInput({}, { partial: true }), /at least one field/);
});

test("rejects invalid status, unsupported fields, and impossible dates", () => {
  assert.throws(() => validateTaskInput({ title: "Task", status: "blocked" }), /Status must/);
  assert.throws(() => validateTaskInput({ title: "Task", owner: "someone" }), /unsupported field/);
  assert.throws(() => validateTaskInput({ title: "Task", dueDate: "2026-02-30" }), /valid calendar date/);
});
