import { cylinder, slabOf, type SolidPaths } from './vendor/iso-kit.ts';

/** Anatomy camera matched exactly to the specimen's existing x/y/z projection. */
export const PART_CAMERA = { origin: [0, 0] as [number, number], scale: Math.sqrt(15 / 16), azimuth: 45, elevation: Math.atan(1 / Math.sqrt(2)) * 180 / Math.PI };
export type Part = { name: string; x: number; y: number; z: number; h: number; tone?: 'lo' | 'mid' | 'hi'; motion?: 'roller' | 'head' | 'writer-v' | 'writer-u' | 'writer-tip' } &
  ({ kind: 'box'; w: number; d: number } | { kind: 'round'; r: number });
export const projectPart = (x: number, y: number, z = 0): [number, number] => [(x - y) * Math.sqrt(3) / 2, (x + y) / 2 - z];
export function partPaths(p: Part): SolidPaths {
  return p.kind === 'round' ? cylinder(p.x, p.y, p.r, p.z, p.h, PART_CAMERA, 32)
    : slabOf({ x: p.x, y: p.y, w: p.w, d: p.d, r: 0 }, p.z, p.h, PART_CAMERA);
}
const ramps = { lo: ['#efeeea', '#e4e3df', '#deddd8', '#d8d7d2', '#d0cfc9'], mid: ['#f6f5f2', '#efeeea', '#e4e3df', '#deddd8', '#d8d7d2'], hi: ['#ffffff', '#f6f5f2', '#efeeea', '#e4e3df', '#deddd8'] };
export function partSvg(p: Part): string {
  const paths = partPaths(p), tones = ramps[p.tone ?? 'mid'];
  return `<g data-part="${p.name}">${paths.shades.map((d, i) => d ? `<path d="${d}" fill="${tones[i + 1]}"/>` : '').join('')}<path d="${paths.top}" fill="${tones[0]}"/><path d="${paths.outline}" fill="none" stroke="#171714" stroke-opacity=".22" stroke-width=".65"/></g>`;
}

export interface TransportPlan { x: number; y: number; w: number; d: number; }
export function transportParts(tape: TransportPlan, bridge: { x: number; y: number }, floor: number): Part[] {
  const vertical = tape.w < tape.d;
  const half = (vertical ? tape.w : tape.d) / 2;
  const extent = Math.min(23, half - 3);
  const at = (u: number, v: number) => vertical ? { x: bridge.x + u, y: bridge.y + v } : { x: bridge.x + v, y: bridge.y + u };
  const parts: Part[] = [];
  const box = (name: string, u: number, v: number, w: number, d: number, z: number, h: number, tone: Part['tone'] = 'mid') => {
    const p = at(u, v); parts.push({ name, kind: 'box', ...p, w: vertical ? w : d, d: vertical ? d : w, z, h, tone });
  };
  const round = (name: string, u: number, v: number, r: number, z: number, h: number, motion?: Part['motion']) => parts.push({ name, kind: 'round', ...at(u, v), r, z, h, motion });
  // All contacts are flush. The tape travels in the open lane between bearings.
  for (const side of [-1, 1]) {
    const u = side < 0 ? -extent : extent - 5;
    box(`bridge-foot-${side}`, u, -8, 5, 16, floor, 1.5, 'lo');
    box(`bridge-post-${side}`, u + .5, -3, 4, 6, floor + 1.5, 8, 'mid');
    round(`foot-bolt-a-${side}`, u + 2.5, -5.5, .8, floor + 1.5, .35);
    round(`foot-bolt-b-${side}`, u + 2.5, 5.5, .8, floor + 1.5, .35);
    const cu = side * (extent - 10), cv = side * 8;
    round(`bearing-foot-${side}`, cu, cv, 5, floor, 1.2);
    round(`bearing-${side}`, cu, cv, 4.3, floor + 1.2, 1.2);
    round(`capstan-${side}`, cu, cv, 3.5, floor + 2.4, 4, 'roller');
    round(`capstan-crown-${side}`, cu, cv, 4.1, floor + 6.4, .7, 'roller');
    round(`capstan-hub-${side}`, cu, cv, 1.3, floor + 7.1, .6, 'roller');
    for (const offset of [-1, 1]) round(`bearing-bolt-${side}-${offset}`, cu + offset * 4.6, cv, .35, floor + 1.2, .3);
  }
  box('reader-crossbar', -extent, -3, extent * 2, 6, floor + 9.5, 2.5, 'hi');
  box('reader-shoe', -3, -3, 6, 6, floor, 9.5, 'hi');
  box('reader-window', -2, -2, 4, 4, floor + 12, .4, 'lo');
  for (const side of [-1, 1]) round(`bridge-bolt-${side}`, side * (extent - 2.5), 0, .9, floor + 12, .4);
  // Guide strips belong to the cartridge edges, not a new decorative module.
  for (const side of [-1, 1]) {
    const u = side < 0 ? -half + 1 : half - 3;
    box(`guide-${side}`, u, -22, 2, 44, floor, .8, 'lo');
    for (const v of [-18, 18]) round(`guide-bolt-${side}-${v}`, u + 1, v, .5, floor + .8, .25);
  }
  return parts;
}

export function resonatorParts(module: TransportPlan, floor: number, lift = 6): Part[] {
  const cy = module.y + module.d / 2, left = module.x + 24, right = module.x + module.w - 24;
  const parts: Part[] = [];
  for (const [i, x] of [left, right].entries()) {
    parts.push({ name: `string-foot-${i}`, kind: 'round', x, y: cy, z: floor, r: 4.5, h: 1, tone: 'lo' },
      { name: `string-post-${i}`, kind: 'box', x: x - 2, y: cy - 2, z: floor + 1, w: 4, d: 4, h: 5.5 },
      { name: `string-cap-${i}`, kind: 'round', x, y: cy, z: floor + 6.5, r: 3.2, h: .8, tone: 'hi' },
      { name: `string-pin-${i}`, kind: 'round', x, y: cy, z: floor + 7.3, r: .8, h: .5 });
  }
  const mid = (left + right) / 2;
  parts.push({ name: 'striker-base', kind: 'box', x: mid - 4, y: cy + 9, z: floor, w: 8, d: 7, h: 1, tone: 'lo' },
    { name: 'striker-pillar', kind: 'box', x: mid - 2, y: cy + 11, z: floor + 1, w: 4, d: 3, h: 15, tone: 'mid' },
    { name: 'striker-overarm', kind: 'box', x: mid - 2, y: cy - 2, z: floor + 16, w: 4, d: 16, h: 2, tone: 'hi' },
    { name: 'striker-stem', kind: 'box', x: mid - .65, y: cy - .65, z: floor + 7.7 + lift, w: 1.3, d: 1.3, h: 8.3 - lift, tone: 'mid' },
    { name: 'striker-tip', kind: 'box', x: mid - 1.3, y: cy - 1.3, z: floor + 7.5 + lift, w: 2.6, d: 2.6, h: .2, tone: 'lo' });
  return parts;
}

/** Same affine garden-to-bed placement used by the ink renderer. */
export function writerPoint(bay: TransportPlan, vertical: boolean, point: { x: number; y: number }) {
  const ix = bay.x + 6, iy = bay.y + 6, w = bay.w - 12, d = bay.d - 12;
  return vertical ? { x: ix + point.y / 500 * w, y: iy + point.x / 1000 * d }
    : { x: ix + point.x / 1000 * w, y: iy + point.y / 500 * d };
}
export function writerParts(bay: TransportPlan, vertical: boolean, floor: number, point = { x: 65, y: 280 }, lift = 4): Part[] {
  const parts: Part[] = [], w = bay.w - 12, d = bay.d - 12;
  const short = vertical ? w : d, long = vertical ? d : w;
  const at = (u: number, v: number) => vertical ? { x: bay.x + 6 + u, y: bay.y + 6 + v } : { x: bay.x + 6 + v, y: bay.y + 6 + u };
  const box = (name: string, u: number, v: number, ww: number, dd: number, z: number, h: number, motion?: Part['motion']) => {
    parts.push({ name, kind: 'box', ...at(u, v), w: vertical ? ww : dd, d: vertical ? dd : ww, z, h, motion, tone: 'mid' });
  };
  for (const [side, u] of [[0, 3], [1, short - 3]]) {
    for (const [end, v] of [[0, 10], [1, long - 10]]) {
      box(`writer-foot-${side}-${end}`, u - 2, v - 3, 4, 6, floor, 1);
      box(`writer-post-${side}-${end}`, u - 1, v - 1, 2, 2, floor + 1, 14);
    }
    box(`writer-rail-${side}`, u - 1, 4, 2, long - 8, floor + 15, 2);
  }
  const u = point.y / 500 * short, v = point.x / 1000 * long;
  box('writer-bridge', 1, v - 1, short - 2, 2, floor + 17, 2, 'writer-v');
  box('writer-carriage', u - 3, v - 2, 6, 4, floor + 19, 2.5, 'writer-u');
  box('writer-stem', u - .5, v - .5, 1, 1, floor + .5 + lift, 16.5 - lift, 'writer-tip');
  box('writer-tip', u - 1, v - 1, 2, 2, floor + .3 + lift, .2, 'writer-tip');
  return parts;
}
