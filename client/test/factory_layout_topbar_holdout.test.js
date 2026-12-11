import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, "..");
const root = resolve(__dirname, "../..");
const appPath = resolve(root, "client/src/App.jsx");
const topbarPath = resolve(root, "client/src/components/Layout/Topbar.jsx");
const sidebarPath = resolve(root, "client/src/components/Layout/Sidebar.jsx");
const cssPath = resolve(root, "client/src/index.css");

function read(path) {
  return readFileSync(path, "utf8");
}

function extractDashLayout(source) {
  const start = source.search(/const\s+DashLayout|function\s+DashLayout/);
  if (start === -1) return "";
  const appStart = source.indexOf("const App", start);
  return source.slice(start, appStart === -1 ? undefined : appStart);
}

function sidebarImportLines(source) {
  return source.split("\n").filter((line) => {
    const trimmed = line.trim();
    return trimmed.startsWith("import") && /\bSidebar\b/.test(trimmed) && /Sidebar\.jsx/.test(trimmed);
  });
}

function importSources(source) {
  return Array.from(source.matchAll(/from\s+["']([^"']+)["']/g), (match) => match[1]);
}

test("AC1: App keeps the existing protected route paths and removes every Sidebar import", () => {
  const source = read(appPath);
  const dashLayout = extractDashLayout(source);
  const paths = Array.from(source.matchAll(/path=["']([^"']+)["']/g), (match) => match[1]);
  for (const expected of ["/dashboard", "/tasks", "/pomodoro", "/profile"]) {
    assert.ok(paths.includes(expected), `missing route path ${expected}`);
    assert.equal(paths.filter((path) => path === expected).length, 1, `duplicate route path ${expected}`);
  }
  assert.equal((dashLayout.match(/<Topbar\b/g) ?? []).length, 1);
  assert.doesNotMatch(source, /<Sidebar\b/);
  assert.deepEqual(sidebarImportLines(source), []);
});

test("AC2: DashLayout never hides the header at desktop and keeps content after Topbar", () => {
  const dashLayout = extractDashLayout(read(appPath));
  assert.doesNotMatch(dashLayout, /<Sidebar\b/);
  assert.doesNotMatch(dashLayout, /\bmd:hidden\b/);
  assert.match(dashLayout, /<Topbar\b/);
  assert.match(dashLayout, /<(?:main|div)[^>]*(?:flex-1|w-full)[^>]*>[\s\S]*\{children\}/);
  const topbarIndex = dashLayout.indexOf("<Topbar");
  const childrenIndex = dashLayout.indexOf("{children}");
  assert.ok(topbarIndex !== -1 && childrenIndex !== -1);
  assert.ok(topbarIndex < childrenIndex);
});

test("AC3: index.css has no fixed sidebar column or sidebar grid template", () => {
  const css = read(cssPath);
  assert.doesNotMatch(css, /grid-template-columns[^;]*sidebar/i);
  assert.doesNotMatch(css, /\.sidebar\b[^{]*\{[^}]*position\s*:\s*fixed/i);
  assert.doesNotMatch(css, /\.sidebar\b[^{]*\{[^}]*left\s*:\s*0/i);
});

test("AC4: protected and task files do not import the Topbar or Sidebar layout modules", () => {
  const files = [
    "client/src/context/AuthContext.jsx",
    "client/src/components/Layout/ProtectedRoute.jsx",
    "client/src/pages/Tasks.jsx",
    "server/src/controllers/taskController.js",
    "server/src/models/Task.js",
    "server/src/routes/tasks.js",
  ];
  for (const relativePath of files) {
    const source = read(resolve(root, relativePath));
    assert.doesNotMatch(source, /from\s+["'][^"']*(?:Topbar|Sidebar)/);
  }
});

test("AC5: Topbar has exactly one navItems import and maps each item's route and icon", () => {
  const source = read(topbarPath);
  const navImports = source.match(/import[^;]*navItems[^;]*from[^;]*Sidebar\.jsx/g) ?? [];
  assert.equal(navImports.length, 1);
  assert.match(source, /navItems\.map\s*\(/);
  assert.match(source, /item\.to/);
  assert.match(source, /item\.icon/);
  assert.match(source, /item\.label/);
});

test("AC6: mobile toggle target exists and both responsive CSS ranges are present", () => {
  const topbar = read(topbarPath);
  const css = read(cssPath);
  const controls = topbar.match(/aria-controls=["']([^"']+)["']/);
  assert.ok(controls, "aria-controls is required");
  assert.match(topbar, new RegExp(`id=["']${controls[1]}["']`));
  assert.match(topbar, /aria-expanded=\{/);
  assert.match(css, /@media[^{]*\(\s*max-width:\s*768px\s*\)/);
  assert.match(css, /@media[^{]*\(\s*min-width:\s*769px\s*\)/);
});

test("AC7: Sidebar remains available with both public exports even though DashLayout does not render it", () => {
  const source = read(sidebarPath);
  assert.match(source, /export\s+(?:const|let|var)\s+navItems\b|export\s*\{[^}]*\bnavItems\b/);
  assert.match(source, /export\s+default\s+Sidebar\b|export\s*\{[^}]*\bSidebar\b/);
});

test("AC8: no unsupported dependency import appears and page components stay attached to the same paths", () => {
  const allowed = new Set(["react", "react-router"]);
  for (const file of [appPath, topbarPath]) {
    for (const sourceName of importSources(read(file))) {
      if (sourceName.startsWith(".")) continue;
      assert.ok(allowed.has(sourceName), `unexpected dependency import: ${sourceName}`);
    }
  }
  const app = read(appPath);
  for (const [path, component] of [
    ["/dashboard", "Dashboard"],
    ["/tasks", "Tasks"],
    ["/pomodoro", "Pomodoro"],
    ["/profile", "Profile"],
  ]) {
    assert.match(app, new RegExp(`path="${path}"[\\s\\S]*?<${component}\\b`));
  }
});
