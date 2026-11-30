const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const css = file => fs.readFileSync(path.join(__dirname, '..', 'css', file), 'utf8');

// login.css makes .panel a scroll container with overscroll-behavior: contain (for the sign-in column).
// Left alone, every .panel card in the app swallows the mouse wheel while the pointer is over it.
test('app cards do not trap the mouse wheel', () => {
  assert.match(css('login.css'), /\.panel \{[^}]*overscroll-behavior: contain/s, 'the login panel is meant to contain scrolling');
  const rule = /body\.app \.panel \{([^}]*)\}/s.exec(css('app-ui.css'));
  assert.ok(rule, 'app-ui.css must reset .panel inside the app');
  assert.match(rule[1], /overscroll-behavior:\s*auto/);
  assert.match(rule[1], /overflow:\s*visible/);
});
