import { createComposition, normalizeSeed, REVIEW_SEEDS } from './composition.js';
import { renderComposition } from './renderer.js';
import { COLORWAYS, normalizeColorway } from './colorways.js';

const canvas = document.querySelector('canvas');
const form = document.querySelector('form');
const seedInput = document.querySelector('#seed');
const status = document.querySelector('[data-status]');
const params = new URL(location.href).searchParams;
let colorway = normalizeColorway(params.get('colorway'));
let scene = createComposition(params.get('seed'), colorway);
let renders = 0;

function draw() {
  const width = Math.round(canvas.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 1.8));
  if (!renderComposition(canvas, scene, { width })) return;
  document.querySelector('figure').classList.add('enhanced');
  seedInput.value = scene.seed;
  renders++;
  document.querySelector('[data-seed]').textContent = scene.seed;
  status.textContent = `Seed ${scene.seed}. ${COLORWAYS[colorway].name}. Static composition.`;
  document.querySelectorAll('[data-review-seed]').forEach(link => link.setAttribute('aria-current', link.dataset.reviewSeed === scene.seed ? 'true' : 'false'));
  document.querySelectorAll('[data-colorway]').forEach(link => {
    link.setAttribute('aria-current', link.dataset.colorway === colorway ? 'true' : 'false');
    link.href = `?seed=${scene.seed}&colorway=${link.dataset.colorway}`;
  });
  document.querySelector('[data-colorway-name]').textContent = COLORWAYS[colorway].name;
  document.querySelector('[data-compare]').href = `compare.html?seed=${scene.seed}`;
}
function select(seed) {
  const next = normalizeSeed(seed);
  scene = createComposition(next, colorway);
  const url = new URL(location.href); url.searchParams.set('seed', next); url.searchParams.set('colorway', colorway);
  history.replaceState(null, '', url); draw();
}
function setColorway(value) { colorway = normalizeColorway(value); select(scene.seed); }
form.addEventListener('submit', event => { event.preventDefault(); select(seedInput.value); });
document.querySelectorAll('[data-review-seed]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault(); select(link.dataset.reviewSeed);
}));
document.querySelectorAll('[data-colorway]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); setColorway(link.dataset.colorway); }));
const resize = new ResizeObserver(() => {
  const expected = Math.max(240, Math.min(1530, Math.round(canvas.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 1.8))));
  if (canvas.width !== expected) draw();
});
resize.observe(canvas);
draw();

// Study inspection only. No production runtime imports or global frame owner.
window.hybridStudy = {
  select,
  setColorway,
  renderAtWidth(width = 900) { renderComposition(canvas, scene, { width }); renders++; },
  get scene() { return scene; },
  get state() { return { seed: scene.seed, colorway, leaves: scene.leaves.length, branches: scene.branches.length, depthBands: scene.depthBands, renders, static: true, sound: false, grain: false, webgl: false }; },
  seeds: REVIEW_SEEDS,
  dispose() { resize.disconnect(); },
};
