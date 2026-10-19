/* Cel-shaded botanical forms for the static Audbhida poster study.
 * Units: length and width are Canvas world units; length includes petiole.
 */
export const LEAF_FAMILIES = Object.freeze([
  Object.freeze({ id: 0, name: 'soft ovate' }),
  Object.freeze({ id: 1, name: 'slender lanceolate' }),
  Object.freeze({ id: 2, name: 'lightly lobed obovate' }),
]);

const DEFAULT_PALETTE = Object.freeze({
  shadow: [61, 88, 59], body: [115, 151, 87], light: [177, 195, 127],
  accent: [151, 157, 96], accentShadow: [88, 105, 68], accentLight: [198, 195, 133],
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
}

function mix(a, b, amount) {
  const t = clamp(amount, 0, 1);
  return a.map((value, index) => Math.round(value + (b[index] - value) * t));
}

function color(rgb) {
  return `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`;
}

function resolvePalette(palette, accent, tone) {
  const source = palette || DEFAULT_PALETTE;
  const shadow = source.shadow || DEFAULT_PALETTE.shadow;
  const body = source.body || DEFAULT_PALETTE.body;
  const light = source.light || DEFAULT_PALETTE.light;
  const accentBody = source.accent || DEFAULT_PALETTE.accent;
  const accentShadow = source.accentShadow || DEFAULT_PALETTE.accentShadow;
  const accentLight = source.accentLight || DEFAULT_PALETTE.accentLight;
  if (accent) {
    return {
      body: mix(accentBody, accentLight, tone * 0.15),
      shade: mix(accentShadow, accentBody, 0.18 + tone * 0.12),
      light: mix(accentBody, accentLight, 0.60 + tone * 0.18),
      vein: mix(accentShadow, accentBody, 0.36),
    };
  }
  return {
    body: mix(shadow, body, 0.65 + tone * 0.22),
    shade: mix(shadow, body, 0.14 + tone * 0.12),
    light: mix(body, light, 0.50 + tone * 0.20),
    vein: mix(shadow, body, 0.36),
  };
}

function metrics(family, length, width, variant, fold) {
  const v = clamp(variant, 0, 1);
  const bend = clamp(fold, -1, 1);
  const base = length * 0.16;
  const tip = length * (0.95 + (v - 0.5) * 0.06);
  const slender = family === 1 ? 0.66 : family === 2 ? 1.06 : 1;
  const asym = (v - 0.5) * width * 0.13;
  const upper = width * 0.5 * (1.08 + v * 0.12) * slender * (1 + Math.max(0, bend) * 0.08);
  const lower = width * 0.5 * (1.02 + (1 - v) * 0.12) * slender * (1 + Math.max(0, -bend) * 0.07);
  return { base, tip, upper, lower, asym, variant: v, fold: bend };
}

function bladePath(ctx, family, m) {
  const { base: b, tip: t, upper: u, lower: d, asym } = m;
  const span = t - b;
  ctx.beginPath();
  ctx.moveTo(b, 0);
  if (family === 1) {
    // A slim leaf with a slight swept centerline and a long pointed end.
    ctx.bezierCurveTo(b + span * 0.22, -u * 0.48, b + span * 0.42, -u * 1.16 + asym * 0.12, t - span * 0.17, -u * 0.48 + asym * 0.35);
    ctx.quadraticCurveTo(t - span * 0.045, -u * 0.12 + asym * 0.26, t, 0.04 * d);
    ctx.quadraticCurveTo(t - span * 0.035, d * 0.10 + asym * 0.18, t - span * 0.17, d * 0.48 + asym * 0.12);
    ctx.bezierCurveTo(b + span * 0.43, d * 1.08, b + span * 0.19, d * 0.50, b, 0);
  } else if (family === 2) {
    // Obovate: a rounded shoulder beyond the middle, tapering into a soft point.
    ctx.bezierCurveTo(b + span * 0.20, -u * 0.38, b + span * 0.42, -u * 1.12, b + span * 0.64, -u * 1.00);
    ctx.quadraticCurveTo(b + span * 0.70, -u * 1.10, b + span * 0.75, -u * 0.94);
    ctx.bezierCurveTo(t - span * 0.15, -u * 0.70, t - span * 0.055, -u * 0.30, t, -u * 0.035);
    ctx.quadraticCurveTo(t - span * 0.01, d * 0.09, t - span * 0.075, d * 0.24);
    ctx.bezierCurveTo(t - span * 0.17, d * 0.65, b + span * 0.71, d * 1.02, b + span * 0.62, d * 0.91);
    ctx.quadraticCurveTo(b + span * 0.56, d * 1.04, b + span * 0.51, d * 0.91);
    ctx.bezierCurveTo(b + span * 0.34, d * 1.08, b + span * 0.19, d * 0.42, b, 0);
  } else {
    // Soft ovate with a petal-like point and a deliberately uneven shoulder.
    ctx.bezierCurveTo(b + span * 0.18, -u * 0.62, b + span * 0.45, -u * 1.14, t - span * 0.18, -u * 0.53 + asym * 0.22);
    ctx.quadraticCurveTo(t - span * 0.055, -u * 0.19 + asym * 0.15, t, 0.025 * u);
    ctx.quadraticCurveTo(t - span * 0.045, d * 0.17, t - span * 0.16, d * 0.50);
    ctx.bezierCurveTo(b + span * 0.45, d * 1.10, b + span * 0.18, d * 0.58, b, 0);
  }
  ctx.closePath();
}

function sideFacets(ctx, family, m, width, shade, light) {
  const b = m.base;
  const t = m.tip;
  const span = t - b;
  const u = m.upper;
  const d = m.lower;
  const side = m.fold >= 0 ? 1 : -1;
  const litSide = -side;

  // Extend both planes beyond the silhouette; the caller's blade clip makes
  // each fill meet the outer edge instead of reading as a floating patch.
  ctx.beginPath();
  ctx.moveTo(b - span * 0.08, 0);
  ctx.bezierCurveTo(b + span * 0.28, side * width * 0.025,
    b + span * 0.70, side * width * 0.11, t + span * 0.04, side * width * 0.035);
  ctx.lineTo(t + span * 0.04, side * width * 1.8);
  ctx.lineTo(b - span * 0.08, side * width * 1.8);
  ctx.closePath();
  ctx.fillStyle = color(shade);
  ctx.fill();

  // A broad, clean light facet reaches the opposite edge along the shoulder.
  ctx.beginPath();
  ctx.moveTo(b + span * 0.18, 0);
  ctx.bezierCurveTo(b + span * 0.38, litSide * width * 0.025,
    b + span * 0.73, litSide * width * 0.15, t + span * 0.025, litSide * width * 0.045);
  ctx.lineTo(t + span * 0.025, litSide * width * 1.8);
  ctx.lineTo(b + span * 0.18, litSide * width * 1.8);
  ctx.closePath();
  ctx.fillStyle = color(light);
  ctx.fill();

  if (Math.abs(m.fold) > 0.56) {
    ctx.beginPath();
    ctx.moveTo(b + span * 0.43, 0);
    ctx.quadraticCurveTo(b + span * 0.66, side * width * 0.17, t - span * 0.17, side * width * 0.12);
    ctx.quadraticCurveTo(b + span * 0.64, side * width * 0.08, b + span * 0.43, 0);
    ctx.closePath();
    ctx.fillStyle = color(m.fold > 0 ? light : shade);
    ctx.fill();
  }
}

function midrib(ctx, family, m, vein) {
  const { base, tip, upper, fold, variant } = m;
  ctx.beginPath();
  ctx.moveTo(base * 0.77, 0);
  ctx.bezierCurveTo(base + (tip - base) * 0.28, fold * upper * 0.05,
    base + (tip - base) * 0.66, (variant - 0.5) * upper * 0.09, tip - (tip - base) * 0.07, 0);
  ctx.strokeStyle = color(vein);
  ctx.lineWidth = family === 1 ? 0.56 : 0.68;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function tinyVeins(ctx, family, m, width, vein) {
  if (width < 28) return;
  ctx.strokeStyle = color(vein);
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 0.42;
  ctx.lineCap = 'round';
  const count = family === 1 ? 2 : 3;
  for (let i = 0; i < count; i += 1) {
    const f = 0.34 + i * 0.16;
    const x = m.base + (m.tip - m.base) * f;
    const end = x + (m.tip - m.base) * 0.13;
    const side = i % 2 === 0 ? -1 : 1;
    const y = side < 0 ? -m.upper * (1 - f * 0.30) : m.lower * (1 - f * 0.30);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (end - x) * 0.42, y * 0.48, end, y * 0.72);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Draw a deterministic leaf rooted at the caller's origin and facing +X. */
export function drawLeaf(ctx, leaf, palette = DEFAULT_PALETTE) {
  const family = clamp(Math.round(leaf.family), 0, 2);
  const length = clamp(leaf.length, 24, 78);
  const width = clamp(leaf.width, 10, 34);
  const tone = clamp(leaf.tone, 0, 1);
  const variant = clamp(leaf.variant, 0, 1);
  const fold = clamp(leaf.fold, -1, 1);
  const pitch = clamp(leaf.pitch, -1, 1);
  const colors = resolvePalette(palette, leaf.accent === true, tone);
  const m = metrics(family, length, width, variant, fold);

  ctx.save();
  ctx.rotate(Number.isFinite(leaf.angle) ? leaf.angle : 0);
  ctx.scale(1, 0.35 + 0.65 * Math.sqrt(1 - pitch * pitch));

  // Keep the attachment visibly connected to the blade base.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(m.base * 0.38, -fold * width * 0.018, m.base * 1.08, 0);
  ctx.strokeStyle = color(colors.vein);
  ctx.lineWidth = Math.max(0.8, width * 0.045);
  ctx.lineCap = 'round';
  ctx.stroke();

  bladePath(ctx, family, m);
  ctx.fillStyle = color(colors.body);
  ctx.fill();

  ctx.save();
  bladePath(ctx, family, m);
  ctx.clip();
  sideFacets(ctx, family, m, width, colors.shade, colors.light);
  ctx.restore();

  // One understated midrib keeps the surface readable; tiny veins are reserved for nearby large leaves.
  ctx.save();
  bladePath(ctx, family, m);
  ctx.clip();
  ctx.globalAlpha = 0.56;
  midrib(ctx, family, m, colors.vein);
  if (leaf.depth === 2) tinyVeins(ctx, family, m, width, colors.vein);
  ctx.restore();

  ctx.restore();
}
