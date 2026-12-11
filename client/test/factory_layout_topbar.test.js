import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, "..");
const appPath = resolve(__dirname, "../src/App.jsx");
const topbarPath = resolve(__dirname, "../src/components/Layout/Topbar.jsx");
const sidebarPath = resolve(__dirname, "../src/components/Layout/Sidebar.jsx");
const cssPath = resolve(__dirname, "../src/index.css");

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

test("AC1: DashLayout renders Topbar and App has no Sidebar import or Sidebar element", () => {
  const source = read(appPath);
  const dashLayout = extractDashLayout(source);
  assert.ok(dashLayout.length > 0, "DashLayout not found");
  assert.match(dashLayout, /<Topbar\b/);
  assert.doesNotMatch(dashLayout, /<Sidebar\b/);
  assert.doesNotMatch(source, /<Sidebar\b/);
  assert.deepEqual(sidebarImportLines(source), []);
});

test("AC1: protected routes still render the same page components at the same paths", () => {
  const source = read(appPath);
  const routes = [
    ["/dashboard", "Dashboard"],
    ["/tasks", "Tasks"],
    ["/pomodoro", "Pomodoro"],
    ["/profile", "Profile"],
  ];
  for (const [path, component] of routes) {
    assert.match(
      source,
      new RegExp(`path="${path}"[\\s\\S]*?<ProtectedRoute>[\\s\\S]*?<${component}\\b`),
      `${path} must remain a protected ${component} route`
    );
  }
});

test("AC2: at desktop width DashLayout shows no Sidebar and keeps routed content below the header", () => {
  const source = read(appPath);
  const dashLayout = extractDashLayout(source);
  assert.doesNotMatch(dashLayout, /<Sidebar\b/);
  assert.match(dashLayout, /<Topbar\b/);
  assert.doesNotMatch(dashLayout, /\bmd:hidden\b/);
  const topbarIndex = dashLayout.indexOf("<Topbar");
  const childrenIndex = dashLayout.indexOf("{children}");
  assert.ok(topbarIndex !== -1 && childrenIndex !== -1, "DashLayout must contain Topbar and children");
  assert.ok(topbarIndex < childrenIndex, "Topbar must be above routed content");
  assert.match(dashLayout, /<(?:main|div)[^>]*(?:flex-1|w-full)[^>]*>[\s\S]*\{children\}/);
});

test("AC3: index.css does not allocate a fixed left sidebar column", () => {
  const css = read(cssPath);
  assert.doesNotMatch(css, /grid-template-columns[^;]*sidebar/i);
  assert.doesNotMatch(css, /\.sidebar\b[^{]*\{[^}]*position\s*:\s*fixed/i);
  assert.doesNotMatch(css, /\.sidebar\b[^{]*\{[^}]*left\s*:\s*0/i);
});

test("AC4: auth, protected route, tasks page and task server files still expose their existing public markers", () => {
  const root = resolve(__dirname, "../..");
  const checks = [
    ["client/src/context/AuthContext.jsx", /export\s+(?:const|function)\s+useAuth|export\s*\{[^}]*\buseAuth\b/],
    ["client/src/components/Layout/ProtectedRoute.jsx", /export\s+default\s+ProtectedRoute|export\s*\{[^}]*\bProtectedRoute\b/],
    ["client/src/pages/Tasks.jsx", /\bconst\s+Tasks\b|function\s+Tasks\b/],
    ["server/src/controllers/taskController.js", /\b(?:createTask|getTasks)\b/],
    ["server/src/models/Task.js", /\btaskSchema\b/],
    ["server/src/routes/tasks.js", /\brouter\b/],
  ];
  for (const [relativePath, pattern] of checks) {
    assert.match(read(resolve(root, relativePath)), pattern, `${relativePath} must remain unchanged in its public surface`);
  }
});

test("AC5: Topbar imports navItems from Sidebar and renders those items with icons, paths and active state", () => {
  const source = read(topbarPath);
  assert.match(source, /import\s+(?:[^;]+,\s*)?\{\s*navItems\s*\}\s*from\s*["']\.\/Sidebar\.jsx["']/);
  assert.match(source, /navItems\.map\s*\(/);
  assert.match(source, /<NavLink\b/);
  assert.match(source, /to=\{item\.to\}/);
  assert.match(source, /aria-label=\{item\.label\}/);
  assert.match(source, /item\.icon/);
  assert.match(source, /isActive/);
  assert.match(source, /active/);
});

test("AC6: Topbar keeps profile and logout controls in the header", () => {
  const topbar = read(topbarPath);
  const sidebar = read(sidebarPath);
  assert.match(topbar, /useAuth\s*\(/);
  assert.match(topbar, /\blogout\b/i);
  assert.match(topbar, /navItems\.map\s*\(/);
  assert.match(sidebar, /to:\s*["']\/profile["']/);
});

test("AC6: mobile menu toggle is accessible and CSS uses the required 768 and 769 breakpoints", () => {
  const topbar = read(topbarPath);
  const css = read(cssPath);
  assert.match(topbar, /useState\s*\(/);
  assert.match(topbar, /aria-expanded=\{/);
  const controls = topbar.match(/aria-controls=["']([^"']+)["']/);
  assert.ok(controls, "Topbar must expose aria-controls for the mobile menu");
  assert.match(topbar, new RegExp(`id=["']${controls[1]}["']`));
  assert.match(css, /@media[^{]*\(\s*max-width:\s*768px\s*\)/);
  assert.match(css, /@media[^{]*\(\s*min-width:\s*769px\s*\)/);
});

test("AC7: Sidebar remains present and still exports navItems and Sidebar", () => {
  const source = read(sidebarPath);
  assert.match(source, /export\s+(?:const|let|var)\s+navItems\b|export\s*\{[^}]*\bnavItems\b/);
  assert.match(source, /export\s+default\s+Sidebar\b|export\s*\{[^}]*\bSidebar\b/);
});

test("AC8: layout changes add no unsupported import source and keep the existing protected route paths", () => {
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
