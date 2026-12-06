const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

function loadSignOutHelper() {
  const context = vm.createContext({
    URL,
    window: { location: { href: 'https://kalin.example/dashboard.html' } },
    supabase: { createClient() {} }
  });
  const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'supabase.js'), 'utf8');
  vm.runInContext(source, context);
  return context.signOutKalinClients;
}

test('signs out clients for both storage locations', async () => {
  const signOutKalinClients = loadSignOutHelper();
  const scopes = [];
  await signOutKalinClients([
    { auth: { async signOut(options) { scopes.push(options.scope); return { error: null }; } } },
    { auth: { async signOut(options) { scopes.push(options.scope); return { error: null }; } } }
  ]);
  assert.deepEqual(scopes, ['local', 'local']);
});

test('attempts every sign-out and reports failures', async () => {
  const signOutKalinClients = loadSignOutHelper();
  const calls = [];
  await assert.rejects(signOutKalinClients([
    { auth: { async signOut() { calls.push('local'); return { error: new Error('failed') }; } } },
    { auth: { async signOut() { calls.push('session'); return { error: null }; } } }
  ]), /failed/);
  assert.deepEqual(calls, ['local', 'session']);
});

function loadLogin({ savedSession = null, error = null, signupSession = null } = {}) {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      value: '', checked: false, textContent: '', className: '',
      listeners: {}, classList: { toggle() {} },
      addEventListener(event, callback) { this.listeners[event] = callback; },
      setAttribute() {}, reset() {}
    });
    return elements.get(id);
  }
  const calls = [];
  const window = {
    location: { href: 'https://kalin.example/login.html' },
    localStorage: {}, sessionStorage: {}
  };
  const context = vm.createContext({
    URL, window, AFTER_LOGIN_URL: 'dashboard.html',
    document: { getElementById: element, querySelectorAll: () => [] },
    createKalinClient: storage => ({ auth: {
      async getSession() { return { data: { session: savedSession } }; },
      async signInWithPassword(credentials) {
        calls.push({ credentials, storage });
        return { error };
      },
      async signUp(credentials) {
        calls.push({ credentials, storage });
        return { data: { session: signupSession }, error };
      }
    } })
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'login.js'), 'utf8'), context);
  return { element, window, calls, submit: () => element('auth-form').listeners.submit({ preventDefault() {} }) };
}

test('opening login keeps the form available with or without a saved session', async () => {
  for (const savedSession of [null, { user: { id: 'previous-user' } }]) {
    const app = loadLogin({ savedSession });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(app.window.location.href, 'https://kalin.example/login.html');
    app.element('switch').listeners.click();
    assert.equal(app.element('title').textContent, 'Create your account');
    assert.equal(app.window.location.href, 'https://kalin.example/login.html');
    assert.equal(app.calls.length, 0);
  }
});

test('sign-in redirects only after a successful credential submission', async () => {
  for (const error of [null, new Error('Invalid login credentials')]) {
    const app = loadLogin({ error });
    app.element('email').value = 'member@example.com';
    app.element('password').value = 'test-password';
    await app.submit();
    assert.equal(app.calls.length, 1);
    assert.equal(app.calls[0].credentials.email, 'member@example.com');
    assert.equal(app.window.location.href, error ? 'https://kalin.example/login.html' : 'dashboard.html');
    if (error) assert.match(app.element('msg').textContent, /don’t match/);
  }
});

test('signup waits for email confirmation unless it returns an authenticated session', async () => {
  for (const signupSession of [null, { user: { id: 'new-user' } }]) {
    const app = loadLogin({ signupSession });
    app.element('switch').listeners.click();
    app.element('name').value = 'New Member';
    app.element('email').value = 'member@example.com';
    app.element('password').value = 'test-password';
    app.element('confirm').value = 'test-password';
    await app.submit();
    assert.equal(app.calls.length, 1);
    assert.equal(app.window.location.href, signupSession ? 'dashboard.html' : 'https://kalin.example/login.html');
    if (!signupSession) assert.match(app.element('msg').textContent, /Check your email/);
  }
});
