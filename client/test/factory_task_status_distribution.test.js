import { test } from "node:test";
import assert from "node:assert/strict";
import { getTaskStatusDistribution } from "../src/utils/taskStatusDistribution.js";

function assertAnglesClose(segments, expectedAngles) {
  for (let i = 0; i < segments.length; i += 1) {
    assert.ok(Math.abs(segments[i].startAngle - expectedAngles[i][0]) < 1e-9);
    assert.ok(Math.abs(segments[i].endAngle - expectedAngles[i][1]) < 1e-9);
  }
}

const zeroSegments = [
  { key: "todo", label: "To Do", count: 0, percentage: 0, color: "#3b82f6", startAngle: -90, endAngle: -90 },
  { key: "in-progress", label: "In Progress", count: 0, percentage: 0, color: "#f59e0b", startAngle: -90, endAngle: -90 },
  { key: "done", label: "Done", count: 0, percentage: 0, color: "#22c55e", startAngle: -90, endAngle: -90 }
];

test("AC1: returns exact segments for two todo, one in-progress and one done", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: "todo" }, { status: "To Do" }, { status: "in-progress" }, { status: "done" }]), [
    { key: "todo", label: "To Do", count: 2, percentage: 50, color: "#3b82f6", startAngle: -90, endAngle: 90 },
    { key: "in-progress", label: "In Progress", count: 1, percentage: 25, color: "#f59e0b", startAngle: 90, endAngle: 180 },
    { key: "done", label: "Done", count: 1, percentage: 25, color: "#22c55e", startAngle: 180, endAngle: 270 }
  ]);
});

test("AC2: empty array returns three zero segments at -90 to -90", () => {
  assert.deepEqual(getTaskStatusDistribution([]), zeroSegments);
});

test("AC3: single todo task fills the full circle and later segments sit at 270", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: "todo" }]), [
    { key: "todo", label: "To Do", count: 1, percentage: 100, color: "#3b82f6", startAngle: -90, endAngle: 270 },
    { key: "in-progress", label: "In Progress", count: 0, percentage: 0, color: "#f59e0b", startAngle: 270, endAngle: 270 },
    { key: "done", label: "Done", count: 0, percentage: 0, color: "#22c55e", startAngle: 270, endAngle: 270 }
  ]);
});

test("AC4: one of each status gives 33.3 percent each and exact third angles", () => {
  const result = getTaskStatusDistribution([{ status: "todo" }, { status: "in-progress" }, { status: "done" }]);
  assert.deepEqual(result.map((segment) => segment.count), [1, 1, 1]);
  assert.deepEqual(result.map((segment) => segment.percentage), [33.3, 33.3, 33.3]);
  assertAnglesClose(result, [[-90, 30], [30, 150], [150, 270]]);
});

test("AC5: unknown status is excluded from counts and from the denominator", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: "todo" }, { status: "archived" }]), [
    { key: "todo", label: "To Do", count: 1, percentage: 100, color: "#3b82f6", startAngle: -90, endAngle: 270 },
    { key: "in-progress", label: "In Progress", count: 0, percentage: 0, color: "#f59e0b", startAngle: 270, endAngle: 270 },
    { key: "done", label: "Done", count: 0, percentage: 0, color: "#22c55e", startAngle: 270, endAngle: 270 }
  ]);
});

test("AC1: normalises case and separator variants of known statuses", () => {
  const result = getTaskStatusDistribution([{ status: "TO DO" }, { status: "To-Do" }, { status: "In Progress" }, { status: "IN-PROGRESS" }, { status: "Done" }]);
  assert.deepEqual(result.map((segment) => segment.key), ["todo", "in-progress", "done"]);
  assert.deepEqual(result.map((segment) => segment.count), [2, 2, 1]);
  assert.deepEqual(result.map((segment) => segment.percentage), [40, 40, 20]);
});

test("AC6: non-array input returns zero segments without throwing", () => {
  for (const input of [undefined, null, "todo", 42, {}, true]) {
    assert.deepEqual(getTaskStatusDistribution(input), zeroSegments);
  }
});

test("AC6: missing or non-string statuses contribute no known tasks", () => {
  const result = getTaskStatusDistribution([{}, { status: undefined }, { status: null }, { status: 5 }, { status: true }, { status: ["done"] }, { status: {} }]);
  assert.deepEqual(result, zeroSegments);
});

test("AC7: getTaskStatusDistribution is a named export function with exact segment fields in order", () => {
  assert.equal(typeof getTaskStatusDistribution, "function");
  const result = getTaskStatusDistribution([{ status: "done" }]);
  for (const segment of result) {
    assert.deepEqual(Object.keys(segment), ["key", "label", "count", "percentage", "color", "startAngle", "endAngle"]);
  }
  assert.deepEqual(result.map((segment) => segment.key), ["todo", "in-progress", "done"]);
  assert.deepEqual(result.map((segment) => segment.label), ["To Do", "In Progress", "Done"]);
  assert.deepEqual(result.map((segment) => segment.color), ["#3b82f6", "#f59e0b", "#22c55e"]);
});

test("AC7: segment order is fixed regardless of input order", () => {
  const result = getTaskStatusDistribution([{ status: "done" }, { status: "in-progress" }, { status: "todo" }]);
  assert.deepEqual(result.map((segment) => segment.label), ["To Do", "In Progress", "Done"]);
  assert.deepEqual(result.map((segment) => segment.count), [1, 1, 1]);
});
