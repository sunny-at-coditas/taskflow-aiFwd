import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, "..");
const sidebarPath = resolve(__dirname, "../src/components/Layout/Sidebar.jsx");

function parseNavItems(source) {
  const navItemsMatch = source.match(/const navItems = \[([\s\S]*?)\];/);
  if (!navItemsMatch) return [];
  const arrayContent = navItemsMatch[1];
  const labelMatches = arrayContent.matchAll(/label:\s*"([^"]+)"/g);
  const toMatches = arrayContent.matchAll(/to:\s*"([^"]+)"/g);
  const labels = Array.from(labelMatches, m => m[1]);
  const paths = Array.from(toMatches, m => m[1]);
  return labels.map((label, i) => ({ label, to: paths[i] }));
}

test("AC1: sidebar navItems array exists and has exactly four items", () => {
  const source = readFileSync(sidebarPath, "utf8");
  const navItems = parseNavItems(source);
  assert.equal(navItems.length, 4);
});

test("AC1: each navItem has a label and a to path", () => {
  const source = readFileSync(sidebarPath, "utf8");
  const navItems = parseNavItems(source);
  for (const item of navItems) {
    assert.ok(item.label, `missing label for item with to: ${item.to}`);
    assert.ok(item.to, `missing to path for item with label: ${item.label}`);
    assert.match(item.to, /^\//, `to path must start with /: ${item.to}`);
  }
});

test("AC2: all navigation paths are unique", () => {
  const source = readFileSync(sidebarPath, "utf8");
  const navItems = parseNavItems(source);
  const paths = navItems.map(item => item.to);
  const uniquePaths = new Set(paths);
  assert.equal(uniquePaths.size, paths.length, "duplicate navigation paths found");
});

test("AC2: all labels are unique", () => {
  const source = readFileSync(sidebarPath, "utf8");
  const navItems = parseNavItems(source);
  const labels = navItems.map(item => item.label);
  const uniqueLabels = new Set(labels);
  assert.equal(uniqueLabels.size, labels.length, "duplicate labels found");
});
