import { iso, cameraOf, slabOf, pathOf, type Point3, type Projection } from './vendor/iso-kit.ts';
import { frameAlong, lathe } from './vendor/lathe.mjs';
import { DRUM, LANE_X, clamp, type LanePose } from './score.ts';

export type V = Point3;
export type Material = 'base' | 'metal' | 'bright' | 'dark' | 'paper';
export type Box = { id: string; kind: 'box'; x: number; y: number; z: number; w: number; d: number; h: number; material: Material };
export type Round = { id: string; kind: 'round'; a: V; b: V; r: number; material: Material; hole?: number };
export type Part = Box | Round;
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V, n: number): V => [a[0] * n, a[1] * n, a[2] * n];
export const sub = (a: V, b: V): V => add(a, mul(b, -1));
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: V) => Math.hypot(...a);
export const unit = (a: V): V => mul(a, 1 / (length(a) || 1));
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const f = (x: number) => x.toFixed(2);
export const project = (p: V, P: Projection) => iso(p, P);
export const outline = (points: V[], P: Projection, close = false) => pathOf(points.map(p => project(p, P)), close);
export function view(P: Projection): V { const c = cameraOf(P); return [c.cosA * c.cosE, c.sinA * c.cosE, c.sinE]; }
export const box = (id: string, x: number, y: number, z: number, w: number, d: number, h: number, material: Material = 'metal'): Box => ({ id, kind: 'box', x, y, z, w, d, h, material });
export const round = (id: string, a: V, b: V, r: number, material: Material = 'metal', hole?: number): Round => ({ id, kind: 'round', a, b, r, material, hole });

function hull(points: [number, number][]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of list) { while (out.length > 1) { const a = out[out.length - 2], b = out[out.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; out.pop(); } out.push(p); }
    out.pop(); return out;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Anatomy solids: opaque fills, four facing tones, separate silhouette and end rim.
 * Round parts are analytic cylinders on their actual 3D axis, not flat ellipses
 * rotated in screen space. The identical endpoints/radii feed the solid audit. */
export function partPaths(p: Part, P: Projection): string[] {
  if (p.kind === 'box') {
    const s = slabOf({ x: p.x, y: p.y, w: p.w, d: p.d, r: Math.min(1.1, p.w / 4, p.d / 4) }, p.z, p.h, P, 4, Math.min(.5, p.h / 4));
    return [s.fill, ...Array.from({ length: 4 }, (_, i) => s.shades[i] || ''), s.top, s.outline, s.crease || ''];
  }
  if (p.r > 4) {
    // Unmodified Anatomy lathe: the drum and its bearings use the donor's
    // true axis, facing tones, circular silhouette and annular end openings.
    const axis = sub(p.b, p.a), span = length(axis);
    const paths = lathe([[0, 0], [0, p.r], [span, p.r], [span, 0]], frameAlong(p.a, axis), P,
      { steps: p.r > 15 ? 64 : 32, bevel: .25, hole: p.hole ? [span, p.hole] : null });
    return [paths.fill, ...Array.from({ length: 4 }, (_, i) => paths.shades[i] || ''), paths.top, paths.outline, paths.crease || ''];
  }
  const axis = unit(sub(p.b, p.a)), u = unit(cross(axis, Math.abs(axis[2]) > .9 ? [0, 1, 0] : [0, 0, 1])), v = cross(axis, u);
  const n = p.r > 10 ? 64 : 24, eye = view(P), light: V = [-Math.sin((P.azimuth ?? 50) * Math.PI / 180), Math.cos((P.azimuth ?? 50) * Math.PI / 180), .8];
  const rim = (origin: V, radius: number) => Array.from({ length: n }, (_, i) => add(origin, add(mul(u, radius * Math.cos(i * Math.PI * 2 / n)), mul(v, radius * Math.sin(i * Math.PI * 2 / n)))));
  const a = rim(p.a, p.r), b = rim(p.b, p.r), shades = ['', '', '', ''];
  for (let i = 0; i < n; i++) {
    const normal = add(mul(u, Math.cos((i + .5) * Math.PI * 2 / n)), mul(v, Math.sin((i + .5) * Math.PI * 2 / n)));
    if (dot(normal, eye) <= 0) continue;
    const shade = Math.min(3, Math.max(0, Math.floor((dot(normal, unit(light)) + 1) * 2)));
    shades[shade] += outline([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], P, true);
  }
  const cap = dot(axis, eye) > 0 ? b : a, center = dot(axis, eye) > 0 ? p.b : p.a;
  const shell = pathOf(hull([...a, ...b].map(q => project(q, P))), true);
  return [shell, ...shades, outline(cap, P, true) + (p.hole ? outline(rim(center, p.hole).reverse(), P, true) : ''), shell, outline(cap, P, true)];
}

export function partSvg(p: Part, P: Projection, moving = false): string {
  return `<g data-part="${p.id}" data-material="${p.material}"${moving ? ' data-moving' : ''}>${partPaths(p, P).map((d, i) => `<path data-face="${i}" class="ia-face ia-face-${i}" d="${d || 'M0 0'}"/>`).join('')}</g>`;
}

export function staticParts(): Part[] {
  const p: Part[] = [box('plinth', -98, -62, 0, 196, 174, 8, 'base')];
  for (const x of [-83, 83]) for (const y of [-47, 96]) {
    p.push(round(`foot-${x}-${y}`, [x, y, -6], [x, y, 0], 6, 'dark'), round(`fixing-${x}-${y}`, [x, y, 8], [x, y, 8.7], 1.4, 'bright'));
  }
  p.push(round('axle', [-89, DRUM.y, DRUM.z], [91, DRUM.y, DRUM.z], 3.1, 'dark'));
  for (const side of [-1, 1]) {
    const x = side * 77;
    p.push(box(`cheek-foot-${side}`, x - 8, -45, 8, 16, 46, 4), box(`cheek-${side}`, x - 4, -38, 12, 8, 32, 75),
      round(`bearing-${side}`, [x - 6, -22, 87], [x + 6, -22, 87], 11, 'bright', 3.1),
      round(`collar-${side}`, [side < 0 ? -72 : 69, -22, 87], [side < 0 ? -69 : 72, -22, 87], 6.8, 'dark'));
    for (const y of [-40, -5]) p.push(round(`cheek-bolt-${side}-${y}`, [x, y, 12], [x, y, 13], 1.5, 'bright'));
  }
  p.push(round('drum', [-68, -22, 87], [68, -22, 87], 31, 'metal'));
  for (const side of [-1, 1]) p.push(round(`drum-rim-${side}`, [side < 0 ? -68 : 66, -22, 87], [side < 0 ? -66 : 68, -22, 87], 32, 'bright'));
  for (const x of [-34, 0, 34]) p.push(round(`lane-ring-${x}`, [x - .45, -22, 87], [x + .45, -22, 87], 31.2, 'dark'));
  p.push(box('comb-pedestal', -64, 19, 8, 128, 7, 46), box('comb-root', -64, 19, 54, 128, 7, 4, 'dark'),
    box('comb-clamp', -64, 19, 58, 128, 3, 2, 'bright'), box('soundboard', -67, 24, 28, 134, 37, 2, 'base'),
    box('pivot-beam', -65, 33, 80, 130, 6, 5), box('ink-guide-beam', -67, 73, 29, 134, 6, 4),
    box('paper-bed', -71, 31, 10, 142, 76, 3, 'dark'));
  for (const x of [-67, 67]) {
    p.push(box(`pivot-post-${x}`, x - 2, 32, 8, 4, 8, 77), box(`ink-guide-post-${x}`, x - 2, 73, 8, 4, 6, 21));
    for (const y of [104, 114]) p.push(box(`roller-bearing-${x}-${y}`, x - 4, y - 4, 8, 8, 8, 8),
      round(`roller-bush-${x}-${y}`, [x - 4, y, 16], [x + 4, y, 16], 4.5, 'bright', 2.2));
  }
  for (const y of [104, 114]) p.push(round(`paper-roller-${y}`, [-63, y, 16], [63, y, 16], 2, 'dark'));
  LANE_X.forEach((x, i) => {
    p.push(round(`pivot-${i}`, [x - 4, 36, 86], [x + 4, 36, 86], 3.3, 'bright'),
      box(`rocker-post-${i}`, x + 3, 60, 8, 4, 4, 50), round(`rocker-pivot-${i}`, [x - 3, 62, 58], [x + 7, 62, 58], 2.2, 'dark'),
      round(`ink-gland-${i}`, [x, 76, 26], [x, 76, 38], 3.2, 'bright', 1.2),
      round(`comb-fastener-${i}`, [x, 20.5, 60], [x, 20.5, 61], 1.05, 'bright'));
  });
  p.push(round('drive-hub', [-94, -22, 87], [-85, -22, 87], 8, 'dark'));
  return p;
}

export interface Linkage { roller: V; pivot: V; tail: V; input: V; center: V; output: V; head: V; nib: V; bend: number; }
const rotateYZ = (p: V, origin: V, angle: number): V => {
  const y = p[1] - origin[1], z = p[2] - origin[2];
  return [p[0], origin[1] + y * Math.cos(angle) - z * Math.sin(angle), origin[2] + y * Math.sin(angle) + z * Math.cos(angle)];
};
/** A closed four-bar linkage; the coupler has a fixed length at every pose. */
export function linkage(lane: number, pose: LanePose): Linkage {
  const x = LANE_X[lane], pivot: V = [x, 36, 86], center: V = [x, 62, 58];
  const angle = -.14 * pose.load;
  const roller = rotateYZ([x, 10, 102], pivot, angle), tail = rotateYZ([x, 52, 75], pivot, angle);
  const d = Math.hypot(tail[1] - 62, tail[2] - 58), r = 14, rod = Math.sqrt(305);
  const a = (r * r - rod * rod + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
  const uy = (tail[1] - 62) / d, uz = (tail[2] - 58) / d;
  const input: V = [x, 62 + a * uy - h * uz, 58 + a * uz + h * uy];
  const output: V = [x, 124 - input[1], 116 - input[2]];
  const head: V = [x, 76, output[2] - Math.sqrt(15 * 15 - (76 - output[1]) ** 2)];
  const nib: V = [x, 76, head[2] - 29];
  return { roller, pivot, tail, input, center, output, head, nib, bend: input[2] - 58 + pose.ring * 1.2 };
}
export function movingParts(lanes: LanePose[], rotation: number, clutch = 1): Part[] {
  const parts: Part[] = [];
  LANE_X.forEach((x, i) => {
    const l = linkage(i, lanes[i]);
    parts.push(round(`follower-${i}`, l.roller, l.pivot, 1.65, 'bright'), round(`follower-tail-${i}`, l.pivot, l.tail, 1.65, 'bright'),
      round(`reader-roller-${i}`, add(l.roller, [-3, 0, 0]), add(l.roller, [3, 0, 0]), 3, 'dark'),
      round(`coupler-${i}`, l.tail, l.input, 1.1, 'bright'), round(`rocker-${i}`, l.input, l.output, 1.35),
      round(`plunger-link-${i}`, l.output, l.head, 1.1, 'bright'), round(`plunger-${i}`, add(l.nib, [0, 0, 1.2]), l.head, 1.15, 'bright'),
      round(`nib-${i}`, l.nib, add(l.nib, [0, 0, 1.2]), .8, 'dark'));
    for (const [name, q] of [['roller', l.roller], ['tail', l.tail], ['input', l.input], ['output', l.output], ['head', l.head]] as const)
      parts.push(round(`joint-${name}-${i}`, add(q, [-2, 0, 0]), add(q, [2, 0, 0]), 2, 'bright'));
  });
  const a = rotation * 1.6, end: V = [-98, -22 + Math.sin(a) * 18, 87 + Math.cos(a) * 18];
  parts.push(round('crank-arm', [-98, -22, 87], end, 2, 'bright'), round('crank-pin', end, add(end, [-7, 0, 0]), 1.7, 'dark'),
    round('crank-grip', add(end, [-17, 0, 0]), add(end, [-7, 0, 0]), 3.5, 'dark'),
    round('clutch', [-88 + (1 - clutch) * 3, -22, 87], [-85 + (1 - clutch) * 3, -22, 87], 6.5, 'bright'));
  return parts;
}

export function springPoints(i: number, load = 0): V[] {
  const x = LANE_X[i], n = 80;
  return Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [x + Math.sin(t * Math.PI * 12) * 2.6, 36 + Math.cos(t * Math.PI * 12) * 2.6, 68 + t * (14 - 2 * load)]; });
}
export function tinePoints(i: number, load: number, ring: number): V[] {
  const x = LANE_X[i], l = linkage(i, { load, ring, active: false, signal: false });
  const side = (sign: number) => Array.from({ length: 13 }, (_, k): V => {
    const t = sign > 0 ? k / 12 : 1 - k / 12;
    return [x + sign * (3.2 - .8 * t), 25 + (l.input[1] - 25) * t, 58 + l.bend * (3 * t * t - t * t * t) / 2];
  });
  return [...side(1), ...side(-1)];
}

/** Material coordinates are advected over a flat bed into a cylindrical curl. */
export function paperPoint(x: number, y: number, progress: number, compact = false, underside = false): V {
  const distance = 36 + clamp(progress) * 28 + x * (compact ? .09 : .12);
  const s = Math.max(0, distance - 117), a = s / 62;
  return [-63 + y * .252, distance <= 117 ? distance : 117 + 62 * Math.sin(a), 14 + (distance <= 117 ? 0 : 62 * (1 - Math.cos(a))) - (underside ? .55 : 0)];
}
