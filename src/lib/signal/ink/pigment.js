import { botanicalFlowerPlan } from './botanical-flowers.js';
import { stream } from '../prng.ts';
import { blueSpring } from './palettes.js';

// Every contour and deposit is addressed by the mark, never by the frame.
// paintMark is an absolute presentation of progress: callers clear their wet
// overlay before drawing, then commit the identical progress=1 result once.
const TAU = Math.PI * 2;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, t) => a + (b - a) * t;

function mixColor(color, other, amount) {
  if (!/^#[a-f\d]{6}$/i.test(color) || !/^#[a-f\d]{6}$/i.test(other)) return color;
  const channels = [1, 3, 5].map(i => Math.round(mix(parseInt(color.slice(i, i + 2), 16), parseInt(other.slice(i, i + 2), 16), amount)));
  return '#' + channels.map(n => n.toString(16).padStart(2, '0')).join('');
}

function closedContour(ctx, points) {
  // A midpoint curve keeps a seeded irregular shoulder without polygon tips.
  const last = points.at(-1), first = points[0];
  ctx.beginPath();
  ctx.moveTo((last[0] + first[0]) * .5, (last[1] + first[1]) * .5);
  for (let i = 0; i < points.length; i++) {
    const next = points[(i + 1) % points.length], p = points[i];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + next[0]) * .5, (p[1] + next[1]) * .5);
  }
  ctx.closePath();
}

function point(curve, t) {
  if (curve.segments) {
    const distance = clamp(t) * curve.totalLength;
    let before = 0;
    for (let i = 0; i < curve.segments.length; i++) {
      const length = curve.lengths[i];
      if (distance <= before + length || i === curve.segments.length - 1) {
        return point(curve.segments[i], clamp((distance - before) / Math.max(.001, length)));
      }
      before += length;
    }
  }
  const u = 1 - t;
  return {
    x: u ** 3 * curve[0] + 3 * u * u * t * curve[2] + 3 * u * t * t * curve[4] + t ** 3 * curve[6],
    y: u ** 3 * curve[1] + 3 * u * u * t * curve[3] + 3 * u * t * t * curve[5] + t ** 3 * curve[7],
    dx: 3 * u * u * (curve[2] - curve[0]) + 6 * u * t * (curve[4] - curve[2]) + 3 * t * t * (curve[6] - curve[4]),
    dy: 3 * u * u * (curve[3] - curve[1]) + 6 * u * t * (curve[5] - curve[3]) + 3 * t * t * (curve[7] - curve[5]),
  };
}

function curveFor(mark, r, length, width) {
  // A connected garden run is one brush gesture, rather than a tapered dab
  // at each tiny segment. Existing single-cubic study marks stay unchanged.
  if (mark.paths?.length) {
    const c = Math.cos(mark.angle || 0), s = Math.sin(mark.angle || 0);
    const segments = mark.paths.map(path => {
      const local = [];
      for (let i = 0; i < 8; i += 2) {
        const x = path[i] - mark.x, y = path[i + 1] - mark.y;
        local.push(x * c + y * s, -x * s + y * c);
      }
      return local;
    });
    const lengths = segments.map(segment => {
      let length = 0, previous = point(segment, 0);
      for (let i = 1; i <= 8; i++) {
        const current = point(segment, i / 8);
        length += Math.hypot(current.x - previous.x, current.y - previous.y);
        previous = current;
      }
      return Math.max(.001, length);
    });
    return { segments, lengths, totalLength: lengths.reduce((sum, length) => sum + length, 0) };
  }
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
  const points = radii.map((radius, i) => {
    const a = i / radii.length * TAU;
    return [Math.cos(a) * rx * radius, Math.sin(a) * ry * radius];
  });
  closedContour(ctx, points);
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

function brush(ctx, mark, progress, color, alpha, r, leaf = false, surface = { detail: 1, wet: 0, breadth: 0 }) {
  const length = mark.length || (leaf ? 35 : 70), width = mark.width || (leaf ? 16 : 2);
  const curve = curveFor(mark, r, length, width), shape = shapeNoise(r), leafKind = leaf ? 1 + Math.floor(r() * 3) : 0;
  ribbon(ctx, curve, width, shape, progress, alpha * .07, color, { swell: 1.4 + surface.breadth, leaf: leafKind });
  ribbon(ctx, curve, width, shape, progress, alpha * .18, color, { swell: 1.08, offset: -.06, leaf: leafKind });
  ribbon(ctx, curve, width, shape, progress, alpha * (.31 + surface.wet * .1), color, { swell: .86, offset: .08, leaf: leafKind });
  // A second narrow pass sits to one side. It reads as pooled pigment rather
  // than a dark contour drawn around the whole leaf.
  ribbon(ctx, curve, width, shape, progress, alpha * (.2 + surface.wet * .12), color, { swell: .46, offset: -.37, leaf: leafKind });
  const gaps = leaf ? 4 : 6;
  for (let i = 0; i < gaps; i++) {
    const start = .045 + i / gaps * .88 + r() * .035;
    const end = Math.min(progress, start + .045 + r() * .09);
    const offset = (r() - .5) * width * (leaf ? .35 : .5);
    line(ctx, curve, start, end, Math.max(.12, width * (leaf ? .018 : .085)), alpha * (.13 + r() * .2) * surface.detail, color, offset);
  }
  pooledDeposits(ctx, curve, width, r, progress, alpha * (.4 + .6 * surface.detail) * (1 + surface.wet * .55), color, leaf);
  deposits(ctx, curve, width, r, progress, alpha * .5 * surface.detail, color, leaf ? 28 : 15, leaf);
  if (leaf) {
    if (mark.botanical) {
      const tissue = botanicalForm(mark);
      // Alternate curved veins stop inside the wet shoulder rather than outlining it.
      for (let i = 0; i < tissue.ribs; i++) for (const side of [-1, 1]) {
        const t = .2 + i / tissue.ribs * .52 + (side > 0 ? .035 : 0);
        const start = point(curve, t), end = point(curve, Math.min(.92, t + .16));
        const d = Math.hypot(end.dx, end.dy) || 1;
        const reach = side * width * .31 * Math.sin(Math.PI * t);
        const x = end.x - end.dy / d * reach, y = end.y + end.dx / d * reach;
        ctx.beginPath(); ctx.moveTo(start.x, start.y);
        ctx.quadraticCurveTo(end.x, end.y, x, y);
        ctx.strokeStyle = color; ctx.lineWidth = .25;
        ctx.globalAlpha = alpha * .17 * surface.detail * clamp((progress - t - .12) * 10);
        ctx.stroke();
      }
    }
    // One incomplete shoulder has a narrow concentration; the opposite edge
    // stays pale. This gives ink a side without drawing an icon-like outline.
    line(ctx, curve, .26, Math.min(progress, .46), .5, alpha * .23 * surface.detail, color, width * .29);
    line(ctx, curve, .59, Math.min(progress, .72), .35, alpha * .2 * surface.detail, color, -width * .26);
    // The vein is broken and low contrast; no closed leaf outline is drawn.
    line(ctx, curve, .05, Math.min(progress, .42), .35, alpha * .21 * surface.detail, color, -.25);
    line(ctx, curve, .48, Math.min(progress, .85), .24, alpha * .15 * surface.detail, color, .1);
  }
}

function stain(ctx, length, width, r, progress, color, alpha, centered = false, surface = { detail: 1, wet: 0, breadth: 0 }) {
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
    const points = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, scale = pass.scale + (pass.scale > 1.1 ? surface.breadth * .22 : 0);
      const x = cx + Math.cos(a) * rx * lobes[i] * scale * wet;
      const y = Math.sin(a) * ry * lobes[i] * scale * wet + Math.sin(a * 3 + tilt) * width * .035;
      points.push([x + pass.dx, y + pass.dy]);
    }
    closedContour(ctx, points);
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
    ctx.globalAlpha = alpha * .25 * progress * surface.detail * (1 + surface.wet * .7);
    ctx.stroke();
  }
  // Local pools are darker than the wash, while the large body remains
  // transparent. Unequal patch sizes keep this from becoming a filled ellipse.
  for (let i = 0; i < 3; i++) {
    const x = cx + (r() - .5) * length * .65, y = (r() - .5) * width * .48;
    const px = length * (.045 + r() * .09), py = width * (.07 + r() * .1);
    const a = (r() - .5) * .8;
    pool(ctx, x, y, px, py, a, alpha * (.12 + r() * .15) * progress * (.3 + .7 * surface.detail) * (1 + surface.wet * .65), color, r);
  }
  for (let i = 0; i < 54; i++) {
    const a = r() * TAU, distance = Math.sqrt(r()), radius = .18 + r() ** 3 * 1.05;
    const x = cx + Math.cos(a) * rx * distance * .9, y = Math.sin(a) * ry * distance * .9;
    const opacity = alpha * (.06 + r() * .25) * progress * surface.detail;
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

function bud(ctx, mark, progress, color, alpha, r, surface) {
  const length = mark.length || 11, width = mark.width || 8;
  ctx.save();
  ctx.translate(length * .16, 0);
  stain(ctx, length * .7, width, r, progress, color, alpha * .8, false, surface);
  const c = [0, 0, length * .4, -width * .55, length * .83, -width * .1, length * .88, 0];
  line(ctx, c, 0, progress, .65, alpha * .4 * surface.detail, color);
  ctx.restore();
}

/** The addressed organ count is shared by the painter, trace and verifier.
 * A remembered exposure keeps its donor's sourceId, including this morphology.
 */
export function flowerPetalCount(mark) {
  return 5 + Math.floor(stream(String(mark.sourceId || mark.id || 'unaddressed'), 'pigment', 'flower-petal-count')() * 4);
}

/** Pure normalized flower plan. Angles deliberately form an unequal, layered
 * open head rather than equal spokes around a circle. Width, reach, attachment
 * and curvature vary independently; opening folds the same organ toward a cup.
 */
export function flowerForm(mark) {
  const r = stream(String(mark.sourceId || mark.id || 'unaddressed'), 'pigment', 'flower-form');
  const flowerKind = ['cup', 'spray'].includes(mark.flowerKind) ? mark.flowerKind : 'open';
  const petalCount = flowerPetalCount(mark);
  const opening = clamp(Number.isFinite(mark.opening) ? mark.opening : 1);
  const angles = [-1.88, -.93, -.08, .82, 1.79, -.43, .49, 1.17];
  const twist = (r() - .5) * .26;
  const petals = Array.from({ length: petalCount }, (_, i) => {
    const front = i >= Math.ceil(petalCount * .62);
    return {
      angle: twist + (angles[i] + (r() - .5) * .29) * (.52 + opening * .48),
      length: ((front ? .34 : .45) + r() * .17) * (.75 + opening * .25),
      width: ((front ? .3 : .34) + r() * .12) * (.57 + opening * .43),
      x: (r() - .35) * .09, y: (r() - .5) * .1,
      curve: (r() - .5) * .22, asymmetry: (r() - .5) * .35,
      opacity: .76 + r() * .24,
      // Tiny warm or cool admixtures use the existing pollen/blue pigments.
      // They concentrate at overlaps; no new palette or background is added.
      tone: i % 3 === 0 ? 'warm' : i % 3 === 1 ? 'cool' : 'plain',
      layer: front ? 'front' : 'back',
    };
  });
  // The original open plan above remains byte-for-byte stable in shape and
  // random draw order. New forms reuse those same irregular ink organs.
  if (flowerKind === 'cup') {
    // Keep the open lip in one broad arc. The mark's normal angle rotates the
    // cup along with its stem, so the orientation remains deterministic.
    for (const [i, petal] of petals.entries()) {
      const side = i < Math.ceil(petalCount / 2) ? -1 : 1;
      petal.angle = twist + side * (.18 + Math.abs(petal.angle) * .48);
      petal.length *= .88;
      petal.width *= .9;
      petal.curve += side * .045;
    }
  } else if (flowerKind === 'spray') {
    for (const petal of petals) {
      petal.length *= .67;
      petal.width *= .72;
      petal.opacity *= .88;
    }
    const satellite = stream(String(mark.sourceId || mark.id || 'unaddressed'), 'pigment', 'flower-satellites');
    const satelliteCount = 2 + Math.floor(satellite() * 3);
    for (let i = 0; i < satelliteCount; i++) {
      const side = i % 2 ? 1 : -1;
      petals.push({
        angle: twist + side * (.58 + satellite() * .86),
        length: .13 + satellite() * .08,
        width: .13 + satellite() * .07,
        x: side * (.13 + satellite() * .11),
        y: (satellite() - .5) * .26,
        curve: (satellite() - .5) * .3,
        asymmetry: (satellite() - .5) * .4,
        opacity: .48 + satellite() * .2,
        tone: i % 2 ? 'cool' : 'warm',
        layer: 'back',
        satellite: true,
      });
    }
  }
  return flowerKind === 'open'
    ? { petalCount, opening, petals }
    : { petalCount, opening, flowerKind, petals };
}

/** Stable tissue characteristics belong to the donor, including its memories.
 * This separate addressed stream cannot consume musical or growth randomness. */
export function botanicalForm(mark) {
  const r = stream(String(mark.sourceId || mark.id || 'unaddressed'), 'pigment', 'botanical-tissue');
  const family = Math.floor(r() * 3);
  return { family, shoulder: [.38, .62, .85][family],
    notch: family === 1 ? .08 + r() * .06 : 0,
    ribs: 3 + Math.floor(r() * 3), lean: (r() - .5) * .18 };
}

function petalRibbon(ctx, curve, width, shape, progress, alpha, color, swell = 1, asymmetry = 0, tissue = null) {
  if (progress <= 0 || alpha <= 0) return;
  const left = [], right = [], steps = Math.max(3, Math.ceil(28 * progress));
  for (let i = 0; i <= steps; i++) {
    const t = progress * i / steps, p = point(curve, t), d = Math.hypot(p.dx, p.dy) || 1;
    const f = t * 28, a = Math.floor(f), b = Math.min(28, a + 1);
    const pressure = mix(shape[a], shape[b], f - a);
    const envelope = Math.max(.012, Math.sin(Math.PI * t) ** (tissue?.shoulder ?? .49));
    const cleft = tissue ? 1 - tissue.notch * Math.exp(-(((t - .88) / .07) ** 2)) : 1;
    const w = width * .5 * envelope * pressure * swell * cleft;
    const nx = -p.dy / d, ny = p.dx / d;
    left.push([p.x + nx * w * (1 + asymmetry), p.y + ny * w * (1 + asymmetry)]);
    right.push([p.x - nx * w * (1 - asymmetry), p.y - ny * w * (1 - asymmetry)]);
  }
  // The rounded, irregular shoulder remains transparent. A separate incomplete
  // crease provides selected sharpness, never an outline around the organ.
  closedContour(ctx, [...left, ...right.reverse()]);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fill();
}

function flower(ctx, mark, progress, color, alpha, r, palette, surface) {
  // New silhouettes use the original diffuse ink painter, not clean vector petals.
  if (mark.botanical && ['cluster', 'spray'].includes(mark.flowerKind)) {
    const plan = botanicalFlowerPlan(mark), d = mark.length || 96;
    for (const head of plan.heads) {
      const reveal = clamp((progress - head.lag) / (1 - head.lag));
      if (!reveal) continue;
      const x = head.x * d, y = head.y * d;
      const stem = [0, 0, x * .25, y * .18, x * .7, y * .8, x, y];
      line(ctx, stem, 0, reveal, .7, alpha * .2, palette.moss);
      line(ctx, stem, 0, reveal, 1.5, alpha * .045, palette.moss);
      const sourceId = `${mark.sourceId || mark.id}:head:${head.index}`;
      ctx.save(); ctx.translate(x, y); ctx.rotate(head.twist);
      flower(ctx, { ...mark, sourceId, flowerKind: 'open', length: d * head.radius * 2,
        width: d * head.radius * 1.86 }, reveal, color, alpha * .94,
        stream(sourceId, 'pigment', 'flower'), palette, surface);
      ctx.restore();
    }
    return;
  }
  const diameter = mark.length || 105, across = mark.width || diameter;
  // Only selected live heads ask for a little more concentration. Unspecified
  // marks keep the reviewed painter's exact commands and open morphology.
  const focus = Math.max(1, Math.min(1.2, mark.focus ?? 1));
  const target = flowerForm(mark);
  const tissue = mark.botanical ? botanicalForm(mark) : null;
  // New morphologies unfurl with their brush gesture. Historical open heads
  // retain their exact original progress-independent form.
  const form = !['cup', 'spray'].includes(mark.flowerKind) ? target : flowerForm({
    ...mark,
    opening: target.opening * (.24 + .76 * clamp(progress / .72)),
  });
  const current = mark.exposure !== 'recent' && mark.exposure !== 'ghost';
  const open = .75 + form.opening * .25;
  stain(ctx, diameter * .19, across * .17, r, Math.min(1, progress * 2), color, alpha * .6, true, surface);
  for (const [i, petal] of form.petals.entries()) {
    const petalLength = diameter * petal.length, petalWidth = across * petal.width;
    const lag = i / form.petalCount * .17, reveal = clamp((progress - lag) / (1 - lag));
    const curve = [0, 0, petalLength * .23, petalWidth * petal.curve,
      petalLength * .72, -petalWidth * petal.curve * .65, petalLength, petalWidth * petal.curve * .22];
    const shape = shapeNoise(r);
    const tone = petal.tone === 'warm' ? mixColor(color, palette.lemon, .075)
      : petal.tone === 'cool' ? mixColor(color, palette.blue, .055) : color;
    const weight = alpha * petal.opacity;
    ctx.save();
    ctx.translate(diameter * petal.x, across * petal.y);
    ctx.rotate(petal.angle);
    petalRibbon(ctx, curve, petalWidth, shape, reveal, weight * .055, tone, 1.22 + surface.breadth * .65, petal.asymmetry, tissue);
    petalRibbon(ctx, curve, petalWidth, shape, reveal, weight * .17, tone, 1.01, petal.asymmetry, tissue);
    petalRibbon(ctx, curve, petalWidth, shape, reveal, weight * (.15 + surface.wet * .1), tone, .77, petal.asymmetry - .09, tissue);
    pooledDeposits(ctx, curve, petalWidth, r, reveal,
      weight * (.38 + surface.detail * .38) * (1 + surface.wet * .45), tone, true);
    deposits(ctx, curve, petalWidth, r, reveal, weight * .3 * surface.detail, tone, 14, true);
    const ink = mixColor(tone, palette.graphite, .15);
    line(ctx, curve, .1, Math.min(.74, reveal), .43, weight * .22 * surface.detail, ink);
    for (let j = 0; j < 2; j++) {
      const t = .26 + j * .21, p = point(curve, t), tip = point(curve, t + .18);
      const side = j ? -1 : 1, offset = petalWidth * (.15 + r() * .07);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(tip.x * .98, tip.y + side * offset * .35, tip.x, tip.y + side * offset);
      ctx.lineWidth = .3;
      ctx.strokeStyle = ink;
      ctx.globalAlpha = weight * .16 * surface.detail * clamp((reveal - t) * 4);
      ctx.stroke();
    }
    line(ctx, curve, .43, Math.min(.75, reveal), .55,
      weight * .22 * surface.detail, tone, petalWidth * (.2 + petal.asymmetry * .2));
    if (current && petal.layer === 'front') {
      // Two or three current folds provide a focal edge among the remembered
      // layers. Each is interrupted; no perimeter or ghost is sharpened.
      line(ctx, curve, .22, Math.min(.41, reveal), .76,
        weight * .39 * surface.detail * focus, ink, petalWidth * (.12 + petal.asymmetry * .15));
      line(ctx, curve, .49, Math.min(.63, reveal), .7,
        weight * .24 * surface.detail, ink, petalWidth * .04);
    }
    ctx.restore();
  }
  // Pollen and concentrated blush share the attachment, making layered petals
  // read as one head rather than several leaves or independent stains.
  const centerReveal = clamp((progress - .36) / .64), center = diameter * .015;
  pool(ctx, center, 0, diameter * .055 * open, across * .042 * open, -.2,
    alpha * (current ? .32 * focus : .24) * centerReveal, mixColor(color, palette.graphite, .13), r);
  ctx.fillStyle = palette.lemon;
  for (let i = 0; i < 19; i++) {
    const a = r() * TAU, distance = Math.sqrt(r()) * diameter * .052 * open;
    const radius = (current ? .45 : .4) + r() * (current ? .95 : .9);
    ctx.globalAlpha = alpha * ((current ? .55 : .4) + r() * .3) * centerReveal * surface.detail;
    ctx.beginPath();
    ctx.ellipse(center + Math.cos(a) * distance, Math.sin(a) * distance, radius, radius * .6, a, 0, TAU);
    ctx.fill();
  }
}/** Draw a deterministic wet-pigment mark in the 1000 x 750 design field.
 * Cubic mark.path coordinates are global; angle is radians. Flower length and
 * width describe the whole bloom's diameter. Other marks extend along local +x.
 */
export function paintMark(ctx, mark, progress = 1, palette = blueSpring) {
  const p = clamp(Number.isFinite(progress) ? progress : 1);
  if (!ctx || !mark || p <= 0 || mark.opacity === 0) return;
  const exposure = ['recent', 'ghost'].includes(mark.exposure) ? mark.exposure : 'current';
  const flowerExposure = mark.kind === 'flower';
  const strength = (flowerExposure ? { current: 1, recent: .65, ghost: .32 } : { current: 1, recent: .45, ghost: .18 })[exposure];
  const detail = ((flowerExposure ? { current: 1, recent: .24, ghost: 0 } : { current: 1, recent: .32, ghost: 0 })[exposure]) * clamp(mark.detail ?? 1);
  const wet = p === 1 ? 0 : Math.sin(p * Math.PI) ** .65;
  const surface = { detail, wet: exposure === 'current' ? wet : wet * .25, breadth: exposure === 'ghost' ? .55 : exposure === 'recent' ? .2 : 0 };
  const pigment = palette[mark.color] || mark.color || palette.moss;
  const color = mixColor(pigment, palette.paper, exposure === 'ghost' ? (flowerExposure ? .09 : .18) : exposure === 'recent' ? (flowerExposure ? .065 : .1) : .025 * (1 - wet));
  const alpha = clamp((mark.opacity ?? .6) * strength * (1 + surface.wet * .5));
  // Finish the gesture before the final drying phase, then lower its local
  // contrast. At exactly p=1 the quiet result is committed once to history.
  const reveal = Number.isFinite(mark.reveal) ? clamp(mark.reveal) : Math.min(1, p / .76);
  const r = stream(String(mark.sourceId || mark.id || 'unaddressed'), 'pigment', mark.kind);
  ctx.save();
  ctx.translate(mark.x || 0, mark.y || 0);
  ctx.rotate(mark.angle || 0);
  if (mark.kind === 'stroke') brush(ctx, mark, reveal, color, alpha, r, false, surface);
  else if (mark.kind === 'wash') stain(ctx, mark.length || 70, mark.width || 28, r, reveal, color, alpha, false, surface);
  else if (mark.kind === 'grain') grain(ctx, mark, reveal, color, alpha * (.3 + .7 * detail), r);
  else if (mark.kind === 'leaf') brush(ctx, mark, reveal, color, alpha, r, true, surface);
  else if (mark.kind === 'bud') bud(ctx, mark, reveal, color, alpha, r, surface);
  else if (mark.kind === 'flower') flower(ctx, mark, reveal, color, alpha, r, palette, surface);
  ctx.restore();
}
