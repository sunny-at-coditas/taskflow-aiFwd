import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');
const sidebarPath = resolve(__dirname, '../src/components/Layout/Sidebar.jsx');

function parseNavItems(source) {
  const match = source.match(/const navItems = \[([\s\S]*?)\];/);
  assert.ok(match, 'navItems should be defined in Sidebar.jsx');
  const body = match[1];
  const entries = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '{') {
      if (depth === 0) {
        start = i;
      }
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        const text = body.slice(start, i + 1);
        const toMatch = text.match(/to:\s*"([^"]+)"/);
        const labelMatch = text.match(/label:\s*"([^"]+)"/);
        entries.push({
          to: toMatch ? toMatch[1] : null,
          label: labelMatch ? labelMatch[1] : null,
          icon: text,
        });
        start = -1;
      }
    }
  }
  return entries;
}

function getNavItems() {
  return parseNavItems(readFileSync(sidebarPath, 'utf8'));
}

test('AC1: navItems has exactly four unique labels in Dashboard, Tasks, Focus Timer, Profile order', () => {
  const items = getNavItems();
  const labels = items.map((item) => item.label);
  assert.equal(items.length, 4);
  assert.equal(new Set(labels).size, 4);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});

test('AC2: parsing navItems twice yields the same Dashboard, Tasks, Focus Timer, Profile positions', () => {
  const first = getNavItems().map((item) => item.label);
  const second = getNavItems().map((item) => item.label);
  assert.deepEqual(second, first);
  assert.equal(first[0], 'Dashboard');
  assert.equal(first[1], 'Tasks');
  assert.equal(first[2], 'Focus Timer');
  assert.equal(first[3], 'Profile');
});

test('AC3: Dashboard and Focus Timer keep their routes and icons while Tasks and Profile swap positions', () => {
  const items = getNavItems();
  assert.equal(items[0].label, 'Dashboard');
  assert.equal(items[0].to, '/dashboard');
  assert.ok(items[0].icon.includes('<rect'));
  assert.equal(items[2].label, 'Focus Timer');
  assert.equal(items[2].to, '/pomodoro');
  assert.ok(items[2].icon.includes('M12 9v4l3 2'));
  assert.equal(items[1].label, 'Tasks');
  assert.equal(items[1].to, '/tasks');
  assert.equal(items[3].label, 'Profile');
  assert.equal(items[3].to, '/profile');
});

test('AC3: each label keeps its original distinct icon in the new order', () => {
  const items = getNavItems();
  const byLabel = {};
  for (const item of items) {
    byLabel[item.label] = item;
  }
  assert.deepEqual(items.map((item) => item.label), ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
  assert.ok(byLabel.Dashboard.icon.includes('<rect'));
  assert.ok(byLabel.Tasks.icon.includes('M9 11l3 3L22 4'));
  assert.ok(byLabel['Focus Timer'].icon.includes('M12 9v4l3 2'));
  assert.ok(byLabel.Profile.icon.includes('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'));
});

test('AC4: Tasks comes before Focus Timer and Profile, and Profile no longer comes before Tasks', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.ok(labels.indexOf('Dashboard') < labels.indexOf('Tasks'));
  assert.ok(labels.indexOf('Tasks') < labels.indexOf('Focus Timer'));
  assert.ok(labels.indexOf('Focus Timer') < labels.indexOf('Profile'));
  assert.notDeepEqual(labels, ['Dashboard', 'Profile', 'Focus Timer', 'Tasks']);
});

test('AC1: navItems routes are exactly four unique routes in Dashboard, Tasks, Focus Timer, Profile order', () => {
  const routes = getNavItems().map((item) => item.to);
  assert.equal(routes.length, 4);
  assert.equal(new Set(routes).size, 4);
  assert.deepEqual(routes, ['/dashboard', '/tasks', '/pomodoro', '/profile']);
});
