import { test } from "node:test";
import assert from "node:assert/strict";

// Guarded dynamic import so a missing feature fails as an assertion in each
// test, rather than as a loader error for the whole file.
let getTaskDistribution;
let importError;
try {
  const mod = await import("../src/utils/taskDistribution.js");
  getTaskDistribution = mod.getTaskDistribution;
} catch (error) {
  importError = error;
}

function requireGetTaskDistribution() {
  assert.equal(
    importError,
    undefined,
    `client/src/utils/taskDistribution.js should import successfully: ${importError && importError.message}`
  );
  assert.equal(
    typeof getTaskDistribution,
    "function",
    "getTaskDistribution should be exported as a function from client/src/utils/taskDistribution.js"
  );
  return getTaskDistribution;
}

const zeroResult = {
  total: 0,
  segments: [
    { status: "To Do", count: 0, percentage: 0, color: "var(--sunset-status-info)" },
    { status: "In Progress", count: 0, percentage: 0, color: "var(--sunset-status-warning)" },
    { status: "Done", count: 0, percentage: 0, color: "var(--sunset-status-success)" },
  ],
};

test("AC5: a string value is treated as empty", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn("To Do"), zeroResult);
});

test("AC5: a number value is treated as empty", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn(42), zeroResult);
});

test("AC5: a plain object value is treated as empty", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn({ status: "To Do" }), zeroResult);
});

test("AC2: calling with no argument returns the zero result", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn(), zeroResult);
});

test("AC4: only unknown statuses returns total 0 with zero segments", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn([{ status: "Archived" }, { status: "Cancelled" }]), zeroResult);
});

test("AC4: null numeric and undefined status values are ignored", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: null },
    { status: 123 },
    { status: undefined },
    { status: "To Do" },
  ]);
  assert.deepEqual(result, {
    total: 1,
    segments: [
      { status: "To Do", count: 1, percentage: 100, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 0, percentage: 0, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 0, percentage: 0, color: "var(--sunset-status-success)" },
    ],
  });
});

test("AC4: only exact status matches are counted", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: "to do" },
    { status: "DONE" },
    { status: " Done" },
    { status: "In Progress " },
  ]);
  assert.deepEqual(result, zeroResult);
});

test("AC1: segment order is fixed regardless of input order", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: "Done" },
    { status: "In Progress" },
    { status: "To Do" },
  ]);
  assert.deepEqual(result, {
    total: 3,
    segments: [
      { status: "To Do", count: 1, percentage: 33, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 1, percentage: 33, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 1, percentage: 33, color: "var(--sunset-status-success)" },
    ],
  });
});

test("AC1: tasks with extra fields are counted by their exact status", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: "In Progress", title: "Write tests" },
    { status: "In Progress", title: "Ship it" },
  ]);
  assert.deepEqual(result, {
    total: 2,
    segments: [
      { status: "To Do", count: 0, percentage: 0, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 2, percentage: 100, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 0, percentage: 0, color: "var(--sunset-status-success)" },
    ],
  });
});

test("AC3: two thirds rounds to 67 percent", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: "To Do" },
    { status: "Done" },
    { status: "Done" },
  ]);
  assert.deepEqual(result, {
    total: 3,
    segments: [
      { status: "To Do", count: 1, percentage: 33, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 0, percentage: 0, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 2, percentage: 67, color: "var(--sunset-status-success)" },
    ],
  });
});

test("AC3: one eighth rounds to 13 percent and seven eighths to 88 percent", () => {
  const fn = requireGetTaskDistribution();
  const tasks = [{ status: "To Do" }];
  for (let i = 0; i < 7; i += 1) {
    tasks.push({ status: "Done" });
  }
  assert.deepEqual(fn(tasks), {
    total: 8,
    segments: [
      { status: "To Do", count: 1, percentage: 13, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 0, percentage: 0, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 7, percentage: 88, color: "var(--sunset-status-success)" },
    ],
  });
});

test("AC1: repeated calls return equal results and do not mutate the input", () => {
  const fn = requireGetTaskDistribution();
  const input = [{ status: "To Do" }, { status: "Done" }];
  const first = fn(input);
  const second = fn(input);
  assert.deepEqual(first, second);
  assert.deepEqual(first, {
    total: 2,
    segments: [
      { status: "To Do", count: 1, percentage: 50, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 0, percentage: 0, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 1, percentage: 50, color: "var(--sunset-status-success)" },
    ],
  });
  assert.deepEqual(input, [{ status: "To Do" }, { status: "Done" }]);
});
