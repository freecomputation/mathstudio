/* Math Studio's native mouse cursor. Each cell is one pixel. The fingertip
   stays at (4,4) as the knuckle flexes and the palm follows through. */
(function () {
  'use strict';
  const root = document.documentElement;
  if (root.hasAttribute('data-glove')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pointer = null, pressedAt = 0, timer = 0;
  function pose(name) { root.dataset.glove = name; }
  function reset() {
    clearTimeout(timer);
    pointer = null;
    pose('idle');
  }
  function down(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
    reset();
    pointer = event.pointerId;
    pressedAt = performance.now();
    if (!reduced.matches) {
      pose('press');
      timer = setTimeout(() => pose('down'), 65);
    }
    window.MathStudioAudio?.gloveTap?.();
  }
  function up(event) {
    if (event.pointerId !== pointer || event.button !== 0) return;
    pointer = null;
    clearTimeout(timer);
    if (reduced.matches) return reset();
    // Even a very quick click has one visible contact frame.
    timer = setTimeout(() => {
      pose('rebound');
      timer = setTimeout(reset, 68);
    }, Math.max(0, 65 - (performance.now() - pressedAt)));
  }
  reset();
  document.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', e => { if (e.pointerId === pointer) reset(); }, true);
  document.addEventListener('pointerout', e => { if (!e.relatedTarget && e.pointerId === pointer) reset(); }, true);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
})();
