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

test("AC6: varied non-array inputs return zero segments without throwing", () => {
  for (const input of [undefined, null, 0, "tasks", false, {}]) {
    assert.deepEqual(getTaskStatusDistribution(input), zeroSegments);
  }
});

test("AC6: missing or non-string statuses mixed with one done task give done 100 percent from -90", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: 123 }, {}, { status: "done" }, { status: null }]), [
    { key: "todo", label: "To Do", count: 0, percentage: 0, color: "#3b82f6", startAngle: -90, endAngle: -90 },
    { key: "in-progress", label: "In Progress", count: 0, percentage: 0, color: "#f59e0b", startAngle: -90, endAngle: -90 },
    { key: "done", label: "Done", count: 1, percentage: 100, color: "#22c55e", startAngle: -90, endAngle: 270 }
  ]);
});

test("AC3: single in-progress task fills from -90 to 270 with neighbouring zero segments at the boundaries", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: "in-progress" }]), [
    { key: "todo", label: "To Do", count: 0, percentage: 0, color: "#3b82f6", startAngle: -90, endAngle: -90 },
    { key: "in-progress", label: "In Progress", count: 1, percentage: 100, color: "#f59e0b", startAngle: -90, endAngle: 270 },
    { key: "done", label: "Done", count: 0, percentage: 0, color: "#22c55e", startAngle: 270, endAngle: 270 }
  ]);
});

test("AC5: only unknown or blank statuses return the three zero segments at -90", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: "archived" }, { status: "pending" }, { status: "cancelled" }, { status: "" }, { status: "   " }]), zeroSegments);
});

test("AC5: unknown statuses do not affect halves split between todo and done", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: "todo" }, { status: "archived" }, { status: "done" }]), [
    { key: "todo", label: "To Do", count: 1, percentage: 50, color: "#3b82f6", startAngle: -90, endAngle: 90 },
    { key: "in-progress", label: "In Progress", count: 0, percentage: 0, color: "#f59e0b", startAngle: 90, endAngle: 90 },
    { key: "done", label: "Done", count: 1, percentage: 50, color: "#22c55e", startAngle: 90, endAngle: 270 }
  ]);
});

test("AC1: underscore, extra whitespace and inprogress aliases map to the fixed keys", () => {
  const result = getTaskStatusDistribution([{ status: "  TO   DO " }, { status: "to_do" }, { status: "inprogress" }, { status: "In_Progress" }, { status: " DONE " }]);
  assert.deepEqual(result.map((segment) => segment.key), ["todo", "in-progress", "done"]);
  assert.deepEqual(result.map((segment) => segment.count), [2, 2, 1]);
  assert.deepEqual(result.map((segment) => segment.percentage), [40, 40, 20]);
});

test("AC1: repeated done statuses in different cases count three times", () => {
  const result = getTaskStatusDistribution([{ status: "DONE" }, { status: "done" }, { status: " Done " }]);
  assert.deepEqual(result.map((segment) => segment.count), [0, 0, 3]);
  assert.deepEqual(result.map((segment) => segment.percentage), [0, 0, 100]);
  assertAnglesClose(result, [[-90, -90], [-90, -90], [-90, 270]]);
});

test("AC4: one todo and seven done give 12.5 and 87.5 percent with eighth-turn angles", () => {
  assert.deepEqual(getTaskStatusDistribution([{ status: "todo" }, { status: "done" }, { status: "done" }, { status: "done" }, { status: "done" }, { status: "done" }, { status: "done" }, { status: "done" }]), [
    { key: "todo", label: "To Do", count: 1, percentage: 12.5, color: "#3b82f6", startAngle: -90, endAngle: -45 },
    { key: "in-progress", label: "In Progress", count: 0, percentage: 0, color: "#f59e0b", startAngle: -45, endAngle: -45 },
    { key: "done", label: "Done", count: 7, percentage: 87.5, color: "#22c55e", startAngle: -45, endAngle: 270 }
  ]);
});

test("AC4: sixths round percentages to one decimal while angles partition the circle", () => {
  const result = getTaskStatusDistribution([{ status: "todo" }, { status: "todo" }, { status: "in-progress" }, { status: "done" }, { status: "done" }, { status: "done" }]);
  assert.deepEqual(result.map((segment) => segment.count), [2, 1, 3]);
  assert.deepEqual(result.map((segment) => segment.percentage), [33.3, 16.7, 50]);
  assertAnglesClose(result, [[-90, 30], [30, 90], [90, 270]]);
});

test("AC7: does not mutate input and returns fresh segment objects on repeated calls", () => {
  const tasks = [{ status: "todo" }, { status: "done" }];
  const first = getTaskStatusDistribution(tasks);
  assert.deepEqual(tasks, [{ status: "todo" }, { status: "done" }]);
  first[0].count = 999;
  const second = getTaskStatusDistribution(tasks);
  assert.notEqual(first, second);
  assert.notEqual(first[0], second[0]);
  assert.deepEqual(second.map((segment) => segment.count), [1, 0, 1]);
  assert.deepEqual(tasks, [{ status: "todo" }, { status: "done" }]);
});

test("AC7: empty result segments each have exactly the contract fields in order", () => {
  const result = getTaskStatusDistribution([]);
  assert.equal(result.length, 3);
  for (const segment of result) {
    assert.deepEqual(Object.keys(segment), ["key", "label", "count", "percentage", "color", "startAngle", "endAngle"]);
  }
});

test("AC2: repeated empty calls return equal zero segments", () => {
  assert.deepEqual(getTaskStatusDistribution([]), zeroSegments);
  assert.deepEqual(getTaskStatusDistribution([]), getTaskStatusDistribution([]));
});
