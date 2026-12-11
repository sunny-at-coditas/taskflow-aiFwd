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

test('AC1: navItems mapped to labels equals Dashboard, Tasks, Focus Timer, Profile', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});

test('AC2: rendered sidebar link at position 1 is Dashboard, position 2 is Tasks, position 3 is Focus Timer, position 4 is Profile', () => {
  const source = readFileSync(sidebarPath, 'utf8');
  assert.ok(source.includes('navItems.map'), 'sidebar should render navItems in array order');
  assert.ok(source.includes('{item.label}'), 'sidebar should render each item label');
  const items = parseNavItems(source);
  assert.equal(items[0].label, 'Dashboard');
  assert.equal(items[1].label, 'Tasks');
  assert.equal(items[2].label, 'Focus Timer');
  assert.equal(items[3].label, 'Profile');
});

test('AC3: Tasks retains its label, route and icon at the second position', () => {
  const items = getNavItems();
  const tasks = items[1];
  assert.equal(tasks.label, 'Tasks');
  assert.equal(tasks.to, '/tasks');
  assert.ok(tasks.icon.includes('<svg'), 'Tasks should retain its svg icon');
  assert.ok(tasks.icon.includes('M9 11l3 3L22 4'), 'Tasks should retain its original icon paths');
  assert.ok(tasks.icon.includes('M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'), 'Tasks should retain its original icon paths');
});

test('AC3: Profile retains its label, route and icon at the last position', () => {
  const items = getNavItems();
  const profile = items[3];
  assert.equal(profile.label, 'Profile');
  assert.equal(profile.to, '/profile');
  assert.ok(profile.icon.includes('<svg'), 'Profile should retain its svg icon');
  assert.ok(profile.icon.includes('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'), 'Profile should retain its original icon path');
  assert.ok(profile.icon.includes('<circle'), 'Profile should retain its original icon circle');
});

test('AC3: routes are in the new order with Dashboard and Focus Timer routes retained', () => {
  const routes = getNavItems().map((item) => item.to);
  assert.deepEqual(routes, ['/dashboard', '/tasks', '/pomodoro', '/profile']);
});

test('AC4: navItems does not equal the old Dashboard, Profile, Focus Timer, Tasks order', () => {
  const labels = getNavItems().map((item) => item.label);
  assert.notDeepEqual(labels, ['Dashboard', 'Profile', 'Focus Timer', 'Tasks']);
  assert.deepEqual(labels, ['Dashboard', 'Tasks', 'Focus Timer', 'Profile']);
});
