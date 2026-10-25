import { cameraOf, slabOf, pathOf, sideSeam, type Point3, type Projection } from './vendor/iso-kit.ts';
import { frameAlong, lathe } from './vendor/lathe.mjs';
import { DRUM, FOLLOWER, LANE_X, clamp, type LanePose } from './score.ts';

export type V = Point3;
export type Material = 'base' | 'metal' | 'bright' | 'dark' | 'paper';
export type Box = { id: string; kind: 'box'; x: number; y: number; z: number; w: number; d: number; h: number; material: Material };
export type Round = { id: string; kind: 'round'; a: V; b: V; r: number; material: Material; hole?: number };
export type Part = Box | Round;
export const CRANK_PARTS = new Set(['axle-0', 'crank-arm', 'crank-pin', 'crank-grip']);
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V, n: number): V => [a[0] * n, a[1] * n, a[2] * n];
export const sub = (a: V, b: V): V => add(a, mul(b, -1));
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: V) => Math.hypot(...a);
export const unit = (a: V): V => mul(a, 1 / (length(a) || 1));
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const f = (x: number) => x.toFixed(2);
const cameras = new WeakMap<Projection, ReturnType<typeof cameraOf>>();
const camera = (P: Projection) => { let c = cameras.get(P); if (!c) { c = cameraOf(P); cameras.set(P, c); } return c; };
/** Same Anatomy projection; retain the fixed camera instead of recomputing trig per vertex. */
export const project = ([x, y, z]: V, P: Projection): [number, number] => {
  const c = camera(P);
  return [P.origin[0] + (x * c.sinA - y * c.cosA) * c.k, P.origin[1] + ((x * c.cosA + y * c.sinA) * c.sinE - z * c.cosE) * c.k];
};
const tenth = (n: number) => String(Math.round(n * 10) / 10);
export const outline = (points: V[], P: Projection, close = false) => points.map((p, i) => { const q = project(p, P); return `${i ? 'L' : 'M'}${tenth(q[0])} ${tenth(q[1])}`; }).join('') + (close ? 'Z' : '');
export function view(P: Projection): V { const c = camera(P); return [c.cosA * c.cosE, c.sinA * c.cosE, c.sinE]; }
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
    const plan = { x: p.x, y: p.y, w: p.w, d: p.d, r: Math.min(1.1, p.w / 4, p.d / 4) };
    const s = slabOf(plan, p.z, p.h, P, 4, Math.min(.5, p.h / 4));
    const detail = /^cheek-(-?1)$/.test(p.id) ? [24, 46, 68].map(z => sideSeam(plan, z, P, 4)).join('') : '';
    return [s.fill, ...Array.from({ length: 4 }, (_, i) => s.shades[i] || ''), s.top, s.outline, s.crease || '', detail];
  }
  if (p.r > 4) {
    if (p.id.startsWith('lane-ring-') || p.id.startsWith('drum-rim-')) {
      const eye = view(P), start = Math.atan2(eye[2], eye[1]) - Math.PI / 2;
      const arc = (x: number, reverse = false) => Array.from({ length: 49 }, (_, i): V => {
        const angle = start + (reverse ? 48 - i : i) / 48 * Math.PI;
        return [x, p.a[1] + p.r * Math.cos(angle), p.a[2] + p.r * Math.sin(angle)];
      });
      const d = outline([...arc(p.a[0]), ...arc(p.b[0], true)], P, true);
      return [d, '', '', d, '', '', outline(arc(p.b[0]), P), ''];
    }
    // Unmodified Anatomy lathe: the drum and its bearings use the donor's
    // true axis, facing tones, circular silhouette and annular end openings.
    const axis = sub(p.b, p.a), span = length(axis);
    if (span < .00001) return Array.from({ length: 8 }, () => '');
    const paths = lathe([[0, p.hole ?? 0], [0, p.r], [span, p.r], [span, p.hole ?? 0]], frameAlong(p.a, axis), P,
      { steps: p.r > 15 ? 64 : 32, bevel: .25, hole: p.hole ? [span, p.hole] : null });
    return [paths.fill, ...Array.from({ length: 4 }, (_, i) => paths.shades[i] || ''), paths.top, paths.outline, paths.crease || ''];
  }
  const axis = unit(sub(p.b, p.a)), u = unit(cross(axis, Math.abs(axis[2]) > .9 ? [0, 1, 0] : [0, 0, 1])), v = cross(axis, u);
  const n = 24, eye = view(P), light = unit([-Math.sin((P.azimuth ?? 50) * Math.PI / 180), Math.cos((P.azimuth ?? 50) * Math.PI / 180), .8]);
  const rim = (origin: V, radius: number) => Array.from({ length: n }, (_, i) => add(origin, add(mul(u, radius * Math.cos(i * Math.PI * 2 / n)), mul(v, radius * Math.sin(i * Math.PI * 2 / n)))));
  const a = rim(p.a, p.r), b = rim(p.b, p.r), shades = ['', '', '', ''];
  for (let i = 0; i < n; i++) {
    const normal = add(mul(u, Math.cos((i + .5) * Math.PI * 2 / n)), mul(v, Math.sin((i + .5) * Math.PI * 2 / n)));
    if (dot(normal, eye) <= 0) continue;
    const shade = Math.min(3, Math.max(0, Math.floor((dot(normal, light) + 1) * 2)));
    shades[shade] += outline([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], P, true);
  }
  const cap = dot(axis, eye) > 0 ? b : a, center = dot(axis, eye) > 0 ? p.b : p.a;
  const shell = pathOf(hull([...a, ...b].map(q => project(q, P))), true);
  let detail = '';
  if (/screw|bolt|fastener|fixing/.test(p.id)) {
    const slot = [add(center, add(mul(u, -.65 * p.r), mul(v, -.12 * p.r))), add(center, add(mul(u, .65 * p.r), mul(v, -.12 * p.r))), add(center, add(mul(u, .65 * p.r), mul(v, .12 * p.r))), add(center, add(mul(u, -.65 * p.r), mul(v, .12 * p.r)))];
    detail += outline(slot, P, true);
  }
  if (p.id === 'crank-grip') for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8, normal = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    if (dot(normal, eye) > .1) detail += outline([add(p.a, mul(normal, p.r)), add(p.b, mul(normal, p.r))], P);
  }
  return [shell, ...shades, outline(cap, P, true) + (p.hole ? outline(rim(center, p.hole).reverse(), P, true) : ''), shell, outline(cap, P, true), detail];
}

export function partSvg(p: Part, P: Projection, moving = false): string {
  return `<g data-part="${p.id}" data-material="${p.material}"${moving ? ' data-moving' : ''}>${partPaths(p, P).map((d, i) => `<path data-face="${i}" class="ia-face ia-face-${i}${i === 8 ? ' ia-detail iso-line' : ''}" d="${d || 'M0 0'}"/>`).join('')}</g>`;
}

export function staticParts(): Part[] {
  const p: Part[] = [box('plinth', -98, -62, 0, 196, 174, 8, 'base')];
  for (const x of [-83, 83]) for (const y of [-47, 96]) {
    p.push(round(`foot-${x}-${y}`, [x, y, -6], [x, y, 0], 6, 'dark'), round(`fixing-${x}-${y}`, [x, y, 8], [x, y, 8.7], 1.4, 'bright'));
  }
  // Exposed runs of the continuous axle. Hidden runs inside closed housings
  // are omitted from the drawing, rather than painted through their front walls.
  for (const [i, [a, b]] of [[-100, -98], [-85, -83], [83, 91]].entries())
    p.push(round(`axle-${i}`, [a, DRUM.y, DRUM.z], [b, DRUM.y, DRUM.z], 3.1, 'dark'));
  for (const side of [-1, 1]) {
    const x = side * 77;
    p.push(box(`cheek-foot-${side}`, x - 8, -45, 8, 16, 46, 4), box(`cheek-${side}`, x - 4, -38, 12, 8, 32, 64),
      round(`bearing-${side}`, [x - 6, -22, 87], [x + 6, -22, 87], 11, 'bright', 3.1),
      round(`collar-${side}`, [side < 0 ? -71 : 68, -22, 87], [side < 0 ? -68 : 71, -22, 87], 6.8, 'metal', 3.1),
      round(`bearing-retainer-${side}`, [x + 6, -22, 87], [x + 7, -22, 87], 11.7, 'metal', 9.5));
    for (const y of [-40, -5]) p.push(round(`cheek-bolt-${side}-${y}`, [x, y, 12], [x, y, 13], 1.5, 'bright'));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, y = -22 + Math.cos(a) * 10.5, z = 87 + Math.sin(a) * 10.5;
      p.push(round(`retainer-screw-${side}-${k}`, [x + 7, y, z], [x + 7.7, y, z], .65, 'dark'));
    }
  }
  p.push(round('drum', [-68, -22, 87], [68, -22, 87], 31, 'metal', 3.1));
  for (const side of [-1, 1]) p.push(round(`drum-rim-${side}`, [side < 0 ? -68 : 66, -22, 87], [side < 0 ? -66 : 68, -22, 87], 32, 'bright', 31));
  for (const x of [-34, 0, 34]) p.push(round(`lane-ring-${x}`, [x - .3, -22, 87], [x + .3, -22, 87], 31.2, 'metal', 31));
  p.push(box('comb-pedestal', -64, 19, 8, 128, 7, 46), box('comb-root', -64, 19, 54, 128, 7, 4, 'dark'),
    box('comb-clamp', -64, 19, 58, 128, 3, 2, 'bright'), box('soundboard', -67, 9, 31, 134, 10, 2, 'base'),
    box('paper-bed', -63, 31, 10, 126, 76, 3.45, 'dark'),
    box('rocker-beam', -65, 60, 53.6, 130, 4, 2.2));
  const pivotGaps = [-65, -52, -50, -18, -16, 16, 18, 50, 52, 65];
  for (let i = 0; i < pivotGaps.length; i += 2) p.push(box(`pivot-beam-${i}`, pivotGaps[i], 32, 77.7, pivotGaps[i + 1] - pivotGaps[i], 4, 5));
  const guideGaps = [-67, -54.2, -47.8, -20.2, -13.8, 13.8, 20.2, 47.8, 54.2, 67];
  for (let i = 0; i < guideGaps.length; i += 2) p.push(box(`ink-guide-beam-${i}`, guideGaps[i], 73, 29, guideGaps[i + 1] - guideGaps[i], 6, 4));
  for (const x of [-60, 60]) for (const y of [32, 100]) p.push(box(`bed-spacer-${x}-${y}`, x - 2, y, 8, 4, 4, 2));
  for (const x of [-67, 67]) {
    p.push(box(`pivot-post-${x}`, x - 2, 32, 8, 4, 8, 74.7), box(`ink-guide-post-${x}`, x - 2, 73, 8, 4, 6, 21),
      box(`rocker-post-${x}`, x - 2, 60, 8, 4, 4, 47.8));
    for (const y of [104, 114]) p.push(box(`roller-bearing-${x}-${y}`, x - 4, y - 4, 8, 8, 8, 3.5),
      round(`roller-bush-${x}-${y}`, [x - 4, y, 16], [x + 4, y, 16], 4.5, 'bright', 2.05));
  }
  for (const y of [104, 114]) p.push(round(`paper-roller-${y}`, [-63, y, 16], [63, y, 16], 2, 'dark'));
  p.push(round('paper-lower-roller', [-63, 114, 11.45], [63, 114, 11.45], 2, 'dark'));
  LANE_X.forEach((x, i) => {
    p.push(round(`pivot-${i}`, [x - 4, 36, 86], [x + 4, 36, 86], 3.3, 'bright'),
      round(`rocker-pivot-${i}`, [x - 3, 62, 58], [x + 7, 62, 58], 2.2, 'dark'),
      round(`ink-gland-${i}`, [x, 76, 26], [x, 76, 38], 3.2, 'bright', 1.2),
      round(`comb-fastener-${i}`, [x, 20.5, 60], [x, 20.5, 61], 1.05, 'bright'));
    // Seats and axle caps are real mounts, not floating texture.
    p.push(round(`spring-anchor-${i}`, [x, 36, 80], [x, 37, 80], 1.6, 'metal'),
      round(`pivot-cap-${i}`, [x + 4, 36, 86], [x + 5.2, 36, 86], 3.3, 'metal', 1.1),
      round(`gland-collar-${i}`, [x, 76, 38], [x, 76, 39], 3.8, 'metal', 1.2));
  });
  for (const side of [-1, 1]) {
    const x = side * 64;
    p.push(box(`paper-guide-${side}`, x - 1, 82, 13.45, 2, 18, 1.1, 'bright'));
    for (const y of [84, 97]) p.push(round(`guide-screw-${side}-${y}`, [x, y, 14.55], [x, y, 15.15], .75, 'metal'));
  }
  p.push(round('drive-hub', [-98, -22, 87], [-94, -22, 87], 8, 'metal', 3.1),
    round('drive-socket', [-94, -22, 87], [-88, -22, 87], 8, 'metal', 6.5));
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
  const roller = rotateYZ([x, FOLLOWER.y, FOLLOWER.z], pivot, angle), tail = rotateYZ([x, 52, 75], pivot, angle);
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
  const link = (id: string, a: V, b: V, r: number, trimA: number, trimB: number, material: Material = 'bright') => {
    const axis = unit(sub(b, a)); return round(id, add(a, mul(axis, trimA)), add(b, mul(axis, -trimB)), r, material);
  };
  LANE_X.forEach((_, i) => {
    const l = linkage(i, lanes[i]);
    parts.push(link(`follower-${i}`, l.roller, l.pivot, 1.65, 3, 3.3), link(`follower-tail-${i}`, l.pivot, l.tail, 1.65, 3.3, 2),
      round(`reader-roller-${i}`, add(l.roller, [-3, 0, 0]), add(l.roller, [3, 0, 0]), 3, 'dark'),
      link(`coupler-${i}`, l.tail, l.input, 1.1, 2, 2), link(`rocker-in-${i}`, l.input, l.center, 1.35, 2, 2.2, 'metal'), link(`rocker-out-${i}`, l.center, l.output, 1.35, 2.2, 2, 'metal'),
      link(`plunger-link-${i}`, l.output, l.head, 1.1, 2, 2),
      round(`plunger-low-${i}`, add(l.nib, [0, 0, 1.2]), [l.head[0], 76, 26], 1.15, 'bright'),
      round(`plunger-high-${i}`, [l.head[0], 76, 39], add(l.head, [0, 0, -2]), 1.15, 'bright'),
      round(`nib-${i}`, l.nib, add(l.nib, [0, 0, 1.2]), .8, 'dark'));
    for (const side of [-1, 1]) parts.push(link(`reader-fork-${side}-${i}`, add(l.roller, [side * 3.6, 0, 0]), add(l.pivot, [side * 3.6, 0, 0]), .6, 0, 3.3, 'metal'));
    for (const [name, q] of [['tail', l.tail], ['input', l.input], ['output', l.output], ['head', l.head]] as const)
      parts.push(round(`joint-${name}-${i}`, add(q, [-2, 0, 0]), add(q, [2, 0, 0]), 2, 'bright'));
    parts.push(round(`reader-axle-cap-${i}`, add(l.roller, [4.2, 0, 0]), add(l.roller, [5.2, 0, 0]), 1.25, 'bright'));
  });
  const end: V = [-100, -22 + Math.sin(rotation) * 18, 87 + Math.cos(rotation) * 18];
  parts.push(link('crank-arm', [-100, -22, 87], end, 2, 3.1, 1.7), round('crank-pin', end, add(end, [-7, 0, 0]), 1.7, 'dark'),
    round('crank-grip', add(end, [-17, 0, 0]), add(end, [-7, 0, 0]), 3.5, 'dark'),
    // Only the sleeve outside the socket is drawn. Its hidden run retracts
    // into the real counterbore, rather than showing through the housing.
    round('clutch', [-88, -22, 87], [-88 + 3 * clutch, -22, 87], 6.5, 'bright', 3.1));
  return parts;
}

export function springPoints(i: number, load = 0): V[] {
  const l = linkage(i, { load, ring: 0, active: false, signal: false }), a: V = [LANE_X[i], 37, 80];
  const b = add(l.tail, mul(unit(sub(a, l.tail)), 2)), axis = sub(b, a), direction = unit(axis);
  const u: V = [1, 0, 0], v = cross(direction, u), n = 96;
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n, end = Math.min(1, t * 12, (1 - t) * 12), angle = t * Math.PI * 12;
    return add(add(a, mul(axis, t)), add(mul(u, Math.sin(angle) * 1.25 * end), mul(v, Math.cos(angle) * 1.25 * end)));
  });
}
export function tinePoints(i: number, load: number, ring: number): V[] {
  const x = LANE_X[i], l = linkage(i, { load, ring, active: false, signal: false });
  const side = (sign: number) => Array.from({ length: 13 }, (_, k): V => {
    const t = sign > 0 ? k / 12 : 1 - k / 12;
    return [x + sign * (3.2 - .8 * t), 25 + (l.input[1] - 27) * t, 58 + l.bend * (3 * t * t - t * t * t) / 2];
  });
  return [...side(1), ...side(-1)];
}

/** Material coordinates are advected over a flat bed into a cylindrical curl. */
export function paperPoint(x: number, y: number, progress: number, compact = false, underside = false): V {
  const distance = 36 + clamp(progress) * 28 + x * (compact ? .09 : .12);
  const s = Math.max(0, distance - 117), a = s / 62;
  return [-63 + y * .252, distance <= 117 ? distance : 117 + 62 * Math.sin(a), 14 + (distance <= 117 ? 0 : 62 * (1 - Math.cos(a))) - (underside ? .55 : 0)];
}
