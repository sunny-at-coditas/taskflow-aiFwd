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
      if (depth === 0) entryStart = i;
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

test('AC1: navItems has exactly four unique labels in the required order across repeated reads', () => {
  const first = getNavItems();
  const second = getNavItems();
  const firstLabels = first.map((item) => item.label);
  const secondLabels = second.map((item) => item.label);
  assert.deepEqual(firstLabels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  assert.deepEqual(secondLabels, firstLabels);
  assert.equal(first.length, 4);
  assert.equal(new Set(firstLabels).size, 4);
});

test('AC1: rendered label order follows the collection and labels are expanded by default', () => {
  const source = readSidebar();
  assert.ok(source.includes('navItems.map'));
  assert.ok(source.includes('<span>{item.label}</span>'));
  assert.ok(source.includes('const [collapsed, setCollapsed] = useState(false)'));
  assert.deepEqual(parseNavItems(source).map((item) => item.label), ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});

test('AC2: Tasks is second and keeps its route and original icon', () => {
  const items = getNavItems();
  assert.equal(items[1].label, 'Tasks');
  assert.equal(items[1].to, '/tasks');
  assert.ok(items[1].icon.includes('<svg'));
  assert.ok(items[1].icon.includes('M9 11l3 3L22 4'));
  assert.ok(items[1].icon.includes('M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'));
});

test('AC2: Tasks remains in the same four-item collection with a unique route', () => {
  const items = getNavItems();
  const tasksItems = items.filter((item) => item.label === 'Tasks');
  assert.equal(tasksItems.length, 1);
  assert.equal(items.length, 4);
  assert.equal(items[1].to, '/tasks');
  assert.equal(new Set(items.map((item) => item.to)).size, 4);
});

test('AC3: Profile is fourth and keeps its route and original icon', () => {
  const items = getNavItems();
  assert.equal(items[3].label, 'Profile');
  assert.equal(items[3].to, '/profile');
  assert.ok(items[3].icon.includes('<svg'));
  assert.ok(items[3].icon.includes('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'));
  assert.ok(items[3].icon.includes('<circle'));
});

test('AC3: Profile remains in the same four-item collection with a unique route', () => {
  const items = getNavItems();
  const profileItems = items.filter((item) => item.label === 'Profile');
  assert.equal(profileItems.length, 1);
  assert.equal(items.length, 4);
  assert.equal(items[3].to, '/profile');
  assert.equal(new Set(items.map((item) => item.to)).size, 4);
});

test('AC4: Dashboard first and Focus Timer third without adding removing or renaming labels', () => {
  const items = getNavItems();
  const labels = items.map((item) => item.label);
  assert.equal(labels[0], 'Dashboard');
  assert.equal(labels[2], 'Focus Timer');
  assert.equal(items.length, 4);
  assert.deepEqual([...labels].sort(), ['Dashboard', 'Focus Timer', 'Profile', 'Tasks']);
});

test('AC4: routes contain exactly the four existing destinations with no duplicates', () => {
  const routes = getNavItems().map((item) => item.to);
  assert.equal(routes.length, 4);
  assert.equal(new Set(routes).size, 4);
  assert.deepEqual([...routes].sort(), ['/dashboard', '/pomodoro', '/profile', '/tasks']);
});

test('AC5: each label keeps its existing destination after reordering', () => {
  const items = getNavItems();
  assert.deepEqual(items.map((item) => item.label), ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  const byLabel = Object.fromEntries(items.map((item) => [item.label, item]));
  assert.equal(byLabel.Dashboard.to, '/dashboard');
  assert.equal(byLabel.Tasks.to, '/tasks');
  assert.equal(byLabel['Focus Timer'].to, '/pomodoro');
  assert.equal(byLabel.Profile.to, '/profile');
});

test('AC5: each label keeps its distinct original icon after reordering', () => {
  const items = getNavItems();
  assert.deepEqual(items.map((item) => item.label), ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  const byLabel = Object.fromEntries(items.map((item) => [item.label, item]));
  assert.ok(byLabel.Dashboard.icon.includes('<rect'));
  assert.ok(byLabel.Tasks.icon.includes('M9 11l3 3L22 4'));
  assert.ok(byLabel['Focus Timer'].icon.includes('M12 9v4l3 2'));
  assert.ok(byLabel.Profile.icon.includes('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'));
});

test('AC5: NavLink active and inactive classes are still applied through isActive', () => {
  const source = readSidebar();
  assert.deepEqual(parseNavItems(source).map((item) => item.label), ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  assert.ok(source.includes('className={({ isActive }) =>'));
  assert.ok(source.includes('bg-primary-600 text-white shadow-md shadow-primary-600/20'));
  assert.ok(source.includes('text-text-secondary hover:text-white hover:bg-surface-raised'));
});

test('AC5: no additional per-item access filtering was introduced into the shared collection', () => {
  const source = readSidebar();
  assert.deepEqual(parseNavItems(source).map((item) => item.label), ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  assert.ok(source.includes('const { user, logout } = useAuth();'));
  assert.ok(source.includes('navItems.map'));
  assert.equal(source.includes('navItems.filter'), false);
});
