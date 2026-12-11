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

test("AC1: sidebar navItems are in order Dashboard, Profile, Focus Timer, Tasks", () => {
  const source = readFileSync(sidebarPath, "utf8");
  const navItems = parseNavItems(source);
  const labels = navItems.map(item => item.label);
  assert.deepEqual(labels, ["Dashboard", "Profile", "Focus Timer", "Tasks"]);
});

test("AC2: each navItem has correct navigation path", () => {
  const source = readFileSync(sidebarPath, "utf8");
  const navItems = parseNavItems(source);
  const expected = [
    { label: "Dashboard", to: "/dashboard" },
    { label: "Profile", to: "/profile" },
    { label: "Focus Timer", to: "/pomodoro" },
    { label: "Tasks", to: "/tasks" },
  ];
  assert.deepEqual(navItems, expected);
});
