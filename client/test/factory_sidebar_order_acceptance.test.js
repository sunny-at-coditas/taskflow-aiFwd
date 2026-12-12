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

test('AC1: Sidebar nav labels render in Dashboard, Tasks, Focus Timer, Profile order', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});

test('AC1: Sidebar renders labels from the navItems collection in array order', () => {
  const source = readSidebar();
  const labels = parseNavItems(source).map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  assert.ok(source.includes('navItems.map'), 'navItems should be rendered as a collection');
  assert.ok(source.includes('<span>{item.label}</span>'), 'nav labels should come from each nav item');
});

test('AC2: Tasks is second in the nav collection and still targets /tasks', () => {
  const items = getNavItems();
  assert.equal(items[1].label, 'Tasks');
  assert.equal(items[1].to, '/tasks');
  assert.equal(items.length, 4);
});

test('AC2: Tasks remains in the shared NavLink collection after reordering', () => {
  const source = readSidebar();
  const items = parseNavItems(source);
  assert.equal(items[1].label, 'Tasks');
  assert.equal(items[1].to, '/tasks');
  assert.ok(source.includes('navItems.map'), 'sidebar should render the shared navItems collection');
  assert.ok(source.includes('<NavLink'), 'sidebar should render navigation links with NavLink');
  assert.ok(source.includes('to={item.to}'), 'sidebar should use each nav item route target');
});

test('AC3: Profile is fourth in the nav collection and still targets /profile', () => {
  const items = getNavItems();
  assert.equal(items[3].label, 'Profile');
  assert.equal(items[3].to, '/profile');
  assert.equal(items.length, 4);
});

test('AC3: Profile remains in the shared NavLink collection after reordering', () => {
  const source = readSidebar();
  const items = parseNavItems(source);
  assert.equal(items[3].label, 'Profile');
  assert.equal(items[3].to, '/profile');
  assert.ok(source.includes('navItems.map'), 'sidebar should render the shared navItems collection');
  assert.ok(source.includes('<NavLink'), 'sidebar should render navigation links with NavLink');
  assert.ok(source.includes('to={item.to}'), 'sidebar should use each nav item route target');
});

test('AC4: Dashboard remains first and Focus Timer remains third', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.equal(labels[0], 'Dashboard');
  assert.equal(labels[2], 'Focus Timer');
});

test('AC4: nav labels and routes are exactly the four existing values with no duplicates', () => {
  const items = getNavItems();
  const labels = items.map((item) => item.label);
  const routes = items.map((item) => item.to);
  assert.equal(items.length, 4);
  assert.equal(new Set(labels).size, 4);
  assert.equal(new Set(routes).size, 4);
  assert.deepEqual([...labels].sort(), ['Dashboard', 'Focus Timer', 'Profile', 'Tasks']);
  assert.deepEqual([...routes].sort(), ['/dashboard', '/pomodoro', '/profile', '/tasks']);
});

test('AC5: each existing label keeps its existing destination after the order change', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  const byLabel = Object.fromEntries(getNavItems().map((item) => [item.label, item]));
  assert.equal(byLabel.Dashboard.to, '/dashboard');
  assert.equal(byLabel.Tasks.to, '/tasks');
  assert.equal(byLabel['Focus Timer'].to, '/pomodoro');
  assert.equal(byLabel.Profile.to, '/profile');
});

test('AC5: each existing label keeps its existing icon after the order change', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  const byLabel = Object.fromEntries(getNavItems().map((item) => [item.label, item]));
  assert.ok(byLabel.Dashboard.icon.includes('<rect'));
  assert.ok(byLabel.Tasks.icon.includes('M9 11l3 3L22 4'));
  assert.ok(byLabel['Focus Timer'].icon.includes('M12 9v4l3 2'));
  assert.ok(byLabel.Profile.icon.includes('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'));
});

test('AC5: NavLink active-state handling remains unchanged', () => {
  const source = readSidebar();
  const labels = parseNavItems(source).map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  assert.ok(source.includes('className={({ isActive }) =>'));
  assert.ok(source.includes('isActive'));
  assert.ok(source.includes('bg-primary-600 text-white shadow-md shadow-primary-600/20'));
  assert.ok(source.includes('text-text-secondary hover:text-white hover:bg-surface-raised'));
});

test('AC5: sidebar access behavior still renders every nav item from the authenticated collection', () => {
  const source = readSidebar();
  const labels = parseNavItems(source).map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  assert.ok(source.includes('const { user, logout } = useAuth();'));
  assert.ok(source.includes('navItems.map'));
  assert.equal(source.includes('navItems.filter'), false);
});
