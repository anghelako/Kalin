const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

function setup({ reduced = false, hidden = false } = {}) {
  const classes = () => {
    const values = new Set();
    return {
      add: (...names) => names.forEach(name => values.add(name)),
      remove: (...names) => names.forEach(name => values.delete(name)),
      contains: name => values.has(name),
      toggle: (name, force) => force ? values.add(name) : values.delete(name)
    };
  };
  const events = {};
  const documentEvents = {};
  const animations = [];
  const body = { classList: classes() };
  const root = { classList: classes() };
  const numbers = ['2/5', '0/3', '4/4'].map(textContent => ({
    textContent,
    parentElement: { querySelector: () => ({
      getAttribute: () => `${parseInt(textContent) / Number(textContent.split('/')[1])} 1`,
      animate(frames, options) {
        const animation = { frames, options, cancelled: false, cancel() {
          this.cancelled = true;
          this.oncancel?.();
        } };
        animations.push(animation);
        return animation;
      }
    }) }
  }));
  const progress = { querySelectorAll: () => numbers };
  let preferenceChanged;
  const media = { matches: !reduced, addEventListener: (_, fn) => { preferenceChanged = fn; } };
  const document = {
    body, documentElement: root, hidden,
    querySelector: () => null,
    getElementById: id => id === 'home-progress-body' ? progress : null,
    addEventListener: (type, fn) => { documentEvents[type] = fn; }
  };
  let observer;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/motion.js'), 'utf8'), {
    document, window: { sessionStorage: { getItem: () => null } },
    matchMedia: () => media,
    MutationObserver: class {
      constructor(fn) { this.callback = fn; observer = this; }
      observe() { this.observing = true; }
      disconnect() { this.observing = false; }
    },
    addEventListener: (type, fn) => { events[type] = fn; },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    setTimeout: () => 1, clearTimeout() {}
  });
  return { body, root, document, events, documentEvents, numbers, animations, observer,
    reduce() { media.matches = false; preferenceChanged(); } };
}

test('progress draws from its start point without changing counts or delaying navigation', () => {
  const app = setup();
  assert.deepEqual(app.numbers.map(number => number.textContent), ['2/5', '0/3', '4/4']);
  assert.equal(app.animations.length, 2, 'empty arcs need no animation');
  assert.equal(app.animations[0].frames[0].strokeDasharray, '0 1');
  assert.equal(app.animations[0].frames[1].strokeDasharray, '0.4 1');
  assert.equal(app.documentEvents.click, undefined, 'links navigate without an exit timer');
  app.observer.callback();
  assert.equal(app.animations.length, 2, 'queued observer callbacks must not replay the entrance');
});

test('reduced motion and background loads keep content immediately visible', () => {
  for (const options of [{ reduced: true }, { hidden: true }]) {
    const app = setup(options);
    assert.equal(app.animations.length, 0);
    assert.equal(app.body.classList.contains('kalin-page-enter'), false);
  }
});

test('changing motion preference cancels active draws and leaves final counts intact', () => {
  const app = setup();
  app.reduce();
  assert.ok(app.animations.every(animation => animation.cancelled));
  assert.equal(app.body.classList.contains('kalin-page-enter'), false);
  assert.deepEqual(app.numbers.map(number => number.textContent), ['2/5', '0/3', '4/4']);
});

test('hiding or leaving the page cancels animations and stops observing rebuilt content', () => {
  for (const event of ['visibilitychange', 'pagehide', 'pageshow']) {
    const app = setup();
    if (event === 'visibilitychange') {
      app.document.hidden = true;
      app.documentEvents.visibilitychange();
    } else app.events[event]({ persisted: true });
    assert.ok(app.animations.every(animation => animation.cancelled), event);
    assert.equal(app.observer.observing, false, event);
    assert.equal(app.body.classList.contains('kalin-page-enter'), false, event);
  }
});
