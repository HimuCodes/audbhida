import { sample, clamp } from './replay.js';
import { createScene } from './scene.js';
import { bindInput } from './input.js';

const canvas = document.querySelector('canvas'), field = document.querySelector('#field');
const reduced = matchMedia('(prefers-reduced-motion: reduce)'), select = document.querySelector('#seed');
const play = document.querySelector('#play'), slider = document.querySelector('#age'), ageValue = document.querySelector('#age-value');
let fixtures, fixture, scene, input, at = 0, playing = true, raf = 0, timer = 0, last = 0, lastPaint = -Infinity;
let mobile = field.clientWidth < 650, frames = 0, draws = [], intervals = [], lastInterval = 0;
const duration = 90;

function readout() {
  slider.value = String(at); ageValue.value = `${Math.floor(at)}s`;
  play.textContent = playing ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', String(!playing));
  document.querySelector('#state').textContent = `${fixture.seed} · ${at.toFixed(1)} seconds · three canopy depths · soft projected shadows${reduced.matches ? ' · reduced motion' : ''}`;
}
function render() {
  if (!scene || document.hidden) return;
  const state = sample(fixture, at), started = performance.now(); scene.draw(state, input.aim, reduced.matches);
  draws.push(performance.now() - started); if (draws.length > 600) draws.shift(); frames++; readout();
}
function stop() { cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; last = 0; lastInterval = 0; }
function nextDiscrete() {
  if (!playing || document.hidden || at >= duration) return;
  const next = fixture.events.find(item => item.at > at + .001);
  if (!next) { at = duration; playing = false; render(); return; }
  const delay = Math.max(20, (next.at - at) * 1000);
  timer = setTimeout(() => { timer = 0; at = next.at; render(); nextDiscrete(); }, delay);
}
function loop(now) {
  raf = 0; if (document.hidden || reduced.matches) return;
  if (last && playing) at = Math.min(duration, at + Math.min(.1, (now - last) / 1000)); last = now;
  if (at >= duration) playing = false;
  if (now - lastPaint >= 32) {
    if (lastInterval) { intervals.push(now - lastInterval); if (intervals.length > 600) intervals.shift(); }
    lastInterval = now; lastPaint = now; render();
  }
  if (playing || input.aim.held || now - input.aim.stamp < 5000) raf = requestAnimationFrame(loop);
  else last = 0;
}
function start() {
  if (!scene || document.hidden) return;
  if (reduced.matches) { if (!timer) nextDiscrete(); }
  else if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
}
function redraw() { if (!scene || document.hidden) return; if (reduced.matches || !playing) render(); start(); }
function toggle() { playing = !playing; if (at >= duration && playing) at = 0; stop(); render(); start(); }
function seek(value) { stop(); at = clamp(Number(value), 0, duration); if (at === duration) playing = false; input.aim.energy = 0; input.aim.stamp = -Infinity; render(); start(); }
function setSeed(seed) {
  stop(); fixture = fixtures.scenes.find(item => item.seed === seed) || fixtures.scenes[0]; select.value = fixture.seed;
  at = reduced.matches ? 60 : 0; playing = !reduced.matches; draws = []; intervals = []; frames = 0;
  Object.assign(input.aim, { energy: 0, held: false, active: false, stamp: -Infinity });
  scene?.dispose(); scene = createScene(canvas, fixture, mobile);
  const url = new URL(location.href); url.searchParams.set('seed', fixture.seed); history.replaceState(null, '', url);
  render(); start();
}

try {
  const response = await fetch(new URL('./fixtures.json', import.meta.url)); if (!response.ok) throw new Error('The local replay fixture could not be loaded.');
  fixtures = await response.json();
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); stop(); playing = false; canvas.hidden = true; field.classList.remove('enhanced'); document.querySelector('.controls').hidden = true; document.querySelector('#notice').textContent = 'Graphics paused. Reload to resume; the local still is shown.'; });
  canvas.hidden = false; field.classList.add('enhanced'); document.querySelector('.controls').hidden = false;
  input = bindInput(canvas, redraw, toggle);
  setSeed(new URL(location.href).searchParams.get('seed') || '08E6');
  select.addEventListener('change', () => setSeed(select.value)); play.addEventListener('click', toggle);
  document.querySelector('#reset').addEventListener('click', () => { setSeed(fixture.seed); canvas.focus({ preventScroll: true }); });
  slider.addEventListener('input', () => { playing = false; seek(slider.value); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { render(); start(); } });
  reduced.addEventListener('change', () => { stop(); if (reduced.matches) playing = false; render(); start(); });
  const resize = new ResizeObserver(() => {
    const next = field.clientWidth < 650;
    if (next !== mobile) { mobile = next; scene?.dispose(); scene = createScene(canvas, fixture, mobile); }
    render();
  }); resize.observe(field);
  window.addEventListener('pagehide', () => { stop(); input.dispose(); resize.disconnect(); }, { once: true });
  // Deliberately local prototype inspection API, also used by the capture helper.
  window.sunwashedStudy = {
    seek, setSeed, pause() { playing = false; stop(); render(); },
    get state() { return { seed: fixture.seed, at, playing, reduced: reduced.matches, frames, input: { ...input.aim }, ...sample(fixture, at) }; },
    metrics() { const summary = values => { const sorted = [...values].sort((a, b) => a - b); return { samples: sorted.length, median: sorted[Math.floor(sorted.length * .5)] ?? 0, p95: sorted[Math.floor(sorted.length * .95)] ?? 0, max: sorted.at(-1) ?? 0 }; }; return { drawMs: summary(draws), paintIntervalsMs: summary(intervals), frames, buffers: canvas.dataset.bufferSize, heap: performance.memory?.usedJSHeapSize }; },
  };
  field.dataset.ready = 'true';
} catch (error) {
  canvas.hidden = true; field.classList.remove('enhanced'); document.querySelector('.controls').hidden = true;
  document.querySelector('#notice').textContent = `The still is available, but the interactive study did not start. ${error.message}`;
  console.error(error);
}
