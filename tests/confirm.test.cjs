const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

class Element {
  constructor(tag) { Object.assign(this, { tag, children: [], attributes: {}, dataset: {}, className: '', hidden: false, textContent: '', innerHTML: '' }); }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  focus() { this.ownerDocument.activeElement = this; }
}

function setup({ dialogSupport = true } = {}) {
  const document = { activeElement: null, body: new Element('body'), contains: () => true };
  document.createElement = tag => {
    const node = tag === 'dialog' && dialogSupport ? new Dialog(tag) : new Element(tag);
    node.ownerDocument = document;
    return node;
  };
  class Dialog extends Element {
    showModal() { this.open = true; }
    close() { this.open = false; if (this.onclose) this.onclose(); }
  }
  const native = [];
  const context = vm.createContext({
    document,
    HTMLDialogElement: dialogSupport ? Dialog : undefined,
    window: { confirm: text => (native.push(['confirm', text]), true), alert: text => native.push(['alert', text]) }
  });
  vm.runInContext(read('js/confirm.js'), context);
  const dialog = () => document.body.children[0];
  const find = cls => dialog().children[0].children.flatMap(function walk(n) { return [n, ...n.children.flatMap(walk)]; }).find(n => n.className.split(' ').includes(cls));
  const tick = () => new Promise(resolve => setImmediate(resolve));
  return { KalinConfirm: context.window.KalinConfirm, document, dialog, find, tick, native };
}

test('ask resolves true on confirm and false on cancel, Escape and a backdrop click', async () => {
  const app = setup();
  const options = { title: 'Delete it?', message: 'Gone for good.', confirmLabel: 'Delete it' };

  let answer = app.KalinConfirm.ask(options);
  await app.tick();
  assert.equal(app.dialog().open, true);
  assert.equal(app.find('kc-title').textContent, 'Delete it?');
  assert.equal(app.find('kc-message').textContent, 'Gone for good.');
  assert.equal(app.find('kc-confirm').textContent, 'Delete it');
  app.find('kc-confirm').onclick();
  assert.equal(await answer, true);
  assert.equal(app.dialog().open, false);

  answer = app.KalinConfirm.ask(options);
  await app.tick();
  app.find('kc-cancel').onclick();
  assert.equal(await answer, false);

  answer = app.KalinConfirm.ask(options);
  await app.tick();
  app.dialog().close();                      // what Escape does
  assert.equal(await answer, false);

  answer = app.KalinConfirm.ask(options);
  await app.tick();
  app.dialog().onclick({ target: app.dialog() });   // a click on the dimmed backdrop
  assert.equal(await answer, false);

  answer = app.KalinConfirm.ask(options);
  await app.tick();
  app.dialog().onclick({ target: app.find('kc-title') });   // a click inside the box does nothing
  assert.equal(app.dialog().open, true);
  app.find('kc-cancel').onclick();
  assert.equal(await answer, false);
});

test('a destructive question starts on Cancel; other questions start on the confirm button', async () => {
  const app = setup();
  let answer = app.KalinConfirm.ask({ title: 'Delete?' });
  await app.tick();
  assert.equal(app.dialog().dataset.tone, 'danger');
  assert.equal(app.dialog().attributes.role, 'alertdialog');
  assert.equal(app.document.activeElement, app.find('kc-cancel'));
  app.find('kc-cancel').onclick();
  await answer;

  answer = app.KalinConfirm.ask({ title: 'Turn it on?', tone: 'warning' });
  await app.tick();
  assert.equal(app.dialog().dataset.tone, 'warning');
  assert.equal(app.document.activeElement, app.find('kc-confirm'));
  app.find('kc-confirm').onclick();
  await answer;
});

test('names and messages are shown as plain text, never as HTML', async () => {
  const app = setup();
  const answer = app.KalinConfirm.ask({ title: 'Delete “<img src=x onerror=alert(1)>”?', message: '<b>bold</b>' });
  await app.tick();
  assert.equal(app.find('kc-title').textContent, 'Delete “<img src=x onerror=alert(1)>”?');
  assert.equal(app.find('kc-title').innerHTML, '');
  assert.equal(app.find('kc-message').innerHTML, '');
  app.find('kc-cancel').onclick();
  await answer;
});

test('a notice has one button and resolves with nothing', async () => {
  const app = setup();
  const answer = app.KalinConfirm.notice({ title: 'Couldn’t save', message: 'Try again.' });
  await app.tick();
  assert.equal(app.find('kc-cancel').hidden, true);
  assert.equal(app.find('kc-confirm').textContent, 'OK');
  assert.equal(app.dialog().attributes.role, 'dialog');
  app.dialog().onclick({ target: app.dialog() });     // the backdrop does not dismiss a notice
  assert.equal(app.dialog().open, true);
  app.find('kc-confirm').onclick();
  assert.equal(await answer, undefined);
});

test('several questions at once are shown one after another', async () => {
  const app = setup();
  const first = app.KalinConfirm.ask({ title: 'First' });
  const second = app.KalinConfirm.ask({ title: 'Second' });
  await app.tick();
  assert.equal(app.find('kc-title').textContent, 'First');
  app.find('kc-confirm').onclick();
  assert.equal(await first, true);
  await app.tick();
  assert.equal(app.find('kc-title').textContent, 'Second');
  app.find('kc-cancel').onclick();
  assert.equal(await second, false);
});

test('without dialog support it falls back to the built-in boxes instead of doing nothing', async () => {
  const app = setup({ dialogSupport: false });
  assert.equal(await app.KalinConfirm.ask({ title: 'Delete?', message: 'Sure?' }), true);
  await app.KalinConfirm.notice({ title: 'Oops', message: 'Broke.' });
  assert.deepEqual(app.native, [['confirm', 'Delete?\n\nSure?'], ['alert', 'Oops\n\nBroke.']]);
});

test('the app no longer uses the browser’s confirm or alert boxes anywhere', () => {
  for (const file of fs.readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js') && name !== 'confirm.js')) {
    const source = read('js/' + file);
    assert.doesNotMatch(source, /window\.(confirm|alert|prompt)\(|(^|[^.\w])(confirm|alert|prompt)\(/m, file + ' still uses a native box');
  }
});

test('every app page loads the dialog script and styles', () => {
  for (const page of ['dashboard', 'circles', 'circle', 'calendar', 'pharmacies', 'pharmacy']) {
    const html = read(page + '.html');
    assert.match(html, /<link rel="stylesheet" href="css\/confirm\.css">/, page);
    assert.match(html, /<script src="js\/confirm\.js"><\/script>/, page);
    assert.ok(html.indexOf('js/confirm.js') < html.indexOf('js/supabase.js'), page + ': confirm.js loads before the app scripts');
  }
});
