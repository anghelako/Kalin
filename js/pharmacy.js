/* Virtual Pharmacy page (pharmacy.html?id=<circle uuid>).
   Runs after dashboard.js (client, currentUser, el(), kalinReady, sidebar) and pharmacy-core.js. */
(function () {
  const Rx = KalinRx;
  const root = document.getElementById('pharm-root');
  const circleId = new URLSearchParams(window.location.search).get('id');

  let circle = null;
  let owner = false;
  let items = [];
  let showInactive = false;
  let statusFilter = 'all'; // 'all' | 'low' | 'out' | 'soon'
  let searchQuery = '';
  let state = 'loading'; // 'loading' | 'ready'

  /* ---------- Page states ---------- */

  function showLoading() {
    const page = el('div', 'rx-page');
    page.setAttribute('role', 'status');
    page.setAttribute('aria-label', 'Loading pharmacy');
    const head = el('div', 'kalin-skel kalin-skel-hero');
    head.style.height = '104px';
    const stats = el('div', 'rx-stats');
    for (let i = 0; i < 4; i++) stats.appendChild(el('div', 'kalin-skel kalin-skel-stat'));
    const grid = el('div', 'rx-grid');
    for (let i = 0; i < 3; i++) grid.appendChild(el('div', 'kalin-skel kalin-skel-card'));
    page.append(head, stats, grid);
    root.replaceChildren(page);
    root.setAttribute('aria-busy', 'true');
  }

  function showMessage(title, text, withBack) {
    root.removeAttribute('aria-busy');
    root.replaceChildren();
    const box = el('div', 'page-state');
    box.append(el('h2', '', title), el('p', '', text));
    if (withBack) {
      const link = el('a', 'btn-solid link-btn', circleId && circle ? 'Back to the circle' : 'Back to Home');
      link.href = circleId && circle ? 'circle.html?id=' + encodeURIComponent(circleId) : 'dashboard.html';
      box.appendChild(link);
    }
    root.appendChild(box);
  }

  /* ---------- Loading ---------- */

  async function loadItems(silent) {
    const { data, error } = await client
      .from('pharmacy_items')
      .select('id, name, strength, form, unit, stock, low_stock_threshold, expires_on, notes, is_active, created_at')
      .eq('circle_id', circleId)
      .order('name', { ascending: true });

    if (error) {
      console.error('Could not load the pharmacy:', error);
      if (silent) return;
      showMessage(
        'Couldn’t load the pharmacy',
        Rx.isMissing(error) ? Rx.SETUP_MESSAGE : 'Check your connection and refresh the page.',
        true
      );
      return false;
    }

    items = data;
    state = 'ready';
    render();
    return true;
  }

  async function load() {
    showLoading();
    const user = await window.kalinReady;
    if (!user || !client) {
      root.removeAttribute('aria-busy');
      root.replaceChildren();
      return;
    }

    if (!circleId) {
      return showMessage('No circle selected', 'Open the pharmacy from a circle’s Medication panel.', true);
    }

    const { data, error } = await client
      .from('circles')
      .select('id, name, created_by')
      .eq('id', circleId)
      .maybeSingle();

    if (error) {
      console.error('Could not load circle:', error);
      return showMessage('Couldn’t load this circle', 'Check your connection and refresh the page.', true);
    }
    if (!data) {
      return showMessage('Circle not found', 'It may have been deleted, or you may not be a member.', true);
    }

    circle = data;
    try {
      window.localStorage.setItem('kalin.lastCircle', circleId);
    } catch (_) {
      // The current page remains usable without persistent storage.
    }
    owner = circle.created_by === currentUser.id;
    document.title = 'Pharmacy · ' + Rx.possessive(circle.name) + ' · Kalin';
    const back = document.getElementById('back-link');
    const fromList = new URLSearchParams(window.location.search).get('from') === 'list';
    back.href = fromList ? 'pharmacies.html' : 'circle.html?id=' + encodeURIComponent(circleId);
    back.querySelector('span').textContent = fromList ? 'All pharmacies' : 'Back to ' + Rx.possessive(circle.name);
    back.hidden = false;

    await loadItems(false);
  }

  /* ---------- Rendering ---------- */

  function needsAttention(item) {
    const stock = Rx.stockState(item);
    const expiry = Rx.expiryState(item);
    return (stock === 'out' ? 0 : stock === 'low' ? 1 : expiry === 'expired' ? 2 : expiry === 'soon' ? 3 : 4);
  }

  function statTile(label, value, kind, filterKey) {
    const tile = el('button', 'rx-stat rx-stat-btn' + (kind && value > 0 ? ' rx-stat-' + kind : ''));
    tile.type = 'button';
    tile.setAttribute('aria-pressed', String(statusFilter === filterKey));
    tile.addEventListener('click', () => {
      statusFilter = (filterKey !== 'all' && statusFilter === filterKey) ? 'all' : filterKey;
      render();
    });
    tile.append(el('strong', '', String(value)), el('span', '', label));
    return tile;
  }

  function headerCard() {
    const section = el('section', 'panel rx-header');

    const top = el('div', 'rx-header-top');
    const text = el('div');
    text.append(
      el('h1', 'hero-title', 'Virtual Pharmacy'),
      el('p', 'hero-desc', Rx.possessive(circle.name))
    );
    top.appendChild(text);

    if (owner) {
      const add = el('button', 'btn-solid', 'Add medicine');
      add.type = 'button';
      add.addEventListener('click', () => openItemDialog(null));
      top.appendChild(add);
    }

    section.append(
      top,
      el('p', 'rx-disclaimer',
        'Kalin records what caregivers do. It doesn’t check doses, interactions or whether a medicine is right for someone.')
    );
    return section;
  }

  function statsRow() {
    const active = items.filter(item => item.is_active);
    const stats = el('div', 'rx-stats');
    stats.append(
      statTile('Active medicines', active.length, '', 'all'),
      statTile('Low stock', active.filter(i => Rx.stockState(i) === 'low').length, 'low', 'low'),
      statTile('Out of stock', active.filter(i => Rx.stockState(i) === 'out').length, 'out', 'out'),
      statTile('Expiring or expired', active.filter(i => Rx.expiryState(i)).length, 'soon', 'soon')
    );
    return stats;
  }

  function matchesFilter(item) {
    if (!item.is_active && !showInactive) return false;
    if (statusFilter === 'low' && Rx.stockState(item) !== 'low') return false;
    if (statusFilter === 'out' && Rx.stockState(item) !== 'out') return false;
    if (statusFilter === 'soon' && !Rx.expiryState(item)) return false;
    if (searchQuery) {
      const haystack = [item.name, item.strength, Rx.formLabel(item.form), item.notes]
        .filter(Boolean).join(' ').toLowerCase();
      if (!haystack.includes(searchQuery)) return false;
    }
    return true;
  }

  function renderGridInto(container) {
    const visible = items
      .filter(matchesFilter)
      .sort((a, b) =>
        Number(!a.is_active) - Number(!b.is_active) ||
        needsAttention(a) - needsAttention(b) ||
        a.name.localeCompare(b.name)
      );

    container.replaceChildren();
    if (!visible.length) {
      const empty = el('div', 'page-state');
      empty.append(
        el('h2', '', 'No matching medicines'),
        el('p', '', 'Try clearing the search or filter to see the rest of the pharmacy.')
      );
      const reset = el('button', 'btn-ghost small', 'Show all');
      reset.type = 'button';
      reset.addEventListener('click', () => {
        statusFilter = 'all';
        searchQuery = '';
        render();
      });
      empty.appendChild(reset);
      container.appendChild(empty);
      return;
    }

    const grid = el('div', 'rx-grid');
    visible.forEach(item => grid.appendChild(itemCard(item)));
    container.appendChild(grid);
  }

  function toolbar(gridHost) {
    const bar = el('div', 'rx-toolbar');
    const inactiveCount = items.filter(item => !item.is_active).length;

    bar.appendChild(el('h2', 'rx-section-title', 'Medicines'));

    const controls = el('div', 'rx-toolbar-controls');

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'rx-search';
    search.placeholder = 'Search medicines…';
    search.setAttribute('aria-label', 'Search medicines');
    search.value = searchQuery;
    search.addEventListener('input', () => {
      searchQuery = search.value.trim().toLowerCase();
      renderGridInto(gridHost);
    });
    controls.appendChild(search);

    if (inactiveCount) {
      const label = el('label', 'rx-toggle');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = showInactive;
      box.addEventListener('change', () => {
        showInactive = box.checked;
        renderGridInto(gridHost);
      });
      label.append(box, el('span', '', 'Show inactive (' + inactiveCount + ')'));
      controls.appendChild(label);
    }

    bar.appendChild(controls);
    return bar;
  }

  const ICON_HISTORY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>';
  const ICON_STOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/></svg>';
  const ICON_EDIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>';
  const ICON_DEACTIVATE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9v6M15 9v6"/></svg>';
  const ICON_REACTIVATE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';

  function actionButton(label, icon, onClick, kind) {
    const button = el('button', 'btn-ghost small rx-icon-btn' + (kind ? ' ' + kind : ''));
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = icon;
    button.addEventListener('click', onClick);
    return button;
  }

  function labeledActionButton(label, icon, onClick, classes) {
    const button = el('button', classes);
    button.type = 'button';
    button.innerHTML = icon;
    button.appendChild(el('span', '', label));
    button.addEventListener('click', onClick);
    return button;
  }

  function itemCard(item) {
    const card = el('article', 'rx-card' + (item.is_active ? '' : ' is-inactive'));

    const head = el('div', 'rx-card-head');
    const title = el('div');
    title.appendChild(el('h3', '', item.name));
    title.appendChild(el('p', 'rx-sub', [item.strength, Rx.formLabel(item.form)].filter(Boolean).join(' · ')));
    head.appendChild(title);
    card.appendChild(head);

    const stock = el('p', 'rx-stock');
    stock.append(
      el('strong', '', Rx.number(item.stock)),
      el('span', '', ' ' + Rx.unitWord(item.stock, item.unit) + ' left')
    );
    card.appendChild(stock);

    const chips = el('div', 'rx-chips');
    Rx.statusChips(item).forEach(c => chips.appendChild(c));
    card.appendChild(chips);

    const facts = el('ul', 'rx-facts');
    if (Number(item.low_stock_threshold) > 0) {
      facts.appendChild(el('li', '', 'Warn at ' + Rx.quantity(item.low_stock_threshold, item.unit)));
    }
    if (item.expires_on) facts.appendChild(el('li', '', 'Expires ' + Rx.formatDay(item.expires_on)));
    if (facts.children.length) card.appendChild(facts);
    if (item.notes) card.appendChild(el('p', 'rx-notes', item.notes));

    const actions = el('div', 'rx-card-actions');
    if (owner) {
      actions.appendChild(labeledActionButton('Adjust stock', ICON_STOCK, () => openStock(item), 'btn-solid small rx-primary-action'));
      const secondary = el('div', 'rx-secondary-actions');
      secondary.append(
        actionButton('History', ICON_HISTORY, () => openHistory(item)),
        actionButton('Edit', ICON_EDIT, () => openItemDialog(item)),
        actionButton(
          item.is_active ? 'Deactivate' : 'Reactivate',
          item.is_active ? ICON_DEACTIVATE : ICON_REACTIVATE,
          () => toggleActive(item),
          item.is_active ? 'rx-icon-danger' : ''
        )
      );
      actions.appendChild(secondary);
    } else {
      actions.appendChild(labeledActionButton('History', ICON_HISTORY, () => openHistory(item), 'btn-ghost small rx-primary-action'));
    }
    card.appendChild(actions);
    return card;
  }

  function render() {
    if (state !== 'ready') return;
    root.removeAttribute('aria-busy');

    const page = el('div', 'rx-page');
    page.append(headerCard());

    if (!items.length) {
      const empty = el('div', 'page-state');
      empty.append(
        el('h2', '', 'The pharmacy is empty'),
        el('p', '', owner
          ? 'Add the medicines this circle uses. Then schedule them from the Medication panel on the circle page.'
          : 'The circle owner hasn’t added any medicines yet.')
      );
      if (owner) {
        const add = el('button', 'btn-solid', 'Add the first medicine');
        add.type = 'button';
        add.addEventListener('click', () => openItemDialog(null));
        empty.appendChild(add);
      }
      page.appendChild(empty);
      root.replaceChildren(page);
      return;
    }

    const gridHost = el('div');
    renderGridInto(gridHost);
    page.append(statsRow(), toolbar(gridHost), gridHost);

    root.replaceChildren(page);
  }

  /* ---------- Deactivate / reactivate ---------- */

  async function toggleActive(item) {
    const next = !item.is_active;
    if (!next) {
      const ok = await KalinConfirm.ask({
        title: 'Deactivate ' + Rx.medicineName(item) + '?',
        message: 'It will be hidden from new schedules and its existing schedules will pause. ' +
          'All history is kept, and you can reactivate it any time.',
        confirmLabel: 'Deactivate',
        tone: 'warning'
      });
      if (!ok) return;
    }

    const { data, error } = await client
      .from('pharmacy_items')
      .update({ is_active: next })
      .eq('id', item.id)
      .select('id');

    if (error || !data || !data.length) {
      console.error('Could not update medicine:', error);
      await KalinConfirm.notice({
        title: 'Couldn’t update the medicine',
        message: error ? Rx.friendly(error) : 'Only the circle owner can do that.'
      });
      return;
    }
    await loadItems(true);
  }

  /* ---------- Add / edit medicine dialog ---------- */

  const itemDialog = document.getElementById('item-dialog');
  const itemForm = document.getElementById('item-form');
  let editing = null;
  let lastAutoUnit = 'tablets';

  function itemError(text) {
    document.getElementById('item-error').textContent = text;
  }

  function stockValue(input, allowZero, blankIsZero = false) {
    if (input.validity.badInput) return NaN;
    if (input.value === '' && blankIsZero) return 0;
    if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(input.value)) return NaN;
    const value = Number(input.value);
    return value >= (allowZero ? 0 : 0.01) && value <= Number(input.max) ? value : NaN;
  }

  function openItemDialog(item) {
    editing = item;
    itemForm.reset();
    itemError('');

    const adding = !item;
    document.getElementById('item-title').textContent = adding ? 'Add a medicine' : 'Edit medicine';
    document.getElementById('item-eyebrow').textContent = adding ? 'New' : 'Edit';
    document.getElementById('item-save').textContent = adding ? 'Add medicine' : 'Save changes';
    document.getElementById('item-stock-field').hidden = !adding;
    document.getElementById('item-stock-note').hidden = adding;

    document.getElementById('item-name').value = adding ? '' : item.name;
    document.getElementById('item-strength').value = adding ? '' : (item.strength || '');
    document.getElementById('item-form-type').value = adding ? 'tablet' : item.form;
    document.getElementById('item-unit').value = adding ? 'tablets' : item.unit;
    lastAutoUnit = document.getElementById('item-unit').value;
    document.getElementById('item-stock').value = '';
    document.getElementById('item-threshold').value = adding ? '' : Rx.number(item.low_stock_threshold);
    document.getElementById('item-expires').value = adding ? '' : (item.expires_on || '');
    document.getElementById('item-notes').value = adding ? '' : (item.notes || '');

    itemDialog.showModal();
    document.getElementById('item-name').focus();
  }

  async function submitItem(e) {
    e.preventDefault();
    itemError('');

    const name = document.getElementById('item-name').value.trim();
    const strength = document.getElementById('item-strength').value.trim();
    const form = document.getElementById('item-form-type').value;
    const unit = document.getElementById('item-unit').value;
    const expires = document.getElementById('item-expires').value;
    const notes = document.getElementById('item-notes').value.trim();

    const threshold = stockValue(document.getElementById('item-threshold'), true, true);
    const stock = stockValue(document.getElementById('item-stock'), true, true);

    if (!name) return itemError('Enter the medicine’s name.');
    if (Number.isNaN(threshold)) return itemError(Rx.databaseMessage({ message: 'invalid_stock_threshold' }));
    if (!editing && Number.isNaN(stock)) return itemError(Rx.databaseMessage({ message: 'invalid_stock_amount' }));

    const save = document.getElementById('item-save');
    const label = save.textContent;
    save.disabled = true;
    save.textContent = 'Saving…';

    let error = null;
    if (editing) {
      const result = await client
        .from('pharmacy_items')
        .update({
          name,
          strength: strength || null,
          form,
          unit,
          low_stock_threshold: threshold,
          expires_on: expires || null,
          notes: notes || null
        })
        .eq('id', editing.id)
        .select('id');
      error = result.error || (result.data?.length ? null : { code: '42501' });
    } else {
      const result = await client.rpc('create_pharmacy_item', {
        p_circle: circleId,
        p_name: name,
        p_strength: strength,
        p_form: form,
        p_unit: unit,
        p_stock: stock,
        p_threshold: threshold,
        p_expires: expires || null,
        p_notes: notes
      });
      error = result.error;
    }

    save.disabled = false;
    save.textContent = label;

    if (error) {
      console.error('Could not save medicine:', error);
      const duplicate = error.code === '23505';
      if (editing && error.code === '42501') return itemError('Only the circle owner can do that.');
      return itemError(duplicate ? 'That medicine is already in the pharmacy.' : Rx.friendly(error));
    }

    itemDialog.close();
    await loadItems(true);
  }

  /* ---------- Adjust stock dialog ---------- */

  const stockDialog = document.getElementById('stock-dialog');
  const stockForm = document.getElementById('stock-form');
  let stockItem = null;
  let stockMode = 'add';

  function stockError(text) {
    document.getElementById('stock-error').textContent = text;
  }

  function previewStock() {
    const input = document.getElementById('stock-amount');
    const amount = stockValue(input, stockMode === 'set');
    const preview = document.getElementById('stock-preview');
    const current = Number(stockItem.stock);

    if (!(amount >= 0)) {
      preview.textContent = '';
      return;
    }
    const next = stockMode === 'add' ? current + amount : stockMode === 'remove' ? current - amount : amount;
    preview.textContent = Math.round(next * 100) > Math.round(Number(input.max) * 100)
      ? Rx.databaseMessage({ message: 'stock_limit_exceeded' })
      : next < 0
      ? 'That’s more than the current stock.'
      : 'New stock: ' + Rx.quantity(next, stockItem.unit);
  }

  function setStockMode(mode) {
    stockMode = mode;
    document.getElementById('stock-amount').min = mode === 'set' ? '0' : '0.01';
    ['add', 'remove', 'set'].forEach(m => {
      const tab = document.getElementById('stock-tab-' + m);
      tab.setAttribute('aria-selected', String(m === mode));
      tab.tabIndex = m === mode ? 0 : -1;
    });

    document.getElementById('stock-amount-label').textContent =
      mode === 'add' ? 'How much to add' : mode === 'remove' ? 'How much to remove' : 'Correct count';
    document.getElementById('stock-reason-field').hidden = mode !== 'remove';
    document.getElementById('stock-note-label').firstChild.textContent =
      mode === 'set' ? 'Why are you correcting it? ' : 'Note ';
    document.getElementById('stock-note-opt').hidden = mode === 'set';
    document.getElementById('stock-save').textContent =
      mode === 'add' ? 'Add stock' : mode === 'remove' ? 'Remove stock' : 'Set count';

    stockError('');
    previewStock();
  }

  function openStock(item) {
    stockItem = item;
    stockForm.reset();
    document.getElementById('stock-name').textContent = Rx.medicineName(item);
    document.getElementById('stock-current').textContent = 'Currently ' + Rx.quantity(item.stock, item.unit);
    document.getElementById('stock-unit').textContent = item.unit;
    setStockMode('add');
    stockDialog.showModal();
    document.getElementById('stock-amount').focus();
  }

  async function submitStock(e) {
    e.preventDefault();
    stockError('');

    const input = document.getElementById('stock-amount');
    const amount = stockValue(input, stockMode === 'set');
    const note = document.getElementById('stock-note').value.trim();
    const reason = document.getElementById('stock-reason').value;

    if (Number.isNaN(amount)) {
      return stockError(Rx.databaseMessage({ message: 'invalid_stock_amount' }));
    }
    if (stockMode === 'remove' && amount > Number(stockItem.stock)) {
      return stockError('You can’t remove more than the current stock.');
    }
    if (stockMode === 'add' && Math.round((Number(stockItem.stock) + amount) * 100) > Math.round(Number(input.max) * 100)) {
      return stockError(Rx.databaseMessage({ message: 'stock_limit_exceeded' }));
    }
    if (stockMode === 'set' && !note) return stockError('Add a short note explaining the correction.');

    const save = document.getElementById('stock-save');
    const label = save.textContent;
    save.disabled = true;
    save.textContent = 'Saving…';

    const { error } = await client.rpc('adjust_pharmacy_stock', {
      p_item: stockItem.id,
      p_mode: stockMode,
      p_amount: amount,
      p_reason: stockMode === 'remove' ? reason : null,
      p_note: note || null
    });

    save.disabled = false;
    save.textContent = label;

    if (error) {
      console.error('Could not change stock:', error);
      return stockError(Rx.friendly(error));
    }

    stockDialog.close();
    await loadItems(true);
  }

  /* ---------- History dialog ---------- */

  const historyDialog = document.getElementById('history-dialog');

  function movementText(move) {
    const who = move.created_by_name;
    const note = move.note ? ' (' + move.note + ')' : '';
    switch (move.reason) {
      case 'initial': return who + ' added this medicine to the pharmacy';
      case 'dose': return who + ' gave a dose' + note;
      case 'undo': return who + ' undid a dose';
      case 'restock': return who + ' added stock' + note;
      case 'correction': return who + ' corrected the count' + note;
      case 'expired': return who + ' removed expired stock' + note;
      case 'discarded': return who + ' discarded stock' + note;
      default: return who + ' removed stock' + note;
    }
  }

  async function openHistory(item) {
    document.getElementById('history-name').textContent = Rx.medicineName(item);
    const list = document.getElementById('history-list');
    list.replaceChildren(el('p', 'rx-note', 'Loading…'));
    historyDialog.showModal();

    const { data, error } = await client
      .from('stock_movements')
      .select('id, change, balance_after, reason, note, created_by_name, created_at')
      .eq('item_id', item.id)
      .order('created_at', { ascending: false })
      .limit(60);

    list.replaceChildren();
    if (error) {
      console.error('Could not load history:', error);
      list.appendChild(el('p', 'rx-note is-error', Rx.friendly(error)));
      return;
    }
    if (!data.length) {
      list.appendChild(el('p', 'rx-note', 'No stock changes yet.'));
      return;
    }

    data.forEach(move => {
      const row = el('div', 'rx-move');
      const text = el('div');
      text.appendChild(el('p', 'rx-name', movementText(move)));
      text.appendChild(el('p', 'rx-sub', Rx.formatStamp(move.created_at)));

      const change = Number(move.change);
      const numbers = el('div', 'rx-move-nums');
      numbers.appendChild(el('strong', change > 0 ? 'is-up' : change < 0 ? 'is-down' : '',
        (change > 0 ? '+' : '') + Rx.number(change)));
      numbers.appendChild(el('span', '', Rx.number(move.balance_after) + ' left'));

      row.append(text, numbers);
      list.appendChild(row);
    });
  }

  /* ---------- Wiring ---------- */

  function wireDialog(dialog, closeIds) {
    closeIds.forEach(id => document.getElementById(id).addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', e => {
      if (e.target === dialog) dialog.close();
    });
  }

  wireDialog(itemDialog, ['item-close', 'item-cancel']);
  wireDialog(stockDialog, ['stock-close', 'stock-cancel']);
  wireDialog(historyDialog, ['history-close', 'history-done']);

  itemForm.addEventListener('submit', submitItem);
  stockForm.addEventListener('submit', submitStock);

  // Picking a form suggests its usual unit (unless the unit was changed by hand)
  document.getElementById('item-form-type').addEventListener('change', e => {
    const unitSelect = document.getElementById('item-unit');
    const suggested = (Rx.FORMS.find(f => f.value === e.target.value) || {}).unit;
    if (suggested && unitSelect.value === lastAutoUnit) {
      unitSelect.value = suggested;
      lastAutoUnit = suggested;
    }
  });

  ['add', 'remove', 'set'].forEach(mode => {
    document.getElementById('stock-tab-' + mode).addEventListener('click', () => setStockMode(mode));
  });
  document.getElementById('stock-amount').addEventListener('input', previewStock);

  load();
})();
