import { createGeometry, WIDTH, HEIGHT } from './geometry.js';
import { createRenderer } from './renderer.js';

const normalizeSeed = value => /^[a-f\d]{4}$/i.test(value || '') ? value.toUpperCase() : '73F2';
const canvas = document.querySelector('#canopy'), stage = document.querySelector('#stage');
const input = document.querySelector('#seed'), materials = document.querySelector('#materials'), status = document.querySelector('#status');
const shadows = document.querySelector('#shadows'), transmission = document.querySelector('#transmission');
const compact = innerWidth < 650;
let seed = normalizeSeed(new URL(location.href).searchParams.get('seed'));
let mesh, renderer, mounted = false, disposed = false, lost = false, visible = true, pending = false, renders = 0, generation = 0, contextTest;
let options = { wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished' };
function draw() {
  if (!renderer || disposed || lost || document.hidden || !visible) { pending = true; return; }
  renderer.render(3.4, options); renders++; pending = false;
}
function resize() {
  const width = Math.min(compact ? 640 : 1000, Math.max(1, Math.round(stage.clientWidth * Math.min(devicePixelRatio || 1, compact ? 1.5 : 1.75))));
  const height = Math.round(width * HEIGHT / WIDTH);
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; draw(); }
}
function setOptions(changes) {
  // The renderer has no halo implementation. Presentation time stays fixed.
  const allowed = ['shadows', 'transmission', 'lighting', 'view', 'direction', 'sunRadius', 'thicknessScale'];
  for (const key of allowed) if (key in changes) options[key] = changes[key];
  shadows.checked = options.shadows; transmission.checked = options.transmission; draw();
}
async function mount(value = seed) {
  const request = ++generation;
  seed = normalizeSeed(value); mounted = false;
  renderer?.dispose(); renderer = undefined;
  stage.classList.remove('live'); materials.hidden = true;
  mesh = createGeometry(seed);
  input.value = seed;
  document.querySelectorAll('[data-seed]').forEach(link => link.setAttribute('aria-current', link.dataset.seed === seed ? 'true' : 'false'));
  try {
    const next = await createRenderer(canvas, mesh, compact);
    if (disposed || request !== generation) { next.dispose(); return; }
    renderer = next; lost = false; resize(); draw(); mounted = true;
    stage.classList.add('live'); materials.hidden = false; status.textContent = `Seed ${seed}. Sunlit canopy. Halo off.`;
  } catch (error) {
    if (request !== generation) return;
    stage.dataset.fallback = String(error.message); status.textContent = 'Canonical still, seed 73F2. Live rendering unavailable.';
  }
}
async function select(value) {
  const next = normalizeSeed(value), url = new URL(location.href); url.searchParams.set('seed', next); history.replaceState(null, '', url);
  await mount(next);
}
document.querySelector('form').addEventListener('submit', event => { event.preventDefault(); select(input.value); });
document.querySelectorAll('[data-seed]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); select(link.dataset.seed); }));
shadows.addEventListener('change', () => setOptions({ shadows: shadows.checked }));
transmission.addEventListener('change', () => setOptions({ transmission: transmission.checked }));
const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(stage);
const intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible && pending) draw(); }); intersection.observe(stage);
function onVisibility() { if (!document.hidden && pending) draw(); }
function onLost(event) { event.preventDefault(); lost = true; mounted = false; renderer?.dispose(); renderer = undefined; stage.classList.remove('live'); materials.hidden = true; }
function onRestored() { mount(); }
document.addEventListener('visibilitychange', onVisibility);
canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onRestored);
function dispose() {
  if (disposed) return; disposed = true; generation++; renderer?.dispose(); renderer = undefined;
  resizeObserver.disconnect(); intersection.disconnect(); document.removeEventListener('visibilitychange', onVisibility);
  canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
}
window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); });
window.canopyLight = {
  select, setOptions, dispose,
  get state() { return { seed, renders, mounted, disposed, lost, visible, compact, width: canvas.width, height: canvas.height, static: true, halo: false, options: { ...options } }; },
  get stats() { return { ...renderer?.stats, geometry: mesh?.stats, branchHash: mesh?.branchHash, leaves: mesh?.leaves }; },
  get mesh() { return mesh; },
  snapshot() { draw(); return canvas.toDataURL('image/png'); },
  loseContext() { contextTest = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context'); contextTest?.loseContext(); return Boolean(contextTest); },
  restoreContext() { contextTest?.restoreContext(); },
};
await mount();
