import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, "..");
const dashboardPath = resolve(__dirname, "../src/pages/Dashboard.jsx");
const chartPath = resolve(__dirname, "../src/components/Shared/TaskDistributionChart.jsx");
const source = readFileSync(dashboardPath, "utf8");

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

function chartIndex(text) {
  return text.indexOf("<TaskDistributionChart");
}

function chartUsage(text) {
  const index = chartIndex(text);
  if (index === -1) {
    return "";
  }
  return text.slice(index, index + 200);
}

function beforeChart(text, width) {
  const index = chartIndex(text);
  if (index === -1) {
    return "";
  }
  return text.slice(Math.max(0, index - width), index);
}

test("AC1: Dashboard renders one TaskDistributionChart with tasks prop and no Total stat widget", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(chartUsage(source).includes("tasks="), true);
  assert.equal(source.includes("<StatCard"), false);
  assert.equal(source.includes('title="Total Tasks"'), false);
  assert.equal(source.includes('title="Total"'), false);
});

test("AC1: chart fed by Dashboard tasks provides Tasks by status legend wording when present", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(chartUsage(source).includes("tasks="), true);
  if (existsSync(chartPath)) {
    const chartSource = readFileSync(chartPath, "utf8");
    assert.equal(chartSource.includes("Tasks by status"), true);
    assert.equal(chartSource.includes("To Do"), true);
    assert.equal(chartSource.includes("In Progress"), true);
    assert.equal(chartSource.includes("Done"), true);
    assert.equal(chartSource.includes("%"), true);
  }
});

test("AC2: Dashboard.jsx imports TaskDistributionChart from components/Shared and uses it with prop tasks", () => {
  assert.equal(source.includes('from "../components/Shared/TaskDistributionChart'), true);
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(chartUsage(source).includes("tasks="), true);
});

test("AC2: Dashboard.jsx has no StatCard occurrences and retains Dashboard export and getGreeting", () => {
  assert.equal(countOccurrences(source, "StatCard"), 0);
  assert.equal(source.includes("export default Dashboard"), true);
  assert.equal(source.includes("const Dashboard"), true);
  assert.equal(source.includes("const getGreeting"), true);
  assert.equal(source.includes("Good morning"), true);
  assert.equal(source.includes("Good afternoon"), true);
  assert.equal(source.includes("Good evening"), true);
});

test("AC3: chart is placed after the existing loading presentation so No tasks yet cannot show while loading", () => {
  const loadingIndex = source.indexOf("if (loading)");
  const spinnerIndex = source.indexOf("<Spinner");
  const idx = chartIndex(source);
  assert.equal(loadingIndex === -1, false);
  assert.equal(spinnerIndex === -1, false);
  assert.equal(idx === -1, false);
  assert.equal(idx > loadingIndex, true);
  assert.equal(idx > spinnerIndex, true);
  assert.equal(source.includes("No tasks yet"), true);
});

test("AC3: loading Spinner precedes chart and error and empty presentations are retained after load", () => {
  const loadingIndex = source.indexOf("if (loading)");
  const idx = chartIndex(source);
  assert.equal(idx > loadingIndex, true);
  assert.equal(source.includes("<Spinner"), true);
  assert.equal(source.includes("Couldn't load dashboard."), true);
  assert.equal(source.includes("addToast"), true);
  assert.equal(source.includes("No tasks yet"), true);
});

test("AC4: former StatCard usages labelled Total To Do In Progress and Done are gone from the summary area", () => {
  assert.equal(source.includes("<StatCard"), false);
  assert.equal(source.includes('title="Total Tasks"'), false);
  assert.equal(source.includes('title="To Do"'), false);
  assert.equal(source.includes('title="In Progress"'), false);
  assert.equal(source.includes('title="Done"'), false);
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
});

test("AC4: full-width min-width-contained wrapper around the chart prevents 320px horizontal overflow", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(beforeChart(source, 1000).includes("w-full"), true);
  assert.equal(beforeChart(source, 1000).includes("min-w-0"), true);
});

test("AC5: Dashboard adds no new endpoint fetch or auth change and reuses the existing tasks fetch for the chart", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(chartUsage(source).includes("tasks="), true);
  assert.equal(countOccurrences(source, "api.get("), 1);
  assert.equal(source.includes("/tasks?limit=50"), true);
  assert.equal(source.includes("api.post("), false);
  assert.equal(source.includes("api.put("), false);
  assert.equal(source.includes("api.patch("), false);
  assert.equal(source.includes("api.delete("), false);
  assert.equal(source.includes("fetch("), false);
  assert.equal(source.includes("/auth"), false);
});

test("AC5: non-summary Recent Tasks content remains alongside the chart using the existing fetch", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(source.includes("Recent Tasks"), true);
  assert.equal(source.includes("View all"), true);
  assert.equal(source.includes("const fetchData"), true);
  assert.equal(source.includes("tasks.slice(0, 5)"), true);
});
