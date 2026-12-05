(() => {
  const { body, documentElement: root } = document;
  const SHELL_CACHE_KEY = 'kalin.shellCache';
  const ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  function readShellCache() {
    try {
      const raw = window.sessionStorage.getItem(SHELL_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function updateShellCache(patch) {
    try {
      const next = { ...(readShellCache() || {}), ...patch };
      window.sessionStorage.setItem(SHELL_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable.
    }
  }

  function clearShellCache() {
    try {
      window.sessionStorage.removeItem(SHELL_CACHE_KEY);
    } catch {
      // Storage may be unavailable.
    }
  }

  function hydrateShell() {
    const cache = readShellCache();
    if (!cache || typeof cache !== 'object') return;

    if (typeof cache.first === 'string' && cache.first) {
      const profileName = document.querySelector('[data-profile-name]');
      if (profileName) {
        profileName.textContent = cache.first;
        profileName.parentElement?.setAttribute('aria-label', 'Profile, ' + cache.first);
      }
      const initialEl = document.getElementById('avatar-initial');
      if (initialEl) initialEl.textContent = cache.initial || cache.first.charAt(0).toUpperCase();
    }

    if (typeof cache.hasNotif === 'boolean') {
      const dot = document.querySelector('#notif .dot');
      if (dot) dot.hidden = !cache.hasNotif;
    }

    const rail = document.querySelector('.side');
    if (rail && !document.getElementById('circles-nav') && Array.isArray(cache.circles)) {
      const activeId = new URLSearchParams(window.location.search).get('id');
      const group = document.createElement('div');
      group.className = 'nav-group';
      group.id = 'circles-nav';
      group.innerHTML =
        '<div class="circle-drawer" id="circles-drawer"><ul class="circle-list" id="circle-list-items"></ul></div>' +
        '<button type="button" class="nav-item nav-toggle" id="circles-toggle" aria-haspopup="dialog" ' +
        'aria-controls="circle-dialog" title="Create circle" aria-label="Create circle">' +
        ICON_PLUS + '<span>Create circle</span></button>';

      const list = group.querySelector('#circle-list-items');
      for (const circle of cache.circles) {
        if (!circle || !circle.id || !circle.name) continue;
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'circle-link';
        link.href = 'circle.html?id=' + encodeURIComponent(circle.id);
        link.title = circle.name;
        link.setAttribute('aria-label', circle.name);
        if (circle.id === activeId) {
          link.classList.add('active');
          link.setAttribute('aria-current', 'page');
        }
        const swatch = document.createElement('span');
        swatch.className = 'swatch';
        swatch.setAttribute('aria-hidden', 'true');
        swatch.textContent = (circle.name.trim().charAt(0) || '?').toUpperCase();
        if (typeof circle.color === 'string') swatch.style.background = circle.color;
        const label = document.createElement('span');
        label.className = 'circle-name';
        label.textContent = circle.name;
        link.append(swatch, label);
        item.appendChild(link);
        list.appendChild(item);
      }
      rail.prepend(group);
    }
  }

  window.kalinShellCache = { update: updateShellCache, clear: clearShellCache };
  hydrateShell();

  let toastEl = null;
  let toastTimer = null;

  function showToast(message) {
    if (!message || !body) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'kalin-toast';
      toastEl.className = 'kalin-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      body.appendChild(toastEl);
    }
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('is-open');
    toastTimer = setTimeout(() => {
      toastEl?.classList.remove('is-open');
    }, 3200);
  }

  window.KalinToast = { show: showToast };

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const progress = document.getElementById('home-progress-body');
  const observer = progress && new MutationObserver(drawProgress);
  const progressAnimations = new Set();
  let progressDrawn = false;

  const stopEntrance = () => {
    observer?.disconnect();
    body.classList.remove('kalin-enter', 'kalin-page-enter');
    for (const animation of progressAnimations) animation.cancel();
    progressAnimations.clear();
  };

  addEventListener('pagereveal', ({ viewTransition }) => {
    if (!viewTransition || !motion.matches) return;
    stopEntrance();
    root.classList.add('kalin-vt');
    const finish = () => root.classList.remove('kalin-vt');
    viewTransition.finished.then(finish, finish);
  });
  addEventListener('pageshow', event => {
    if (event.persisted) stopEntrance();
  });
  // Navigation stays immediate; unsupported browsers use only the arrival fade.
  addEventListener('pagehide', stopEntrance);
  motion.addEventListener('change', () => {
    if (!motion.matches) stopEntrance();
  });
  const syncVisibility = () => {
    root.classList.toggle('kalin-hidden', document.hidden);
    if (document.hidden) stopEntrance();
  };
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  if (motion.matches && !document.hidden) body.classList.add('kalin-enter', 'kalin-page-enter');
  setTimeout(stopEntrance, 1200);
  if (motion.matches && observer) {
    observer.observe(progress, { childList: true });
    drawProgress();
  }

  function drawProgress() {
    if (progressDrawn) return;
    const numbers = progress.querySelectorAll('.home-ring-number');
    if (numbers.length !== 3) return;
    observer.disconnect();
    if (!body.classList.contains('kalin-enter') || !motion.matches || document.hidden) return;
    progressDrawn = true;
    const easing = getComputedStyle(body).getPropertyValue('--ease-out').trim() || 'ease-out';
    for (const number of numbers) {
      const arc = number.parentElement.querySelector('.home-ring-arc');
      if (!arc || typeof arc.animate !== 'function') continue;
      const final = arc.getAttribute('stroke-dasharray');
      if (!(parseFloat(final) > 0)) continue;
      // Draw from the existing start point; keep the actual count readable throughout.
      const draw = arc.animate([{ strokeDasharray: '0 1' }, { strokeDasharray: final }],
        { duration: 560, easing });
      progressAnimations.add(draw);
      draw.onfinish = draw.oncancel = () => progressAnimations.delete(draw);
    }
  }
})();
