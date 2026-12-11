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

test("AC1: counts 2 To Do, 1 In Progress and 1 Done with fixed order colours and percentages", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: "To Do" },
    { status: "To Do" },
    { status: "In Progress" },
    { status: "Done" },
  ]);
  assert.deepEqual(result, {
    total: 4,
    segments: [
      { status: "To Do", count: 2, percentage: 50, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 1, percentage: 25, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 1, percentage: 25, color: "var(--sunset-status-success)" },
    ],
  });
});

test("AC2: empty array returns total 0 with three zero segments in fixed order", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn([]), zeroResult);
});

test("AC2: undefined returns total 0 with three zero segments in fixed order", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn(undefined), zeroResult);
});

test("AC3: one of each status returns total 3 with percentages 33 33 33", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: "To Do" },
    { status: "In Progress" },
    { status: "Done" },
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

test("AC4: missing and unknown statuses are ignored", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([
    { status: "To Do" },
    { status: "Archived" },
    {},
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

test("AC5: null is treated as empty and returns the zero result", () => {
  const fn = requireGetTaskDistribution();
  assert.deepEqual(fn(null), zeroResult);
});

test("AC6: getTaskDistribution returns the documented shape through the test runner", () => {
  const fn = requireGetTaskDistribution();
  const result = fn([{ status: "Done" }]);
  assert.deepEqual(result, {
    total: 1,
    segments: [
      { status: "To Do", count: 0, percentage: 0, color: "var(--sunset-status-info)" },
      { status: "In Progress", count: 0, percentage: 0, color: "var(--sunset-status-warning)" },
      { status: "Done", count: 1, percentage: 100, color: "var(--sunset-status-success)" },
    ],
  });
});
