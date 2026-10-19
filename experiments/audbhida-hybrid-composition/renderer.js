import { drawLeaf } from './botanicals.js';
import { pointOn } from './composition.js';

const WOOD = [
  { base: '#74877c', lit: '#a5afa0', dark: '#6c8175' },
  { base: '#515e4c', lit: '#829078', dark: '#3b4b3e' },
  { base: '#47513f', lit: '#7a856a', dark: '#334438' },
];

function drawWood(ctx, branch, scene) {
  const steps = branch.curves.length * 28, left = [], right = [], centers = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = pointOn(branch, t);
    const radius = (branch.tip + (branch.width - branch.tip) * (1 - t) ** 1.12) * .5;
    const nx = -Math.sin(p.angle), ny = Math.cos(p.angle);
    left.push([p.x + nx * radius, p.y + ny * radius]);
    right.push([p.x - nx * radius, p.y - ny * radius]);
    centers.push(p);
  }
  const palette = { ...WOOD[branch.depth], base: scene.palette.wood[branch.depth] };
  ctx.fillStyle = palette.base;
  ctx.beginPath();
  left.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  right.reverse().forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath(); ctx.fill();
  // Quiet authored surface planes. No cast shadow, sun pass or light transport.
  if (branch.width > 2.4) {
    ctx.beginPath();
    left.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    for (let i = centers.length - 1; i >= 0; i--) {
      const p = centers[i], edge = left[i];
      ctx.lineTo(p.x * .72 + edge[0] * .28, p.y * .72 + edge[1] * .28);
    }
    ctx.closePath(); ctx.fillStyle = palette.lit; ctx.globalAlpha = .30; ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** One deterministic draw. No frame loop, scheduling, audio or WebGL allocation. */
export function renderComposition(canvas, scene, options = {}) {
  const backingWidth = Math.max(240, Math.min(1530, Math.round(options.width || 900)));
  canvas.width = backingWidth;
  canvas.height = Math.round(backingWidth * scene.height / scene.width);
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return false;
  const sx = canvas.width / scene.width, sy = canvas.height / scene.height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.fillStyle = scene.background; ctx.fillRect(0, 0, scene.width, scene.height);
  for (let depth = 0; depth < scene.depthBands; depth++) {
    for (const branch of scene.branches) if (branch.depth === depth) drawWood(ctx, branch, scene);
    for (const leaf of scene.leaves) {
      if (leaf.depth !== depth) continue;
      ctx.save(); ctx.translate(leaf.x, leaf.y);
      // Distant material is lower contrast. This is illustration, not transmission.
      ctx.globalAlpha = depth === 0 ? .86 : 1;
      drawLeaf(ctx, leaf, scene.palette); ctx.restore();
    }
  }
  return true;
}
