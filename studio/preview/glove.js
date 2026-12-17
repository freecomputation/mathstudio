/* Keep the approved glove anchored to the mouse through every menu change. */
(function () {
  'use strict';
  const root = document.documentElement;
  if (root.hasAttribute('data-glove')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pointer = null, pressedAt = 0, timer = 0;
  function pose(name) {
    if (root.dataset.glove !== name) root.dataset.glove = name;
  }
  function reset() {
    clearTimeout(timer);
    pointer = null;
    pose('idle');
  }
  function down(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
    clearTimeout(timer);
    pointer = event.pointerId;
    pressedAt = performance.now();
    if (!reduced.matches) {
      pose('press');
      timer = setTimeout(() => pose('down'), 65);
    } else pose('idle');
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

  // Swap already-decoded frames in one non-interactive layer. Changing the
  // browser's native cursor URL mid-press can expose the OS pointer in Safari.
  if (!window.PointerEvent) return;
  function install() {
    const layer = document.createElement('div');
    layer.id = 'studio-glove';
    layer.setAttribute('aria-hidden','true');
    const style = getComputedStyle(root);
    const frames = ['idle','press','down','rebound'].map(name => {
      const source = suffix => {
        const token = style.getPropertyValue('--glove-' + name + suffix).trim();
        return token.match(/^url\(\s*["']?([^"')]+)["']?\s*\)$/)?.[1];
      };
      const image = new Image();
      image.alt = '';
      image.draggable = false;
      image.dataset.pose = name;
      const normal = source(''), retina = source('-2x');
      if (normal && retina) image.srcset = normal + ' 1x, ' + retina + ' 2x';
      if (normal) image.src = normal;
      layer.appendChild(image);
      return image;
    });
    let ready = false, inside = false;
    function attach() {
      // A native modal paints above all body children, regardless of z-index.
      const dialog = document.querySelector('dialog[open]');
      const full = document.fullscreenElement;
      const parent = dialog || (full && full !== root ? full : document.body);
      if (layer.parentNode !== parent) parent.appendChild(layer);
    }
    function show() {
      if (ready && inside && !document.hidden && !root.hasAttribute('data-glove-live')) {
        attach();
        root.setAttribute('data-glove-live','');
      }
    }
    function hide() {
      inside = false;
      root.removeAttribute('data-glove-live');
    }
    function follow(event) {
      if (event.pointerType !== 'mouse') {
        if (event.type === 'pointerdown') hide();
        return;
      }
      inside = true;
      layer.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
      show();
    }
    for (const type of ['pointerover','pointermove','pointerdown','pointerup']) {
      window.addEventListener(type, follow, {capture:true, passive:true});
    }
    root.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    window.addEventListener('pagehide', hide);
    document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
    // Never suppress the operating system pointer if an asset fails to load.
    for (const image of frames) image.addEventListener('error', () => { ready = false; hide(); });
    Promise.all(frames.map(image => image.decode())).then(() => {
      attach();
      new MutationObserver(attach).observe(document.body, {subtree:true, attributeFilter:['open']});
      document.addEventListener('fullscreenchange', attach);
      ready = true;
      show();
    }).catch(hide);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once:true});
  else install();
})();
