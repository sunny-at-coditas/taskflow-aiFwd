import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');
const sidebarPath = resolve(__dirname, '../src/components/Layout/Sidebar.jsx');

function readSidebar() {
  return readFileSync(sidebarPath, 'utf8');
}

function parseField(text, field) {
  const quote = String.fromCharCode(34);
  const marker = field + ': ' + quote;
  const start = text.indexOf(marker);
  if (start === -1) return null;
  const valueStart = start + marker.length;
  const valueEnd = text.indexOf(quote, valueStart);
  if (valueEnd === -1) return null;
  return text.slice(valueStart, valueEnd);
}

function parseNavItems(source) {
  const startMarker = 'const navItems = [';
  const start = source.indexOf(startMarker);
  assert.ok(start !== -1, 'navItems should be defined in Sidebar.jsx');
  const bodyStart = start + startMarker.length;
  const end = source.indexOf('];', bodyStart);
  assert.ok(end !== -1, 'navItems array should be closed');
  const body = source.slice(bodyStart, end);
  const entries = [];
  let depth = 0;
  let entryStart = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '{') {
      if (depth === 0) {
        entryStart = i;
      }
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && entryStart !== -1) {
        const text = body.slice(entryStart, i + 1);
        entries.push({
          to: parseField(text, 'to'),
          label: parseField(text, 'label'),
          icon: text,
        });
        entryStart = -1;
      }
    }
  }
  return entries;
}

function getNavItems() {
  return parseNavItems(readSidebar());
}

test('AC1: navItems has exactly four unique labels in the required order', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.equal(labels.length, 4);
  assert.equal(new Set(labels).size, 4);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});

test('AC2: parsing and rendering order is stable and labels are shown by default', () => {
  const first = getNavItems().map((item) => item.label);
  const second = getNavItems().map((item) => item.label);
  assert.deepEqual(second, first);
  assert.deepEqual(first, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  const source = readSidebar();
  assert.ok(source.includes('navItems.map('), 'sidebar should render navItems in array order');
  assert.ok(source.includes('<span>{item.label}</span>'), 'sidebar should render each visible label');
  assert.ok(source.includes('const [collapsed, setCollapsed] = useState(false)'), 'labels should be visible by default');
});

test('AC3: Tasks and Profile routes are exact and NavLink uses item routes', () => {
  const items = getNavItems();
  const byLabel = Object.fromEntries(items.map((item) => [item.label, item]));
  assert.equal(byLabel.Tasks.to, '/tasks');
  assert.equal(byLabel.Profile.to, '/profile');
  const source = readSidebar();
  assert.ok(source.includes('to={item.to}'), 'Sidebar should use each navItem route target');
  assert.ok(source.includes('<NavLink'), 'sidebar should render navigation links with NavLink');
});

test('AC5: all sidebar route targets are unique absolute paths', () => {
  const routes = getNavItems().map((item) => item.to);
  assert.equal(routes.length, 4);
  assert.equal(new Set(routes).size, 4);
  for (const route of routes) {
    assert.ok(route.startsWith('/'), 'route should start with /');
  }
});

test('AC4: Dashboard and Focus Timer keep first and third positions, and old order is rejected', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.equal(labels[0], 'Dashboard');
  assert.equal(labels[2], 'Focus Timer');
  assert.equal(labels[1], 'Tasks');
  assert.equal(labels[3], 'Profile');
  assert.notDeepEqual(labels, ['Dashboard', 'Profile', 'Focus Timer', 'Tasks']);
});

test('AC5: sidebar contains exactly one NavLink renderer for the four navItems', () => {
  const items = getNavItems();
  const source = readSidebar();
  const navLinkCount = source.split('<NavLink').length - 1;
  assert.equal(items.length, 4);
  assert.equal(navLinkCount, 1);
});

test('AC5: every link keeps its original route and icon', () => {
  const byLabel = Object.fromEntries(getNavItems().map((item) => [item.label, item]));
  assert.equal(byLabel.Dashboard.to, '/dashboard');
  assert.equal(byLabel.Tasks.to, '/tasks');
  assert.equal(byLabel['Focus Timer'].to, '/pomodoro');
  assert.equal(byLabel.Profile.to, '/profile');
  assert.ok(byLabel.Dashboard.icon.includes('<rect'));
  assert.ok(byLabel.Tasks.icon.includes('M9 11l3 3L22 4'));
  assert.ok(byLabel['Focus Timer'].icon.includes('M12 9v4l3 2'));
  assert.ok(byLabel.Profile.icon.includes('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'));
});

test('AC5: no duplicate labels or routes and styling tokens are preserved', () => {
  const items = getNavItems();
  const labels = items.map((item) => item.label);
  const routes = items.map((item) => item.to);
  assert.equal(new Set(labels).size, labels.length);
  assert.equal(new Set(routes).size, routes.length);
  const source = readSidebar();
  assert.ok(source.includes('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200'));
  assert.ok(source.includes('bg-primary-600 text-white shadow-md shadow-primary-600/20'));
  assert.ok(source.includes('text-text-secondary hover:text-white hover:bg-surface-raised'));
});