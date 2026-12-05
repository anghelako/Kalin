/* In-app confirmation and notice dialogs.
   They replace window.confirm() and window.alert(): the browser's boxes can't be styled, show the page
   address, and look out of place. Both functions return a promise and queue if several are requested.

     if (await KalinConfirm.ask({ title: 'Delete this task?', message: 'This can’t be undone.',
                                  confirmLabel: 'Delete task' })) { ... }
     await KalinConfirm.notice({ title: 'Couldn’t save', message: 'Try again.' });

   tone: 'danger' (red, the default), 'warning' (amber) or 'info' (blue).
   A danger confirmation focuses Cancel, so pressing Enter by reflex doesn't delete anything. */
(function () {
  const ICONS = {
    danger: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5M12 16.5v.01M10.3 3.9L2.7 17.2A2 2 0 004.4 20h15.2a2 2 0 001.7-2.8L13.7 3.9a2 2 0 00-3.4 0z"/></svg>',
    warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16v.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/></svg>'
  };

  let dialog = null;
  let parts = null;
  let queue = Promise.resolve();

  function make(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function build() {
    if (dialog) return;
    dialog = make('dialog', 'kalin-confirm');
    dialog.setAttribute('aria-labelledby', 'kalin-confirm-title');
    dialog.setAttribute('aria-describedby', 'kalin-confirm-message');

    const panel = make('div', 'kc-panel');
    const icon = make('div', 'kc-icon');
    const title = make('h2', 'kc-title');
    title.id = 'kalin-confirm-title';
    const message = make('p', 'kc-message');
    message.id = 'kalin-confirm-message';
    const actions = make('div', 'kc-actions');
    const cancel = make('button', 'kc-btn kc-cancel');
    cancel.type = 'button';
    const confirm = make('button', 'kc-btn kc-confirm');
    confirm.type = 'button';

    actions.append(cancel, confirm);
    panel.append(icon, title, message, actions);
    dialog.appendChild(panel);
    document.body.appendChild(dialog);
    parts = { icon, title, message, cancel, confirm };
  }

  function show(options) {
    return new Promise(resolve => {
      const text = [options.title, options.message].filter(Boolean).join('\n\n');
      if (!document.body || typeof HTMLDialogElement === 'undefined' || typeof HTMLDialogElement.prototype.showModal !== 'function') {
        // Very old browsers: fall back to the built-in boxes rather than doing nothing.
        resolve(options.cancellable ? window.confirm(text) : (window.alert(text), true));
        return;
      }

      build();
      const previous = document.activeElement;
      let answer = false;

      dialog.dataset.tone = options.tone;
      dialog.setAttribute('role', options.tone === 'danger' && options.cancellable ? 'alertdialog' : 'dialog');
      parts.icon.innerHTML = ICONS[options.tone] || ICONS.info;
      parts.title.textContent = options.title;
      parts.message.textContent = options.message || '';
      parts.message.hidden = !options.message;
      parts.confirm.textContent = options.confirmLabel;
      parts.cancel.textContent = options.cancelLabel;
      parts.cancel.hidden = !options.cancellable;

      const finish = value => { answer = value; dialog.close(); };
      parts.confirm.onclick = () => finish(true);
      parts.cancel.onclick = () => finish(false);
      // A click on the dimmed backdrop lands on the dialog itself, not on its panel.
      dialog.onclick = event => { if (event.target === dialog && options.cancellable) finish(false); };
      // Escape closes the dialog too, and counts as "no".
      dialog.onclose = () => {
        dialog.onclose = null;
        if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus();
        resolve(answer);
      };

      dialog.showModal();
      // Destructive: start on Cancel so a stray Enter or Space can't delete anything.
      (options.cancellable && options.tone === 'danger' ? parts.cancel : parts.confirm).focus();
    });
  }

  function enqueue(options) {
    const run = queue.then(() => show(options));
    queue = run.catch(() => {});
    return run;
  }

  function ask(options = {}) {
    return enqueue({
      title: 'Are you sure?', message: '', confirmLabel: 'Confirm', cancelLabel: 'Cancel',
      tone: 'danger', cancellable: true, ...options
    });
  }

  function notice(options = {}) {
    return enqueue({
      title: 'Something went wrong', message: '', confirmLabel: 'OK', cancelLabel: '',
      tone: 'danger', ...options, cancellable: false
    }).then(() => undefined);
  }

  window.KalinConfirm = { ask, notice };
})();
