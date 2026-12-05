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
