const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const date = '2026-11-23';
const user = { id: 'me', user_metadata: { full_name: 'Current Name' } };
const circle = { id: 'circle', name: 'Sample Circle', created_by: user.id, role: 'owner' };
const item = { id: 'medicine', name: 'Sample Medicine', stock: 3, low_stock_threshold: 0, unit: 'tablets', is_active: true };
const schedule = { id: 'schedule', item_id: item.id, circle_id: circle.id, frequency: 'daily',
  start_date: date, times: ['07:00:00'], dose_amount: 1, is_active: true };

// The bare DOM keeps this suite runnable without a browser process or network access.
class Element {
  constructor(tagName, className = '', text = '') {
    this.tagName = tagName;
    this.className = className;
    this.text = String(text);
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.style = { setProperty() {} };
    this.classList = { add() {}, toggle() {}, contains: () => false };
    this.listeners = {};
    this.validity = { badInput: false };
    this.value = '';
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this.clientHeight = 0;
  }

  get textContent() { return this.text + this.children.map(child => child.textContent ?? child).join(''); }
  set textContent(value) { this.text = String(value); this.children = []; }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0]; }
  set innerHTML(html) {
    this.children = [...html.matchAll(/<div class="(drawer-list|wg-cell)[^"]*"/g)]
      .map(([, className]) => new Element('div', className));
  }
  append(...children) { this.children.push(...children); }
  appendChild(child) {
    if (child.parentNode) {
      child.parentNode.children = child.parentNode.children.filter(existing => existing !== child);
    }
    child.parentNode = this;
    this.append(child);
    return child;
  }
  remove() {
    if (this.parentNode) {
      this.parentNode.children = this.parentNode.children.filter(existing => existing !== this);
      this.parentNode = null;
    }
  }
  replaceChildren(...children) { this.children = children; }
  querySelectorAll(selector) {
    return this.children.flatMap(child => {
      if (!(child instanceof Element)) return [];
      const matches = selector.startsWith('.')
        ? child.className.split(' ').includes(selector.slice(1))
        : child.tagName === selector;
      return [...(matches ? [child] : []), ...child.querySelectorAll(selector)];
    });
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0]; }
  contains(target) {
    return this === target || this.children.some(child =>
      child instanceof Element && child.contains(target));
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(name, listener) { this.listeners[name] = listener; }
  insertAdjacentHTML() {}
  before() {}
  reset() {}
  focus() {}
  showModal() { this.open = true; }
  close() { this.open = false; }
}

function harness(stamp = '2026-11-22T23:00:00Z') {
  let now = Date.parse(stamp);
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const tables = {};
  const queries = [];
  const rpcs = [];
  const elements = new Map();
  const rpcErrors = {};
  const timers = [];
  const confirms = [];
  const documentListeners = {};
  let confirmAnswer = true;
  const element = id => {
    if (!elements.has(id)) elements.set(id, new Element('div'));
    return elements.get(id);
  };
  const client = {
    from(table) {
      const calls = [];
      const query = new Proxy({}, {
        get(_, method) {
          if (method === 'then') return resolve => {
            queries.push({ table, calls });
            const source = tables[table] ?? [];
            const data = typeof source === 'function' ? source(calls) : source;
            resolve({ data, count: Array.isArray(data) ? data.length : null, error: null });
          };
          return (...args) => { calls.push([method, ...args]); return query; };
        }
      });
      return query;
    },
    async rpc(name, args) {
      rpcs.push({ name, args });
      return { data: {}, error: rpcErrors[name] };
    }
  };
  const context = vm.createContext({
    Date: Clock, client, currentUser: user, URLSearchParams, circles: [circle], myRequests: [],
    circlesState: 'ready', isMissingTable: () => false, colorFor: () => '#2aa899',
    initialOf: name => name[0], el: (...args) => new Element(...args), CIRCLE_COLORS: [],
    KalinConfirm: {
      ask: async options => { confirms.push(options); return confirmAnswer; },
      notice: async options => { confirms.push({ ...options, notice: true }); }
    },
    setTimeout(callback, delay) { timers.push({ callback, delay }); },
    clearTimeout() {}, setInterval() {}, console: { error() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    location: { hash: '' },
    document: {
      getElementById: element,
      createElement: tag => new Element(tag),
      createElementNS: (_, tag) => new Element(tag),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener(name, listener) {
        if (!documentListeners[name]) documentListeners[name] = [];
        documentListeners[name].push(listener);
      }
    },
    window: { kalinReady: new Promise(() => {}), location: { search: '?id=circle' }, addEventListener() {} }
  });
  const run = source => vm.runInContext(source, context);
  function load(name, hooks) {
    const source = read('js/' + name + '.js');
    vm.runInContext(hooks ? source.replace(/\}\)\(\);\s*$/, hooks + '\n})();') : source, context,
      { filename: name + '.js' });
  }
  load('kalin-time');
  load('pharmacy-core');
  return { context, run, load, tables, queries, rpcs, rpcErrors, timers, element, confirms,
    dispatchDocument: (name, event) => (documentListeners[name] || []).forEach(listener => listener(event)),
    answerConfirm: value => { confirmAnswer = value; },
    setNow: stamp => { now = Date.parse(stamp); } };
}

const copy = {
  shift_started: 'This shift has already started.',
  not_a_member: 'You’re no longer a member of this circle. Refresh the circle or return to Home.',
  shift_taken: 'This shift is no longer available to change.',
  shift_in_past: 'Pick today or a later date.',
  schedule_inactive: 'This medication schedule has been stopped.',
  item_inactive: 'This medicine is inactive or unavailable.',
  invalid_dose_slot: 'This time is no longer part of the schedule.',
  dose_slot_in_future: 'You can’t record a dose for a future date.',
  invalid_stock_amount: 'Enter a valid stock amount with up to two decimal places.',
  invalid_stock_threshold: 'Enter a valid threshold with up to two decimal places.',
  stock_limit_exceeded: 'This change is outside the supported stock range.',
  circle_creator_immutable: 'Circle ownership cannot be transferred.',
  circle_owner_immutable: 'The owner membership cannot be changed.',
  circle_owner_must_be_creator: 'Only the creator can own this circle.',
  circle_creator_must_be_owner: 'The creator must remain the owner.',
  circle_owner_cannot_leave: 'Owners must delete the circle to remove their ownership.',
  shift_overlap: 'That overlaps another shift in this circle. Pick a different time.'
};

test('Manila day, midnight range, and exact shift cutoffs across UTC dates', () => {
  const { run } = harness();
  const time = run('KalinTime');
  const morning = { shift_date: date, starts_at: '07:00:00', ends_at: '15:00:00' };
  const evening = { shift_date: date, starts_at: '15:00:00', ends_at: '22:00:00' };
  for (const [stamp, startedMorning, startedEvening, dutyMorning, dutyEvening] of [
    ['2026-11-22T22:59:00Z', false, false, false, false],
    ['2026-11-22T23:00:00Z', true, false, true, false],
    ['2026-11-23T06:59:00Z', true, false, true, false],
    ['2026-11-23T07:00:00Z', true, true, false, true],
    ['2026-11-23T13:59:00Z', true, true, false, true],
    ['2026-11-23T14:00:00Z', true, true, false, false]
  ]) {
    assert.equal(time.manilaToday(new Date(stamp)), date);
    assert.equal(time.hasStarted(morning, new Date(stamp)), startedMorning, stamp);
    assert.equal(time.hasStarted(evening, new Date(stamp)), startedEvening, stamp);
    assert.equal(time.isOnDuty(morning, new Date(stamp)), dutyMorning, stamp);
    assert.equal(time.isOnDuty(evening, new Date(stamp)), dutyEvening, stamp);
  }
  assert.equal(time.manilaToday(new Date('2026-11-22T15:59:59.999Z')), '2026-11-22');
  assert.equal(time.manilaNow(new Date('2026-11-22T16:00:00Z')).time, '00:00:00');
  assert.equal(time.manilaToday(new Date('2026-11-22T16:00:00Z')), date);
  assert.equal(time.manilaToday(new Date('2026-11-23T00:00:00Z')), date);
  const range = time.manilaMidnightRange(new Date('2026-11-22T18:00:00Z'));
  assert.equal(range.start.toISOString(), '2026-11-22T16:00:00.000Z');
  assert.equal(range.end.toISOString(), '2026-11-23T16:00:00.000Z');
  assert.equal(time.shiftEnd(morning).toISOString(), '2026-11-23T07:00:00.000Z');
  assert.equal(time.shiftEnd(evening).toISOString(), '2026-11-23T14:00:00.000Z');

  // Shifts can start and end at any time, with or without seconds
  const custom = { shift_date: date, starts_at: '09:30', ends_at: '11:45:00' };
  assert.equal(time.shiftStart(custom).toISOString(), '2026-11-23T01:30:00.000Z');
  assert.equal(time.shiftEnd(custom).toISOString(), '2026-11-23T03:45:00.000Z');
  assert.equal(time.shiftRange(custom), '9:30 AM – 11:45 AM');
  assert.equal(time.shiftRange(evening), '3:00 PM – 10:00 PM');
  assert.deepEqual([morning, { starts_at: '13:00:00' }, evening, { starts_at: '22:30:00' }].map(time.shiftPeriod),
    ['Morning', 'Afternoon', 'Evening', 'Night']);

  // A shift whose end is not later than its start runs into the next day
  const night = { shift_date: date, starts_at: '18:00:00', ends_at: '06:00:00' };
  assert.equal(time.spansMidnight(night), true);
  assert.equal(time.spansMidnight(evening), false);
  assert.equal(time.shiftStart(night).toISOString(), '2026-11-23T10:00:00.000Z');
  assert.equal(time.shiftEnd(night).toISOString(), '2026-11-23T22:00:00.000Z');
  assert.equal(time.isOnDuty(night, new Date('2026-11-23T09:59:00Z')), false);
  assert.equal(time.isOnDuty(night, new Date('2026-11-23T20:00:00Z')), true, '4:00 AM the next morning');
  assert.equal(time.isOnDuty(night, new Date('2026-11-23T22:00:00Z')), false);
  assert.equal(time.shiftRange(night), '6:00 PM – 6:00 AM (next day)');
  assert.equal(time.shiftPeriod(night), 'Night');
});

test('every Batch B message matches exactly, with a safe fallback', async () => {
  const app = harness();
  const errors = app.run('KalinRx.databaseMessage');
  for (const [code, expected] of Object.entries(copy)) {
    app.rpcErrors.fixture = { code: 'P0001', message: code };
    const { error } = await app.context.client.rpc('fixture');
    assert.equal(errors(error), expected, code);
    assert.equal(errors({ code: 'P0001', message: code + ' ' }, 'safe fallback'), 'safe fallback');
  }
  assert.equal(errors({ code: 'P0001', message: 'Internal constraint details' }), 'Something went wrong. Please try again.');
});

const EVENING = { starts_at: '15:00:00', ends_at: '22:00:00' };

function shift(id, values = {}) {
  return { id, shift_date: date, starts_at: '07:00:00', ends_at: '15:00:00', circle_id: circle.id, circles: circle, assigned_to: null, ...values };
}

test('Calendar uses Manila, gates both actions, preserves history, and refreshes rejected claims and releases', async () => {
  const app = harness();
  app.tables.circles = [circle];
  app.tables.shifts = [
    shift('started'), shift('available', { ...EVENING, assigned_name: 'Old snapshot' }),
    shift('mine', { assigned_to: user.id, assigned_name: 'Snapshot <Volunteer>', profiles: { full_name: 'Other name' } }),
    shift('mine-later', { assigned_to: user.id, ...EVENING }),
    shift('past', { shift_date: '2026-11-22', assigned_name: 'Past Volunteer' })
  ];
  app.load('calendar');
  await app.run('load()');
  assert.equal(app.run('ymd(state.weekStart)'), date);
  assert.match(app.queries.find(query => query.table === 'shifts').calls[0][1], /assigned_name/);
  const card = index => app.run('shiftCard(state.shifts[' + index + '], new Date())');
  const [volunteer, release] = [card(0), card(2)].map(node => node.querySelector('.shift-btn'));
  for (const button of [volunteer, release]) {
    assert.equal(button.disabled, true);
    assert.equal(button.title, copy.shift_started);
    assert.match(button.attributes['aria-label'], /already started/);
  }
  const available = app.element('week-grid').querySelectorAll('.shift-btn').find(button => button.dataset.id === 'available');
  assert.equal(available.disabled, false);
  assert.equal(card(1).querySelector('.sh-who').textContent, 'Open slot');
  assert.equal(card(2).querySelector('.sh-who').textContent, 'You (Snapshot <Volunteer>)');
  assert.equal(card(4).querySelector('.sh-who').textContent, 'Past Volunteer');
  assert.equal(card(4).querySelector('.shift-btn'), undefined);
  app.run('openShiftDialog()');
  assert.equal(app.element('shift-date').min, date);
  assert.equal(app.element('shift-date').value, date);
  for (const [rpc, code, action] of [
    ['claim_shift', 'shift_taken', "setShift('available', true)"],
    ['release_shift', 'not_a_member', "setShift('mine-later', false)"]
  ]) {
    app.rpcErrors[rpc] = { code: 'P0001', message: code };
    app.queries.length = 0;
    await app.run(action);
    assert.equal(app.element('cal-status').textContent, copy[code]);
    assert.ok(app.queries.some(query => query.table === 'shifts'));
  }
  app.setNow('2026-11-23T07:00:00Z');
  const current = app.element('week-grid').querySelectorAll('.shift-btn').find(button => button.dataset.id === 'available');
  assert.equal(current.disabled, false);
  app.timers[0].callback();
  assert.equal(current.disabled, true);
  assert.equal(current.title, copy.shift_started);
});

test('Circle board gates Volunteer and reloads after rejection, and duty uses the snapshot', async () => {
  const app = harness();
  const duty = shift('duty', { assigned_to: user.id, assigned_name: 'Duty Snapshot', profiles: { full_name: 'Other name' } });
  app.tables.shifts = calls => calls.some(([method]) => method === 'not')
    ? [duty]
    : [shift('started'), shift('available', { ...EVENING })];
  app.load('circle', `
    window.board = {
      start(circle) {
        thisCircle = circle;
        const section = boardCard();
        dutyText = el('p');
        dutyDot = el('span');
        dutyProgress = el('progress');
        dutyHours = el('span');
        dutyOpenShifts = el('a');
        return section;
      },
      loadBoard, loadDuty, volunteerFor,
      view() { return { boardListEl, boardStatusEl, dutyText, dutyProgress }; }
    };`);
  const board = app.context.window.board;
  board.start(circle);
  await board.loadBoard();
  await board.loadDuty();
  const view = board.view();
  const [started, available] = view.boardListEl.querySelectorAll('button');
  assert.equal(started.disabled, true);
  assert.match(started.attributes['aria-label'], /already started/);
  assert.equal(available.disabled, false);
  assert.equal(view.dutyText.textContent, 'Duty Snapshot (you)');
  assert.equal(view.dutyProgress.value, 0);
  assert.ok(app.queries.some(({ calls }) => calls.some(call => call.join('|') === 'gte|shift_date|' + date)));
  app.rpcErrors.claim_shift = { code: 'P0001', message: 'shift_started' };
  app.queries.length = 0;
  await board.volunteerFor('available');
  assert.equal(view.boardStatusEl.textContent, copy.shift_started);
  assert.ok(app.queries.some(query => query.table === 'shifts'));
});

test('Home excludes started shifts and Home and Circles prefer the duty snapshot', async () => {
  const app = harness();
  const duty = shift('duty', { assigned_to: user.id, assigned_name: 'Snapshot Name', profiles: { full_name: 'Other name' } });
  const started = shift('started');
  const future = shift('future', { ...EVENING });
  app.tables.shifts = [duty, started, future];
  app.element('notif').appendChild(new Element('span', 'dot'));
  app.element('home-brief-body').closest = () => new Element('section');
  app.load('home', 'window.home = { createSnapshot, careFlags, renderShifts, renderCirclesCard };');
  const home = app.context.window.home;
  const data = home.createSnapshot(user);
  assert.equal(data.today, date);
  assert.equal((await home.careFlags(data)).openShifts.map(row => row.id).join(','), 'future');
  await data.nextShifts();
  assert.ok(app.queries.some(({ table, calls }) => table === 'shifts' &&
    calls.some(call => call.join('|') === 'gte|shift_date|' + date) &&
    calls.some(call => call.join('|') === 'order|starts_at')));
  home.renderShifts(data, [duty]);
  assert.equal(app.element('home-shifts-body').textContent, 'No upcoming shifts');
  home.renderCirclesCard(data, [duty]);
  assert.match(app.element('circle-grid').textContent, /On duty: Snapshot Name \(you\)/);
  app.tables.shifts = [duty];
  app.load('circles', 'window.refreshDuty = refreshDuty;');
  app.context.window.kalinReady = Promise.resolve(user);
  await app.context.window.refreshDuty();
  assert.match(app.element('crc-grid').textContent, /On duty: Snapshot/);
});

test('Home shares in-flight reads and re-fetches date-scoped schedules after Manila midnight', async () => {
  const app = harness();
  app.element('notif').appendChild(new Element('span', 'dot'));
  app.element('home-brief-body').closest = () => new Element('section');
  app.load('home', 'window.home = { createSnapshot };');
  const { createSnapshot } = app.context.window.home;
  const first = createSnapshot(user);
  const pending = first.schedules();
  assert.equal(first.schedules(), pending, 'concurrent cards share one request');
  await pending;
  app.setNow('2026-11-23T01:01:00Z');
  const sameDay = createSnapshot(user, first);
  await sameDay.schedules();
  assert.equal(app.queries.length, 1, 'minute updates use the existing cache');
  app.setNow('2026-11-23T16:00:00Z');
  const nextDay = createSnapshot(user, sameDay);
  await nextDay.schedules();
  assert.equal(app.queries.length, 2, 'tomorrow must not reuse today’s schedule filter');
  assert.ok(app.queries[1].calls.some(call => call.join('|') === 'lte|start_date|2026-11-24'));
  assert.ok(app.queries[1].calls.some(call => call.join('|') === 'or|end_date.is.null,end_date.gte.2026-11-24'));
});

test('Home paginates large task lists without duplicating requests between cards', async () => {
  const app = harness();
  app.element('notif').appendChild(new Element('span', 'dot'));
  app.element('home-brief-body').closest = () => new Element('section');
  const rows = Array.from({ length: 401 }, (_, i) => ({ id: String(i) }));
  app.tables.circle_tasks = calls => {
    const [, start, end] = calls.find(([method]) => method === 'range');
    return rows.slice(start, end + 1);
  };
  app.load('home', 'window.home = { createSnapshot };');
  const data = app.context.window.home.createSnapshot(user);
  const [brief, progress] = await Promise.all([data.tasks(), data.tasks()]);
  assert.equal(brief.length, 401);
  assert.equal(brief, progress);
  assert.equal(new Set(brief.map(row => row.id)).size, 401);
  assert.equal(app.queries.length, 3, 'only one paginated read is shared by both cards');
});

test('Medication uses the Manila day window and re-reads doses after mark and undo rejections', async () => {
  const app = harness();
  app.tables.pharmacy_items = [item];
  app.tables.medication_schedules = [schedule];
  app.load('medication', 'window.med = { load, markTaken, undo, openDialog };');
  const med = app.context.window.med;
  const panel = app.context.window.KalinMedication.card(circle, true);
  await med.load(true);
  assert.match(panel.textContent, /Due now/);
  assert.ok(app.queries.find(({ table }) => table === 'medication_doses').calls.some(([method, filter]) =>
    method === 'or' && filter === 'slot_date.eq.' + date +
      ',and(taken_at.gte.2026-11-22T16:00:00.000Z,taken_at.lt.2026-11-23T16:00:00.000Z)'));
  med.openDialog();
  assert.equal(app.element('med-start').value, date);
  for (const [rpc, code, action] of [
    ['mark_dose_taken', 'invalid_dose_slot', () => med.markTaken({ schedule, item, date, time: '07:00:00' }, new Element('button'))],
    ['undo_dose', 'not_a_member', () => med.undo({ id: 'dose' }, new Element('button'))]
  ]) {
    app.rpcErrors[rpc] = { code: 'P0001', message: code };
    app.queries.length = 0;
    await action();
    assert.equal(panel.querySelector('.rx-status').textContent, copy[code]);
    assert.ok(app.queries.some(query => query.table === 'medication_doses'));
  }
  const mark = app.rpcs[0].args;
  assert.equal(mark.p_slot_date, date);
  assert.equal(mark.p_slot_time, '07:00:00');
  app.setNow('2026-11-23T00:00:00Z');
  await med.load(true);
  assert.match(panel.textContent, /Overdue/);
  assert.equal(app.run("KalinRx.expiryState({ expires_on: '2026-11-22' })"), 'expired');
});

test('Care assistant exposes chat only when circle AI consent is enabled', async () => {
  const app = harness();
  app.load('circle', `
    window.chatTest = {
      start(circle) { thisCircle = circle; return careAssistantCard(); },
      submitChat
    };
  `);
  const panel = app.context.window.chatTest.start({ ...circle, ai_enabled: true });
  const chatLog = panel.querySelectorAll('.chat-log')[0];
  chatLog.clientHeight = 164;
  chatLog.scrollHeight = 500;
  const input = panel.querySelectorAll('textarea').find(field =>
    field.attributes['aria-label'] === 'Message the Care assistant');
  const send = panel.querySelectorAll('button').find(button => button.textContent === 'Send');
  assert.ok(input);
  assert.equal(input.disabled, false);
  assert.equal(send.disabled, false);

  const calls = [];
  let resolveSecondCall;
  app.context.client.functions = {
    async invoke(name, options) {
      calls.push({ name, body: options.body });
      if (calls.length === 2) {
        return new Promise(resolve => { resolveSecondCall = resolve; });
      }
      return { data: { type: 'reply', message: 'I can only help with circle records.' } };
    }
  };
  await app.context.window.chatTest.submitChat('Tell me a joke.');
  assert.equal(chatLog.scrollTop, 0, 'new messages do not force the chat to the bottom');
  const scrollDown = panel.querySelectorAll('.chat-scroll-down')[0];
  assert.equal(scrollDown.textContent, '↓');
  assert.equal(scrollDown.hidden, false, 'the button appears when newer content is below the view');
  assert.equal(JSON.stringify(calls), JSON.stringify([{
    name: 'care-chat', body: { circle_id: circle.id, message: 'Tell me a joke.' }
  }]));
  assert.match(panel.textContent, /I can only help with circle records/);

  let prevented = false;
  input.value = 'What is in the Pharmacy?';
  input.listeners.keydown({
    key: 'Enter', shiftKey: true, isComposing: false,
    preventDefault() { prevented = true; }
  });
  assert.equal(prevented, false);
  assert.equal(calls.length, 1);
  input.listeners.keydown({
    key: 'Enter', shiftKey: false, isComposing: true,
    preventDefault() { prevented = true; }
  });
  assert.equal(prevented, false);
  assert.equal(calls.length, 1);
  input.listeners.keydown({
    key: 'Enter', shiftKey: false, isComposing: false,
    preventDefault() { prevented = true; }
  });
  assert.match(panel.textContent, /Checking this circle/);
  const suggestions = chatLog.querySelectorAll('.chat-suggestions')[0];
  assert.equal(suggestions.hidden, true, 'shortcuts stay hidden while the assistant is responding');
  resolveSecondCall({ data: { type: 'reply', message: 'Amlodipine 5 mg is in the Pharmacy.' } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(prevented, true);
  assert.equal(JSON.stringify(calls[1]), JSON.stringify({
    name: 'care-chat', body: { circle_id: circle.id, message: 'What is in the Pharmacy?' }
  }));
  assert.doesNotMatch(panel.textContent, /Checking this circle/);
  assert.match(panel.textContent, /Amlodipine 5 mg is in the Pharmacy/);
  assert.equal(suggestions.hidden, false);
  assert.equal(chatLog.children.at(-1), suggestions);
  scrollDown.listeners.click();
  assert.equal(chatLog.scrollTop, chatLog.scrollHeight - chatLog.clientHeight);
  assert.equal(scrollDown.hidden, true, 'the button hides when the user reaches the bottom');
  chatLog.scrollTop = 0;
  chatLog.listeners.scroll();
  assert.equal(scrollDown.hidden, false, 'the button returns after scrolling away from the latest message');

  const disabledApp = harness();
  disabledApp.load('circle', `
    window.chatTest = { start(circle) { thisCircle = circle; return careAssistantCard(); } };
  `);
  const disabledPanel = disabledApp.context.window.chatTest.start({ ...circle, ai_enabled: false });
  assert.equal(disabledPanel.querySelectorAll('textarea')[0].disabled, true);
  assert.equal(disabledPanel.querySelectorAll('button').find(button => button.textContent === 'Send').disabled, true);
  assert.match(disabledPanel.textContent, /AI is off for this circle/);
});

test('Care assistant keeps shortcuts hidden until a confirmation is resolved', async () => {
  const app = harness();
  app.load('circle', `
    window.chatTest = {
      start(circle) { thisCircle = circle; return careAssistantCard(); },
      showChatConfirmation
    };
  `);
  const panel = app.context.window.chatTest.start({ ...circle, ai_enabled: true });
  const chatLog = panel.querySelectorAll('.chat-log')[0];
  const suggestions = chatLog.querySelectorAll('.chat-suggestions')[0];
  app.context.window.chatTest.showChatConfirmation({
    type: 'confirmation',
    confirmation_token: 'test-token',
    message: 'Review the note before saving.',
    action: { kind: 'care_note', body: 'A brief observation.' }
  });
  assert.equal(panel.querySelectorAll('.chat-confirm').length, 1, 'a confirmation request is shown');
  assert.equal(suggestions.hidden, true, 'the assistant is waiting for confirmation');
  const cancel = panel.querySelectorAll('button').find(button => button.textContent === 'Cancel');
  cancel.listeners.click();
  assert.equal(suggestions.hidden, false, 'shortcuts return after the confirmation finishes');
});

test('Care assistant starter buttons guide note and dose entry or send the history request', async () => {
  const expected = [
    { label: 'Add a care note', placeholder: 'Describe an observation to save…', sends: false, intent: 'log_note' },
    { label: 'Record a dose already given', placeholder: 'Describe the dose that was already given…', sends: false, intent: 'log_dose' },
    { label: 'Check open shifts', prompt: 'What shifts are available this week?', sends: true },
    { label: 'Check tasks', prompt: 'What tasks are due?', sends: true },
    { label: 'Check the Pharmacy', prompt: 'What is in the Pharmacy?', sends: true },
    { label: 'Check the last recorded dose', prompt: 'When was the last dose?', sends: true }
  ];
  for (const suggestion of expected) {
    const app = harness();
    app.load('circle', `
      window.chatTest = {
        start(circle) { thisCircle = circle; return careAssistantCard(); },
        submitChat
      };
    `);
    const panel = app.context.window.chatTest.start({ ...circle, ai_enabled: true });
    const chatLog = panel.querySelectorAll('.chat-log')[0];
    const suggestions = panel.querySelectorAll('.chat-suggestion');
    const suggestionsEl = chatLog.querySelectorAll('.chat-suggestions')[0];
    assert.doesNotMatch(panel.textContent,
      /Simple circle lookups stay in this app; other messages may be sent to Gemini/);
    assert.deepEqual(suggestions.map(button => button.textContent), expected.map(({ label }) => label));
    assert.equal(Boolean(suggestionsEl.hidden), false, 'starter shortcuts are available before a conversation');

    const calls = [];
    app.context.client.functions = {
      async invoke(name, options) {
        calls.push({ name, body: options.body });
        return { data: { type: 'reply', message: 'Ready to help.' } };
      }
    };
    const button = suggestions.find(candidate => candidate.textContent === suggestion.label);
    await button.listeners.click();
    assert.equal(calls.length, suggestion.sends ? 1 : 0);
    if (suggestion.sends) {
      assert.equal(JSON.stringify(calls), JSON.stringify([{
        name: 'care-chat', body: { circle_id: circle.id, message: suggestion.prompt }
      }]));
    } else {
      assert.equal(panel.querySelectorAll('textarea')[0].placeholder, suggestion.placeholder);
      assert.match(chatLog.textContent, /review before saving|show you the record before saving/);
      assert.equal(suggestionsEl.hidden, true, 'guided prompts keep shortcuts hidden while awaiting user details');
      const followUp = suggestion.intent ? 'Amlodipine 500 mg at 7AM' : 'A brief care observation.';
      await app.context.window.chatTest.submitChat(followUp);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].body.message, followUp);
      assert.equal(calls[0].body.guided_intent, suggestion.intent);
    }
    assert.equal(suggestionsEl.hidden, false);
    assert.equal(chatLog.children.at(-1), suggestionsEl);
  }

  const disabledApp = harness();
  disabledApp.load('circle', `
    window.chatTest = { start(circle) { thisCircle = circle; return careAssistantCard(); } };
  `);
  const disabledPanel = disabledApp.context.window.chatTest.start({ ...circle, ai_enabled: false });
  assert.equal(disabledPanel.querySelectorAll('.chat-suggestion')[0].disabled, true);
});

test('guided dose keeps its intent and prior details across a clarification', async () => {
  const app = harness();
  app.load('circle', `
    window.chatTest = {
      start(circle) { thisCircle = circle; return careAssistantCard(); },
      submitChat
    };
  `);
  const panel = app.context.window.chatTest.start({ ...circle, ai_enabled: true });
  const chatLog = panel.querySelectorAll('.chat-log')[0];
  const suggestions = chatLog.querySelectorAll('.chat-suggestions')[0];
  const doseButton = panel.querySelectorAll('.chat-suggestion')
    .find(button => button.textContent === 'Record a dose already given');
  const calls = [];
  app.context.client.functions = {
    async invoke(name, options) {
      calls.push({ name, body: options.body });
      if (calls.length === 1) {
        return { data: { type: 'reply', message: 'Which scheduled time?', awaiting_input: true } };
      }
      return {
        data: {
          type: 'confirmation',
          confirmation_token: 'dose-token',
          message: 'Review the dose before saving.',
          action: { kind: 'dose', name: 'Levothyroxine 100 mcg', amount: '1 tablet', timing: 'today at 08:00' }
        }
      };
    }
  };

  await doseButton.listeners.click();
  await app.context.window.chatTest.submitChat('Levothyroxine 100 mcg');
  assert.equal(suggestions.hidden, true, 'shortcuts stay hidden while the assistant needs details');
  await app.context.window.chatTest.submitChat('the 8 AM one');
  assert.equal(calls[1].body.message, 'Levothyroxine 100 mcg\nthe 8 AM one');
  assert.equal(calls[1].body.guided_intent, 'log_dose');
  assert.equal(panel.querySelectorAll('.chat-confirm').length, 1);
  assert.equal(suggestions.hidden, true, 'shortcuts remain hidden while confirmation is pending');
});

test('guided note retries with a legacy message when the deployed function rejects guided intent', async () => {
  const app = harness();
  app.load('circle', `
    window.chatTest = {
      start(circle) { thisCircle = circle; return careAssistantCard(); },
      submitChat
    };
  `);
  const panel = app.context.window.chatTest.start({ ...circle, ai_enabled: true });
  const noteButton = panel.querySelectorAll('.chat-suggestion')
    .find(button => button.textContent === 'Add a care note');
  const calls = [];
  app.context.client.functions = {
    async invoke(name, options) {
      calls.push({ name, body: options.body });
      if (calls.length === 1) {
        const context = {
          status: 400,
          clone() { return { json: async () => ({ code: 'invalid_request' }) }; },
          async json() { return { code: 'invalid_request' }; }
        };
        return { error: { context } };
      }
      return {
        data: {
          type: 'confirmation',
          confirmation_token: 'note-token',
          message: 'Review the note before saving.',
          action: { kind: 'care_note', body: 'Took breakfast at 7AM' }
        }
      };
    }
  };

  await noteButton.listeners.click();
  await app.context.window.chatTest.submitChat('Took breakfast at 7AM');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.guided_intent, 'log_note');
  assert.equal(JSON.stringify(calls[1].body), JSON.stringify({
    circle_id: circle.id,
    message: 'Add a care note: Took breakfast at 7AM'
  }));
  assert.equal(panel.querySelectorAll('.chat-confirm').length, 1);
});

test('sidebar circle list remains scrollable without showing a scrollbar', () => {
  const styles = read('css/app-ui.css');
  assert.match(styles,
    /body\.app \.side \.circle-list\s*\{[^}]*scrollbar-width:\s*none;[^}]*-ms-overflow-style:\s*none;/);
  assert.match(styles, /body\.app \.side \.circle-list::-webkit-scrollbar\s*\{\s*display:\s*none;/);
  assert.match(read('css/dashboard.css'), /\.circle-list\s*\{[^}]*overflow-y:\s*auto;/);
});

test('Care assistant chat stays compact beside the shift card and expands when maximized', () => {
  const styles = read('css/app-ui.css');
  assert.match(styles,
    /body\.app #circle-root \.circle-slots > \.slot\.slot-ai:not\(\.is-maximized\)\s*\{\s*max-height:\s*none;/);
  assert.match(styles,
    /@media \(min-width:\s*901px\)\s*\{\s*body\.app #circle-root \.slot-ai:not\(\.is-maximized\) \.chat-log\s*\{\s*height:\s*150px;\s*min-height:\s*150px;\s*max-height:\s*150px;/);
});

test('Care assistant scroll button matches the circular ghost controls', () => {
  const script = read('js/circle.js');
  const styles = read('css/app-ui.css');
  assert.match(script, /chatScrollBtn = el\('button', 'btn-ghost small chat-scroll-down', '↓'\)/);
  assert.match(styles,
    /body\.app #circle-root :is\(\.slot-maximize-btn, \.chat-scroll-down\)\s*\{\s*flex:\s*none;\s*width:\s*44px;\s*min-width:\s*44px;\s*height:\s*44px;[^}]*border-radius:\s*50%;/);
});

test('Saved summaries open above the toggle and close when a different area is clicked', () => {
  const app = harness();
  app.load('circle', `
    window.chatTest = { start(circle) { thisCircle = circle; return careAssistantCard(); } };
  `);
  const panel = app.context.window.chatTest.start({ ...circle, ai_enabled: true });
  const archive = panel.querySelectorAll('.chat-archive')[0];
  const toggle = archive.querySelectorAll('.chat-archive-toggle')[0];
  const list = archive.querySelectorAll('.ai-list')[0];
  const input = panel.querySelectorAll('textarea')[0];

  assert.equal(list.hidden, true);
  assert.equal(toggle.attributes['aria-expanded'], 'false');
  toggle.listeners.click();
  assert.equal(list.hidden, false);
  assert.equal(toggle.attributes['aria-expanded'], 'true');

  app.dispatchDocument('click', { target: list });
  assert.equal(list.hidden, false, 'clicks inside the summaries card keep it open');
  app.dispatchDocument('click', { target: input });
  assert.equal(list.hidden, true, 'clicks elsewhere close the summaries card');

  toggle.listeners.click();
  app.dispatchDocument('keydown', { key: 'Escape' });
  assert.equal(list.hidden, true, 'Escape also closes the summaries card');
});

test('Pharmacy accepts two decimals and rejects out-of-range or disallowed zero values', async () => {
  const app = harness();
  const amount = app.element('stock-amount');
  amount.max = '99999999.99';
  app.element('stock-note-label').appendChild(new Element('span'));
  app.load('pharmacy', 'window.stock = { stockValue, openStock, setStockMode, submitStock, submitItem };');
  const stock = app.context.window.stock;
  stock.openStock(item);
  const submit = () => stock.submitStock({ preventDefault() {} });
  for (const value of ['0', '0.001', '100000000']) {
    amount.value = value;
    await submit();
    assert.equal(app.element('stock-error').textContent, copy.invalid_stock_amount);
  }
  assert.equal(app.rpcs.length, 0);
  amount.value = '99999999.99';
  assert.equal(stock.stockValue(amount, true), 99999999.99);
  await submit();
  assert.equal(app.element('stock-error').textContent, copy.stock_limit_exceeded);
  stock.setStockMode('set');
  assert.equal(amount.min, '0');
  amount.value = '0';
  app.element('stock-note').value = 'Sample correction';
  app.rpcErrors.adjust_pharmacy_stock = { code: 'P0001', message: 'stock_limit_exceeded' };
  await submit();
  assert.equal(app.rpcs.at(-1).args.p_amount, 0);
  assert.equal(app.element('stock-error').textContent, copy.stock_limit_exceeded);

  app.element('item-name').value = item.name;
  app.element('item-stock').max = amount.max;
  const threshold = app.element('item-threshold');
  threshold.max = amount.max;
  threshold.value = '0.001';
  await stock.submitItem({ preventDefault() {} });
  assert.equal(app.element('item-error').textContent, copy.invalid_stock_threshold);
  assert.equal(app.rpcs.length, 1);
  threshold.value = '0.01';
  app.rpcErrors.create_pharmacy_item = { code: 'P0001', message: 'invalid_stock_amount' };
  await stock.submitItem({ preventDefault() {} });
  assert.equal(app.rpcs.at(-1).args.p_stock, 0);
  assert.equal(app.rpcs.at(-1).args.p_threshold, 0.01);
  assert.equal(app.element('item-error').textContent, copy.invalid_stock_amount);
});

test('every app page loads the shared clock ahead of its app scripts', () => {
  for (const file of ['calendar', 'circle', 'circles', 'dashboard', 'login', 'pharmacies', 'pharmacy', 'reset-password']) {
    // theme.js sits in <head> on its own so the saved theme applies before first paint
    const scripts = [...read(file + '.html').matchAll(/<script src="js\/([^"]+)"/g)].map(([, name]) => name)
      .filter(name => !['theme.js', 'confirm.js'].includes(name));
    assert.deepEqual(scripts.slice(0, 2), ['supabase.js', 'kalin-time.js'], file);
  }
});

test('Create shift takes specific times, including a night shift that covers the rest of the day', async () => {
  const app = harness();
  app.tables.circles = [circle];
  app.tables.shifts = [];
  app.load('calendar');
  await app.run('load()');
  app.run('openShiftDialog()');
  const box = app.element('shift-times');
  assert.equal(box.children.length, 1);
  const [from, to] = box.children[0].querySelectorAll('input');
  assert.equal(from.value + '-' + to.value, '06:00-18:00');
  assert.match(app.element('shift-coverage').textContent, /12 hours covered each day, 12 hours not covered/);

  const submit = () => app.element('shift-form').listeners.submit({ preventDefault() {} });
  const error = () => app.element('shift-error').textContent;
  app.element('shift-circle').value = circle.id;

  to.value = '06:00';
  await submit();
  assert.equal(error(), 'A shift can’t start and end at the same time.');

  to.value = '18:00';
  await app.element('shift-add-time').listeners.click();
  assert.equal(box.children.length, 2);
  const [from2, to2] = box.children[1].querySelectorAll('input');
  assert.equal(from2.value + '-' + to2.value, '18:00-06:00', 'the second shift fills the rest of the day');
  assert.equal(app.element('shift-coverage').textContent, 'These shifts cover the full 24 hours.');

  from2.value = '17:00';
  await submit();
  assert.equal(error(), 'The shift times can’t overlap each other.');

  // A night shift that runs into the next morning overlaps the day shift when the shifts repeat daily
  from2.value = '18:00';
  to2.value = '08:00';
  app.element('shift-repeat').value = 'daily';
  await submit();
  assert.equal(error(), 'The shift times can’t overlap each other.');

  app.element('shift-repeat').value = 'none';
  to2.value = '06:00';
  app.queries.length = 0;
  await submit();
  assert.equal(error(), '');
  const upsert = app.queries.flatMap(({ calls }) => calls).find(([method]) => method === 'upsert');
  assert.equal(JSON.stringify(upsert[1]), JSON.stringify([
    { circle_id: circle.id, shift_date: date, starts_at: '06:00', ends_at: '18:00' },
    { circle_id: circle.id, shift_date: date, starts_at: '18:00', ends_at: '06:00' }
  ]));
  assert.equal(upsert[2].onConflict, 'circle_id,shift_date,starts_at');
});

test('A night shift that started yesterday is on duty after midnight', async () => {
  const app = harness();
  app.setNow('2026-11-23T20:00:00Z'); // 4:00 AM Manila on the 24th
  const night = shift('night', { starts_at: '18:00:00', ends_at: '06:00:00', assigned_to: user.id, assigned_name: 'Night Nurse' });
  app.tables.shifts = [night];
  app.load('circle', `
    window.board = {
      start(circle) {
        thisCircle = circle;
        dutyText = el('p'); dutyDot = el('span'); dutyProgress = el('progress'); dutyHours = el('span'); dutyOpenShifts = el('a');
      },
      loadDuty,
      view() { return { dutyText, dutyProgress, dutyHours }; }
    };`);
  const board = app.context.window.board;
  board.start(circle);
  await board.loadDuty();
  const view = board.view();
  assert.equal(view.dutyText.textContent, 'Night Nurse (you)');
  assert.equal(view.dutyProgress.max, 720);
  assert.equal(view.dutyProgress.value, 600);
  assert.equal(view.dutyHours.textContent, '6:00 PM – 6:00 AM (next day)');
  const query = app.queries.find(({ table }) => table === 'shifts');
  assert.ok(query.calls.some(call => call.join('|') === 'gte|shift_date|' + date), 'looks back to yesterday');
});

test('Calendar rows follow the shift times that exist this week', async () => {
  const app = harness();
  app.tables.circles = [circle];
  app.tables.shifts = [
    shift('late', { starts_at: '18:30:00', ends_at: '21:00:00' }),
    shift('early', { starts_at: '09:15:00', ends_at: '11:00:00' })
  ];
  app.load('calendar');
  await app.run('load()');
  const html = app.run('document.getElementById("week-grid").innerHTML');
  assert.ok(html === undefined || typeof html === 'string');
  assert.equal(app.element('week-grid').querySelectorAll('.wg-cell').length, 14, 'two time rows x seven days');
});

const settle = () => new Promise(resolve => setImmediate(resolve));
const allCalls = app => app.queries.flatMap(({ table, calls }) => calls.map(call => [table, ...call]));

test('Owners can edit a shift that has not started, and the calendar follows it to its new week', async () => {
  const app = harness();
  app.tables.circles = [circle];
  app.tables.shifts = [
    shift('upcoming', { ...EVENING }),
    shift('started') // 7:00 AM, already started at the 7:00 AM test clock
  ];
  app.load('calendar');
  await app.run('load()');

  const editButtons = app.element('week-grid').querySelectorAll('.sh-edit');
  assert.equal(editButtons.length, 1, 'only the shift that has not started can be edited');
  assert.equal(editButtons[0].dataset.id, 'upcoming');
  assert.equal(app.element('week-grid').querySelectorAll('.sh-del').length, 2, 'both can still be deleted');

  app.run('openEditShift("started")');
  assert.ok(!app.element('shift-edit-dialog').open, 'the edit dialog does not open');
  assert.equal(app.element('cal-status').textContent, 'This shift has already started.');

  app.run('openEditShift("upcoming")');
  assert.equal(app.element('shift-edit-dialog').open, true);
  assert.equal(app.element('shift-edit-date').value, date);
  assert.equal(app.element('shift-edit-start').value + '-' + app.element('shift-edit-end').value, '15:00-22:00');

  const submit = () => app.element('shift-edit-form').listeners.submit({ preventDefault() {} });
  const error = () => app.element('shift-edit-error').textContent;

  app.element('shift-edit-end').value = '15:00';
  await submit();
  assert.equal(error(), 'A shift can’t start and end at the same time.');

  app.element('shift-edit-date').value = '2026-11-02';
  app.element('shift-edit-end').value = '23:00';
  await submit();
  assert.equal(error(), 'Pick today or a later date.');

  app.element('shift-edit-date').value = '2026-12-02';
  app.element('shift-edit-start').value = '06:00';
  app.element('shift-edit-end').value = '18:00';
  app.queries.length = 0;
  await submit();
  assert.equal(error(), '');
  const calls = allCalls(app).filter(([table]) => table === 'shifts');
  assert.equal(JSON.stringify(calls.find(([, method]) => method === 'update').slice(2)),
    JSON.stringify([{ shift_date: '2026-12-02', starts_at: '06:00', ends_at: '18:00' }]));
  assert.ok(calls.some(call => call.join('|') === 'shifts|eq|id|upcoming'));
  assert.ok(!app.element('shift-edit-dialog').open);
  assert.equal(app.element('cal-status').textContent, 'Shift updated.');
  assert.equal(app.run('ymd(state.weekStart)'), '2026-11-30', 'jumped to the week of December 2');
});

test('Owners can preview and delete many shifts at once', async () => {
  const app = harness();
  app.tables.circles = [circle];
  // The mock ignores filters, so answer the way the database would for "taken" rows
  const rows = [shift('a'), shift('b', { ...EVENING }), shift('c', { ...EVENING, assigned_to: user.id })];
  app.tables.shifts = calls => (calls.some(([method]) => method === 'not') ? rows.filter(row => row.assigned_to) : rows);
  app.load('calendar');
  await app.run('load()');
  assert.equal(app.element('clear-shifts').hidden, false);

  app.queries.length = 0;
  app.element('clear-shifts').listeners.click();
  await settle();
  assert.equal(app.element('shift-clear-dialog').open, true);
  assert.match(app.element('clear-summary').textContent,
    /permanently delete 3 shifts, 1 of them already taken by a member\. This can’t be undone\./);
  assert.equal(app.element('clear-confirm').disabled, false);
  assert.equal(app.element('clear-confirm').textContent, 'Delete 3 shifts');
  let calls = allCalls(app).filter(([table]) => table === 'shifts');
  assert.ok(calls.some(call => call.join('|') === 'shifts|eq|circle_id|' + circle.id));
  assert.ok(calls.some(call => call.join('|') === 'shifts|gte|shift_date|' + date), 'upcoming is the default range');

  // Only the week being viewed
  app.queries.length = 0;
  app.element('clear-scope').value = 'week';
  await app.element('clear-scope').listeners.change();
  calls = allCalls(app).filter(([table]) => table === 'shifts');
  assert.ok(calls.some(call => call.join('|') === 'shifts|gte|shift_date|2026-11-23'));
  assert.ok(calls.some(call => call.join('|') === 'shifts|lte|shift_date|2026-11-29'));

  // Every shift, including past ones: no date filter at all
  app.queries.length = 0;
  app.element('clear-scope').value = 'all';
  await app.element('clear-scope').listeners.change();
  calls = allCalls(app).filter(([table]) => table === 'shifts');
  assert.ok(!calls.some(([, method]) => method === 'gte' || method === 'lte'));

  app.queries.length = 0;
  await app.element('shift-clear-form').listeners.submit({ preventDefault() {} });
  calls = allCalls(app).filter(([table]) => table === 'shifts');
  const removal = calls.find(([, method]) => method === 'delete');
  assert.equal(JSON.stringify(removal.slice(2)), JSON.stringify([{ count: 'exact' }]));
  assert.ok(calls.some(call => call.join('|') === 'shifts|eq|circle_id|' + circle.id), 'only the chosen circle');
  assert.ok(!app.element('shift-clear-dialog').open);
  assert.equal(app.element('cal-status').textContent, '3 shifts deleted.');
});

test('The delete-shifts button stays disabled when there is nothing to delete', async () => {
  const app = harness();
  app.tables.circles = [circle];
  app.tables.shifts = [];
  app.load('calendar');
  await app.run('load()');
  app.element('clear-shifts').listeners.click();
  await settle();
  assert.equal(app.element('clear-summary').textContent, 'There are no shifts to delete here.');
  assert.equal(app.element('clear-confirm').disabled, true);
});

test('Deleting a shift asks first, naming the shift and who has it', async () => {
  const app = harness();
  app.tables.circles = [circle];
  app.tables.shifts = [shift('taken', { ...EVENING, assigned_to: user.id, assigned_name: 'Current Name' })];
  app.load('calendar');
  await app.run('load()');
  const removals = () => app.queries.flatMap(({ calls }) => calls).filter(([method]) => method === 'delete');

  app.answerConfirm(false);
  app.queries.length = 0;
  await app.run('deleteShift("taken")');
  assert.equal(app.confirms.length, 1);
  assert.equal(app.confirms[0].title, 'Delete this shift?');
  assert.equal(app.confirms[0].confirmLabel, 'Delete shift');
  assert.match(app.confirms[0].message, /Sample Circle · .* · 3:00 PM – 10:00 PM/);
  assert.match(app.confirms[0].message, /You have this shift\. It will be removed for them too\./);
  assert.match(app.confirms[0].message, /This can’t be undone\.$/);
  assert.equal(removals().length, 0, 'saying no deletes nothing');

  app.answerConfirm(true);
  await app.run('deleteShift("taken")');
  assert.equal(removals().length, 1, 'saying yes deletes it');
});

test('Home lists a waiting join request as a row like the circles above it', () => {
  const app = harness();
  app.element('notif').appendChild(new Element('span', 'dot'));
  app.element('home-brief-body').closest = () => new Element('section');
  app.load('home', 'window.home = { createSnapshot, renderCirclesCard };');
  const home = app.context.window.home;
  const data = home.createSnapshot(user);
  data.pending = [{ id: 'waiting', circle_name: 'Lola', status: 'pending' }];
  home.renderCirclesCard(data, []);

  const rows = app.element('circle-grid').children;
  const waiting = rows.at(-1);
  assert.deepEqual(waiting.className.split(' '), ['home-circle-row', 'home-circle-pending']);
  assert.equal(waiting.children.length, 3, 'a dot, the name and a status, like every other circle row');
  assert.equal(waiting.children[0].className, 'home-dot home-dot-pending');
  assert.equal(waiting.children[1].textContent, 'LolaRequest sent');
  assert.equal(waiting.children[2].className, 'tag-wait');
  assert.equal(waiting.children[2].textContent, 'Waiting for approval');
  assert.ok(rows.slice(0, -1).every(row => row.className === 'home-circle-row'), 'real circles keep the plain row');
});

test('The join dialog drops its Create / Join tabs once the request is sent', () => {
  const app = harness();
  app.load('dashboard');
  const tabs = new Element('div', 'seg');
  app.element('circle-dialog').appendChild(tabs);
  app.run("dialogTab = 'join'; joinSent = false; syncCircleFooter();");
  assert.equal(!!tabs.hidden, false, 'tabs are shown while entering a code');
  assert.equal(!!app.element('join-sent').hidden, true);
  app.run("joinSent = true; syncCircleFooter();");
  assert.equal(tabs.hidden, true, 'tabs are hidden once the request is sent');
  assert.equal(app.element('join-sent').hidden, false);
  assert.equal(app.element('circle-cancel').textContent, 'Done');
  app.run("joinSent = false; syncCircleFooter();");
  assert.equal(tabs.hidden, false, 'tabs come back for the next time the dialog opens');
});

test('Circle cards can be maximized and restored, and Open shifts expands beyond the preview limit', async () => {
  const app = harness();
  app.tables.shifts = [
    shift('s1', { shift_date: '2026-11-24' }),
    shift('s2', { shift_date: '2026-11-25' }),
    shift('s3', { shift_date: '2026-11-26' }),
    shift('s4', { shift_date: '2026-11-27' })
  ];
  app.context.window.KalinTodo = { mount() {} };
  app.load('circle', `
    window.circleMax = {
      start(c) {
        thisCircle = c;
        return circleGrid();
      },
      loadBoard
    };`);
  const grid = app.context.window.circleMax.start(circle);
  await app.context.window.circleMax.loadBoard();

  const slots = grid.children;
  assert.equal(slots.length, 4);
  const buttons = slots.map(slot => slot.querySelector('.slot-maximize-btn'));
  assert.ok(buttons.every(Boolean), 'every circle card has a maximize button');

  const boardSlot = slots.find(slot => slot.id === 'open-shifts');
  const boardBtn = boardSlot.querySelector('.slot-maximize-btn');
  assert.equal(boardSlot.querySelectorAll('.board-item').length, 3, 'preview shows 3 shifts');
  assert.ok(boardSlot.querySelector('.board-more'), 'preview shows overflow link');

  boardBtn.listeners.click();
  assert.equal(boardBtn.attributes['aria-pressed'], 'true');
  assert.equal(boardSlot.hidden, false);
  assert.ok(slots.filter(slot => slot !== boardSlot).every(slot => slot.hidden), 'other cards hide while maximized');
  assert.equal(boardSlot.querySelectorAll('.board-item').length, 4, 'maximized board shows all open shifts');
  assert.equal(boardSlot.querySelector('.board-more'), undefined);

  boardBtn.listeners.click();
  assert.equal(boardBtn.attributes['aria-pressed'], 'false');
  assert.ok(slots.every(slot => !slot.hidden), 'all cards return on restore');
  assert.equal(boardSlot.querySelectorAll('.board-item').length, 3, 'restored board returns to 3-shift preview');
});
