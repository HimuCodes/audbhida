import { createGeometry, WIDTH, HEIGHT } from './geometry.js';
import { createRenderer } from './renderer.js';

const DEFAULT_TIME = 3.4;
const normalizeSeed = value => /^[a-f\d]{4}$/i.test(value || '') ? value.toUpperCase() : '73F2';
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const canvas = document.querySelector('#canopy'), stage = document.querySelector('#stage');
const input = document.querySelector('#seed'), materials = document.querySelector('#materials'), status = document.querySelector('#status');
const form = document.querySelector('#seed-form');
const shadows = document.querySelector('#shadows'), transmission = document.querySelector('#transmission');
const sun = document.querySelector('#sun'), rays = document.querySelector('#rays'), lensFlare = document.querySelector('#lens-flare');
const halo = document.querySelector('#halo'), bloom = document.querySelector('#bloom');
const windControl = document.querySelector('#wind'), windValue = document.querySelector('#wind-value');
const pauseButton = document.querySelector('#pause'), gustButton = document.querySelector('#gust');
const compact = innerWidth < 650;
const initialParams = new URL(location.href).searchParams;
const queryBool = (name, fallback = false) => initialParams.has(name) ? initialParams.get(name) === '1' : fallback;
const initialWindValue = Number(initialParams.get('wind'));
const initialWind = initialParams.has('wind') && Number.isFinite(initialWindValue) ? clamp(initialWindValue, 0, 1) : 0;
const initialTime = Number(initialParams.get('time'));
const initialPoseWind = Number(initialParams.get('poseWind'));
let seed = normalizeSeed(initialParams.get('seed'));
let mesh, renderer, mounted = false, disposed = false, lost = false, visible = true, pending = false, renders = 0, generation = 0, contextTest;
let time = initialParams.has('time') && Number.isFinite(initialTime) ? initialTime : DEFAULT_TIME;
let paused = queryBool('paused', initialWind === 0);
let pausedWind = paused && initialParams.has('poseWind') && Number.isFinite(initialPoseWind) ? clamp(initialPoseWind, 0, 1) : initialWind, reduced = false;
let raf = 0, lastTimestamp = null, lastDrawAt = 0, pendingSeconds = 0, gustState = null, windTransition = null;
let options = {
  wind: initialWind,
  shadows: queryBool('shadows', true),
  transmission: queryBool('transmission', true),
  lighting: true,
  view: 'finished',
  sun: queryBool('sun'),
  rays: queryBool('rays'),
  lensFlare: queryBool('lensFlare'),
  halo: queryBool('halo'),
  bloom: queryBool('bloom'),
};
const mediaQuery = matchMedia('(prefers-reduced-motion: reduce)');
reduced = mediaQuery.matches;

const listeners = [];
function listen(target, type, handler, config) {
  target.addEventListener(type, handler, config);
  listeners.push([target, type, handler, config]);
}

function effectiveWindAt(atTime = time) {
  if (reduced) return 0;
  if (paused) return pausedWind;
  if (windTransition) {
    const p = clamp((atTime - windTransition.start) / windTransition.duration, 0, 1);
    const eased = p * p * (3 - 2 * p);
    return windTransition.from + (windTransition.to - windTransition.from) * eased;
  }
  if (!gustState) return options.wind;
  const elapsed = atTime - gustState.start;
  const upDuration = 0.35, downDuration = 0.65;
  if (elapsed <= 0) return gustState.from;
  if (elapsed < upDuration) {
    const p = elapsed / upDuration, ease = p * p * (3 - 2 * p);
    return gustState.from + (0.75 - gustState.from) * ease;
  }
  if (elapsed < upDuration + downDuration) {
    const p = (elapsed - upDuration) / downDuration, ease = p * p * (3 - 2 * p);
    return 0.75 + (options.wind - 0.75) * ease;
  }
  return options.wind;
}

function hasActiveGust() {
  return Boolean(gustState && time < gustState.start + 1.0);
}

function hasActiveWindTransition() {
  return Boolean(windTransition && time < windTransition.start + windTransition.duration);
}

function wantsAnimation() {
  return !paused && !reduced && (options.wind > 0 || hasActiveGust() || hasActiveWindTransition());
}

function canDraw() {
  return Boolean(renderer && !disposed && !lost && !document.hidden && visible);
}

function syncControls() {
  shadows.checked = options.shadows; transmission.checked = options.transmission;
  sun.checked = options.sun; rays.checked = options.rays; lensFlare.checked = options.lensFlare;
  halo.checked = options.halo; bloom.checked = options.bloom;
  windControl.value = String(options.wind); windValue.value = options.wind.toFixed(2); windValue.textContent = options.wind.toFixed(2);
  pauseButton.textContent = paused ? 'Resume' : 'Pause'; pauseButton.setAttribute('aria-pressed', String(paused));
  pauseButton.disabled = reduced || (options.wind === 0 && !hasActiveGust() && !hasActiveWindTransition() && (!paused || pausedWind === 0));
  gustButton.disabled = reduced;
  document.querySelectorAll('[data-seed]').forEach(link => {
    const url = new URL(location.href); url.searchParams.set('seed', link.dataset.seed);
    link.href = `${url.pathname}${url.search}`;
    link.setAttribute('aria-current', link.dataset.seed === seed ? 'true' : 'false');
  });
}

function persistQuery() {
  const url = new URL(location.href);
  url.searchParams.set('seed', seed);
  for (const key of ['shadows', 'transmission', 'sun', 'rays', 'lensFlare', 'halo', 'bloom']) {
    url.searchParams.set(key, options[key] ? '1' : '0');
  }
  url.searchParams.set('wind', options.wind.toFixed(2));
  url.searchParams.set('paused', paused ? '1' : '0');
  if (paused) {
    url.searchParams.set('time', String(time)); url.searchParams.set('poseWind', String(pausedWind));
  } else {
    url.searchParams.delete('time'); url.searchParams.delete('poseWind');
  }
  history.replaceState(null, '', url);
  syncControls();
}

function draw(atTime = time, timestamp = performance.now()) {
  if (!canDraw()) { pending = true; return false; }
  renderer.render(atTime, { ...options, wind: effectiveWindAt(atTime) });
  renders += 1; pending = false; lastDrawAt = timestamp;
  return true;
}

function stopLoop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0; lastTimestamp = null; lastDrawAt = 0; pendingSeconds = 0;
}

function canRunLoop() {
  return !disposed && !lost && !document.hidden && visible && wantsAnimation() && Boolean(renderer);
}

function schedule() {
  if (!raf && canRunLoop()) {
    lastTimestamp = null;
    lastDrawAt = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

function frame(timestamp) {
  raf = 0;
  if (!canRunLoop()) { lastTimestamp = null; return; }
  if (lastTimestamp === null) lastTimestamp = timestamp;
  else {
    const delta = clamp((timestamp - lastTimestamp) / 1000, 0, 0.1);
    pendingSeconds += delta;
    lastTimestamp = timestamp;
  }
  if (timestamp - lastDrawAt >= 1000 / 30) {
    // Advance only when presenting a pose, so pause holds the visible frame.
    time += pendingSeconds; pendingSeconds = 0;
    if (gustState && !hasActiveGust()) {
      gustState = null;
      if (options.wind === 0) { paused = true; pausedWind = 0; }
      if (paused) persistQuery(); else syncControls(); updateStatus();
    }
    if (windTransition && !hasActiveWindTransition()) {
      const endedAtZero = windTransition.to === 0;
      windTransition = null;
      if (endedAtZero) { paused = true; pausedWind = 0; }
      if (paused) persistQuery(); else syncControls(); updateStatus();
    }
    draw(time, timestamp);
  }
  if (canRunLoop()) raf = requestAnimationFrame(frame);
}

function resize(renderAfter = true) {
  const width = Math.min(compact ? 640 : 1000, Math.max(1, Math.round(stage.clientWidth * Math.min(devicePixelRatio || 1, compact ? 1.5 : 1.75))));
  const height = Math.round(width * HEIGHT / WIDTH);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width; canvas.height = height;
    if (renderAfter) draw();
  }
}

function setOptions(changes) {
  const booleans = ['shadows', 'transmission', 'lighting', 'sun', 'rays', 'lensFlare', 'halo', 'bloom'];
  for (const key of booleans) if (key in changes) options[key] = Boolean(changes[key]);
  if ('view' in changes && ['finished', 'lighting', 'transmission', 'coverage'].includes(changes.view)) options.view = changes.view;
  if ('direction' in changes && Array.isArray(changes.direction) && changes.direction.length === 2 && changes.direction.every(Number.isFinite)) options.direction = [...changes.direction];
  for (const key of ['sunRadius', 'thicknessScale', 'haloStrength', 'bloomStrength']) {
    if (key in changes && Number.isFinite(Number(changes[key]))) options[key] = Math.max(0, Number(changes[key]));
  }
  if ('wind' in changes && Number.isFinite(Number(changes.wind))) {
    const nextWind = clamp(Number(changes.wind), 0, 1);
    if (nextWind !== options.wind) {
      const from = effectiveWindAt(time);
      options.wind = nextWind;
      gustState = null;
      windTransition = reduced ? null : { start: time, from, to: nextWind, duration: 0.35 };
      if (!reduced) {
        paused = false;
        pausedWind = from;
      }
    }
  }
  persistQuery();
  if (!wantsAnimation()) stopLoop();
  draw(); schedule();
  updateStatus();
}

function setPaused(value) {
  const next = Boolean(value);
  if (next === paused) return;
  if (next) {
    pausedWind = effectiveWindAt(time);
    paused = true;
    stopLoop(); draw();
  } else {
    const from = pausedWind;
    paused = false; pausedWind = options.wind;
    if (!gustState && !windTransition && !reduced && from !== options.wind) {
      windTransition = { start: time, from, to: options.wind, duration: 0.35 };
    }
    if (pending) draw();
    schedule();
  }
  persistQuery(); updateStatus();
}

function seek(value) {
  const next = Number(value);
  if (!Number.isFinite(next)) throw new TypeError('seek(time) expects a finite time.');
  time = next; gustState = null; windTransition = null; paused = true; pausedWind = reduced ? 0 : options.wind;
  stopLoop(); syncControls(); draw(time); updateStatus();
  return time;
}

function gust() {
  if (reduced) return false;
  const from = effectiveWindAt(time);
  paused = false; pausedWind = options.wind; windTransition = null; gustState = { start: time, from };
  persistQuery(); draw(time); schedule(); updateStatus();
  return true;
}

function updateStatus() {
  if (!status) return;
  if (reduced) status.textContent = `Seed ${seed}. Reduced motion; wind is off.`;
  else if (paused) status.textContent = `Seed ${seed}. Paused at ${time.toFixed(2)}.`;
  else if (hasActiveGust()) status.textContent = `Seed ${seed}. A brief gust is moving the canopy.`;
  else if (wantsAnimation()) status.textContent = `Seed ${seed}. Wind ${effectiveWindAt().toFixed(2)}.`;
  else status.textContent = `Seed ${seed}. Static canopy.`;
}

async function mount(value = seed) {
  const request = ++generation;
  seed = normalizeSeed(value); mounted = false;
  stopLoop(); renderer?.dispose(); renderer = undefined;
  stage.classList.remove('live'); materials.hidden = true;
  mesh = createGeometry(seed);
  input.value = seed; syncControls();
  try {
    const next = await createRenderer(canvas, mesh, compact);
    if (disposed || request !== generation) { next.dispose(); return; }
    renderer = next; lost = false;
    stage.classList.add('live'); materials.hidden = false;
    resize(false); draw(time); mounted = true;
    schedule(); updateStatus();
  } catch (error) {
    if (request !== generation) return;
    stage.dataset.fallback = String(error.message); status.textContent = 'Canonical still, seed 73F2. Live rendering unavailable.';
  }
}

async function select(value) {
  seed = normalizeSeed(value);
  persistQuery();
  await mount(seed);
}

function onSubmit(event) { event.preventDefault(); select(input.value); }
function onSeedClick(event) { event.preventDefault(); select(event.currentTarget.dataset.seed); }
function onShadows() { setOptions({ shadows: shadows.checked }); }
function onTransmission() { setOptions({ transmission: transmission.checked }); }
function onSun() { setOptions({ sun: sun.checked }); }
function onRays() { setOptions({ rays: rays.checked }); }
function onLensFlare() { setOptions({ lensFlare: lensFlare.checked }); }
function onHalo() { setOptions({ halo: halo.checked }); }
function onBloom() { setOptions({ bloom: bloom.checked }); }
function onWind() { setOptions({ wind: Number(windControl.value) }); }
function onPause() { setPaused(!paused); }
function onGust() { gust(); }

listen(form, 'submit', onSubmit);
document.querySelectorAll('[data-seed]').forEach(link => listen(link, 'click', onSeedClick));
listen(shadows, 'change', onShadows); listen(transmission, 'change', onTransmission);
listen(sun, 'change', onSun); listen(rays, 'change', onRays); listen(lensFlare, 'change', onLensFlare);
listen(halo, 'change', onHalo); listen(bloom, 'change', onBloom);
listen(windControl, 'input', onWind); listen(pauseButton, 'click', onPause); listen(gustButton, 'click', onGust);

const resizeObserver = new ResizeObserver(() => resize()); resizeObserver.observe(stage);
const intersection = new IntersectionObserver(entries => {
  visible = entries[0].isIntersecting;
  if (visible) { if (pending) draw(); schedule(); }
  else stopLoop();
}); intersection.observe(stage);

function onVisibility() {
  if (document.hidden) stopLoop();
  else { if (pending) draw(); schedule(); }
}
function onReducedChange(event) {
  reduced = event.matches;
  if (reduced) { stopLoop(); pausedWind = 0; gustState = null; windTransition = null; }
  else if (!paused && options.wind > 0) windTransition = { start: time, from: 0, to: options.wind, duration: 0.35 };
  syncControls(); draw(); schedule(); updateStatus();
}
function onLost(event) {
  event.preventDefault(); lost = true; mounted = false; pending = true;
  stopLoop(); renderer?.dispose(); renderer = undefined;
  stage.classList.remove('live'); materials.hidden = true;
}
function onRestored() { mount(seed); }
function onPageHide(event) {
  stopLoop();
  if (!event.persisted) dispose();
  else pending = true;
}
function onPageShow(event) {
  if (!event.persisted) return;
  pending = true;
  if (visible && !document.hidden) draw();
  schedule();
}
listen(document, 'visibilitychange', onVisibility);
listen(mediaQuery, 'change', onReducedChange);
listen(canvas, 'webglcontextlost', onLost); listen(canvas, 'webglcontextrestored', onRestored);
listen(window, 'pagehide', onPageHide); listen(window, 'pageshow', onPageShow);

function dispose() {
  if (disposed) return;
  disposed = true; generation++; stopLoop(); renderer?.dispose(); renderer = undefined;
  resizeObserver.disconnect(); intersection.disconnect();
  for (const [target, type, handler, config] of listeners.splice(0)) target.removeEventListener(type, handler, config);
}

syncControls(); updateStatus();
window.canopyLight = {
  select, setOptions, setPaused, seek, gust, dispose,
  get state() { return { seed, renders, mounted, disposed, lost, visible, compact, width: canvas.width, height: canvas.height,
    time, paused, playing: wantsAnimation(), effectiveWind: effectiveWindAt(), reduced, static: !wantsAnimation(),
    halo: options.halo, bloom: options.bloom, options: { ...options } }; },
  get stats() { return { ...renderer?.stats, geometry: mesh?.stats, branchHash: mesh?.branchHash, leaves: mesh?.leaves }; },
  get mesh() { return mesh; },
  snapshot() { draw(time); return canvas.toDataURL('image/png'); },
  solarVisibility() { return renderer?.readSolarVisibility?.(); },
  loseContext() { contextTest = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context'); contextTest?.loseContext(); return Boolean(contextTest); },
  restoreContext() { contextTest?.restoreContext(); },
};
await mount();
