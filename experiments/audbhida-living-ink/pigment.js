import { stream } from './prng.js';
import { blueSpring } from './palettes.js';

// Every contour and deposit is addressed by the mark, never by the frame.
// paintMark is an absolute presentation of progress: callers clear their wet
// overlay before drawing, then commit the identical progress=1 result once.
const TAU = Math.PI * 2;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, t) => a + (b - a) * t;

function point(curve, t) {
  const u = 1 - t;
  return {
    x: u ** 3 * curve[0] + 3 * u * u * t * curve[2] + 3 * u * t * t * curve[4] + t ** 3 * curve[6],
    y: u ** 3 * curve[1] + 3 * u * u * t * curve[3] + 3 * u * t * t * curve[5] + t ** 3 * curve[7],
    dx: 3 * u * u * (curve[2] - curve[0]) + 6 * u * t * (curve[4] - curve[2]) + 3 * t * t * (curve[6] - curve[4]),
    dy: 3 * u * u * (curve[3] - curve[1]) + 6 * u * t * (curve[5] - curve[3]) + 3 * t * t * (curve[7] - curve[5]),
  };
}

function curveFor(mark, r, length, width) {
  if (mark.path?.length === 8) {
    const c = Math.cos(mark.angle || 0), s = Math.sin(mark.angle || 0), local = [];
    for (let i = 0; i < 8; i += 2) {
      const x = mark.path[i] - mark.x, y = mark.path[i + 1] - mark.y;
      local.push(x * c + y * s, -x * s + y * c);
    }
    return local;
  }
  const bend = (r() - .5) * Math.max(width * 1.6, length * .13);
  return [0, 0, length * .29, bend, length * .72, bend * (.5 + r()), length, (r() - .5) * width * .5];
}

function ribbon(ctx, curve, width, shape, progress, alpha, color, options = {}) {
  if (progress <= 0 || alpha <= 0) return;
  const steps = 28, left = [], right = [], amount = Math.max(2, Math.ceil(steps * progress));
  const swell = options.swell ?? 1, offset = options.offset ?? 0;
  for (let i = 0; i <= amount; i++) {
    const t = progress * i / amount, p = point(curve, t), d = Math.hypot(p.dx, p.dy) || 1;
    const f = t * steps, a = Math.floor(f), b = Math.min(steps, a + 1);
    const irregularity = mix(shape[a], shape[b], f - a);
    const taper = options.leaf
      ? Math.max(.012, Math.sin(Math.PI * t) ** (.62 + options.leaf * .13))
      : Math.max(.08, Math.sin(Math.PI * (.025 + t * .95)) ** .35);
    const w = width * .5 * taper * irregularity * swell;
    const nx = -p.dy / d, ny = p.dx / d;
    // Misregistered shoulders retain the brush's direction without a vector outline.
    left.push([p.x + nx * (w * (1 + offset)), p.y + ny * (w * (1 + offset))]);
    right.push([p.x - nx * (w * (1 - offset)), p.y - ny * (w * (1 - offset))]);
  }
  ctx.beginPath();
  ctx.moveTo(...left[0]);
  for (let i = 1; i < left.length; i++) ctx.lineTo(...left[i]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(...right[i]);
  ctx.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill();
}

function shapeNoise(r) {
  // Broad pressure changes, with only two small dry nicks. Independent noise
  // at every vertex made the first capture's shoulders look uniformly serrated.
  const anchors = Array.from({ length: 7 }, () => .73 + r() * .5);
  const nicks = [5 + Math.floor(r() * 8), 16 + Math.floor(r() * 8)];
  const values = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28 * 6, a = Math.min(5, Math.floor(t));
    const fade = .5 - Math.cos((t - a) * Math.PI) * .5;
    values.push(mix(anchors[a], anchors[a + 1], fade) * (nicks.includes(i) ? .86 : 1));
  }
  return values;
}

function pool(ctx, x, y, rx, ry, angle, alpha, color, r) {
  const radii = Array.from({ length: 14 }, () => .76 + r() * .4);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let i = 0; i < radii.length; i++) {
    const a = i / radii.length * TAU;
    const px = Math.cos(a) * rx * radii[i], py = Math.sin(a) * ry * radii[i];
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fill();
  ctx.restore();
}

function pooledDeposits(ctx, curve, width, r, progress, alpha, color, leaf = false) {
  const count = leaf ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const t = .17 + r() * .59, side = (r() - .5) * .48;
    const p = point(curve, t), d = Math.hypot(p.dx, p.dy) || 1;
    const envelope = leaf ? Math.sin(Math.PI * t) ** .7 : .8;
    const x = p.x - p.dy / d * side * width * envelope;
    const y = p.y + p.dx / d * side * width * envelope;
    const rx = width * (.12 + r() * .15), ry = width * (.065 + r() * .09);
    const tilt = Math.atan2(p.dy, p.dx) + (r() - .5) * .6;
    const opacity = alpha * (.21 + r() * .2) * clamp((progress - t) * 8);
    pool(ctx, x, y, rx, ry, tilt, opacity, color, r);
    // A few deposits approach a useful size at normal view; most remain tiny.
    // Their distribution stays attached to a local pigment concentration.
    for (let j = 0; j < 7; j++) {
      const a = r() * TAU, distance = .65 + r() * .7, radius = .22 + r() ** 3 * .72;
      const gx = x + Math.cos(a) * rx * distance;
      const gy = y + Math.sin(a) * ry * distance;
      ctx.globalAlpha = opacity * (.3 + r() * .55);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(gx, gy, radius, radius * .65, tilt, 0, TAU);
      ctx.fill();
    }
  }
}

function line(ctx, curve, from, to, width, alpha, color, offset = 0) {
  if (to <= from) return;
  ctx.beginPath();
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const p = point(curve, mix(from, to, i / steps)), d = Math.hypot(p.dx, p.dy) || 1;
    const x = p.x - p.dy / d * offset, y = p.y + p.dx / d * offset;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function deposits(ctx, curve, width, r, progress, alpha, color, count, leaf = false) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const t = .025 + r() * .95, across = (r() - .5) * 1.05;
    const radius = .16 + r() * Math.min(.72, width * .065);
    const opacity = (.1 + r() * .65) * alpha;
    if (t > progress) continue;
    const p = point(curve, t), d = Math.hypot(p.dx, p.dy) || 1;
    const envelope = leaf ? Math.sin(Math.PI * t) ** .7 : .8;
    const offset = across * width * envelope;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(p.x - p.dy / d * offset, p.y + p.dx / d * offset, radius, radius * .65, Math.atan2(p.dy, p.dx), 0, TAU);
    ctx.fill();
  }
}

function brush(ctx, mark, progress, color, alpha, r, leaf = false) {
  const length = mark.length || (leaf ? 35 : 70), width = mark.width || (leaf ? 16 : 2);
  const curve = curveFor(mark, r, length, width), shape = shapeNoise(r), leafKind = leaf ? 1 + Math.floor(r() * 3) : 0;
  ribbon(ctx, curve, width, shape, progress, alpha * .07, color, { swell: 1.4, leaf: leafKind });
  ribbon(ctx, curve, width, shape, progress, alpha * .18, color, { swell: 1.08, offset: -.06, leaf: leafKind });
  ribbon(ctx, curve, width, shape, progress, alpha * .31, color, { swell: .86, offset: .08, leaf: leafKind });
  // A second narrow pass sits to one side. It reads as pooled pigment rather
  // than a dark contour drawn around the whole leaf.
  ribbon(ctx, curve, width, shape, progress, alpha * .2, color, { swell: .46, offset: -.37, leaf: leafKind });
  const gaps = leaf ? 4 : 6;
  for (let i = 0; i < gaps; i++) {
    const start = .045 + i / gaps * .88 + r() * .035;
    const end = Math.min(progress, start + .045 + r() * .09);
    const offset = (r() - .5) * width * (leaf ? .35 : .5);
    line(ctx, curve, start, end, Math.max(.12, width * (leaf ? .018 : .085)), alpha * (.13 + r() * .2), color, offset);
  }
  pooledDeposits(ctx, curve, width, r, progress, alpha, color, leaf);
  deposits(ctx, curve, width, r, progress, alpha * .5, color, leaf ? 28 : 15, leaf);
  if (leaf) {
    // One incomplete shoulder has a narrow concentration; the opposite edge
    // stays pale. This gives ink a side without drawing an icon-like outline.
    line(ctx, curve, .26, Math.min(progress, .46), .5, alpha * .23, color, width * .29);
    line(ctx, curve, .59, Math.min(progress, .72), .35, alpha * .2, color, -width * .26);
    // The vein is broken and low contrast; no closed leaf outline is drawn.
    line(ctx, curve, .05, Math.min(progress, .42), .35, alpha * .21, color, -.25);
    line(ctx, curve, .48, Math.min(progress, .85), .24, alpha * .15, color, .1);
  }
}

function stain(ctx, length, width, r, progress, color, alpha, centered = false) {
  const n = 26, lobes = [];
  const cx = centered ? 0 : length * .45;
  const rx = length * .5, ry = width * .5;
  for (let i = 0; i < n; i++) lobes.push(.83 + r() * .24);
  const tilt = (r() - .5) * .24;
  // A small wet footprint enlarges toward the final contour. Its irregular
  // bleed remains local and is never a whole-canvas blur or diffusion pass.
  const wet = .8 + Math.sqrt(progress) * .2;
  for (const pass of [
    { scale: 1.12, opacity: .065, dx: -.7, dy: .2 },
    { scale: 1.035, opacity: .12, dx: .4, dy: -.3 },
    { scale: .94, opacity: .21, dx: 0, dy: 0 },
  ]) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      const x = cx + Math.cos(a) * rx * lobes[i] * pass.scale * wet;
      const y = Math.sin(a) * ry * lobes[i] * pass.scale * wet + Math.sin(a * 3 + tilt) * width * .035;
      if (i) ctx.lineTo(x + pass.dx, y + pass.dy); else ctx.moveTo(x + pass.dx, y + pass.dy);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha * pass.opacity * Math.min(1, progress * 4);
    ctx.fill();
  }
  // Concentration gathers in two incomplete edge arcs, never a uniform rim.
  for (let arc = 0; arc < 2; arc++) {
    const first = Math.floor(r() * n), span = 3 + Math.floor(r() * 5);
    ctx.beginPath();
    for (let i = 0; i <= span; i++) {
      const j = (first + i) % n, a = j / n * TAU;
      const x = cx + Math.cos(a) * rx * lobes[j] * .96 * wet;
      const y = Math.sin(a) * ry * lobes[j] * .96 * wet;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.lineWidth = .35 + r() * .45;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * .25 * progress;
    ctx.stroke();
  }
  // Local pools are darker than the wash, while the large body remains
  // transparent. Unequal patch sizes keep this from becoming a filled ellipse.
  for (let i = 0; i < 3; i++) {
    const x = cx + (r() - .5) * length * .65, y = (r() - .5) * width * .48;
    const px = length * (.045 + r() * .09), py = width * (.07 + r() * .1);
    const a = (r() - .5) * .8;
    pool(ctx, x, y, px, py, a, alpha * (.12 + r() * .15) * progress, color, r);
  }
  for (let i = 0; i < 54; i++) {
    const a = r() * TAU, distance = Math.sqrt(r()), radius = .18 + r() ** 3 * 1.05;
    const x = cx + Math.cos(a) * rx * distance * .9, y = Math.sin(a) * ry * distance * .9;
    const opacity = alpha * (.06 + r() * .25) * progress;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * .7, a, 0, TAU);
    ctx.fill();
  }
}

function grain(ctx, mark, progress, color, alpha, r) {
  const length = mark.length || 16, width = mark.width || 7, count = 18 + Math.floor(r() * 18);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = r() * length, taper = Math.sin(Math.PI * x / length) * .6 + .2;
    const y = (r() - .5) * width * taper, radius = .16 + r() ** 3 * .65;
    const opacity = alpha * (.1 + r() * .7);
    const aspect = 1 + r(), angle = (r() - .5) * .8;
    if (i / count > progress) continue;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * aspect, radius * .6, angle, 0, TAU);
    ctx.fill();
  }
}

function bud(ctx, mark, progress, color, alpha, r) {
  const length = mark.length || 11, width = mark.width || 8;
  ctx.save();
  ctx.translate(length * .16, 0);
  stain(ctx, length * .7, width, r, progress, color, alpha * .8);
  const c = [0, 0, length * .4, -width * .55, length * .83, -width * .1, length * .88, 0];
  line(ctx, c, 0, progress, .65, alpha * .4, color);
  ctx.restore();
}

function flower(ctx, mark, progress, color, alpha, r, palette) {
  const diameter = mark.length || 42, across = mark.width || diameter;
  const count = 4 + Math.floor(r() * 3), twist = r() * TAU;
  // The first phase is unresolved pigment at the center. The same footprint
  // separates into open lobes; there is no complete sprite switched in.
  stain(ctx, diameter * .28, across * .24, r, Math.min(1, progress * 2.5), color, alpha * .65, true);
  for (let i = 0; i < count; i++) {
    const angle = twist + i / count * TAU + (r() - .5) * .2;
    const petalLength = diameter * (.35 + r() * .13);
    const petalWidth = across * (.19 + r() * .07);
    const lag = i / count * .15, reveal = clamp((progress - lag) / (1 - lag));
    const curve = [diameter * .025, 0, petalLength * .25, -petalWidth * .13, petalLength * .72, petalWidth * .17, petalLength, (r() - .5) * petalWidth * .18];
    const shape = shapeNoise(r);
    ctx.save();
    ctx.rotate(angle);
    ribbon(ctx, curve, petalWidth, shape, reveal, alpha * .055, color, { swell: 1.35, leaf: 1 });
    ribbon(ctx, curve, petalWidth, shape, reveal, alpha * .2, color, { swell: 1.04, offset: .1, leaf: 1 });
    ribbon(ctx, curve, petalWidth, shape, reveal, alpha * .22, color, { swell: .77, offset: -.17, leaf: 1 });
    pooledDeposits(ctx, curve, petalWidth, r, reveal, alpha * .75, color, true);
    deposits(ctx, curve, petalWidth, r, reveal, alpha * .45, color, 16, true);
    line(ctx, curve, .08, Math.min(.47, reveal), .35, alpha * .22, color);
    ctx.restore();
  }
  // A small granulated heart provides the only concentrated flower accent.
  const centerReveal = clamp((progress - .48) / .52);
  ctx.fillStyle = palette.lemon;
  for (let i = 0; i < 11; i++) {
    const a = r() * TAU, distance = Math.sqrt(r()) * diameter * .065;
    const radius = .3 + r() * .6;
    ctx.globalAlpha = alpha * (.35 + r() * .3) * centerReveal;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * distance, Math.sin(a) * distance, radius, 0, TAU);
    ctx.fill();
  }
}

/** Draw a deterministic wet-pigment mark in the 1000 x 750 design field.
 * Cubic mark.path coordinates are global; angle is radians. Flower length and
 * width describe the whole bloom's diameter. Other marks extend along local +x.
 */
export function paintMark(ctx, mark, progress = 1, palette = blueSpring) {
  const p = clamp(Number.isFinite(progress) ? progress : 1);
  if (!ctx || !mark || p <= 0 || mark.opacity === 0) return;
  const color = palette[mark.color] || mark.color || palette.moss;
  const alpha = clamp(mark.opacity ?? .6);
  const r = stream(String(mark.id || 'unaddressed'), 'pigment', mark.kind);
  ctx.save();
  ctx.translate(mark.x || 0, mark.y || 0);
  ctx.rotate(mark.angle || 0);
  if (mark.kind === 'stroke') brush(ctx, mark, p, color, alpha, r);
  else if (mark.kind === 'wash') stain(ctx, mark.length || 70, mark.width || 28, r, p, color, alpha);
  else if (mark.kind === 'grain') grain(ctx, mark, p, color, alpha, r);
  else if (mark.kind === 'leaf') brush(ctx, mark, p, color, alpha, r, true);
  else if (mark.kind === 'bud') bud(ctx, mark, p, color, alpha, r);
  else if (mark.kind === 'flower') flower(ctx, mark, p, color, alpha, r, palette);
  ctx.restore();
}
