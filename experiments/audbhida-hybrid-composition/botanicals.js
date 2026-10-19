/* Deterministic, painterly leaf forms for the static Audbhida poster study.
 * Units: length and width are Canvas world units; length includes petiole.
 */
export const LEAF_FAMILIES = Object.freeze([
  Object.freeze({ id: 0, name: 'soft ovate' }),
  Object.freeze({ id: 1, name: 'slender lanceolate' }),
  Object.freeze({ id: 2, name: 'lightly lobed obovate' }),
]);

const PALETTES = [
  { shadow: [55, 78, 55], body: [105, 132, 83], light: [177, 190, 132] },
  { shadow: [49, 78, 61], body: [94, 126, 91], light: [164, 185, 132] },
  { shadow: [69, 83, 53], body: [121, 137, 82], light: [190, 190, 126] },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
}

function colorAt(rgb, amount) {
  const factor = clamp(amount, 0, 1);
  return `rgb(${rgb.map((channel) => Math.round(channel * factor)).join(' ')})`;
}

function mix(a, b, t) {
  const amount = clamp(t, 0, 1);
  return a.map((value, index) => Math.round(value + (b[index] - value) * amount));
}

function shapeMetrics(family, length, width, variant, fold) {
  const f = clamp(variant, 0, 1);
  const curl = clamp(fold, -1, 1);
  const bladeStart = length * 0.155;
  const tip = length * (0.955 + (f - 0.5) * 0.045);
  const halfWidth = width * 0.5;
  const slenderness = family === 1 ? 0.73 : 1;
  const upper = halfWidth * (1.12 + f * 0.12) * slenderness * (1 + Math.max(0, curl) * 0.08);
  const lower = halfWidth * (1.02 + (1 - f) * 0.19) * slenderness * (1 + Math.max(0, -curl) * 0.07);
  return { bladeStart, tip, halfWidth, upper, lower, curl, f };
}

function traceBlade(ctx, family, m) {
  const { bladeStart: s, tip, upper: u, lower: d, f } = m;
  const skew = (f - 0.5) * 0.17;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  if (family === 1) {
    ctx.bezierCurveTo(s + (tip - s) * 0.24, -u * 0.78, tip - (tip - s) * 0.23, -u * 0.90, tip, -0.018 * u);
    ctx.quadraticCurveTo(tip + (tip - s) * 0.012, 0.025 * d, tip - 0.012 * (tip - s), 0.06 * d);
    ctx.bezierCurveTo(tip - (tip - s) * 0.25, d * 0.88, s + (tip - s) * 0.28, d * 0.68, s, 0);
  } else if (family === 2) {
    // The obovate blade is broadest beyond its midpoint, then ends in a soft blunt tip.
    ctx.bezierCurveTo(s + (tip - s) * 0.22, -u * 0.40, s + (tip - s) * 0.43, -u * (1.18 + skew), s + (tip - s) * 0.64, -u * 1.04);
    ctx.quadraticCurveTo(s + (tip - s) * 0.70, -u * 1.15, s + (tip - s) * 0.75, -u * 0.99);
    ctx.bezierCurveTo(tip - (tip - s) * 0.14, -u * 0.76, tip - (tip - s) * 0.045, -u * 0.31, tip, -0.10 * u);
    ctx.quadraticCurveTo(tip + (tip - s) * 0.008, 0.01 * d, tip - 0.018 * (tip - s), 0.11 * d);
    ctx.bezierCurveTo(tip - (tip - s) * 0.06, d * 0.36, tip - (tip - s) * 0.19, d * 0.77, s + (tip - s) * 0.72, d * 0.98);
    ctx.quadraticCurveTo(s + (tip - s) * 0.66, d * 1.13, s + (tip - s) * 0.60, d * 0.99);
    ctx.bezierCurveTo(s + (tip - s) * 0.39, d * (1.17 - skew), s + (tip - s) * 0.20, d * 0.43, s, 0);
  } else {
    ctx.bezierCurveTo(s + (tip - s) * 0.16, -u * 0.73, s + (tip - s) * 0.44, -u * (1.18 + skew), tip - (tip - s) * 0.17, -u * 0.58);
    ctx.quadraticCurveTo(tip - (tip - s) * 0.065, -u * 0.20, tip, -0.018 * u);
    ctx.quadraticCurveTo(tip + (tip - s) * 0.012, 0.025 * d, tip - 0.012 * (tip - s), 0.06 * d);
    ctx.bezierCurveTo(tip - (tip - s) * 0.15, d * 0.55, s + (tip - s) * 0.44, d * (1.09 - skew), s, 0);
  }
  ctx.closePath();
}

function drawVeins(ctx, family, m, length, width) {
  const s = m.bladeStart;
  const tip = m.tip;
  const veinEnd = tip - (family === 1 ? length * 0.06 : length * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(54, 79, 57, 0.24)';
  ctx.lineWidth = Math.max(0.32, width * 0.014);
  ctx.beginPath();
  ctx.moveTo(length * 0.105, 0);
  ctx.bezierCurveTo(s + length * 0.22, -m.upper * 0.04, s + (tip - s) * 0.64, m.curl * width * 0.045, veinEnd, -m.upper * 0.02);
  ctx.stroke();

  if (width < 19) return;
  const count = family === 1 ? 2 : 3;
  ctx.strokeStyle = 'rgba(54, 79, 57, 0.16)';
  ctx.lineWidth = Math.max(0.22, width * 0.008);
  for (let index = 0; index < count; index += 1) {
    const t = 0.27 + index * (0.55 / (count - 1));
    const x = s + (tip - s) * t;
    const taper = 1 - t * 0.52;
    const side = index % 2 === 0 ? -1 : 1;
    const edgeY = side < 0 ? -m.upper * taper : m.lower * taper;
    const endX = x + (tip - s) * (0.15 - t * 0.035);
    ctx.beginPath();
    ctx.moveTo(x, m.curl * width * 0.012);
    ctx.quadraticCurveTo(x + (endX - x) * 0.46, edgeY * 0.45, endX, edgeY * 0.86);
    ctx.stroke();
  }
}

/** Draw a leaf with its petiole rooted at the caller's origin, facing +X. */
export function drawLeaf(ctx, leaf) {
  const family = clamp(Math.round(leaf.family), 0, 2);
  const length = clamp(leaf.length, 24, 78);
  const width = clamp(leaf.width, 10, 34);
  const tone = clamp(leaf.tone, 0, 1);
  const variant = clamp(leaf.variant, 0, 1);
  const fold = clamp(leaf.fold, -1, 1);
  const pitch = clamp(leaf.pitch, -1, 1);
  const palette = PALETTES[family];
  const m = shapeMetrics(family, length, width, variant, fold);
  const shade = mix(palette.shadow, palette.body, 0.22 + tone * 0.20);
  const body = mix(palette.body, palette.light, tone * 0.26);
  const highlight = mix(palette.light, [218, 216, 164], tone * 0.30);
  const petioleColor = colorAt(mix(palette.shadow, palette.body, 0.55 + tone * 0.12), 1);

  ctx.save();
  ctx.rotate(Number.isFinite(leaf.angle) ? leaf.angle : 0);
  ctx.scale(1, 0.35 + 0.65 * Math.sqrt(1 - pitch * pitch));

  // A fine petiole remains visible between attachment and blade.
  ctx.lineCap = 'round';
  ctx.strokeStyle = petioleColor;
  ctx.lineWidth = Math.max(0.8, width * 0.052);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.075, -fold * width * 0.035, length * 0.17, 0);
  ctx.stroke();

  traceBlade(ctx, family, m);
  const wash = ctx.createLinearGradient(m.bladeStart, -m.upper * 0.75, m.tip, m.lower * 0.72);
  wash.addColorStop(0, colorAt(shade, 1));
  wash.addColorStop(0.34, colorAt(body, 1));
  wash.addColorStop(0.72, colorAt(mix(body, highlight, 0.40), 1));
  wash.addColorStop(1, colorAt(mix(shade, body, 0.6), 1));
  ctx.fillStyle = wash;
  ctx.fill();

  // A cross-blade wash gives the lamina a quiet raised center and softer margins.
  ctx.save();
  traceBlade(ctx, family, m);
  ctx.clip();
  const plane = ctx.createLinearGradient(m.bladeStart, -m.upper * 0.82, m.bladeStart, m.lower * 0.82);
  plane.addColorStop(0, 'rgba(43, 66, 48, 0.12)');
  plane.addColorStop(0.42, 'rgba(235, 229, 184, 0.12)');
  plane.addColorStop(0.58, 'rgba(235, 229, 184, 0.08)');
  plane.addColorStop(1, 'rgba(43, 66, 48, 0.12)');
  ctx.fillStyle = plane;
  ctx.fillRect(m.bladeStart, -width, length, width * 2);
  ctx.restore();

  drawVeins(ctx, family, m, length, width);
  // One folded plane appears only at stronger folds, like a turned leaf edge.
  if (Math.abs(fold) > 0.58) {
    const side = fold > 0 ? -1 : 1;
    ctx.save();
    traceBlade(ctx, family, m);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(length * 0.30, 0);
    ctx.quadraticCurveTo(length * 0.62, side * width * 0.08, length * 0.83, side * width * 0.31);
    ctx.quadraticCurveTo(length * 0.57, side * width * 0.27, length * 0.30, 0);
    ctx.closePath();
    ctx.fillStyle = fold > 0 ? 'rgba(45, 70, 52, 0.20)' : 'rgba(236, 226, 171, 0.18)';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
