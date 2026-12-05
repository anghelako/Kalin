/* =========================================================
   KALIN CALENDAR
   One week at a time, Monday through Sunday.
   No demo data or generated sample shifts.
========================================================= */

/* Icons for the time-of-day label on each shift row */
const SUN_ICON = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>';
const PENCIL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>';
const MOON_ICON = '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';

/* Circle colors */
const PALETTE = [
  /* Same order as CIRCLE_COLORS in dashboard.js (mint, lavender, blue, peach, pink)
     so a circle keeps the same hue in the sidebar and in the calendar. */
  { c: '#0d9488', bg: '#f0fdfa', line: '#99f6e4' },
  { c: '#4f46e5', bg: '#eef2ff', line: '#c7d2fe' },
  { c: '#0284c7', bg: '#f0f9ff', line: '#bae6fd' },
  { c: '#ea580c', bg: '#fff7ed', line: '#fed7aa' },
  { c: '#e11d48', bg: '#fff1f2', line: '#fecdd3' }
];

/* Calendar state */
const state = {
  weekStart: startOfWeek(parseYmd(KalinTime.manilaToday())),
  filter: 'all',
  circles: [],
  circleList: [],   // [{ id, name, owned }]
  shifts: [],
  me: 'Member',
  colors: new Map()
};

/* Helpers */
const $ = (id) => document.getElementById(id);

const fmt = (d, options) =>
  d.toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

/* =========================================================
   DATE FUNCTIONS
========================================================= */

function startOfWeek(date) {
  return addDays(date, -((date.getUTCDay() + 6) % 7));
}

function addDays(date, amount) {
  return parseYmd(KalinTime.addDays(ymd(date), amount));
}

function ymd(date) {
  return date.toISOString().slice(0, 10);
}

function weekDates(start) {
  return Array.from(
    { length: 7 },
    (_, i) => addDays(start, i)
  );
}

/* =========================================================
   DATABASE
   No sample or generated data.
========================================================= */

let shiftBusy = false;
let calStatusTimer = null;

function calSetStatus(text, isError) {
  const box = $('cal-status');
  if (!box) return;

  clearTimeout(calStatusTimer);
  box.textContent = text || '';
  box.hidden = !text;
  box.classList.toggle('is-error', !!isError);

  if (text && !isError) {
    window.KalinToast?.show(text);
    calStatusTimer = setTimeout(() => { box.hidden = true; box.textContent = ''; }, 4000);
  }
}

function calFriendlyError(error, fallback) {
  if (error && isMissingTable(error)) {
    return 'The shift tables are not set up in Supabase yet. Run supabase/shifts_setup.sql first.';
  }
  return KalinRx.databaseMessage(error, fallback);
}

function calLoadError(error, fallback) {
  const wrapped = new Error(fallback, { cause: error });
  wrapped.friendly = calFriendlyError(error, fallback);
  return wrapped;
}

async function loadShifts(dates) {
  /* RLS returns only shifts of circles the user belongs to. */
  const { data, error } = await client
    .from('shifts')
    .select('id, shift_date, starts_at, ends_at, assigned_to, assigned_name, circle_id, circles(name), profiles:assigned_to(full_name)')
    .gte('shift_date', ymd(dates[0]))
    .lte('shift_date', ymd(dates[dates.length - 1]))
    .order('shift_date', { ascending: true });

  if (error) throw calLoadError(error, 'We could not load the calendar. Please refresh and try again.');

  const owned = new Set(state.circleList.filter((c) => c.owned).map((c) => c.id));

  return data.map((row) => ({
    id: row.id,
    shift_date: row.shift_date,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    circle: row.circles ? row.circles.name : 'Circle',
    circleId: row.circle_id,
    assigned_to: row.assigned_to,
    assigned_name: row.assigned_name,
    person: row.assigned_name?.trim() || row.profiles?.full_name?.trim(),
    mine: !!currentUser && row.assigned_to === currentUser.id,
    canManage: owned.has(row.circle_id)
  }));
}

async function loadCalendarCircles() {
  const { data, error } = await client
    .from('circles')
    .select('id, name, created_by')
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error) throw calLoadError(error, 'We could not load your circles. Please refresh and try again.');

  /* My personal color for each circle (circle_members.color). If the colors SQL
     update hasn't been run yet this fails quietly and the old colors are used. */
  const personal = new Map();
  if (currentUser) {
    const mine = await client
      .from('circle_members')
      .select('circle_id, color')
      .eq('user_id', currentUser.id);

    if (!mine.error) mine.data.forEach((row) => personal.set(row.circle_id, row.color));
  }

  return data.map((circle) => ({
    id: circle.id,
    name: circle.name,
    owned: !!currentUser && circle.created_by === currentUser.id,
    color: personal.get(circle.id) || null
  }));
}

/* Volunteer (take = true) or release (take = false) */
async function setShift(id, take) {
  if (shiftBusy) return;
  const shift = state.shifts.find(row => row.id === id);
  if (shift && KalinTime.hasStarted(shift)) {
    calSetStatus(KalinRx.databaseMessage({ message: 'shift_started' }), true);
    await load();
    return;
  }
  shiftBusy = true;
  calSetStatus('');

  const { error } = await client.rpc(take ? 'claim_shift' : 'release_shift', { shift_id: id });
  shiftBusy = false;

  if (error) {
    console.error('Shift action failed:', error);
    calSetStatus(
      calFriendlyError(error, 'Something went wrong. Please try again.'),
      true
    );
  } else {
    calSetStatus(take ? 'You volunteered for this shift.' : 'Shift released.');
  }

  /* Reload either way so the grid always shows the current truth
     (for example when someone else took the shift first). */
  await load();
}

/* Owner only: remove a shift */
async function deleteShift(id) {
  if (shiftBusy) return;

  /* Say which shift it is, and who would lose it, so the question isn't blind */
  const target = state.shifts.find((row) => row.id === id);
  const lines = [];
  if (target) {
    const day = new Date(target.shift_date + 'T00:00:00Z')
      .toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
    lines.push(target.circle + ' · ' + day + ' · ' + KalinTime.shiftRange(target));
    lines.push(target.person
      ? (target.mine ? 'You have' : target.person + ' has') + ' this shift. It will be removed for them too.'
      : 'No one has taken this shift yet.');
  }
  lines.push('This can’t be undone.');

  const confirmed = await KalinConfirm.ask({
    title: 'Delete this shift?',
    message: lines.join('\n'),
    confirmLabel: 'Delete shift'
  });
  if (!confirmed || shiftBusy) return;

  shiftBusy = true;
  const { data, error } = await client.from('shifts').delete().eq('id', id).select('id');
  shiftBusy = false;

  if (error || !data || !data.length) {
    console.error('Could not delete shift:', error);
    calSetStatus('You do not have permission to delete this shift.', true);
  } else {
    calSetStatus('Shift deleted.');
  }

  await load();
}

/* =========================================================
   CIRCLE COLORS
========================================================= */

/* Turns a pastel circle color into the three tones the calendar uses */
function calendarShades(hex) {
  const n = parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mix = (amount, target) => '#' + channels
    .map((v) => Math.round(v + (target - v) * amount).toString(16).padStart(2, '0'))
    .join('');

  return { c: mix(0.55, 0), bg: mix(0.82, 255), line: mix(0.5, 255) };
}

function calendarColorFor(circle) {
  if (!state.colors.has(circle)) {
    const known = state.circleList.find((c) => c.name === circle);

    if (known && known.color) {
      /* Same personal color as the sidebar dot and the Home card */
      state.colors.set(circle, calendarShades(known.color));
    } else {
      /* No stored color yet: use the old hash so nothing breaks */
      let index = -1;
      if (known) index = CIRCLE_COLORS.indexOf(colorFor({ id: known.id }));
      if (index < 0) index = state.colors.size % PALETTE.length;
      state.colors.set(circle, PALETTE[index % PALETTE.length]);
    }
  }

  return state.colors.get(circle);
}

/* =========================================================
   FILTERS
========================================================= */

function isOpen(shift, now) {
  return !shift.assigned_to && !(shift.assigned_name && +now >= +KalinTime.shiftEnd(shift));
}

function visible(shift, now) {
  const filter = state.filter;

  if (filter === 'all') return true;

  if (filter === 'mine') return shift.mine;

  if (filter === 'open') return isOpen(shift, now);

  return filter === 'c:' + shift.circle;
}

/* =========================================================
   SHIFT CARDS
========================================================= */

function updateShiftButton(button, shift, now) {
  const started = KalinTime.hasStarted(shift, now);
  button.disabled = started;
  if (started) {
    button.title = 'This shift has already started.';
    button.setAttribute('aria-label', button.textContent + ' unavailable. This shift has already started.');
  } else {
    button.removeAttribute('title');
    button.removeAttribute('aria-label');
  }
}

function shiftCard(shift, now) {
  const color = calendarColorFor(shift.circle);
  const open = isOpen(shift, now);
  const card = el('article', open ? 'shift open' : 'shift');
  card.style.setProperty('--c', color.c);
  card.style.setProperty('--c-bg', color.bg);
  card.style.setProperty('--c-line', color.line);

  const top = el('div', 'shift-top');
  top.appendChild(el('span', 'sh-tag', shift.circle));
  if (shift.mine) top.appendChild(el('span', 'sh-you', 'YOU'));
  if (shift.canManage) {
    const tools = el('span', 'sh-tools');
    /* Like volunteering, editing is only possible until the shift starts */
    if (!KalinTime.hasStarted(shift, now)) {
      const edit = el('button', 'sh-edit');
      edit.type = 'button';
      edit.dataset.action = 'edit';
      edit.dataset.id = shift.id;
      edit.title = 'Edit shift';
      edit.setAttribute('aria-label', 'Edit shift');
      edit.innerHTML = PENCIL_ICON;
      tools.appendChild(edit);
    }
    const remove = el('button', 'sh-del', '×');
    remove.type = 'button';
    remove.dataset.action = 'delete';
    remove.dataset.id = shift.id;
    remove.title = 'Delete shift';
    remove.setAttribute('aria-label', 'Delete shift');
    tools.appendChild(remove);
    top.appendChild(tools);
  }

  let person = shift.person || 'Member';
  if (open) person = 'Open slot';
  if (shift.mine) person = 'You (' + (shift.person || state.me) + ')';
  card.append(top, el('div', 'sh-who', person));

  if (open || shift.mine) {
    const button = el('button', open ? 'shift-btn volunteer' : 'shift-btn', open ? 'Volunteer' : 'Release');
    button.type = 'button';
    button.dataset.action = open ? 'volunteer' : 'release';
    button.dataset.id = shift.id;
    updateShiftButton(button, shift, now);
    card.appendChild(button);
  } else {
    card.appendChild(el('div', 'sh-status', 'Covered'));
  }
  return card;
}

/* =========================================================
   CALENDAR RENDERING
========================================================= */

function render() {
  const dates = weekDates(state.weekStart);
  const now = KalinTime.now();
  const todayKey = KalinTime.manilaToday(now);

  /* Week label */
  $('week-label').textContent =
    fmt(dates[0], {
      month: 'short',
      day: 'numeric'
    }) +
    ' – ' +
    fmt(dates[6], {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

  /* Schedule-view button + dropdown */
  renderView(now);

  /* Calendar header */
  let html = `
    <div class="wg-head">
      <div class="wg-corner">Shift time</div>
  `;

  html += dates.map((date) => `
    <div class="wg-day${ymd(date) === todayKey ? ' today' : ''}">
      <small>
        ${fmt(date, { weekday: 'short' })}
      </small>

      <strong>
        ${fmt(date, {
          month: 'short',
          day: 'numeric'
        })}
      </strong>
    </div>
  `).join('');

  html += '</div>';

  /* Calendar rows */
  let shown = 0;
  const shiftsByCell = [];

  /* One row per distinct start/end time that has a shift this week, earliest first */
  const timeKey = (shift) => shift.starts_at.slice(0, 5) + '|' + shift.ends_at.slice(0, 5);
  const rowsByTime = new Map();
  for (const shift of state.shifts) {
    if (visible(shift, now) && !rowsByTime.has(timeKey(shift))) rowsByTime.set(timeKey(shift), shift);
  }
  const timeRows = [...rowsByTime.entries()].sort(([a], [b]) => a.localeCompare(b));

  for (const [key, sample] of timeRows) {
    const period = KalinTime.shiftPeriod(sample);
    html += `
      <div class="wg-row">

        <div class="wg-slot">
          <b>
            <svg viewBox="0 0 24 24">
              ${period === 'Morning' || period === 'Afternoon' ? SUN_ICON : MOON_ICON}
            </svg>
            ${period}
          </b>

          <small>${KalinTime.shiftRange(sample)}</small>
        </div>
    `;

    for (const date of dates) {
      const cards = state.shifts
        .filter((shift) =>
          shift.shift_date === ymd(date) &&
          timeKey(shift) === key &&
          visible(shift, now)
        )
        .sort((a, b) =>
          a.circle.localeCompare(b.circle)
        );

      shown += cards.length;
      shiftsByCell.push(cards);

      html += `<div class="wg-cell${ymd(date) === todayKey ? ' today' : ''}"></div>`;
    }

    html += '</div>';
  }

  const grid = $('week-grid');
  grid.innerHTML = html;
  grid.querySelectorAll('.wg-cell').forEach((cell, index) => {
    cell.append(...shiftsByCell[index].map(shift => shiftCard(shift, now)));
  });

  /* Empty calendar message */
  const note = $('cal-note');

  note.hidden = shown > 0;

  note.textContent = state.shifts.length
    ? 'No shifts match this filter this week.'
    : 'No shifts are scheduled this week.';
}

/* =========================================================
   SCHEDULE VIEW DROPDOWN
   Opens downward from the "Viewing" button and lets the person
   pick which schedule the calendar shows:
   all circles, one circle, only their shifts, or only open shifts.
========================================================= */

const VIEW_ICON_CHECK =
  '<svg class="opt-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function circleNames() {
  return [...new Set([
    ...state.circles,
    ...state.shifts.map((shift) => shift.circle)
  ])];
}

function viewLabel() {
  const filter = state.filter;

  if (filter === 'mine') return 'My shifts only';
  if (filter === 'open') return 'Open shifts only';
  if (filter.startsWith('c:')) return filter.slice(2);

  return 'All circles';
}

function viewOption(key, label, count, color) {
  const button = el('button', 'opt');
  button.type = 'button';
  button.setAttribute('role', 'radio');
  button.setAttribute('aria-checked', String(state.filter === key));
  button.dataset.view = key;
  button.style.setProperty('--c', color);
  button.append(el('span', 'opt-dot'), el('span', 'opt-name', label), el('span', 'opt-count', count));
  button.insertAdjacentHTML('beforeend', VIEW_ICON_CHECK);
  return button;
}

function renderView(now = KalinTime.now()) {
  const names = circleNames();

  const countFor = (name) =>
    state.shifts.filter((shift) => shift.circle === name).length;

  /* Button label */
  $('view-label').textContent = viewLabel();

  /* Circle options */
  const drawer = $('drawer-list');
  drawer.innerHTML = `
    <section class="drawer-group">
      <h3>Circles</h3>
      <div class="drawer-list" role="radiogroup" aria-label="Circles"></div>
    </section>

    <section class="drawer-group">
      <h3>Quick views</h3>
      <div class="drawer-list" role="radiogroup" aria-label="Quick views"></div>
    </section>
  `;
  const [circleGroup, quickGroup] = drawer.querySelectorAll('.drawer-list');
  circleGroup.appendChild(viewOption('all', 'All circles', state.shifts.length, '#081224'));
  if (names.length) {
    circleGroup.append(...names.map(name => viewOption('c:' + name, name, countFor(name), calendarColorFor(name).c)));
  } else {
    circleGroup.appendChild(el('p', 'drawer-empty',
      "You haven't joined any circles yet. Circles you join will show up here."));
  }
  quickGroup.append(
    viewOption('mine', 'My shifts only', state.shifts.filter(shift => shift.mine).length, '#0d9488'),
    viewOption('open', 'Open shifts only', state.shifts.filter(shift => isOpen(shift, now)).length, '#f59e0b')
  );
}

function menuIsOpen() {
  return $('view-drawer').classList.contains('open');
}

function openMenu() {
  renderView();

  $('view-drawer').classList.add('open');
  $('view-drawer').setAttribute('aria-hidden', 'false');
  $('view-btn').setAttribute('aria-expanded', 'true');

  const selected = $('drawer-list').querySelector('[aria-checked="true"]');

  if (selected) selected.focus();
}

function closeMenu(returnFocus) {
  $('view-drawer').classList.remove('open');
  $('view-drawer').setAttribute('aria-hidden', 'true');
  $('view-btn').setAttribute('aria-expanded', 'false');

  if (returnFocus) $('view-btn').focus();
}

/* Button toggles the dropdown */
$('view-btn').addEventListener('click', () => {
  if (menuIsOpen()) {
    closeMenu(false);
  } else {
    openMenu();
  }
});

/* Choosing an option applies the filter and closes the dropdown */
$('drawer-list').addEventListener('click', (event) => {
  const option = event.target.closest('[data-view]');

  if (!option) return;

  state.filter = option.dataset.view;

  render();
  closeMenu(true);
});

/* Click anywhere outside the dropdown closes it */
document.addEventListener('click', (event) => {
  if (!menuIsOpen()) return;

  if (event.target.closest('#view-menu')) return;

  closeMenu(false);
});

/* Keyboard: Esc closes, arrow keys move between options, Tab leaves */
document.addEventListener('keydown', (event) => {
  if (!menuIsOpen()) return;

  if (event.key === 'Escape') {
    closeMenu(true);
    return;
  }

  if (event.key === 'Tab') {
    closeMenu(false);
    return;
  }

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const options = [...$('drawer-list').querySelectorAll('.opt')];

    if (!options.length) return;

    event.preventDefault();

    const index = options.indexOf(document.activeElement);

    const next = event.key === 'ArrowDown'
      ? options[(index + 1) % options.length]
      : options[(index - 1 + options.length) % options.length];

    next.focus();
  }
});

/* =========================================================
   LOAD CALENDAR
========================================================= */

async function load() {
  const note = $('cal-note');

  note.hidden = false;
  note.textContent = 'Loading shifts…';

  try {
    state.circleList = await loadCalendarCircles();
    state.circles = state.circleList.map((circle) => circle.name);
    state.colors.clear();

    $('create-shift').hidden = !state.circleList.some((circle) => circle.owned);
    $('clear-shifts').hidden = $('create-shift').hidden;

    state.shifts = await loadShifts(
      weekDates(state.weekStart)
    );

    state.shifts.forEach((shift) => {
      calendarColorFor(shift.circle);
    });

    render();

  } catch (error) {
    console.error(
      'Kalin calendar load failed:',
      error
    );

    $('week-grid').innerHTML = '';

    note.hidden = false;

    note.textContent =
      error.friendly ||
      'We could not load the calendar. Please refresh and try again.';
  }
}

/* =========================================================
   WEEK NAVIGATION
========================================================= */

/* Previous week */
$('prev-week').addEventListener('click', () => {
  state.weekStart = addDays(
    state.weekStart,
    -7
  );

  load();
});

/* Next week */
$('next-week').addEventListener('click', () => {
  state.weekStart = addDays(
    state.weekStart,
    7
  );

  load();
});

/* Calendar icon: return to current week */
const thisWeekButton = $('this-week');

if (thisWeekButton) {
  thisWeekButton.addEventListener('click', () => {
    state.weekStart = startOfWeek(parseYmd(KalinTime.manilaToday()));

    load();
  });
}

/* =========================================================
   SHIFT EVENTS
========================================================= */

$('week-grid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');

  if (!button || button.disabled) return;

  const action = button.dataset.action;

  if (action === 'delete') {
    deleteShift(button.dataset.id);
    return;
  }

  if (action === 'edit') {
    openEditShift(button.dataset.id);
    return;
  }

  setShift(button.dataset.id, action === 'volunteer');
});

KalinTime.onMinute(() => {
  const now = KalinTime.now();
  const shifts = new Map(state.shifts.map(shift => [shift.id, shift]));
  for (const button of $('week-grid').querySelectorAll('.shift-btn')) {
    const shift = shifts.get(button.dataset.id);
    if (!shift) continue;
    if (button.dataset.action === 'volunteer' && !isOpen(shift, now)) {
      render();
      return;
    }
    updateShiftButton(button, shift, now);
  }
});

/* =========================================================
   CREATE SHIFT (circle owners only)
========================================================= */

const shiftDialog = $('shift-dialog');
const shiftForm = $('shift-form');
const MAX_SHIFT_ROWS = 200;
const MAX_SHIFT_TIMES = 4;
const shiftTimesBox = $('shift-times');
const shiftAddTime = $('shift-add-time');

const clockMinutes = (value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));

/* A shift whose end is not later than its start runs past midnight into the next day */
function shiftMinutes(start, end) {
  return start && end ? (clockMinutes(end) - clockMinutes(start) + 1440) % 1440 : 0;
}

function shiftTimesOverlap(times, repeats) {
  const spans = times.map((time) => {
    const start = clockMinutes(time.starts_at);
    return [start, start + shiftMinutes(time.starts_at, time.ends_at)];
  });
  /* A repeating night shift runs into the next day's shifts, so check a day either side too */
  const offsets = repeats ? [-1440, 0, 1440] : [0];
  return spans.some(([startA, endA], a) => spans.some(([startB, endB], b) =>
    a < b && offsets.some((offset) => startA < endB + offset && startB + offset < endA)));
}

function hoursText(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return (hours ? hours + (hours === 1 ? ' hour' : ' hours') : '') +
    (hours && rest ? ' ' : '') + (rest ? rest + ' minutes' : '');
}

function syncShiftCoverage() {
  const note = $('shift-coverage');
  const total = Array.from(shiftTimesBox.children).reduce((sum, row) => {
    const [from, to] = row.querySelectorAll('input');
    return sum + shiftMinutes(from.value, to.value);
  }, 0);
  if (!total) note.textContent = '';
  else if (total >= 1440) note.textContent = 'These shifts cover the full 24 hours.';
  else note.textContent = hoursText(total) + ' covered each day, ' + hoursText(1440 - total) + ' not covered.';
}

function syncShiftTimeRows() {
  const rows = Array.from(shiftTimesBox.children);
  rows.forEach((row) => { row.querySelector('button').hidden = rows.length === 1; });
  shiftAddTime.hidden = rows.length >= MAX_SHIFT_TIMES;
  syncShiftCoverage();
}

function shiftTimeRow(start, end) {
  const row = el('div', 'shift-time-row');
  const [from, to] = [['Start time', start], ['End time', end]].map(([label, value]) => {
    const input = document.createElement('input');
    input.type = 'time';
    input.className = 'dlg-input';
    input.value = value;
    input.setAttribute('aria-label', label);
    input.addEventListener('input', syncShiftCoverage);
    return input;
  });
  const remove = el('button', 'btn-ghost small', 'Remove');
  remove.type = 'button';
  remove.addEventListener('click', () => { row.remove(); syncShiftTimeRows(); });
  row.append(from, el('span', 'shift-time-to', 'to'), to, remove);
  return row;
}

/* A new row starts where the last one ends and runs until the first row starts again, so the
   shifts together cover the whole day. With nothing left to fill it is four hours long. */
function nextShiftTimes() {
  const rows = Array.from(shiftTimesBox.children);
  const start = rows.at(-1)?.querySelectorAll('input')[1]?.value || '18:00';
  const firstStart = rows[0]?.querySelectorAll('input')[0]?.value;
  if (firstStart && firstStart !== start) return [start, firstStart];
  const [hours, minutes] = start.split(':').map(Number);
  return [start, String((hours + 4) % 24).padStart(2, '0') + ':' + String(minutes).padStart(2, '0')];
}

shiftAddTime.addEventListener('click', () => {
  shiftTimesBox.appendChild(shiftTimeRow(...nextShiftTimes()));
  syncShiftTimeRows();
});

function parseYmd(value) {
  return new Date(value + 'T00:00:00Z');
}

function shiftDatesFor(startValue, repeat, weeks) {
  const start = parseYmd(startValue);

  if (repeat === 'daily') {
    return Array.from({ length: weeks * 7 }, (_, i) => ymd(addDays(start, i)));
  }
  if (repeat === 'weekly') {
    return Array.from({ length: weeks }, (_, i) => ymd(addDays(start, i * 7)));
  }
  return [ymd(start)];
}

function openShiftDialog() {
  const owned = state.circleList.filter((circle) => circle.owned);
  if (!owned.length) return;

  shiftForm.reset();
  $('shift-error').textContent = '';

  const select = $('shift-circle');
  select.replaceChildren();
  owned.forEach((circle) => {
    const option = document.createElement('option');
    option.value = circle.id;
    option.textContent = circle.name;
    select.appendChild(option);
  });

  /* Preselect the circle currently being viewed, if the person owns it */
  if (state.filter.startsWith('c:')) {
    const viewed = owned.find((circle) => 'c:' + circle.name === state.filter);
    if (viewed) select.value = viewed.id;
  }

  const today = KalinTime.manilaToday();
  $('shift-date').min = today;
  $('shift-date').value = today;
  $('shift-weeks-row').hidden = true;
  shiftTimesBox.replaceChildren(shiftTimeRow('06:00', '18:00'));
  syncShiftTimeRows();

  shiftDialog.showModal();
}

$('create-shift').addEventListener('click', openShiftDialog);
$('shift-close').addEventListener('click', () => shiftDialog.close());
$('shift-cancel').addEventListener('click', () => shiftDialog.close());
shiftDialog.addEventListener('click', (event) => {
  if (event.target === shiftDialog) shiftDialog.close();
});

$('shift-repeat').addEventListener('change', () => {
  $('shift-weeks-row').hidden = $('shift-repeat').value === 'none';
});

shiftForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const error = $('shift-error');
  error.textContent = '';

  const circleId = $('shift-circle').value;
  const dateValue = $('shift-date').value;
  const repeat = $('shift-repeat').value;
  const weeks = Math.min(12, Math.max(1, parseInt($('shift-weeks').value, 10) || 1));

  if (!circleId) { error.textContent = 'Choose a circle.'; return; }
  if (!dateValue) { error.textContent = 'Choose a date.'; return; }
  const today = KalinTime.manilaToday();
  $('shift-date').min = today;
  if (dateValue < today) { error.textContent = 'Pick today or a later date.'; return; }

  const times = Array.from(shiftTimesBox.children).map((row) => {
    const [from, to] = row.querySelectorAll('input');
    return { starts_at: from.value, ends_at: to.value };
  });
  if (times.some((time) => !time.starts_at || !time.ends_at)) {
    error.textContent = 'Enter a start and end time for every shift.';
    return;
  }
  if (times.some((time) => time.ends_at === time.starts_at)) {
    error.textContent = 'A shift can’t start and end at the same time.';
    return;
  }
  if (shiftTimesOverlap(times, repeat !== 'none')) {
    error.textContent = 'The shift times can’t overlap each other.';
    return;
  }

  const rows = [];

  shiftDatesFor(dateValue, repeat, weeks).forEach((date) => {
    times.forEach((time) => {
      rows.push({ circle_id: circleId, shift_date: date, ...time });
    });
  });

  if (rows.length > MAX_SHIFT_ROWS) {
    error.textContent = 'That is too many shifts at once (maximum ' + MAX_SHIFT_ROWS + '). Try fewer weeks.';
    return;
  }

  const save = $('shift-save');
  save.disabled = true;
  save.textContent = 'Creating…';

  /* Shifts that already exist are skipped, not duplicated or overwritten */
  const { data, error: insertError } = await client
    .from('shifts')
    .upsert(rows, { onConflict: 'circle_id,shift_date,starts_at', ignoreDuplicates: true })
    .select('id');

  save.disabled = false;
  save.textContent = 'Create shift';

  if (insertError) {
    console.error('Could not create shifts:', insertError);
    error.textContent = calFriendlyError(insertError, 'Could not create the shifts. Please try again.');
    await load();
    return;
  }

  const created = data ? data.length : 0;
  const skipped = rows.length - created;

  shiftDialog.close();
  calSetStatus(
    (created === 1 ? '1 shift created.' : created + ' shifts created.') +
    (skipped > 0 ? ' ' + skipped + ' already existed.' : '')
  );

  /* Jump to the week of the first new shift */
  state.weekStart = startOfWeek(parseYmd(dateValue));
  await load();
});

/* =========================================================
   EDIT ONE SHIFT (circle owners, until the shift starts)
========================================================= */

const shiftEditDialog = $('shift-edit-dialog');
const shiftEditForm = $('shift-edit-form');
let editingShiftId = null;

function openEditShift(id) {
  const shift = state.shifts.find((row) => row.id === id);
  if (!shift || !shift.canManage) return;

  if (KalinTime.hasStarted(shift)) {
    calSetStatus(KalinRx.databaseMessage({ message: 'shift_started' }), true);
    return;
  }

  editingShiftId = id;
  $('shift-edit-error').textContent = '';
  $('shift-edit-intro').textContent = shift.circle;
  $('shift-edit-date').min = KalinTime.manilaToday();
  $('shift-edit-date').value = shift.shift_date;
  $('shift-edit-start').value = shift.starts_at.slice(0, 5);
  $('shift-edit-end').value = shift.ends_at.slice(0, 5);
  $('shift-edit-note').textContent = shift.person
    ? (shift.mine ? 'You have' : shift.person + ' has') + ' this shift and keep' + (shift.mine ? '' : 's') + ' it at the new time.'
    : 'This shift is open.';

  shiftEditDialog.showModal();
}

$('shift-edit-close').addEventListener('click', () => shiftEditDialog.close());
$('shift-edit-cancel').addEventListener('click', () => shiftEditDialog.close());
shiftEditDialog.addEventListener('click', (event) => {
  if (event.target === shiftEditDialog) shiftEditDialog.close();
});

shiftEditForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const error = $('shift-edit-error');
  error.textContent = '';

  const shift = state.shifts.find((row) => row.id === editingShiftId);
  if (!shift || shiftBusy) return;

  const date = $('shift-edit-date').value;
  const start = $('shift-edit-start').value;
  const end = $('shift-edit-end').value;

  if (!date || !start || !end) {
    error.textContent = 'Enter a date, a start time and an end time.';
    return;
  }
  if (date < KalinTime.manilaToday()) {
    error.textContent = 'Pick today or a later date.';
    return;
  }
  if (start === end) {
    error.textContent = 'A shift can’t start and end at the same time.';
    return;
  }

  const save = $('shift-edit-save');
  save.disabled = true;
  shiftBusy = true;
  const { data, error: dbError } = await client
    .from('shifts')
    .update({ shift_date: date, starts_at: start, ends_at: end })
    .eq('id', shift.id)
    .select('id');
  shiftBusy = false;
  save.disabled = false;

  if (dbError) {
    console.error('Could not edit shift:', dbError);
    error.textContent = calFriendlyError(dbError, 'We could not save the shift. Please try again.');
    return;
  }
  if (!data || !data.length) {
    error.textContent = 'This shift can’t be edited. It may have been deleted.';
    return;
  }

  shiftEditDialog.close();
  calSetStatus('Shift updated.');

  /* Jump to the week the shift is in now */
  state.weekStart = startOfWeek(parseYmd(date));
  await load();
});

/* =========================================================
   DELETE MANY SHIFTS (circle owners)
========================================================= */

const clearDialog = $('shift-clear-dialog');
const clearForm = $('shift-clear-form');
let clearCount = 0;
let clearToken = 0;

/* Narrows a shifts query to the circle and range chosen in the dialog */
function clearFilter(query) {
  let result = query.eq('circle_id', $('clear-circle').value);
  const scope = $('clear-scope').value;

  if (scope === 'upcoming') result = result.gte('shift_date', KalinTime.manilaToday());
  if (scope === 'week') {
    const days = weekDates(state.weekStart);
    result = result.gte('shift_date', ymd(days[0])).lte('shift_date', ymd(days[6]));
  }
  return result;
}

const shiftsText = (count) => count + (count === 1 ? ' shift' : ' shifts');

/* Shows how many shifts the current choice would delete, so nothing is deleted blind */
async function refreshClearSummary() {
  const token = ++clearToken;
  const summary = $('clear-summary');
  const confirm = $('clear-confirm');

  clearCount = 0;
  confirm.disabled = true;
  confirm.textContent = 'Delete shifts';
  $('clear-error').textContent = '';

  if (!$('clear-circle').value) {
    summary.textContent = '';
    return;
  }
  summary.textContent = 'Counting shifts…';

  const counting = () => client.from('shifts').select('id', { count: 'exact', head: true });
  const [all, taken] = await Promise.all([
    clearFilter(counting()),
    clearFilter(counting()).not('assigned_to', 'is', null)
  ]);
  if (token !== clearToken) return; /* a newer choice is already being counted */

  if (all.error || taken.error) {
    summary.textContent = '';
    $('clear-error').textContent = calFriendlyError(all.error || taken.error, 'We could not count the shifts. Please try again.');
    return;
  }

  clearCount = all.count || 0;
  if (!clearCount) {
    summary.textContent = 'There are no shifts to delete here.';
    return;
  }

  const takenCount = taken.count || 0;
  summary.textContent = 'This will permanently delete ' + shiftsText(clearCount) +
    (takenCount ? ', ' + takenCount + ' of them already taken by a member' : '') +
    '. This can’t be undone.';
  confirm.disabled = false;
  confirm.textContent = 'Delete ' + shiftsText(clearCount);
}

function openClearDialog() {
  const owned = state.circleList.filter((circle) => circle.owned);
  if (!owned.length) return;

  const select = $('clear-circle');
  select.replaceChildren();
  owned.forEach((circle) => {
    const option = document.createElement('option');
    option.value = circle.id;
    option.textContent = circle.name;
    select.appendChild(option);
  });

  if (state.filter.startsWith('c:')) {
    const viewed = owned.find((circle) => 'c:' + circle.name === state.filter);
    if (viewed) select.value = viewed.id;
  } else {
    select.value = owned[0].id;
  }
  $('clear-scope').value = 'upcoming';

  clearDialog.showModal();
  refreshClearSummary();
}

$('clear-shifts').addEventListener('click', openClearDialog);
$('shift-clear-close').addEventListener('click', () => clearDialog.close());
$('shift-clear-cancel').addEventListener('click', () => clearDialog.close());
clearDialog.addEventListener('click', (event) => {
  if (event.target === clearDialog) clearDialog.close();
});
$('clear-circle').addEventListener('change', refreshClearSummary);
$('clear-scope').addEventListener('change', refreshClearSummary);

clearForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (shiftBusy || !clearCount) return;

  const confirm = $('clear-confirm');
  const error = $('clear-error');
  error.textContent = '';
  confirm.disabled = true;
  shiftBusy = true;

  const { error: dbError, count } = await clearFilter(client.from('shifts').delete({ count: 'exact' }));
  shiftBusy = false;

  if (dbError) {
    console.error('Could not delete shifts:', dbError);
    error.textContent = calFriendlyError(dbError, 'We could not delete the shifts. Please try again.');
    confirm.disabled = false;
    return;
  }

  clearDialog.close();
  calSetStatus(count ? shiftsText(count) + ' deleted.' : 'No shifts were deleted.', !count);
  await load();
});

/* =========================================================
   INITIALIZATION
========================================================= */

window.kalinReady.then((user) => {
  if (user) {
    const metadata = user.user_metadata || {};

    const fullName = metadata.full_name?.trim() || metadata.name?.trim() || 'Member';
    state.me = fullName.split(/\s+/)[0];
  }

  load();
});
