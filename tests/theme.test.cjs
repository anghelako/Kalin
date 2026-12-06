const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

function setup({ osDark = false, stored = null, existingButton = false } = {}) {
  const store = new Map(stored ? [['kalin-theme', stored]] : []);
  const root = { dataset: {} };
  const listeners = {};
  const toggle = { attributes: {}, svg: { innerHTML: '' }, label: { textContent: '' }, listeners: {} };
  toggle.querySelector = selector => (selector === 'svg' ? toggle.svg : toggle.label);
  toggle.setAttribute = (name, value) => { toggle.attributes[name] = value; };
  toggle.addEventListener = (name, listener) => { toggle.listeners[name] = listener; };
  const menu = { children: [], insertBefore(child) { this.children.unshift(child); } };
  let mediaListener;
  const context = vm.createContext({
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
    document: {
      documentElement: root,
      readyState: 'complete',
      getElementById: id => (id === 'profile-actions' ? menu : id === 'theme-toggle' && (existingButton || menu.children[0]) ? toggle : null),
      createElement: () => toggle,
      addEventListener() {}
    },
    window: { addEventListener(name, listener) { listeners[name] = listener; } },
  });
  context.window.matchMedia = () => ({ matches: osDark, addEventListener: (_, listener) => { mediaListener = listener; } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/theme.js'), 'utf8'), context);
  return { root, store, toggle, menu, theme: context.window.KalinTheme, mediaListener: () => mediaListener };
}

test('defaults to light even when the device uses dark mode', () => {
  assert.equal(setup({ osDark: false }).root.dataset.theme, 'light');
  assert.equal(setup({ osDark: true }).root.dataset.theme, 'light');
});

test('a saved choice beats the device setting', () => {
  assert.equal(setup({ osDark: true, stored: 'light' }).root.dataset.theme, 'light');
  assert.equal(setup({ osDark: false, stored: 'dark' }).root.dataset.theme, 'dark');
  assert.equal(setup({ osDark: true, stored: 'junk' }).root.dataset.theme, 'light', 'bad values are ignored');
});

test('the profile menu button switches and remembers the theme', () => {
  const app = setup({ osDark: false });
  assert.equal(app.menu.children.length, 1, 'button added to the profile menu');
  assert.equal(app.toggle.label.textContent, 'Dark mode');
  app.toggle.listeners.click();
  assert.equal(app.root.dataset.theme, 'dark');
  assert.equal(app.store.get('kalin-theme'), 'dark');
  assert.equal(app.toggle.label.textContent, 'Light mode');
  assert.equal(app.toggle.attributes['aria-label'], 'Switch to light mode');
  app.toggle.listeners.click();
  assert.equal(app.root.dataset.theme, 'light');
  assert.equal(app.store.get('kalin-theme'), 'light');
});

test('the login theme button switches and remembers the theme', () => {
  const app = setup({ osDark: true, existingButton: true });
  assert.equal(app.menu.children.length, 0, 'login button is already present in the markup');
  assert.equal(app.toggle.label.textContent, 'Dark mode');
  app.toggle.listeners.click();
  assert.equal(app.root.dataset.theme, 'dark');
  assert.equal(app.store.get('kalin-theme'), 'dark');
  assert.equal(app.toggle.attributes['aria-label'], 'Switch to light mode');
});

test('the login theme button stays in the panel on small screens', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'login.html'), 'utf8');
  const styles = fs.readFileSync(path.join(__dirname, '..', 'css', 'login.css'), 'utf8');
  assert.match(html, /class="auth-theme-toggle"[^>]*id="theme-toggle"/);
  assert.match(styles, /@media \(max-width: 860px\)[\s\S]*?\.auth-panel\s*\{[\s\S]*?padding-top: 68px;[\s\S]*?\.auth-theme-toggle/);
});

test('dark mode keeps the login branding panel dark', () => {
  const styles = fs.readFileSync(path.join(__dirname, '..', 'css', 'dark.css'), 'utf8');
  assert.match(styles,
    /html\[data-theme="dark"\] body:not\(\.app\) \.brand\s*\{[\s\S]*?linear-gradient\(160deg, #14233f, #0b1120 55%, #050b18\)/);
});

test('dark mode gives the login panel a liquid-glass surface', () => {
  const styles = fs.readFileSync(path.join(__dirname, '..', 'css', 'dark.css'), 'utf8');
  assert.match(styles,
    /html\[data-theme="dark"\] body:not\(\.app\) \.panel\s*\{[\s\S]*?backdrop-filter: blur\(18px\) saturate\(1\.35\);/);
  assert.match(styles,
    /prefers-reduced-transparency: reduce[\s\S]*?\.panel\s*\{[\s\S]*?background-image:\s*[\s\S]*?backdrop-filter: none;/);
});
