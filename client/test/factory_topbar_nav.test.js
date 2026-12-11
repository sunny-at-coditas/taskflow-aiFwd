import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, "..");
const topbarPath = resolve(__dirname, "../src/components/Layout/Topbar.jsx");
const sidebarPath = resolve(__dirname, "../src/components/Layout/Sidebar.jsx");
const cssPath = resolve(__dirname, "../src/index.css");
const appPath = resolve(__dirname, "../src/App.jsx");

function read(filePath) {
  return readFileSync(filePath, "utf8");
}

function getNavItemsArrayContent(source) {
  const marker = "const navItems = [";
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, "Sidebar must define navItems");
  const end = source.indexOf("];", start);
  assert.notEqual(end, -1, "Sidebar navItems array must end");
  return source.slice(start + marker.length, end);
}

function getQuotedValues(arrayContent, key) {
  return arrayContent
    .split(`${key}: "`)
    .slice(1)
    .map((part) => part.slice(0, part.indexOf('"')));
}

function findRuleBody(css, selector) {
  let index = css.indexOf(selector);
  while (index !== -1) {
    let next = index + selector.length;
    while (css[next] === " " || css[next] === "\n" || css[next] === "\t") next++;
    if (css[next] === "{") {
      const open = next;
      const close = css.indexOf("}", open);
      return css.slice(open + 1, close);
    }
    index = css.indexOf(selector, index + 1);
  }
  return "";
}

test("AC1: Topbar imports navItems from Sidebar and keeps the four required labels", () => {
  const topbar = read(topbarPath);
  const sidebar = read(sidebarPath);
  assert.ok(topbar.includes("navItems"));
  assert.ok(topbar.includes("./Sidebar"));
  assert.ok(!topbar.includes("const navItems"));
  assert.ok(!topbar.includes("let navItems"));
  assert.ok(!topbar.includes("var navItems"));
  const arrayContent = getNavItemsArrayContent(sidebar);
  assert.deepEqual(getQuotedValues(arrayContent, "label"), ["Dashboard", "Profile", "Focus Timer", "Tasks"]);
});

test("AC2: Topbar NavLink uses each nav item's to, icon and label", () => {
  const topbar = read(topbarPath);
  assert.ok(topbar.includes("navItems.map"));
  assert.ok(topbar.includes("<NavLink"));
  assert.ok(topbar.includes("to={item.to}") || topbar.includes("to={to}"));
  assert.ok(topbar.includes("aria-label={item.label}") || topbar.includes("aria-label={label}"));
  assert.ok(topbar.includes("item.icon") || topbar.includes("icon:"));
});

test("AC3: Topbar NavLink uses isActive to add the active class", () => {
  const topbar = read(topbarPath);
  assert.ok(topbar.includes("<NavLink"));
  assert.ok(topbar.includes("isActive"));
  assert.ok(topbar.includes("topbar-nav-link"));
  assert.ok(topbar.includes("active"));
  assert.ok(!topbar.includes('className="topbar-nav-link active"'));
  assert.ok(!topbar.includes("className='topbar-nav-link active'"));
});

test("AC4: Topbar adds navigation without new authentication calls", () => {
  const topbar = read(topbarPath);
  assert.ok(topbar.includes("navItems.map"));
  assert.ok(!topbar.includes("useAuth"));
  assert.ok(!topbar.includes("logout("));
});

test("AC5: CSS makes topbar-nav a horizontal flex row at 1280px and styles active links", () => {
  const css = read(cssPath);
  const mediaIndex = css.indexOf("1280px");
  assert.notEqual(mediaIndex, -1);
  assert.notEqual(css.indexOf(".topbar-nav", mediaIndex), -1);
  const navRule = findRuleBody(css, ".topbar-nav");
  assert.ok(navRule.includes("flex"));
  assert.ok(navRule.includes("row") || navRule.includes("flex-row"));
  const activeRule = findRuleBody(css, ".topbar-nav-link.active");
  assert.ok(activeRule.trim().length > 0);
});

test("AC6: App still renders Sidebar and Topbar uses the shared navItems", () => {
  const app = read(appPath);
  const topbar = read(topbarPath);
  assert.ok(app.includes("<Sidebar"));
  assert.ok(topbar.includes("navItems.map"));
});

test("AC7: Topbar renders four NavLinks in navItems order inside topbar-nav", () => {
  const sidebar = read(sidebarPath);
  const topbar = read(topbarPath);
  const labels = getQuotedValues(getNavItemsArrayContent(sidebar), "label");
  assert.equal(labels.length, 4);
  assert.ok(topbar.includes("topbar-nav"));
  assert.ok(topbar.includes("navItems.map"));
  assert.ok(topbar.includes("<NavLink"));
  assert.ok(topbar.includes("topbar-nav-link"));
  assert.ok(!topbar.includes("navItems.reverse"));
  assert.ok(!topbar.includes("navItems.sort"));
});
