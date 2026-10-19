import { createComposition, normalizeSeed } from './composition.js';
import { renderComposition } from './renderer.js';

const seed = normalizeSeed(new URL(location.href).searchParams.get('seed'));
document.querySelector('#seed').value = seed;
document.querySelector('[data-back]').href = `index.html?seed=${seed}`;
const entries = [...document.querySelectorAll('figure[data-colorway]')].map(figure => ({
  figure, canvas: figure.querySelector('canvas'), scene: createComposition(seed, figure.dataset.colorway),
}));
for (const entry of entries) entry.figure.querySelector('a').href = `index.html?seed=${seed}&colorway=${entry.scene.colorway}`;
function draw(entry) {
  const width = Math.round(entry.canvas.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 1.8));
  if (renderComposition(entry.canvas, entry.scene, { width })) entry.figure.classList.add('enhanced');
}
const resize = new ResizeObserver(records => {
  for (const record of records) {
    const entry = entries.find(entry => entry.canvas === record.target);
    const width = Math.max(240, Math.min(1530, Math.round(record.contentRect.width * Math.min(devicePixelRatio || 1, 1.8))));
    if (entry.canvas.width !== width) draw(entry);
  }
});
for (const entry of entries) { draw(entry); resize.observe(entry.canvas); }
window.hybridComparison = { seed, scenes: entries.map(entry => entry.scene), static: true, dispose() { resize.disconnect(); } };
