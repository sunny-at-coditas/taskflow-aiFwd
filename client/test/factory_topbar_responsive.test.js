import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');
const topbarPath = resolve(__dirname, '../src/components/Layout/Topbar.jsx');
const cssPath = resolve(__dirname, '../src/index.css');
const sidebarPath = resolve(__dirname, '../src/components/Layout/Sidebar.jsx');

const expectedLabels = ['Dashboard', 'Profile', 'Focus Timer', 'Tasks'];

function read(path) {
  return readFileSync(path, 'utf8');
}

function isSpace(ch) {
  const code = ch ? ch.charCodeAt(0) : -1;
  return code === 32 || code === 9 || code === 10 || code === 13;
}

function extractOpeningTags(source, tagName) {
  const tags = [];
  let start = 0;
  const needle = '<' + tagName;
  const doubleQuote = String.fromCharCode(34);
  const singleQuote = String.fromCharCode(39);
  const backtick = String.fromCharCode(96);
  while (true) {
    const index = source.indexOf(needle, start);
    if (index === -1) break;
    let i = index + needle.length;
    let depth = 0;
    let quote = null;
    for (; i < source.length; i += 1) {
      const ch = source[i];
      if (quote) {
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === doubleQuote || ch === singleQuote || ch === backtick) {
        quote = ch;
        continue;
      }
      if (ch === '{') {
        depth += 1;
        continue;
      }
      if (ch === '}') {
        depth -= 1;
        continue;
      }
      if (ch === '>' && depth === 0) {
        tags.push(source.slice(index, i + 1));
        start = i + 1;
        break;
      }
    }
    if (i >= source.length) break;
  }
  return tags;
}

function getStringAttribute(tag, attrName) {
  const marker = attrName + '=';
  const index = tag.indexOf(marker);
  if (index === -1) return null;
  let i = index + marker.length;
  while (i < tag.length && isSpace(tag[i])) i += 1;
  const doubleQuote = String.fromCharCode(34);
  const singleQuote = String.fromCharCode(39);
  const quote = tag[i];
  if (quote !== doubleQuote && quote !== singleQuote) return null;
  const end = tag.indexOf(quote, i + 1);
  if (end === -1) return null;
  return tag.slice(i + 1, end);
}

function getAttributeExpression(tag, attrName) {
  const marker = attrName + '=';
  const index = tag.indexOf(marker);
  if (index === -1) return null;
  let i = index + marker.length;
  while (i < tag.length && isSpace(tag[i])) i += 1;
  if (tag[i] !== '{') return null;
  i += 1;
  const start = i;
  let depth = 1;
  let quote = null;
  const doubleQuote = String.fromCharCode(34);
  const singleQuote = String.fromCharCode(39);
  const backtick = String.fromCharCode(96);
  for (; i < tag.length; i += 1) {
    const ch = tag[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === doubleQuote || ch === singleQuote || ch === backtick) {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      depth += 1;
      continue;
    }
    if (ch === '}') {
      depth -= 1;
      if (depth === 0) return tag.slice(start, i);
    }
  }
  return null;
}

function getClassExpression(tag) {
  const expr = getAttributeExpression(tag, 'className');
  if (expr !== null) return expr;
  const quoted = getStringAttribute(tag, 'className');
  return quoted === null ? null : JSON.stringify(quoted);
}

function classNameAt(tag, isMenuOpen) {
  const expr = getClassExpression(tag);
  if (!expr) return null;
  try {
    return new Function('isMenuOpen', 'return (' + expr + ');')(isMenuOpen);
  } catch {
    return null;
  }
}

function normalizeClass(value) {
  if (value === null || value === undefined) return '';
  const raw = String(value).trim();
  const parts = [];
  let current = '';
  for (const ch of raw) {
    if (isSpace(ch)) {
      if (current) {
        parts.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts.join(' ');
}

function findButtonByClass(source, className) {
  return extractOpeningTags(source, 'button').find((tag) => {
    const expr = getClassExpression(tag);
    return expr !== null && expr.includes(className);
  });
}

function findNav(source) {
  return extractOpeningTags(source, 'nav').find((tag) => {
    const id = getStringAttribute(tag, 'id');
    const expr = getClassExpression(tag);
    return id === 'primary-navigation' || (expr !== null && expr.includes('topbar-nav'));
  });
}

function extractAttributeStrings(content, key) {
  const values = [];
  let index = 0;
  while (true) {
    const marker = key + ':';
    const pos = content.indexOf(marker, index);
    if (pos === -1) break;
    let i = pos + marker.length;
    while (i < content.length && isSpace(content[i])) i += 1;
    const quote = content[i];
    if (!quote) break;
    const end = content.indexOf(quote, i + 1);
    if (end === -1) break;
    values.push(content.slice(i + 1, end));
    index = end + 1;
  }
  return values;
}

function parseNavItems(source) {
  const start = source.indexOf('const navItems = [');
  if (start === -1) return [];
  const end = source.indexOf('];', start);
  if (end === -1) return [];
  const content = source.slice(start, end);
  const labels = extractAttributeStrings(content, 'label');
  const paths = extractAttributeStrings(content, 'to');
  return labels.map((label, index) => ({ label, to: paths[index] }));
}

function getMenuStateSetter(source) {
  const marker = 'const [isMenuOpen, ';
  const start = source.indexOf(marker);
  if (start === -1) return null;
  const setterStart = start + marker.length;
  const setterEnd = source.indexOf(']', setterStart);
  if (setterEnd === -1) return null;
  const setter = source.slice(setterStart, setterEnd).trim();
  const initEnd = source.indexOf(';', setterEnd);
  const init = source.slice(setterEnd, initEnd);
  return init.includes('useState(false)') ? setter : null;
}

function applyToggle(onClickExpression, setterName, current) {
  let next = current;
  const setter = (updater) => {
    next = typeof updater === 'function' ? updater(next) : updater;
  };
  const handler = new Function(setterName, 'isMenuOpen', 'return (' + onClickExpression + ');')(setter, current);
  handler({});
  return next;
}

function stripCssComments(css) {
  let result = '';
  let i = 0;
  while (i < css.length) {
    if (css[i] === '/' && css[i + 1] === '*') {
      i += 2;
      while (i < css.length && !(css[i] === '*' && css[i + 1] === '/')) i += 1;
      i += 2;
    } else {
      result += css[i];
      i += 1;
    }
  }
  return result;
}

function extractCssRules(css) {
  const source = stripCssComments(css);
  const rules = [];
  const parse = (text, media) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open === -1) break;
      const prelude = text.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      for (; j < text.length; j += 1) {
        if (text[j] === '{') depth += 1;
        else if (text[j] === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      const body = text.slice(open + 1, j);
      if (prelude.startsWith('@media')) {
        parse(body, media.concat(prelude));
      } else if (!prelude.startsWith('@')) {
        rules.push({ selector: prelude, body, media });
      }
      i = j + 1;
    }
  };
  parse(source, []);
  return rules;
}

function extractPx(text, prop) {
  const index = text.indexOf(prop);
  if (index === -1) return null;
  const colon = text.indexOf(':', index);
  const px = text.indexOf('px', colon);
  if (colon === -1 || px === -1) return null;
  return Number(text.slice(colon + 1, px).trim());
}

function mediaApplies(mediaList, width) {
  for (const media of mediaList) {
    const min = extractPx(media, 'min-width');
    if (min !== null && width < min) return false;
    const max = extractPx(media, 'max-width');
    if (max !== null && width > max) return false;
  }
  return true;
}

function isClassChar(ch) {
  const code = ch.charCodeAt(0);
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || ch === '_' || ch === '-';
}

function selectorClassNames(selector) {
  if (selector[0] !== '.') return [];
  const parts = selector.slice(1).split('.');
  for (const part of parts) {
    if (!part) return [];
    for (const ch of part) {
      if (!isClassChar(ch)) return [];
    }
  }
  return parts;
}

function matchesClassSelector(selector, classList) {
  const classes = selectorClassNames(selector);
  if (classes.length === 0) return false;
  return classes.every((cls) => classList.includes(cls));
}

function getDeclaration(body, prop) {
  const index = body.indexOf(prop + ':');
  if (index === -1) return null;
  const start = index + prop.length + 1;
  const end = body.indexOf(';', start);
  const raw = end === -1 ? body.slice(start) : body.slice(start, end);
  return raw.trim();
}

function effectiveStyle(rules, classList, width, prop) {
  let best = null;
  rules.forEach((rule, index) => {
    if (!mediaApplies(rule.media, width)) return;
    const selectors = rule.selector.split(',').map((part) => part.trim());
    selectors.forEach((selector) => {
      if (!matchesClassSelector(selector, classList)) return;
      const value = getDeclaration(rule.body, prop);
      if (value === null) return;
      const specificity = selectorClassNames(selector).length;
      if (!best || specificity > best.specificity || (specificity === best.specificity && index >= best.index)) {
        best = { value, specificity, index };
      }
    });
  });
  return best ? best.value : null;
}

test('AC1: menu starts closed and nav starts with only topbar-nav', () => {
  const source = read(topbarPath);
  const setter = getMenuStateSetter(source);
  assert.ok(setter, 'expected isMenuOpen initialized to false');
  const nav = findNav(source);
  assert.ok(nav, 'expected the primary navigation');
  assert.equal(getStringAttribute(nav, 'id'), 'primary-navigation');
  assert.equal(normalizeClass(classNameAt(nav, false)), 'topbar-nav');
});

test('AC1: toggle button has required type, label, controls and expanded binding', () => {
  const source = read(topbarPath);
  const button = findButtonByClass(source, 'topbar-toggle');
  assert.ok(button, 'expected a button with topbar-toggle class');
  assert.equal(getStringAttribute(button, 'type'), 'button');
  assert.equal(getStringAttribute(button, 'aria-label'), 'Toggle navigation');
  assert.equal(getStringAttribute(button, 'aria-controls'), 'primary-navigation');
  assert.equal((getAttributeExpression(button, 'aria-expanded') || '').trim(), 'isMenuOpen');
});

test('AC2: clicking the toggle alternates isMenuOpen state', () => {
  const source = read(topbarPath);
  const setter = getMenuStateSetter(source);
  assert.ok(setter);
  const button = findButtonByClass(source, 'topbar-toggle');
  assert.ok(button);
  const onClick = getAttributeExpression(button, 'onClick');
  assert.ok(onClick, 'expected toggle onClick handler');
  assert.equal(applyToggle(onClick, setter, false), true);
  assert.equal(applyToggle(onClick, setter, true), false);
});

test('AC2: nav adds is-open only while isMenuOpen is true', () => {
  const source = read(topbarPath);
  const nav = findNav(source);
  assert.ok(nav);
  assert.equal(normalizeClass(classNameAt(nav, false)), 'topbar-nav');
  assert.equal(normalizeClass(classNameAt(nav, true)), 'topbar-nav is-open');
});

test('AC2: at 768px the navigation is hidden until is-open', () => {
  const rules = extractCssRules(read(cssPath));
  assert.equal(effectiveStyle(rules, ['topbar-nav'], 768, 'display'), 'none');
  const openDisplay = effectiveStyle(rules, ['topbar-nav', 'is-open'], 768, 'display');
  assert.ok(openDisplay);
  assert.notEqual(openDisplay, 'none');
});

test('AC2: four navItems render through NavLink in required order', () => {
  const source = read(topbarPath);
  const navItems = parseNavItems(read(sidebarPath));
  assert.deepEqual(navItems.map((item) => item.label), expectedLabels);
  assert.ok(source.includes('navItems.map'), 'expected navItems rendering');
  assert.ok(source.includes('<NavLink'), 'expected NavLink usage');
});

test('AC3: Escape closes the open menu and drops is-open', () => {
  const source = read(topbarPath);
  const setter = getMenuStateSetter(source);
  assert.ok(setter);
  const button = findButtonByClass(source, 'topbar-toggle');
  assert.ok(button);
  assert.equal((getAttributeExpression(button, 'aria-expanded') || '').trim(), 'isMenuOpen');
  assert.ok(source.includes('event.key ==='), 'expected an Escape key handler');
  assert.ok(source.includes('Escape'), 'expected Escape key handling');
  assert.ok(source.includes(setter + '(false)'), 'expected Escape to close the menu');
  const nav = findNav(source);
  assert.ok(nav);
  assert.equal(normalizeClass(classNameAt(nav, false)), 'topbar-nav');
});

test('AC4: at 769px toggle is hidden, nav is horizontal, and active NavLink keeps active class', () => {
  const rules = extractCssRules(read(cssPath));
  assert.equal(effectiveStyle(rules, ['topbar-toggle'], 769, 'display'), 'none');
  assert.equal(effectiveStyle(rules, ['topbar-nav'], 769, 'display'), 'flex');
  assert.equal(effectiveStyle(rules, ['topbar-nav'], 769, 'flex-direction'), 'row');
  const source = read(topbarPath);
  assert.ok(source.includes('<NavLink'), 'expected NavLink usage');
  assert.ok(source.includes('isActive'), 'expected active state usage');
  assert.ok(source.includes(' active'), 'expected active class usage');
});

test('AC5: profile information and logout control remain rendered', () => {
  const source = read(topbarPath);
  assert.ok(source.includes('useAuth()'), 'expected auth state');
  assert.ok(source.includes('user?.name'), 'expected user profile name');
  assert.ok(source.includes('handleLogout'), 'expected logout handler');
  assert.ok(source.includes('logout()'), 'expected logout action');
  assert.ok(source.includes('navigate('), 'expected login navigation');
  assert.ok(source.includes('/login'), 'expected /login route');
});

test('AC6: navigation uses navItems via NavLink and toggle uses topbar-toggle', () => {
  const source = read(topbarPath);
  const button = findButtonByClass(source, 'topbar-toggle');
  assert.ok(button, 'expected topbar-toggle button');
  assert.ok(source.includes('navItems'), 'expected navItems import');
  assert.ok(source.includes('navItems.map'), 'expected navItems mapping');
  assert.ok(source.includes('<NavLink'), 'expected NavLink usage');
  const labels = parseNavItems(read(sidebarPath)).map((item) => item.label);
  assert.deepEqual(labels, expectedLabels);
});
