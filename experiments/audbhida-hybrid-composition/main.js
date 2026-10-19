import { createComposition, normalizeSeed, REVIEW_SEEDS } from './composition.js';
import { renderComposition } from './renderer.js';

const canvas = document.querySelector('canvas');
const form = document.querySelector('form');
const seedInput = document.querySelector('#seed');
const status = document.querySelector('[data-status]');
let scene = createComposition(new URL(location.href).searchParams.get('seed'));
let renders = 0;

function draw() {
  const width = Math.round(canvas.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 1.8));
  if (!renderComposition(canvas, scene, { width })) return;
  document.querySelector('figure').classList.add('enhanced');
  seedInput.value = scene.seed;
  renders++;
  document.querySelector('[data-seed]').textContent = scene.seed;
  status.textContent = `Seed ${scene.seed}. Static composition.`;
  document.querySelectorAll('[data-review-seed]').forEach(link => link.setAttribute('aria-current', link.dataset.reviewSeed === scene.seed ? 'true' : 'false'));
}
function select(seed) {
  const next = normalizeSeed(seed);
  scene = createComposition(next);
  const url = new URL(location.href); url.searchParams.set('seed', next);
  history.replaceState(null, '', url); draw();
}
form.addEventListener('submit', event => { event.preventDefault(); select(seedInput.value); });
document.querySelectorAll('[data-review-seed]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault(); select(link.dataset.reviewSeed);
}));
const resize = new ResizeObserver(() => {
  const expected = Math.max(240, Math.min(1530, Math.round(canvas.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 1.8))));
  if (canvas.width !== expected) draw();
});
resize.observe(canvas);
draw();

// Study inspection only. No production runtime imports or global frame owner.
window.hybridStudy = {
  select,
  renderAtWidth(width = 900) { renderComposition(canvas, scene, { width }); renders++; },
  get scene() { return scene; },
  get state() { return { seed: scene.seed, leaves: scene.leaves.length, branches: scene.branches.length, depthBands: scene.depthBands, renders, static: true, sound: false, grain: false, webgl: false }; },
  seeds: REVIEW_SEEDS,
  dispose() { resize.disconnect(); },
};
