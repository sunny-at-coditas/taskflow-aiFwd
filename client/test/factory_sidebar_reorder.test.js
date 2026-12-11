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

test('AC1: navItems labels are exactly Dashboard, Tasks, Focus Timer, Profile in order', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});

test('AC2: Sidebar maps navItems to visible link labels in DOM order', () => {
  const source = readSidebar();
  assert.ok(source.includes('navItems.map('), 'sidebar should render navItems in array order');
  assert.ok(source.includes('<span>{item.label}</span>'), 'sidebar should render each visible label');
  assert.ok(source.includes('const [collapsed, setCollapsed] = useState(false)'), 'labels should be visible by default');
  const labels = getNavItems().map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});

test('AC3: Tasks and Profile links target their existing pages through NavLink', () => {
  const items = getNavItems();
  const tasks = items.find((item) => item.label === 'Tasks');
  const profile = items.find((item) => item.label === 'Profile');
  assert.equal(tasks.to, '/tasks');
  assert.equal(profile.to, '/profile');
  const source = readSidebar();
  assert.ok(source.includes('<NavLink'), 'sidebar should render navigation links with NavLink');
  assert.ok(source.includes('to={item.to}'), 'Sidebar should use each navItem route target');
});

test('AC4: Dashboard remains first and Focus Timer remains third', () => {
  const items = getNavItems();
  assert.equal(items[0].label, 'Dashboard');
  assert.equal(items[2].label, 'Focus Timer');
  assert.equal(items[1].label, 'Tasks');
  assert.equal(items[3].label, 'Profile');
});

test('AC5: navItems still contains exactly four unique labels and routes', () => {
  const items = getNavItems();
  const labels = items.map((item) => item.label);
  const routes = items.map((item) => item.to);
  assert.equal(items.length, 4);
  assert.equal(new Set(labels).size, 4);
  assert.equal(new Set(routes).size, 4);
});

test('AC5: each existing label keeps its existing route target', () => {
  const byLabel = Object.fromEntries(getNavItems().map((item) => [item.label, item]));
  assert.equal(byLabel.Dashboard.to, '/dashboard');
  assert.equal(byLabel.Tasks.to, '/tasks');
  assert.equal(byLabel['Focus Timer'].to, '/pomodoro');
  assert.equal(byLabel.Profile.to, '/profile');
});

test('AC5: each existing label keeps its existing icon', () => {
  const byLabel = Object.fromEntries(getNavItems().map((item) => [item.label, item]));
  assert.ok(byLabel.Dashboard.icon.includes('<rect'));
  assert.ok(byLabel.Tasks.icon.includes('M9 11l3 3L22 4'));
  assert.ok(byLabel['Focus Timer'].icon.includes('M12 9v4l3 2'));
  assert.ok(byLabel.Profile.icon.includes('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'));
});

test('AC5: sidebar nav link styling remains unchanged', () => {
  const source = readSidebar();
  assert.ok(source.includes('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200'));
  assert.ok(source.includes('bg-primary-600 text-white shadow-md shadow-primary-600/20'));
  assert.ok(source.includes('text-text-secondary hover:text-white hover:bg-surface-raised'));
});