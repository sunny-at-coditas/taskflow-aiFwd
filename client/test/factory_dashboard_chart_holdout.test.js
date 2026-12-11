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

test("AC1: exactly one chart usage passes tasks and shared chart legend wording is present when chart exists", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(chartUsage(source).includes("tasks="), true);
  assert.equal(source.includes('title="Total Tasks"'), false);
  if (existsSync(chartPath)) {
    const chartSource = readFileSync(chartPath, "utf8");
    assert.equal(chartSource.includes("Tasks by status"), true);
    assert.equal(chartSource.includes("To Do"), true);
    assert.equal(chartSource.includes("In Progress"), true);
    assert.equal(chartSource.includes("Done"), true);
    assert.equal(chartSource.includes("%"), true);
    assert.equal(chartSource.includes("No tasks yet"), true);
  }
});

test("AC2: getGreeting hour branches and Dashboard export remain while StatCard is fully removed", () => {
  assert.equal(countOccurrences(source, "StatCard"), 0);
  assert.equal(source.includes("hour >= 5 && hour < 12"), true);
  assert.equal(source.includes("hour >= 12 && hour < 17"), true);
  assert.equal(source.includes("export default Dashboard"), true);
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
});

test("AC2: TaskDistributionChart import from shared path appears before Dashboard component in source", () => {
  const importIndex = source.indexOf("components/Shared/TaskDistributionChart");
  const dashboardIndex = source.indexOf("const Dashboard");
  assert.equal(importIndex === -1, false);
  assert.equal(dashboardIndex === -1, false);
  assert.equal(importIndex < dashboardIndex, true);
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(chartUsage(source).includes("tasks="), true);
});

test("AC3: source between loading return and chart contains Spinner but no chart or No tasks yet", () => {
  const loadingIndex = source.indexOf("if (loading)");
  const idx = chartIndex(source);
  assert.equal(idx > loadingIndex, true);
  const between = source.slice(loadingIndex, idx);
  assert.equal(between.includes("<Spinner"), true);
  assert.equal(between.includes("<TaskDistributionChart"), false);
  assert.equal(between.includes("No tasks yet"), false);
});

test("AC3: empty tasks wording remains available after loading in Dashboard and shared chart when present", () => {
  const loadingIndex = source.indexOf("if (loading)");
  const idx = chartIndex(source);
  assert.equal(idx > loadingIndex, true);
  assert.equal(source.includes("No tasks yet"), true);
  if (existsSync(chartPath)) {
    const chartSource = readFileSync(chartPath, "utf8");
    assert.equal(chartSource.includes("No tasks yet"), true);
    assert.equal(chartSource.includes("Tasks by status"), true);
  }
});

test("AC4: chart wrapper immediately before chart in source is full width and min-width contained at 320px", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(beforeChart(source, 300).includes("w-full"), true);
  assert.equal(beforeChart(source, 300).includes("min-w-0"), true);
  assert.equal(source.includes("<StatCard"), false);
  assert.equal(source.includes('title="To Do"'), false);
  assert.equal(source.includes('title="In Progress"'), false);
  assert.equal(source.includes('title="Done"'), false);
});

test("AC5: only existing api.get tasks endpoint is called and no new fetch or auth endpoint appears while chart is present", () => {
  assert.equal(countOccurrences(source, "<TaskDistributionChart"), 1);
  assert.equal(countOccurrences(source, "api.get("), 1);
  assert.equal(source.includes("/tasks?limit=50"), true);
  assert.equal(source.includes("api.post("), false);
  assert.equal(source.includes("api.put("), false);
  assert.equal(source.includes("api.patch("), false);
  assert.equal(source.includes("api.delete("), false);
  assert.equal(source.includes("fetch("), false);
  assert.equal(source.includes("/auth"), false);
  assert.equal(source.includes("/login"), false);
  assert.equal(source.includes("localStorage"), false);
  assert.equal(source.includes("sessionStorage"), false);
});
