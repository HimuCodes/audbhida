import { clamp } from './replay.js';

export function bindInput(canvas, redraw, toggle) {
  const aim = { x: .5, y: .65, active: false, held: false, energy: 0, stamp: -Infinity, sequence: 0 };
  const life = new AbortController(), options = { signal: life.signal };
  let pointer = null;
  const touch = (x, y, held = false) => { Object.assign(aim, { x: clamp(x), y: clamp(y), held, active: true, energy: held ? .8 : 1, stamp: performance.now(), sequence: aim.sequence + 1 }); redraw(); };
  const position = event => { const rect = canvas.getBoundingClientRect(); return [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height]; };
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault(); canvas.focus({ preventScroll: true }); pointer = event.pointerId; canvas.setPointerCapture(pointer); touch(...position(event), true);
  }, options);
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' && event.pointerId !== pointer) return;
    const [x, y] = position(event); touch(x, y, pointer === event.pointerId);
  }, options);
  const release = event => { if (pointer !== null && (!event?.pointerId || event.pointerId === pointer)) { if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer); pointer = null; } aim.held = false; aim.stamp = performance.now(); redraw(); };
  canvas.addEventListener('pointerup', release, options); canvas.addEventListener('pointercancel', release, options);
  canvas.addEventListener('lostpointercapture', () => { pointer = null; aim.held = false; redraw(); }, options);
  canvas.addEventListener('pointerleave', () => { if (pointer === null) { aim.active = false; aim.stamp = performance.now(); redraw(); } }, options);
  canvas.addEventListener('keydown', event => {
    if (event.key.startsWith('Arrow')) {
      event.preventDefault(); aim.x = clamp(aim.x + (event.key === 'ArrowRight' ? .06 : event.key === 'ArrowLeft' ? -.06 : 0), .05, .95);
      aim.y = clamp(aim.y + (event.key === 'ArrowDown' ? .06 : event.key === 'ArrowUp' ? -.06 : 0), .05, .95); touch(aim.x, aim.y);
    } else if (event.key === 'Enter') { event.preventDefault(); if (!event.repeat) touch(aim.x, aim.y, true); }
    else if (event.key === ' ') { event.preventDefault(); if (!event.repeat) toggle(); }
  }, options);
  canvas.addEventListener('keyup', event => { if (event.key === 'Enter') release(); }, options);
  canvas.addEventListener('blur', () => { release(); aim.active = false; }, options);
  window.addEventListener('blur', () => { release(); aim.active = false; }, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); aim.active = false; } }, options);
  return { aim, dispose: () => { release(); life.abort(); } };
}
