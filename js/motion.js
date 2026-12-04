(() => {
  const { body, documentElement: root } = document;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const progress = document.getElementById('home-progress-body');
  const observer = progress && new MutationObserver(drawProgress);
  const stopEntrance = () => {
    observer?.disconnect();
    body.classList.remove('kalin-enter');
  };

  addEventListener('pagereveal', ({ viewTransition }) => {
    if (!viewTransition) return;
    stopEntrance();
    root.classList.add('kalin-vt');
    const finish = () => root.classList.remove('kalin-vt');
    viewTransition.finished.then(finish, finish);
  });
  addEventListener('pageshow', event => {
    if (event.persisted) stopEntrance();
  });

  const syncVisibility = () => root.classList.toggle('kalin-hidden', document.hidden);
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  body.classList.add('kalin-enter');
  setTimeout(stopEntrance, 1200);
  if (motion.matches && observer) {
    observer.observe(progress, { childList: true });
    drawProgress();
  }

  function drawProgress() {
    const numbers = progress.querySelectorAll('.home-ring-number');
    if (numbers.length !== 3) return;
    observer.disconnect();
    if (!body.classList.contains('kalin-enter') || !motion.matches || document.hidden) return;
    const easing = getComputedStyle(body).getPropertyValue('--ease-out').trim();
    for (const number of numbers) {
      const arc = number.parentElement.querySelector('.home-ring-arc');
      if (!arc) continue;
      const final = number.textContent;
      const [count, total] = final.split('/');
      const length = arc.getAttribute('stroke-dasharray').split(' ')[0];
      const frame = strokeDashoffset => ({ strokeDashoffset, strokeDasharray: length + ' 1' });
      const draw = arc.animate([frame(length), frame('0')], { duration: 700, easing });
      const tick = () => {
        if (!motion.matches) draw.finish();
        if (draw.playState === 'finished') {
          number.textContent = final;
          return;
        }
        const fraction = draw.effect.getComputedTiming().progress ?? 0;
        const label = Math.round(count * fraction) + '/' + total;
        if (number.textContent !== label) number.textContent = label;
        requestAnimationFrame(tick);
      };
      tick();
    }
  }
})();
