import { createGarden, feedGarden, growthProgress, type GardenState } from './garden.ts';
import { glyphGeometry } from './glyphs.ts';
import type { SignalEvent } from './generator.ts';
import type { SignalState } from './store.ts';
import { branchCurve } from './curves.ts';

const ink = '#171714';
const tone = (layer: string) => layer === 'body' ? '#81736e' : layer === 'grain' ? '#6b8a70' : ink;
const point = (x: number, y: number, width: number, height: number) => ({ x: 16 + x / 1000 * (width - 32), y: 12 + y / 500 * (height - 40) });
export function nodePosition(garden: GardenState, index: number, width: number, height: number) {
  const node = garden.nodes[index]; return node ? point(node.x, node.y, width, height) : null;
}
const f = (n: number) => n.toFixed(2);

/** Static fallback and export use the same persistent topology as the live field. */
export function gardenSVG(garden: GardenState, at = Infinity): string {
  // Group curves by (tone, width) so one SVG element can carry many strokes;
  // M-gap subpaths render identically to separate paths with far fewer nodes.
  const strokes = new Map<string, { tone: string; width: string; d: string[] }>();
  for (const node of garden.nodes.slice(1)) {
    const p = growthProgress(node, at); if (!p) continue;
    const curve = branchCurve(garden.nodes[node.parent!], node, p);
    const stroke = tone(node.layer), width = f(node.thickness);
    const key = stroke + '|' + width;
    const entry = strokes.get(key) ?? { tone: stroke, width, d: [] };
    entry.d.push(`M${f(curve.start.x)} ${f(curve.start.y)}C${f(curve.c1.x)} ${f(curve.c1.y)} ${f(curve.c2.x)} ${f(curve.c2.y)} ${f(curve.end.x)} ${f(curve.end.y)}`);
    strokes.set(key, entry);
  }
  const segments = [...strokes.values()].map(stroke =>
    `<g stroke="${stroke.tone}" stroke-width="${stroke.width}"><path d="${stroke.d.join('')}"/></g>`
  ).join('');
  const leaves = garden.leaves.filter(leaf => leaf.born <= at).map(leaf => {
    const node = garden.nodes[leaf.node], x = node.x + Math.cos(leaf.angle) * leaf.length, y = node.y + Math.sin(leaf.angle) * leaf.length;
    if (leaf.kind === 'spore') return `<circle cx="${f(x)}" cy="${f(y)}" r="1.4" fill="#6b8a70"/>`;
    return `<path d="M${f(node.x)} ${f(node.y)}Q${f(x + Math.sin(leaf.angle) * 4)} ${f(y - Math.cos(leaf.angle) * 4)} ${f(x)} ${f(y)}Q${f(x - Math.sin(leaf.angle) * 3)} ${f(y + Math.cos(leaf.angle) * 3)} ${f(node.x)} ${f(node.y)}" stroke="#6b8a70" fill="#a8c4ad" fill-opacity=".2"/>`;
  }).join('');
  const buds = garden.nodes.filter(node => !node.children && node.born <= at).map(node => `<circle cx="${f(node.x)}" cy="${f(node.y)}" r="${node.trunk ? 3 : 2}" fill="${ink}"/>`).join('');
  // The custom anchor is instrumentation at the root; it never morphs into a plant.
  const root = `<g transform="translate(53 268)" stroke="${ink}" stroke-width="1.2">${glyphGeometry('anchor', 0).map(mark => `<path d="${mark.d}" fill="${mark.fill ? ink : 'none'}"/>`).join('')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 500" role="img" aria-label="A grown signal: ${garden.nodes.length - 1} connected segments and ${garden.leaves.length} leaves, fed by musical events"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${segments}${leaves}</g>${buds}${root}</svg>`;
}
export function scoreSVG(events: SignalEvent[], state: SignalState): string {
  const garden = createGarden(state.seed);
  for (const event of events) feedGarden(garden, event, event.step * 60 / state.bpm / 4, state);
  return gardenSVG(garden);
}

export function drawGarden(canvas: HTMLCanvasElement, garden: GardenState, at: number, reduced = false, selectedEvent?: string, aim?: {step: number; midi: number}) {
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, width < 600 ? 1.5 : 2);
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  garden.nodes.forEach((node, index) => {
    if (node.parent === null) return;
    const progress = growthProgress(node, at, reduced); if (!progress) return;
    const curve = branchCurve(garden.nodes[node.parent], node, progress);
    const a = point(curve.start.x, curve.start.y, width, height), b = point(curve.end.x, curve.end.y, width, height);
    const c1 = point(curve.c1.x, curve.c1.y, width, height), c2 = point(curve.c2.x, curve.c2.y, width, height);
    ctx.strokeStyle = selectedEvent === node.eventId ? '#315bd6' : tone(node.layer);
    ctx.globalAlpha = node.trunk ? .7 : .78;
    ctx.lineWidth = Math.max(.65, node.thickness * (width < 600 ? .65 : .8));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, b.x, b.y); ctx.stroke();
    if (!node.children && progress === 1) {
      ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(b.x, b.y, node.trunk ? 2.4 : 1.7, 0, Math.PI * 2); ctx.fill();
    }
    if (!reduced && at >= node.born && at - node.born < .28 && index % 3 === 0) {
      ctx.fillStyle = '#315bd6'; ctx.beginPath(); ctx.arc(b.x, b.y, 2.3, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.globalAlpha = .85;
  for (const leaf of garden.leaves) {
    if (at < leaf.born) continue;
    const node = garden.nodes[leaf.node], a = point(node.x, node.y, width, height);
    const progress = reduced ? 1 : Math.min(1, (at - leaf.born) / .4);
    const b = point(node.x + Math.cos(leaf.angle) * leaf.length * progress, node.y + Math.sin(leaf.angle) * leaf.length * progress, width, height);
    ctx.strokeStyle = '#6b8a70'; ctx.fillStyle = '#a8c4ad'; ctx.lineWidth = .75;
    ctx.beginPath();
    if (leaf.kind === 'spore') { ctx.arc(b.x, b.y, 1.2, 0, Math.PI * 2); ctx.fill(); }
    else {
      ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(b.x + Math.sin(leaf.angle) * 3, b.y - Math.cos(leaf.angle) * 3, b.x, b.y);
      ctx.quadraticCurveTo(b.x - Math.sin(leaf.angle) * 2, b.y + Math.cos(leaf.angle) * 2, a.x, a.y); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  const root = point(65, 280, width, height);
  ctx.save(); ctx.translate(root.x - 8, root.y - 8); ctx.scale(2 / 3, 2 / 3);
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 1.4;
  for (const mark of glyphGeometry('anchor', 0)) { const path = new Path2D(mark.d); mark.fill ? ctx.fill(path) : ctx.stroke(path); }
  ctx.restore();
  if (aim) {
    const p = point(65 + aim.step / 63 * 850, 280 - (aim.midi - 72) * 8, width, height);
    ctx.strokeStyle = '#315bd6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#6b685f'; ctx.font = '10px Consolas, monospace';
  ctx.fillText(`${String(garden.nodes.length - 1).padStart(3, '0')} segments${garden.nodes.length >= garden.cap ? ' / mature' : ''}`, 16, height - 8);
}
