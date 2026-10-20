import { createGeometry, WIDTH, HEIGHT } from './geometry.js';
import { createRenderer } from './renderer.js';

const normalizeSeed = value => /^[a-f\d]{4}$/i.test(value || '') ? value.toUpperCase() : '73F2';
const canvas = document.querySelector('#canopy'), stage = document.querySelector('#stage');
const input = document.querySelector('#seed'), materials = document.querySelector('#materials'), status = document.querySelector('#status');
const shadows = document.querySelector('#shadows'), transmission = document.querySelector('#transmission');
const halo = document.querySelector('#halo'), bloom = document.querySelector('#bloom');
const compact = innerWidth < 650;
const params = new URL(location.href).searchParams;
let seed = normalizeSeed(params.get('seed'));
let mesh, renderer, mounted = false, disposed = false, lost = false, visible = true, pending = false, renders = 0, generation = 0, contextTest;
let options = { wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished', halo: params.get('halo') === '1', bloom: params.get('bloom') === '1' };
function syncControls() {
  shadows.checked = options.shadows; transmission.checked = options.transmission;
  halo.checked = options.halo; bloom.checked = options.bloom;
  document.querySelectorAll('[data-seed]').forEach(link => {
    const url = new URL(location.href); url.searchParams.set('seed', link.dataset.seed);
    url.searchParams.set('halo', options.halo ? '1' : '0'); url.searchParams.set('bloom', options.bloom ? '1' : '0');
    link.href = `${url.pathname}${url.search}`;
    link.setAttribute('aria-current', link.dataset.seed === seed ? 'true' : 'false');
  });
}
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
  // Presentation time and botanical geometry remain fixed while comparing optics.
  const allowed = ['shadows', 'transmission', 'lighting', 'view', 'direction', 'sunRadius', 'thicknessScale', 'halo', 'bloom', 'haloStrength', 'bloomStrength'];
  for (const key of allowed) if (key in changes) options[key] = changes[key];
  if ('halo' in changes || 'bloom' in changes) {
    const url = new URL(location.href); url.searchParams.set('halo', options.halo ? '1' : '0'); url.searchParams.set('bloom', options.bloom ? '1' : '0');
    history.replaceState(null, '', url);
  }
  syncControls(); draw();
}
async function mount(value = seed) {
  const request = ++generation;
  seed = normalizeSeed(value); mounted = false;
  renderer?.dispose(); renderer = undefined;
  stage.classList.remove('live'); materials.hidden = true;
  mesh = createGeometry(seed);
  input.value = seed;
  syncControls();
  try {
    const next = await createRenderer(canvas, mesh, compact);
    if (disposed || request !== generation) { next.dispose(); return; }
    renderer = next; lost = false; resize(); draw(); mounted = true;
    stage.classList.add('live'); materials.hidden = false; status.textContent = `Seed ${seed}. Sunlit canopy.`;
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
halo.addEventListener('change', () => setOptions({ halo: halo.checked }));
bloom.addEventListener('change', () => setOptions({ bloom: bloom.checked }));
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
  get state() { return { seed, renders, mounted, disposed, lost, visible, compact, width: canvas.width, height: canvas.height, static: true, halo: options.halo, bloom: options.bloom, options: { ...options } }; },
  get stats() { return { ...renderer?.stats, geometry: mesh?.stats, branchHash: mesh?.branchHash, leaves: mesh?.leaves }; },
  get mesh() { return mesh; },
  snapshot() { draw(); return canvas.toDataURL('image/png'); },
  loseContext() { contextTest = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context'); contextTest?.loseContext(); return Boolean(contextTest); },
  restoreContext() { contextTest?.restoreContext(); },
};
await mount();
