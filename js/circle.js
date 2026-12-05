/* Kalin circle page. Runs after dashboard.js, which provides: client, currentUser,
   el(), colorFor(), loadCircles(), window.kalinReady and the sidebar. */
(function () {
  const Time = KalinTime;
  const root = document.getElementById('circle-root');
  const circleId = new URLSearchParams(window.location.search).get('id');

  let thisCircle = null; // { id, name, description, created_by, created_at, circle_members: [...] }

  function isOwner() {
    return !!(currentUser && thisCircle && thisCircle.created_by === currentUser.id);
  }

  function showMessage(title, text, withCirclesLink) {
    root.removeAttribute('aria-busy');
    root.replaceChildren();
    const box = el('div', 'page-state');
    box.append(el('h2', '', title), el('p', '', text));
    if (withCirclesLink) {
      const link = el('a', 'btn-solid link-btn', 'All circles');
      link.href = 'circles.html';
      box.appendChild(link);
    }
    root.appendChild(box);
  }

  function showLoading() {
    const page = el('div', 'circle-layout');
    page.setAttribute('role', 'status');
    page.setAttribute('aria-label', 'Loading circle');
    const title = el('div', 'kalin-skel kalin-skel-line mid');
    title.style.height = '34px';
    const hero = el('div', 'kalin-skel kalin-skel-hero');
    const grid = el('div', 'circle-slots');
    for (const slot of ['slot-meds', 'slot-todo', 'slot-board', 'slot-ai']) {
      grid.appendChild(el('div', 'kalin-skel kalin-skel-card slot ' + slot));
    }
    page.append(title, hero, grid);
    root.replaceChildren(page);
    root.setAttribute('aria-busy', 'true');
  }

  /* ---------- Cards ---------- */

  function card(title, subtitle) {
    const section = el('section', 'panel');
    const head = el('header', 'panel-head');
    const text = el('div');
    text.appendChild(el('h2', '', title));
    if (subtitle) text.appendChild(el('p', 'widget-sub', subtitle));
    head.appendChild(text);
    section.appendChild(head);
    return { section, head };
  }

  function settingsCard() {
    const { section } = card('Circle settings', 'Only the owner can change these');

    const actions = el('div', 'settings-actions');

    const edit = el('button', 'btn-ghost', 'Edit details');
    edit.type = 'button';
    edit.addEventListener('click', openEdit);

    const del = el('button', 'btn-danger', 'Delete circle');
    del.type = 'button';
    del.addEventListener('click', deleteCircle);

    actions.append(edit, del);
    section.appendChild(actions);
    return section;
  }

  /* ---------- Render ---------- */

  /* ---------- Header card: name, description, members, who's on duty ---------- */

  /* ---------- Settings menu ---------- */

  const ICON_GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5h0a1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6"/></svg>';
  const ICON_LEAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3m9-8h7a2 2 0 012 2v12a2 2 0 01-2 2h-7"/></svg>';
  const ICON_EDIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>';
  const ICON_MAXIMIZE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
  const ICON_MINIMIZE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/></svg>';

  function settingsMenu(owner) {
    const wrap = el('div', 'settings');

    const button = el('button', 'settings-btn');
    button.type = 'button';
    button.setAttribute('aria-label', 'Circle settings');
    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = ICON_GEAR;

    const menu = el('div', 'settings-menu');
    menu.setAttribute('role', 'menu');
    menu.hidden = true;

    if (owner) {
      const editBtn = el('button', 'settings-item');
      editBtn.type = 'button';
      editBtn.setAttribute('role', 'menuitem');
      editBtn.innerHTML = ICON_EDIT;
      editBtn.appendChild(el('span', '', 'Edit details'));
      editBtn.addEventListener('click', () => {
        setOpen(false);
        openEdit();
      });
      menu.appendChild(editBtn);

      aiSettingBtn = el('button', 'settings-item');
      aiSettingBtn.type = 'button';
      aiSettingBtn.setAttribute('role', 'menuitem');
      aiSettingBtn.addEventListener('click', changeAiSetting);
      menu.appendChild(aiSettingBtn);
    }

    const action = el('button', 'settings-item danger');
    action.type = 'button';
    action.setAttribute('role', 'menuitem');
    action.innerHTML = owner ? ICON_TRASH : ICON_LEAVE;
    action.appendChild(el('span', '', owner ? 'Delete circle' : 'Leave circle'));
    action.addEventListener('click', () => {
      setOpen(false);
      if (owner) deleteCircle();
      else leaveCircle(button);
    });
    menu.appendChild(action);

    function setOpen(open) {
      menu.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    }

    button.addEventListener('click', e => {
      e.stopPropagation();
      setOpen(menu.hidden);
    });
    document.addEventListener('click', e => {
      if (!wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') setOpen(false);
    });

    wrap.append(button, menu);
    return wrap;
  }

  /* ---------- AI log, handoff brief and care notes ---------- */

  const KIND_LABEL = { handoff_brief: 'Handoff brief', summary: 'Summary' };
  const AI_ERRORS = {
    unauthorized: 'Please sign in again.',
    ai_disabled: "AI drafts aren't available yet.",
    not_a_member: 'You no longer have access to this circle.',
    no_notes: 'Add a care note before requesting a draft.',
    preview_unavailable: 'Couldn’t load the preview. Try again.',
    preview_changed: 'The notes changed. Close this dialog and review a new preview.',
    invalid_request: 'Close this preview and try again.',
    body_too_large: 'The preview is too large to send.',
    cooldown: 'Wait a minute before requesting another draft for this circle.',
    daily_limit: 'You’ve reached today’s limit of 10 AI drafts.',
    provider_busy: 'The AI service is busy. Try again later.',
    provider_unavailable: 'The AI service is unavailable. Try again later.',
    timeout: 'The AI service took too long. Try again later.',
    unsafe_output: 'The draft could not be shown safely. Review the care notes instead.',
    save_failed: 'Couldn’t save the draft. Try again later.',
    origin_denied: 'This site is not allowed to use AI.',
    not_owner: 'Only the circle owner can change this setting.',
    confirmation_expired: 'That confirmation expired. Send your request again.',
    invalid_confirmation: 'That confirmation is invalid. Send your request again.',
    schedule_inactive: 'That medication schedule is no longer active.',
    item_inactive: 'That medicine is no longer active.',
    invalid_dose_slot: 'That dose time is not part of the active schedule.',
    dose_slot_in_future: 'A future dose cannot be recorded as taken.',
    shift_taken: 'That shift is no longer available to change.',
    shift_started: 'That shift has already started.',
    shift_in_past: 'Choose today or a later date for the shift.',
    shift_overlap: 'That shift overlaps another shift in this circle.',
    shift_exists: 'A shift already exists at that time.',
    owner_required: 'Only the circle owner can make this change.',
    invalid_stock_amount: 'Enter a valid stock amount with up to two decimal places.',
    stock_limit_exceeded: 'That stock change is outside the supported range.',
    item_exists: 'That medicine is already in this circle’s Pharmacy.',
    write_failed: 'Couldn’t save that record. Please try again.'
  };
  const aiMessage = code => Object.hasOwn(AI_ERRORS, code) ? AI_ERRORS[code] : 'AI is unavailable. Try again later.';
  const CHAT_ERRORS = {
    ...AI_ERRORS,
    ai_disabled: 'AI chat isn’t available for this circle yet.',
    invalid_request: 'I couldn’t accept that chat message. Please try describing the app task again.',
    service_unavailable: 'Care Chat could not read this circle right now. Try again later.',
    cooldown: 'Please wait a moment before sending another message.',
    daily_limit: 'You’ve reached today’s chat limit. Try again tomorrow.'
  };
  const chatMessage = code => Object.hasOwn(CHAT_ERRORS, code) ? CHAT_ERRORS[code] : 'Care Chat is unavailable. Try again later.';

  let aiEntries = [];
  let aiState = 'loading'; // 'loading' | 'ready' | 'error'
  let aiError = '';
  let aiBusy = false;
  let aiListEl = null;
  let summaryArchiveEl = null;
  let summaryToggleBtn = null;
  let aiStatusEl = null;
  let aiStatusTimer = null;
  let generateBtn = null;
  let aiSettingBtn = null;
  let aiSettingBusy = false;
  let aiUnavailable = false;
  let chatUnavailable = false;
  let chatBusy = false;
  let chatAwaitingConfirmation = false;
  let chatAwaitingUserInput = false;
  let guidedChatIntent = null;
  let guidedChatMessages = [];
  let chatLogEl = null;
  let chatScrollBtn = null;
  let chatAccessEl = null;
  let chatSuggestionsEl = null;
  let chatInput = null;
  let chatSendBtn = null;

  function setSummaryPopoverOpen(open) {
    if (!aiListEl || !summaryToggleBtn) return;
    aiListEl.hidden = !open;
    summaryToggleBtn.setAttribute('aria-expanded', String(open));
  }

  document.addEventListener('click', event => {
    if (summaryArchiveEl && !summaryArchiveEl.contains(event.target)) setSummaryPopoverOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setSummaryPopoverOpen(false);
  });

  const handoffBtn = document.getElementById('handoff');
  const aiUnavailableKey = () => 'kalin.aiUnavailable.' + currentUser.id;

  function canGenerateAi() {
    return thisCircle?.ai_enabled === true && !aiUnavailable;
  }

  function canUseChat() {
    return thisCircle?.ai_enabled === true && !chatUnavailable;
  }

  function formatDateTime(value) {
    const d = new Date(value);
    return isNaN(d)
      ? ''
      : d.toLocaleString(undefined, {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: Time.zone
      });
  }

  function setAiBusy(busy) {
    aiBusy = busy;
    const hidden = !canGenerateAi();
    if (generateBtn) {
      generateBtn.hidden = hidden;
      generateBtn.disabled = busy || aiSettingBusy;
      generateBtn.textContent = busy ? 'Generating…' : 'Generate summary';
    }
    if (handoffBtn) {
      handoffBtn.hidden = hidden;
      handoffBtn.disabled = busy || aiSettingBusy;
    }
    if (chatInput) chatInput.disabled = !canUseChat() || chatBusy || aiSettingBusy;
    if (chatSendBtn) chatSendBtn.disabled = !canUseChat() || chatBusy || aiSettingBusy;
    if (chatSuggestionsEl) {
      chatSuggestionsEl.querySelectorAll('button').forEach(button => {
        button.disabled = !canUseChat() || chatBusy || aiSettingBusy;
      });
    }
    if (chatAccessEl) {
      const accessMessage = !thisCircle?.ai_enabled
        ? 'AI is off for this circle. The owner can enable it in Circle settings.'
        : chatUnavailable ? chatMessage('ai_disabled') : '';
      chatAccessEl.textContent = accessMessage;
      chatAccessEl.hidden = !accessMessage;
    }
    if (aiSettingBtn) {
      aiSettingBtn.disabled = busy || aiSettingBusy;
      aiSettingBtn.textContent = thisCircle.ai_enabled ? 'Disable AI features' : 'Enable AI features';
    }
  }

  function flashStatus(text, isError) {
    if (!aiStatusEl) return;
    clearTimeout(aiStatusTimer);
    aiStatusEl.textContent = text;
    aiStatusEl.classList.toggle('is-error', !!isError);
    if (text && !isError) {
      window.KalinToast?.show(text);
      aiStatusTimer = setTimeout(() => { aiStatusEl.textContent = ''; }, 3500);
    }
  }

  // Turns an Edge Function failure into a message that is safe to show
  async function functionErrorMessage(error) {
    try {
      if (error.context && typeof error.context.json === 'function') {
        const body = await error.context.json();
          if (body?.code === 'ai_disabled') {
            aiUnavailable = true;
            try {
              window.sessionStorage.setItem(aiUnavailableKey(), 'true');
            } catch {
              // The in-memory flag still applies when storage is unavailable.
            }
            setAiBusy(aiBusy);
            flashStatus(aiMessage(body.code), true);
          }
          if (body && Object.hasOwn(AI_ERRORS, body.code)) return aiMessage(body.code);
      }
    } catch (_) {
      // A gateway or network error may have no JSON body.
    }
    return aiMessage(error.context?.status === 401 ? 'unauthorized' : undefined);
  }

  async function requestAi(circle, kind, notes) {
    const { data, error } = await client.functions.invoke('handoff-brief', {
      body: { circle_id: circle, kind, notes }
    });
    if (error) return { error: await functionErrorMessage(error) };
    if (data?.verified_generation !== true || typeof data.body !== 'string' || !data.body) {
      return { error: aiMessage() };
    }

    aiEntries = [{ ...data, kind }, ...aiEntries.filter(entry => entry.id !== data.id)].slice(0, 20);
    aiState = 'ready';
    renderAiList();
    return { entry: data };
  }

  async function changeAiSetting() {
    if (!isOwner() || aiBusy || aiSettingBusy) return;
    const enabled = !thisCircle.ai_enabled;
    if (enabled && !(await KalinConfirm.ask({
      title: 'Turn on AI features?',
      message: 'Circle members can send chat messages to Gemini for intent classification and answers to app and circle-data questions. Dose history stays in this app; existing handoff and summary drafts send reviewed, minimized care notes to Gemini. ' +
        'Care Chat reads only circle records needed to complete the request and asks before saving anything. ' +
        'It does not provide medical advice. Only turn this on after getting consent for sharing.',
      confirmLabel: 'Turn on AI features',
      tone: 'warning'
    }))) return;

    aiSettingBusy = true;
    setAiBusy(false);
    try {
      const { data, error } = await client.rpc('set_circle_ai_enabled', {
        p_circle_id: thisCircle.id, p_enabled: enabled
      });
      if (error || data !== 'ok') {
        flashStatus(aiMessage(error ? undefined : data), true);
      } else {
        thisCircle.ai_enabled = enabled;
        if (enabled) chatUnavailable = false;
        if (aiUnavailable) flashStatus(aiMessage('ai_disabled'), true);
        else flashStatus(enabled ? 'AI features are enabled for this circle.' : 'AI features are disabled for this circle.');
      }
    } catch {
      flashStatus(aiMessage(), true);
    } finally {
      aiSettingBusy = false;
      setAiBusy(false);
    }
  }

  function formatAiBody(text) {
    const wrap = el('div', 'ai-body-block');
    let list = null;
    const flushList = () => {
      if (list) {
        wrap.appendChild(list);
        list = null;
      }
    };
    const stripStars = s => s.replace(/\*\*([^*]+)\*\*/g, '$1');
    for (const raw of String(text || '').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) {
        flushList();
        continue;
      }
      const bullet = line.match(/^[-*•]\s+(.*)$/);
      if (bullet) {
        if (!list) list = el('ul', 'ai-body-list');
        list.appendChild(el('li', '', stripStars(bullet[1])));
        continue;
      }
      flushList();
      const heading = line.match(/^(?:#{1,3}\s+(.+)|\*\*([^*]+)\*\*:?)$/);
      if (heading) {
        wrap.appendChild(el('h3', 'ai-body-heading', (heading[1] || heading[2]).trim()));
      } else {
        wrap.appendChild(el('p', '', stripStars(line)));
      }
    }
    flushList();
    return wrap;
  }

  function renderAiList() {
    if (!aiListEl) return;
    aiListEl.replaceChildren();

    if (aiState === 'loading') {
      aiListEl.appendChild(el('p', 'empty', 'Loading…'));
      return;
    }
    if (aiState === 'error') {
      aiListEl.appendChild(el('p', 'empty', aiError));
      return;
    }
    if (!aiEntries.length) {
      aiListEl.appendChild(el('p', 'empty', 'No summaries yet'));
      return;
    }

    const list = el('ul', 'ai-entries');
    aiEntries.forEach(entry => {
      const item = el('li', 'ai-entry');
      const meta = el('div', 'ai-meta');
      meta.append(
        el('span', 'ai-kind', KIND_LABEL[entry.kind] || 'Summary'),
        el('span', '', formatDateTime(entry.created_at))
      );
      item.appendChild(meta);
      if (entry.verified_generation) {
        item.append(el('p', 'hint', 'AI-generated draft. Not medical advice.'), formatAiBody(entry.body));
      } else {
        const history = document.createElement('details');
        history.append(el('summary', '', 'Unverified historical draft. Not medical advice.'), formatAiBody(entry.body));
        item.appendChild(history);
      }
      list.appendChild(item);
    });
    aiListEl.appendChild(list);
  }

  async function loadAiLog() {
    aiState = 'loading';
    renderAiList();

    const { data, error } = await client
      .from('ai_log')
      .select('id, kind, body, created_at, verified_generation')
      .eq('circle_id', thisCircle.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      aiError = 'Couldn’t load the AI log. Try refreshing the page.';
      aiState = 'error';
    } else {
      aiEntries = data;
      aiState = 'ready';
    }
    renderAiList();
  }

  async function chatErrorMessage(error) {
    try {
      if (error.context && typeof error.context.json === 'function') {
        const body = await error.context.json();
        if (body && Object.hasOwn(AI_ERRORS, body.code)) {
          if (body.code === 'ai_disabled') chatUnavailable = true;
          setAiBusy(aiBusy);
          return chatMessage(body.code);
        }
      }
    } catch {
      // Gateways and network failures may not include a JSON response.
    }
    return chatMessage(error.context?.status === 401 ? 'unauthorized' : undefined);
  }

  async function chatErrorCode(error) {
    try {
      if (error.context && typeof error.context.clone === 'function') {
        const body = await error.context.clone().json();
        return typeof body?.code === 'string' ? body.code : null;
      }
    } catch {
      // Some function errors do not include a JSON response.
    }
    return null;
  }

  function addChatMessage(role, text) {
    const message = el('div', 'chat-message chat-' + role, text);
    chatLogEl.appendChild(message);
    refreshChatScrollButton();
    return message;
  }

  function refreshChatScrollButton() {
    if (!chatLogEl || !chatScrollBtn) return;
    chatScrollBtn.hidden = chatLogEl.scrollHeight <= chatLogEl.clientHeight ||
      chatLogEl.scrollTop + chatLogEl.clientHeight >= chatLogEl.scrollHeight - 8;
  }

  function showChatSuggestions() {
    if (!chatSuggestionsEl || !chatLogEl || !canUseChat() ||
        chatAwaitingConfirmation || chatAwaitingUserInput) return;
    chatSuggestionsEl.hidden = false;
    chatLogEl.appendChild(chatSuggestionsEl);
    refreshChatScrollButton();
  }

  function showChatConfirmation(data) {
    if (typeof data.confirmation_token !== 'string' || !data.confirmation_token ||
        typeof data.message !== 'string' || !data.action || typeof data.action !== 'object') {
      addChatMessage('assistant', chatMessage());
      return;
    }

    chatAwaitingConfirmation = true;
    chatAwaitingUserInput = false;
    chatSuggestionsEl.hidden = true;
    const box = el('div', 'chat-confirm');
    box.appendChild(el('p', 'chat-confirm-message', data.message));
    if (data.action.kind === 'care_note' && typeof data.action.body === 'string') {
      box.append(el('strong', '', 'Care note preview'), el('p', 'chat-confirm-preview', data.action.body));
    } else if (data.action.kind === 'dose' &&
        ['name', 'amount', 'timing'].every(key => typeof data.action[key] === 'string')) {
      box.append(
        el('strong', '', 'Medication record preview'),
        el('p', 'chat-confirm-preview', data.action.name + ' · ' + data.action.amount + ' · ' + data.action.timing)
      );
    } else if (data.action.kind === 'shift' &&
        ['claim', 'release'].includes(data.action.operation) && typeof data.action.timing === 'string') {
      box.append(
        el('strong', '', 'Shift change preview'),
        el('p', 'chat-confirm-preview',
          (data.action.operation === 'claim' ? 'Volunteer for' : 'Release') + ' · ' + data.action.timing)
      );
    } else if (data.action.kind === 'shift_config' &&
        ['create', 'edit'].includes(data.action.operation) && typeof data.action.timing === 'string') {
      box.append(
        el('strong', '', 'Calendar shift preview'),
        el('p', 'chat-confirm-preview',
          (data.action.operation === 'create' ? 'Create shift' : 'Edit shift') + ' · ' + data.action.timing)
      );
    } else if (data.action.kind === 'task' &&
        ['create', 'edit', 'complete', 'reopen'].includes(data.action.operation) &&
        typeof data.action.title === 'string') {
      let preview = data.action.title;
      if (data.action.operation === 'edit' && typeof data.action.replacement === 'string') {
        preview += ' → ' + data.action.replacement;
      } else if (typeof data.action.timing === 'string') {
        preview += ' · ' + data.action.timing;
      }
      box.append(
        el('strong', '', 'Task change preview'),
        el('p', 'chat-confirm-preview',
          (data.action.operation === 'create' ? 'Add' : data.action.operation === 'edit' ? 'Edit' :
            data.action.operation === 'complete' ? 'Mark done' : 'Reopen') + ' · ' + preview)
      );
    } else if (data.action.kind === 'stock' &&
        ['add', 'remove', 'set'].includes(data.action.mode) &&
        ['name', 'amount', 'next'].every(key => typeof data.action[key] === 'string')) {
      box.append(
        el('strong', '', 'Pharmacy stock preview'),
        el('p', 'chat-confirm-preview',
          data.action.name + ' · ' + data.action.mode + ' ' + data.action.amount + ' · new stock ' + data.action.next)
      );
    } else if (data.action.kind === 'pharmacy_item' &&
        ['add', 'edit'].includes(data.action.operation) &&
        ['name', 'details'].every(key => typeof data.action[key] === 'string')) {
      box.append(
        el('strong', '', 'Pharmacy item preview'),
        el('p', 'chat-confirm-preview',
          (data.action.operation === 'add' ? 'Add ' : 'Edit ') + data.action.name + ' · ' + data.action.details)
      );
    } else if (data.action.kind === 'schedule_config' &&
        ['create', 'edit'].includes(data.action.operation) &&
        ['name', 'dose', 'summary'].every(key => typeof data.action[key] === 'string')) {
      box.append(
        el('strong', '', 'Medication schedule preview'),
        el('p', 'chat-confirm-preview',
          (data.action.operation === 'create' ? 'Add ' : 'Edit ') + data.action.name +
          ' · ' + data.action.dose + ' · ' + data.action.summary)
      );
    } else if (data.action.kind === 'schedule' && data.action.operation === 'stop' &&
        ['name', 'timing'].every(key => typeof data.action[key] === 'string')) {
      box.append(
        el('strong', '', 'Medication schedule preview'),
        el('p', 'chat-confirm-preview', 'Stop ' + data.action.name + ' · ' + data.action.timing)
      );
    } else {
      addChatMessage('assistant', chatMessage());
      return;
    }

    const actions = el('div', 'chat-confirm-actions');
    const confirm = el('button', 'btn-solid small',
      ['shift', 'shift_config', 'task', 'stock', 'pharmacy_item', 'schedule', 'schedule_config'].includes(data.action.kind)
        ? 'Confirm change' : 'Confirm save');
    confirm.type = 'button';
    const cancel = el('button', 'btn-ghost small', 'Cancel');
    cancel.type = 'button';
    confirm.addEventListener('click', async () => {
      if (!canUseChat() || chatBusy) return;
      confirm.disabled = true;
      cancel.disabled = true;
      addChatMessage('user', 'Confirm save');
      chatBusy = true;
      setAiBusy(aiBusy);
      try {
        const { data: result, error } = await client.functions.invoke('care-chat', {
          body: { circle_id: thisCircle.id, confirmation: data.confirmation_token }
        });
        if (error) {
          addChatMessage('assistant', await chatErrorMessage(error));
          return;
        }
        if (result?.type !== 'reply' || typeof result.message !== 'string') {
          addChatMessage('assistant', chatMessage());
          return;
        }
        chatAwaitingConfirmation = false;
        box.replaceChildren(el('p', 'chat-confirmed', result.message));
        addChatMessage('assistant', result.message);
        if (['dose', 'stock', 'pharmacy_item', 'schedule', 'schedule_config'].includes(data.action.kind)) {
          document.dispatchEvent(new CustomEvent('kalin:medication-changed', {
            detail: { circleId: thisCircle.id }
          }));
        } else if (['shift', 'shift_config'].includes(data.action.kind)) {
          document.dispatchEvent(new CustomEvent('kalin:shifts-changed', {
            detail: { circleId: thisCircle.id }
          }));
        } else if (data.action.kind === 'task') {
          document.dispatchEvent(new CustomEvent('kalin:tasks-changed', {
            detail: { circleId: thisCircle.id }
          }));
        }
      } catch {
        addChatMessage('assistant', chatMessage());
      } finally {
        chatBusy = false;
        setAiBusy(aiBusy);
        if (chatAwaitingConfirmation) {
          confirm.disabled = false;
          cancel.disabled = false;
        } else {
          showChatSuggestions();
        }
      }
    });
    cancel.addEventListener('click', () => {
      chatAwaitingConfirmation = false;
      box.replaceChildren(el('p', 'chat-cancelled', 'Cancelled. Nothing was saved.'));
      showChatSuggestions();
    });
    actions.append(confirm, cancel);
    box.appendChild(actions);
    chatLogEl.appendChild(box);
    refreshChatScrollButton();
  }

  async function submitChat(message) {
    if (!canUseChat() || chatBusy || !thisCircle || !message) return;
    const flowIntent = guidedChatIntent;
    const requestMessage = flowIntent
      ? [...guidedChatMessages, message].join('\n')
      : message;
    if (flowIntent) guidedChatMessages.push(message);
    addChatMessage('user', message);
    if (chatSuggestionsEl) chatSuggestionsEl.hidden = true;
    chatInput.value = '';
    const pending = addChatMessage('assistant', 'Checking this circle…');
    chatBusy = true;
    setAiBusy(aiBusy);
    try {
      const body = { circle_id: thisCircle.id, message: requestMessage };
      if (flowIntent) body.guided_intent = flowIntent;
      let { data, error } = await client.functions.invoke('care-chat', { body });
      if (error && flowIntent && error.context?.status === 400 &&
          await chatErrorCode(error) === 'invalid_request') {
        const prefix = flowIntent === 'log_note'
          ? 'Add a care note: '
          : 'Record the dose already given: ';
        const legacyMessage = prefix + requestMessage;
        if (Array.from(legacyMessage).length <= 1000) {
          ({ data, error } = await client.functions.invoke('care-chat', {
            body: { circle_id: thisCircle.id, message: legacyMessage }
          }));
        }
      }
      if (error) {
        pending.textContent = await chatErrorMessage(error);
        if (flowIntent) chatAwaitingUserInput = true;
        return;
      }
      if (data?.type === 'confirmation') {
        guidedChatIntent = null;
        guidedChatMessages = [];
        chatAwaitingUserInput = false;
        pending.remove();
        showChatConfirmation(data);
      } else if (data?.type === 'reply' && typeof data.message === 'string') {
        pending.textContent = data.message;
        chatAwaitingUserInput = !!(flowIntent && data.awaiting_input === true);
        if (flowIntent && !chatAwaitingUserInput) {
          guidedChatIntent = null;
          guidedChatMessages = [];
        }
      } else {
        pending.textContent = chatMessage();
        if (flowIntent) chatAwaitingUserInput = true;
      }
    } catch {
      pending.textContent = chatMessage();
      if (flowIntent) chatAwaitingUserInput = true;
    } finally {
      chatBusy = false;
      setAiBusy(aiBusy);
      showChatSuggestions();
      if (canUseChat()) chatInput.focus();
    }
  }

  function startGuidedChat(suggestion) {
    if (!canUseChat() || chatBusy) return;
    guidedChatIntent = suggestion.intent || null;
    guidedChatMessages = [];
    chatAwaitingUserInput = !!guidedChatIntent;
    chatSuggestionsEl.hidden = true;
    addChatMessage('user', suggestion.label);
    addChatMessage('assistant', suggestion.guidance);
    chatInput.placeholder = suggestion.placeholder;
    chatInput.focus();
  }

  function careAssistantCard() {
    const { section, head } = card('Care assistant');
    section.classList.add('slot', 'slot-ai');

    generateBtn = el('button', 'btn-solid small', 'Generate summary');
    generateBtn.type = 'button';
    generateBtn.addEventListener('click', () => openBrief('summary'));
    const actions = el('div', 'panel-actions');
    actions.appendChild(generateBtn);
    head.appendChild(actions);

    chatLogEl = el('div', 'chat-log');
    chatLogEl.setAttribute('role', 'log');
    chatLogEl.setAttribute('aria-live', 'polite');
    chatLogEl.setAttribute('aria-label', 'Care assistant conversation');
    chatLogEl.addEventListener('scroll', refreshChatScrollButton);

    const chatLogWrap = el('div', 'chat-log-wrap');
    chatScrollBtn = el('button', 'btn-ghost small chat-scroll-down', '↓');
    chatScrollBtn.type = 'button';
    chatScrollBtn.hidden = true;
    chatScrollBtn.setAttribute('aria-label', 'Scroll to the latest chat message');
    chatScrollBtn.title = 'Scroll to latest message';
    chatScrollBtn.addEventListener('click', () => {
      chatLogEl.scrollTop = Math.max(0, chatLogEl.scrollHeight - chatLogEl.clientHeight);
      refreshChatScrollButton();
    });
    chatLogWrap.append(chatLogEl, chatScrollBtn);

    chatAccessEl = el('p', 'chat-access');
    chatAccessEl.setAttribute('role', 'status');
    chatSuggestionsEl = el('div', 'chat-suggestions');
    chatSuggestionsEl.setAttribute('role', 'group');
    chatSuggestionsEl.setAttribute('aria-label', 'Care assistant suggestions');
    [
      {
        label: 'Add a care note',
        intent: 'log_note',
        guidance: 'Describe what you would like recorded in your own words. I’ll prepare a note for you to review before saving.',
        placeholder: 'Describe an observation to save…'
      },
      {
        label: 'Record a dose already given',
        intent: 'log_dose',
        guidance: 'Tell me which scheduled dose was already given and when. I’ll show you the record before saving it.',
        placeholder: 'Describe the dose that was already given…'
      },
      { label: 'Check open shifts', prompt: 'What shifts are available this week?' },
      { label: 'Check tasks', prompt: 'What tasks are due?' },
      { label: 'Check the Pharmacy', prompt: 'What is in the Pharmacy?' },
      { label: 'Check the last recorded dose', prompt: 'When was the last dose?' }
    ].forEach(suggestion => {
      const button = el('button', 'chat-suggestion', suggestion.label);
      button.type = 'button';
      button.addEventListener('click', async () => {
        if (suggestion.prompt) {
          guidedChatIntent = null;
          guidedChatMessages = [];
          chatAwaitingUserInput = false;
          await submitChat(suggestion.prompt);
        } else startGuidedChat(suggestion);
      });
      chatSuggestionsEl.appendChild(button);
    });
    chatLogEl.appendChild(chatSuggestionsEl);

    chatInput = document.createElement('textarea');
    chatInput.className = 'chat-input';
    chatInput.rows = 2;
    chatInput.maxLength = 1000;
    chatInput.placeholder = 'Ask a question or describe what you need in your own words…';
    chatInput.setAttribute('aria-label', 'Message the Care assistant');
    const chatForm = document.createElement('form');
    chatForm.className = 'chat-form';
    chatSendBtn = el('button', 'btn-solid', 'Send');
    chatSendBtn.type = 'submit';
    chatForm.append(chatInput, chatSendBtn);
    chatForm.addEventListener('submit', event => {
      event.preventDefault();
      void submitChat(chatInput.value.trim());
    });
    chatInput.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        void submitChat(chatInput.value.trim());
      }
    });

    aiStatusEl = el('p', 'ai-status');
    aiStatusEl.setAttribute('role', 'status');
    summaryArchiveEl = el('div', 'chat-archive');
    summaryToggleBtn = el('button', 'chat-archive-toggle', 'Saved summaries');
    summaryToggleBtn.type = 'button';
    summaryToggleBtn.setAttribute('aria-expanded', 'false');
    summaryToggleBtn.setAttribute('aria-controls', 'saved-summaries-list');
    summaryToggleBtn.addEventListener('click', () => setSummaryPopoverOpen(aiListEl.hidden));
    aiListEl = el('div', 'ai-list');
    aiListEl.id = 'saved-summaries-list';
    aiListEl.setAttribute('role', 'region');
    aiListEl.setAttribute('aria-label', 'Saved summaries');
    aiListEl.hidden = true;
    summaryArchiveEl.append(summaryToggleBtn, aiListEl);
    section.append(chatAccessEl, chatLogWrap, chatForm, aiStatusEl, summaryArchiveEl);
    setTimeout(refreshChatScrollButton, 0);
    setAiBusy(aiBusy);
    if (aiUnavailable) flashStatus(aiMessage('ai_disabled'), true);
    renderAiList();
    return section;
  }

  /* ----- Handoff brief dialog ----- */

  const briefDialog = document.getElementById('brief-dialog');
  const briefStatus = document.getElementById('brief-status');
  const briefText = document.getElementById('brief-text');
  const briefCopy = document.getElementById('brief-copy');
  const briefDone = document.getElementById('brief-done');
  const briefTitle = document.getElementById('brief-dialog-title');
  const briefPreview = el('div', 'handoff-preview');
  const briefSend = el('button', 'btn-solid', 'Send to AI');
  briefSend.type = 'button';
  briefSend.hidden = true;
  briefText.before(briefPreview);
  briefDone.before(briefSend);
  let activePreview = null;

  function previewError(code) {
    briefStatus.textContent = aiMessage(code);
    briefStatus.classList.add('is-error');
  }

  async function openBrief(kind) {
    if (!canGenerateAi() || aiBusy || aiSettingBusy || briefDialog.open) return;
    const session = { kind, circleId: thisCircle.id, notes: null };
    activePreview = session;
    briefTitle.textContent = KIND_LABEL[kind];
    briefText.textContent = '';
    briefPreview.replaceChildren();
    briefStatus.textContent = 'Loading preview…';
    briefStatus.classList.remove('is-error');
    briefCopy.disabled = true;
    briefCopy.hidden = true;
    briefCopy.textContent = 'Copy';
    briefDone.textContent = 'Cancel';
    briefSend.hidden = true;
    briefDialog.showModal();

    try {
      const { firstCharacters, loadHandoffNotes } = await import('../supabase/functions/_shared/handoff-content.mjs');
      const result = await loadHandoffNotes(client, session.circleId);
      if (activePreview !== session || !briefDialog.open) return;
      if (result.code) {
        previewError(result.code);
        return;
      }
      session.notes = result.notes;
      const count = result.notes.length;
      briefStatus.textContent = count + (count === 1 ? ' note will be sent to Gemini.' : ' notes will be sent to Gemini.');
      const list = el('ol', 'handoff-preview-notes');
      for (const note of result.notes) {
        const item = document.createElement('li');
        const date = el('time', '', note.date);
        date.dateTime = note.date;
        const excerpt = firstCharacters(note.text, 80);
        item.append(date, el('p', '', excerpt === note.text ? excerpt : excerpt + '…'));
        if (excerpt !== note.text) {
          const more = document.createElement('details');
          more.append(el('summary', '', 'Show full text to be sent'), el('p', '', note.text));
          item.appendChild(more);
        }
        list.appendChild(item);
      }
      briefPreview.replaceChildren(list);
      briefSend.hidden = false;
      briefDone.focus();
    } catch {
      if (activePreview === session && briefDialog.open) previewError('preview_unavailable');
    }
  }

  briefSend.addEventListener('click', async () => {
    const session = activePreview;
    if (!session?.notes || !canGenerateAi() || aiBusy || aiSettingBusy || !briefDialog.open) return;
    const notes = session.notes;
    session.notes = null;
    briefSend.hidden = true;
    briefDone.textContent = 'Close';
    briefPreview.replaceChildren();
    briefStatus.textContent = 'Writing the draft…';
    setAiBusy(true);
    try {
      const result = await requestAi(session.circleId, session.kind, notes);
      if (activePreview !== session || !briefDialog.open) return;
      if (result.error) {
        briefStatus.textContent = result.error;
        briefStatus.classList.add('is-error');
        return;
      }
      briefStatus.textContent = '';
      briefText.textContent = result.entry.body;
      briefCopy.hidden = false;
      briefCopy.disabled = false;
    } catch {
      if (activePreview === session && briefDialog.open) previewError();
    } finally {
      setAiBusy(false);
    }
  });

  if (handoffBtn) handoffBtn.addEventListener('click', () => openBrief('handoff_brief'));
  document.getElementById('brief-close').addEventListener('click', () => briefDialog.close());
  briefDone.addEventListener('click', () => briefDialog.close());
  briefDialog.addEventListener('close', () => {
    if (briefDialog.open) return;
    activePreview = null;
    briefPreview.replaceChildren();
    briefText.textContent = '';
    briefSend.hidden = true;
  });
  briefDialog.addEventListener('click', e => {
    if (e.target === briefDialog) briefDialog.close();
  });

  briefCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(briefText.textContent);
      briefCopy.textContent = 'Copied';
    } catch (_) {
      briefCopy.textContent = 'Select the text and copy';
    }
    setTimeout(() => { briefCopy.textContent = 'Copy'; }, 2000);
  });

  /* ---------- Shifts: who's on duty + volunteering board ---------- */

  const BOARD_DAYS = 14;
  const BOARD_PREVIEW_LIMIT = 3;

  let dutyDot = null;
  let dutyText = null;
  let dutyProgress = null;
  let dutyHours = null;
  let dutyOpenShifts = null;
  let boardSection = null;
  let boardListEl = null;
  let boardStatusEl = null;
  let boardTimer = null;
  let boardBusy = false;

  function localYmd(date) {
    return Time.manilaToday(date);
  }

  function nameOf(row) {
    const name = row.assigned_name?.trim() || row.profiles?.full_name?.trim();
    if (row.assigned_to && currentUser && row.assigned_to === currentUser.id) {
      const meta = currentUser.user_metadata || {};
      const full = name || meta.full_name?.trim() || meta.name?.trim() || 'Member';
      return full + ' (you)';
    }
    return name || 'Member';
  }

  function setDuty(name, shift, now) {
    if (!dutyText || !dutyDot) return;
    dutyText.textContent = name || 'No one assigned';
    dutyDot.classList.toggle('on', !!name);
    const active = name && shift;
    dutyProgress.hidden = !active;
    dutyHours.hidden = !active;
    dutyOpenShifts.hidden = !!name;
    if (active) {
      dutyProgress.max = Math.round((+Time.shiftEnd(shift) - +Time.shiftStart(shift)) / 60000);
      dutyProgress.value = Math.floor((+now - +Time.shiftStart(shift)) / 60000);
      dutyHours.textContent = Time.shiftRange(shift);
    }
  }

  async function loadDuty() {
    if (!thisCircle) return;
    const now = Time.now();
    const { data, error } = await client
      .from('shifts')
      .select('shift_date, starts_at, ends_at, assigned_to, assigned_name, profiles:assigned_to(full_name)')
      .eq('circle_id', thisCircle.id)
      .gte('shift_date', Time.addDays(localYmd(now), -1)) // a night shift can have started yesterday
      .lte('shift_date', localYmd(now))
      .not('assigned_to', 'is', null);

    if (error) {
      console.error('Could not load who is on duty:', error);
      return; // keep whatever is shown rather than claiming no one is on duty
    }
    const active = data.find(row => Time.isOnDuty(row, now));
    setDuty(active ? nameOf(active) : null, active, now);
  }

  function boardStatus(text, isError) {
    if (!boardStatusEl) return;
    clearTimeout(boardTimer);
    boardStatusEl.textContent = text || '';
    boardStatusEl.classList.toggle('is-error', !!isError);
    if (text && !isError) {
      window.KalinToast?.show(text);
      boardTimer = setTimeout(() => { boardStatusEl.textContent = ''; }, 3500);
    }
  }

  function boardDayLabel(value) {
    return new Date(value + 'T00:00:00Z').toLocaleDateString(undefined, {
      weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC'
    });
  }

  async function volunteerFor(shiftId) {
    if (boardBusy) return;
    const shift = boardRows.find(row => row.id === shiftId);
    if (shift && Time.hasStarted(shift)) {
      boardStatus(KalinRx.databaseMessage({ message: 'shift_started' }), true);
      await loadBoard();
      return;
    }
    boardBusy = true;
    boardStatus('');
    renderBoard(boardRows, true);

    const { error } = await client.rpc('claim_shift', { shift_id: shiftId });
    boardBusy = false;

    if (error) {
      console.error('Could not volunteer:', error);
      boardStatus(
        KalinRx.databaseMessage(error),
        true
      );
    } else {
      boardStatus('You volunteered for this shift.');
    }
    await loadBoard();
    loadDuty();
  }

  let boardRows = [];
  let boardState = 'loading';
  let boardError = '';
  const boardButtons = new Map();

  function updateBoardButtons(disabled = boardBusy) {
    const now = Time.now();
    for (const [row, button] of boardButtons) {
      const started = Time.hasStarted(row, now);
      button.disabled = disabled || started;
      if (started) {
        button.title = 'This shift has already started.';
        button.setAttribute('aria-label', 'Volunteer unavailable. This shift has already started.');
      } else {
        button.removeAttribute('title');
        button.removeAttribute('aria-label');
      }
    }
  }

  function renderBoard(rows, disabled) {
    if (!boardListEl) return;
    boardButtons.clear();
    boardListEl.replaceChildren();

    if (boardState === 'loading') { boardListEl.appendChild(el('p', 'empty', 'Loading…')); return; }
    if (boardState === 'error') { boardListEl.appendChild(el('p', 'empty', boardError)); return; }
    if (!rows.length) {
      boardListEl.appendChild(el('p', 'empty', 'No open shifts in the next two weeks.'));
      return;
    }

    const expanded = !!(boardSection && maximizedSlot === boardSection);
    const visible = expanded ? rows : rows.slice(0, BOARD_PREVIEW_LIMIT);
    const list = el('ul', 'board-list');
    visible.forEach(row => {
      const item = el('li', 'board-item');

      const text = el('div', 'board-text');
      text.append(
        el('strong', '', boardDayLabel(row.shift_date)),
        el('span', 'muted', Time.shiftPeriod(row) + ' shift · ' + Time.shiftRange(row))
      );

      const button = el('button', 'btn-solid small', 'Volunteer');
      button.type = 'button';
      boardButtons.set(row, button);
      button.addEventListener('click', () => volunteerFor(row.id));

      item.append(text, button);
      list.appendChild(item);
    });
    updateBoardButtons(disabled);
    boardListEl.appendChild(list);
    const remaining = rows.length - visible.length;
    if (remaining > 0) {
      const more = el('a', 'board-more', '+' + remaining + ' more in Calendar');
      more.href = 'calendar.html';
      boardListEl.appendChild(more);
    }
  }

  async function loadBoard() {
    if (!thisCircle) return;
    const start = localYmd();
    const end = Time.addDays(start, BOARD_DAYS - 1);

    const { data, error } = await client
      .from('shifts')
      .select('id, shift_date, starts_at, ends_at, assigned_to, assigned_name')
      .eq('circle_id', thisCircle.id)
      .is('assigned_to', null)
      .gte('shift_date', start)
      .lte('shift_date', end)
      .order('shift_date', { ascending: true });

    if (error) {
      console.error('Could not load open shifts:', error);
      boardError = isMissingTable(error)
        ? 'The shift tables don’t exist in Supabase yet. Run shifts_setup.sql first.'
        : 'Couldn’t load open shifts. Try refreshing the page.';
      boardState = 'error';
    } else {
      boardRows = data.slice().sort((a, b) =>
        a.shift_date === b.shift_date
          ? a.starts_at.localeCompare(b.starts_at)
          : (a.shift_date < b.shift_date ? -1 : 1)
      );
      boardState = 'ready';
    }
    renderBoard(boardRows, false);
  }

  function boardCard() {
    const { section, head } = card('Open shifts', 'Next two weeks');
    boardSection = section;
    section.classList.add('slot', 'slot-board');
    section.id = 'open-shifts';
    section.tabIndex = -1;

    const actions = el('div', 'panel-actions');
    const calendarLink = el('a', 'btn-ghost small link-btn', 'Calendar');
    calendarLink.href = 'calendar.html';
    actions.appendChild(calendarLink);
    head.appendChild(actions);

    boardStatusEl = el('p', 'ai-status');
    boardStatusEl.setAttribute('role', 'status');
    boardListEl = el('div', 'ai-list');
    section.append(boardStatusEl, boardListEl);

    renderBoard(boardRows, false);
    return section;
  }

  /* ---------- Maximize / restore a circle card ---------- */

  let activeGrid = null;
  let maximizedSlot = null;
  let maximizedBtn = null;

  function syncMaximizeButton(button, expanded) {
    const title = button.dataset.slotTitle || 'section';
    button.setAttribute('aria-pressed', String(expanded));
    button.setAttribute('aria-label', (expanded ? 'Restore ' : 'Maximize ') + title);
    button.title = expanded ? 'Restore' : 'Maximize';
    button.innerHTML = expanded ? ICON_MINIMIZE : ICON_MAXIMIZE;
  }

  function setMaximized(section, button) {
    if (!activeGrid) return;
    const next = section && maximizedSlot !== section ? section : null;
    const prev = maximizedSlot;
    maximizedSlot = next;
    maximizedBtn = next ? button : null;

    activeGrid.classList.toggle('has-maximized', !!next);
    Array.from(activeGrid.children).forEach(slot => {
      const isMax = slot === next;
      slot.classList.toggle('is-maximized', isMax);
      slot.hidden = !!(next && !isMax);
      const toggle = slot.querySelector('.slot-maximize-btn');
      if (toggle) syncMaximizeButton(toggle, isMax);
    });

    if (boardSection && (prev === boardSection || next === boardSection) && boardState === 'ready') {
      renderBoard(boardRows, boardBusy);
    }
    if (next && typeof next.scrollIntoView === 'function') {
      next.scrollIntoView({ block: 'nearest' });
    }
  }

  function attachMaximize(section) {
    const head = section.querySelector('.panel-head');
    if (!head) return;
    const title = head.querySelector('h2')?.textContent?.trim() || 'section';
    let actions = head.querySelector('.panel-actions') ||
      head.querySelector('.rx-head-actions') ||
      head.querySelector('.todo-head-actions');
    if (!actions) {
      actions = el('div', 'panel-actions');
      head.appendChild(actions);
    }

    const button = el('button', 'btn-ghost small slot-maximize-btn');
    button.type = 'button';
    button.dataset.slotTitle = title;
    syncMaximizeButton(button, false);
    button.addEventListener('click', () => setMaximized(section, button));
    actions.appendChild(button);
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && maximizedSlot && !document.querySelector('dialog[open]')) {
      const button = maximizedBtn;
      setMaximized(null);
      if (button) button.focus();
    }
  });

  /* ---------- Placeholder sections (not connected yet) ---------- */

  function placeholder(cls, title, text) {
    const { section } = card(title, text);
    section.classList.add('slot', cls);
    section.appendChild(el('p', 'empty', 'Coming soon'));
    return section;
  }

  /* The real Medication panel (js/medication.js); falls back to the placeholder if that script is missing */
  function medicationSlot() {
    if (window.KalinMedication) return window.KalinMedication.card(thisCircle, isOwner());
    return placeholder('slot-meds', 'Today’s medication', 'Doses and schedules');
  }

  function circleGrid() {
    const grid = el('div', 'circle-slots');
    activeGrid = grid;
    maximizedSlot = null;
    maximizedBtn = null;

    const todo = card('To do');
    window.KalinTodo.mount(todo, thisCircle, currentUser.id);
    const cards = [
      medicationSlot(),
      todo.section,
      careAssistantCard(),
      boardCard(),
    ];
    cards.forEach(section => {
      attachMaximize(section);
      grid.appendChild(section);
    });
    return grid;
  }

  /* ---------- Invite code (owner only) ---------- */

  let inviteSlot = null;

  async function fillInvite() {
    if (!inviteSlot) return;

    if (!thisCircle.invite_code) {
      const { data, error } = await client
        .from('circles')
        .select('invite_code')
        .eq('id', thisCircle.id)
        .maybeSingle();

      if (error || !data || !data.invite_code) {
        // Invite codes aren't set up yet (circles_join_setup.sql not run)
        console.warn('Invite code not available:', error);
        inviteSlot.hidden = true;
        return;
      }
      thisCircle.invite_code = data.invite_code;
    }

    inviteSlot.replaceChildren(
      el('span', 'invite-label', 'Invite code'),
      codeChip(thisCircle),
      el('span', 'invite-hint', 'Share it with people you want to add. You’ll approve each request from Home.')
    );
  }

  function headerCard() {
    const section = el('section', 'circle-hero');
    const shift = el('div', 'hero-shift');
    shift.appendChild(el('h2', 'hero-duty-label', 'On duty now'));

    const duty = el('div', 'duty');
    dutyDot = el('span', 'duty-dot');
    dutyDot.setAttribute('aria-hidden', 'true');
    dutyText = el('span', '', 'No one assigned');
    duty.append(dutyDot, dutyText);
    dutyProgress = el('progress', 'hero-progress');
    dutyProgress.setAttribute('aria-label', 'Current shift progress');
    dutyProgress.hidden = true;
    dutyHours = el('p', 'hero-hours');
    dutyHours.hidden = true;
    dutyOpenShifts = el('a', 'hero-open-shifts', 'See open shifts');
    dutyOpenShifts.href = '#open-shifts';
    dutyOpenShifts.addEventListener('click', () => {
      if (maximizedSlot && maximizedSlot !== boardSection) setMaximized(null);
    });
    shift.append(duty, dutyProgress, dutyHours, dutyOpenShifts);

    const actions = el('div', 'hero-actions');
    if (handoffBtn) actions.appendChild(handoffBtn);
    const owner = isOwner();
    const isMember = (thisCircle.circle_members || []).some(member =>
      member.user_id === currentUser.id && member.role === 'member'
    );
    if (owner || isMember) actions.appendChild(settingsMenu(owner));

    const row = el('div', 'hero-row');
    row.append(actions, shift);
    section.appendChild(row);

    if (owner) {
      inviteSlot = el('div', 'invite-row');
      section.appendChild(inviteSlot);
      fillInvite();
    }
    return section;
  }

  function render() {
    document.title = thisCircle.name + '’s care circle · Kalin';
    const page = el('div', 'circle-layout');
    const heading = el('div', 'circle-heading');
    heading.appendChild(el('h1', 'hero-title', thisCircle.name + '’s care circle'));
    if (thisCircle.description) heading.appendChild(el('p', 'hero-desc', thisCircle.description));
    root.removeAttribute('aria-busy');
    page.append(heading, headerCard(), circleGrid());
    root.replaceChildren(page);
  }

  /* ---------- Load ---------- */

  async function load() {
    showLoading();
    const user = await window.kalinReady;
    if (!user || !client) {
      root.removeAttribute('aria-busy');
      root.replaceChildren();
      return;
    }

    if (!circleId) {
      return showMessage('No circle selected', 'Pick a circle from the sidebar or the Home page.', true);
    }

    const { data, error } = await client
      .from('circles')
      .select('id, name, description, created_by, created_at, is_active, ai_enabled, circle_members(user_id, role, joined_at)')
      .eq('id', circleId)
      .maybeSingle();

    if (error) {
      console.error('Could not load circle:', error);
      return showMessage('Couldn’t load this circle', 'Check your connection and refresh the page.', true);
    }
    if (!data) {
      return showMessage('Circle not found', 'It may have been deleted, or you may not be a member.', true);
    }

    thisCircle = data;
    try {
      aiUnavailable ||= window.sessionStorage.getItem(aiUnavailableKey()) === 'true';
    } catch {
      // Storage may be unavailable.
    }
    try {
      window.localStorage.setItem('kalin.lastCircle', circleId);
    } catch (_) {
      // The current page remains usable without persistent storage.
    }
    document.getElementById('circle-back-link').hidden = false;
    render();
    loadAiLog();
    loadDuty();
    loadBoard();
    document.addEventListener('kalin:shifts-changed', event => {
      if (event.detail?.circleId !== thisCircle?.id) return;
      loadDuty();
      loadBoard();
    });
    Time.onMinute(() => {
      loadDuty();
      updateBoardButtons();
    });
  }

  /* ---------- Edit dialog ---------- */

  const editDialog = document.getElementById('edit-dialog');
  const editForm = document.getElementById('edit-form');
  const editError = document.getElementById('edit-error');
  const editSave = document.getElementById('edit-save');

  function openEdit() {
    editError.textContent = '';
    document.getElementById('edit-name').value = thisCircle.name;
    document.getElementById('edit-desc').value = thisCircle.description || '';
    editDialog.showModal();
    document.getElementById('edit-name').focus();
  }

  document.getElementById('edit-close').addEventListener('click', () => editDialog.close());
  document.getElementById('edit-cancel').addEventListener('click', () => editDialog.close());
  editDialog.addEventListener('click', e => {
    if (e.target === editDialog) editDialog.close();
  });

  editForm.addEventListener('submit', async e => {
    e.preventDefault();
    editError.textContent = '';

    const name = document.getElementById('edit-name').value.trim();
    const description = document.getElementById('edit-desc').value.trim();
    if (!name) { editError.textContent = 'Give your circle a name.'; return; }

    editSave.disabled = true;
    editSave.textContent = 'Saving…';

    const { data, error } = await client
      .from('circles')
      .update({ name, description: description || null })
      .eq('id', thisCircle.id)
      .select('id, name, description')
      .maybeSingle();

    editSave.disabled = false;
    editSave.textContent = 'Save changes';

    if (error || !data) {
      console.error('Could not update circle:', error);
      editError.textContent = error
        ? KalinRx.databaseMessage(error, 'Couldn’t save this circle. Try again.')
        : 'You don’t have permission to change this circle.';
      return;
    }

    thisCircle.name = data.name;
    thisCircle.description = data.description;
    render();
    editDialog.close();
    loadCircles(); // refresh the sidebar list
  });

  /* ---------- Leave or delete ---------- */

  async function leaveCircle(settingsButton) {
    settingsButton.focus();
    const ok = await KalinConfirm.ask({
      title: 'Leave “' + thisCircle.name + '’s care circle”?',
      message: 'You’ll lose access, and all your claimed shifts in this circle will become vacant.',
      confirmLabel: 'Leave circle'
    });
    if (!ok) return;

    settingsButton.disabled = true;
    try {
      const { data, error } = await client
        .from('circle_members')
        .delete()
        .eq('circle_id', thisCircle.id)
        .eq('user_id', currentUser.id)
        .eq('role', 'member')
        .select('circle_id');

      if (error) throw error;
      if (!data?.length) throw new Error('No membership was removed.');
    } catch (error) {
      console.error('Could not leave circle:', error);
      settingsButton.disabled = false;
      settingsButton.focus();
      await KalinConfirm.notice({
        title: 'Couldn’t leave this circle',
        message: KalinRx.databaseMessage(error, 'Couldn’t confirm you left this circle. Refresh the page and try again.')
      });
      return;
    }

    try {
      if (window.localStorage.getItem('kalin.lastCircle') === thisCircle.id) {
        window.localStorage.removeItem('kalin.lastCircle');
      }
    } catch (_) {
      // Leaving still works when browser storage is unavailable.
    }
    window.location.replace('dashboard.html');
  }

  async function deleteCircle() {
    const ok = await KalinConfirm.ask({
      title: 'Delete “' + thisCircle.name + '’s care circle”?',
      message: 'This removes the circle for everyone and can’t be undone.',
      confirmLabel: 'Delete circle'
    });
    if (!ok) return;

    const { data, error } = await client
      .from('circles')
      .delete()
      .eq('id', thisCircle.id)
      .select('id');

    if (error || !data || !data.length) {
      console.error('Could not delete circle:', error);
      await KalinConfirm.notice({
        title: 'Couldn’t delete this circle',
        message: error
          ? KalinRx.databaseMessage(error, 'Couldn’t delete this circle. Try again.')
          : 'You don’t have permission to delete this circle.'
      });
      return;
    }
    window.location.replace('dashboard.html');
  }

  load();
})();
