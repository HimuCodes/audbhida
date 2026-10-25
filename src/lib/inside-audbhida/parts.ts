import { cylinder, slabOf, type SolidPaths } from './vendor/iso-kit.ts';

/** Anatomy camera matched exactly to the specimen's existing x/y/z projection. */
export const PART_CAMERA = { origin: [0, 0] as [number, number], scale: Math.sqrt(15 / 16), azimuth: 45, elevation: Math.atan(1 / Math.sqrt(2)) * 180 / Math.PI };
export type Part = { name: string; x: number; y: number; z: number; h: number; tone?: 'lo' | 'mid' | 'hi'; motion?: 'roller' | 'head' | 'tine' | 'striker' | 'follower' | 'follower-rod' | 'diaphragm' } &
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

/**
 * The botanical phonograph: one soundboard, four tines (pulse, body, grain,
 * air) of decreasing length with bridge pins; the striker hangs from an
 * overarm behind the tine tips; the follower lever presses an anvil on the
 * soundboard edge; a diaphragm head on the bay floor pulses with commits.
 * Every contact is flush: bottoms land on tops, nothing sinks.
 */
export interface CombPlan { x: number; y: number; w: number; d: number; }
export const TINE_LAYERS = ['pulse', 'body', 'grain', 'air'] as const;
export type TineLayer = typeof TINE_LAYERS[number];
export function combTinePlan(module: CombPlan, floor: number) {
  const sb = { x: module.x + 8, y: module.y + 12, w: module.w - 16, d: module.d - 46 };
  const lengths = [sb.d - 14, sb.d - 32, sb.d - 50, sb.d - 68];
  const tines = TINE_LAYERS.map((layer, i) => ({
    layer,
    x: sb.x + 6 + i * ((sb.w - 12 - 6) / 3),
    y: sb.y + 5,
    w: 6,
    d: lengths[i],
  }));
  return { sb, tines };
}
/**
 * The comb's static solids. The tine BLADES are drawn as bendable paths
 * (machine.ts) rooted in these blocks — roots and pins never move; only
 * the free ends bend, on the shared tineBendProfile.
 */
export function combParts(module: CombPlan, floor: number): Part[] {
  const { sb, tines } = combTinePlan(module, floor);
  const parts: Part[] = [
    { name: 'board-foot-l', kind: 'box', x: sb.x + 2, y: sb.y + sb.d - 12, z: floor, w: 12, d: 4, h: 4, tone: 'lo' },
    { name: 'board-foot-r', kind: 'box', x: sb.x + sb.w - 14, y: sb.y + sb.d - 12, z: floor, w: 12, d: 4, h: 4, tone: 'lo' },
    { name: 'board-foot-b', kind: 'box', x: sb.x + sb.w / 2 - 6, y: sb.y + sb.d - 12, z: floor, w: 12, d: 4, h: 4, tone: 'lo' },
    { name: 'soundboard', kind: 'box', x: sb.x, y: sb.y, z: floor + 4, w: sb.w, d: sb.d, h: 4, tone: 'mid' },
  ];
  for (const tine of tines) {
    parts.push({ name: `tine-root-${tine.layer}`, kind: 'box', x: tine.x, y: tine.y, z: floor + 8, w: tine.w, d: Math.min(6, tine.d), h: 1.6, tone: 'mid' });
    parts.push({ name: `tine-pin-${tine.layer}`, kind: 'round', x: tine.x + tine.w / 2, y: tine.y + 2, r: 1.1, z: floor + 9.6, h: .5 });
  }
  return parts;
}
/** The striker frame: base, pillar, overarm spanning the rank — static; the head rides separately. */
export function pickFrameParts(module: CombPlan, floor: number): Part[] {
  const { sb } = combTinePlan(module, floor);
  const pillarY = sb.y + sb.d + 2;
  return [
    { name: 'striker-base', kind: 'box', x: sb.x + sb.w - 14, y: pillarY - 2, z: floor, w: 14, d: 5, h: 1.5, tone: 'lo' },
    { name: 'striker-pillar', kind: 'box', x: sb.x + sb.w - 10, y: pillarY, z: floor + 1.5, w: 4, d: 4, h: 16, tone: 'mid' },
    { name: 'striker-overarm', kind: 'box', x: sb.x + 2, y: pillarY - 4, z: floor + 17.5, w: sb.x + sb.w - 10 - sb.x - 2 + 4, d: 6, h: 2, tone: 'hi' },
  ];
}
/** The pick head: stem + tip hanging from the overarm above the pulse tine at rest. */
export function pickHeadParts(module: CombPlan, floor: number, tineX: number): Part[] {
  const { sb } = combTinePlan(module, floor);
  const pillarY = sb.y + sb.d + 2;
  return [
    { name: 'striker-stem', kind: 'box', x: tineX - .7, y: pillarY - 3.4, z: floor + 9.9, w: 1.4, d: 3, h: 7.6, tone: 'mid' },
    { name: 'striker-tip', kind: 'box', x: tineX - 1.6, y: pillarY - 3, z: floor + 9.6, w: 3.2, d: 1.6, h: .3, tone: 'lo' },
  ];
}
/** The follower: a pivot column on the case floor beside the tape, its lever resting flush on the anvil. */
export function linkageParts(bridge: { x: number; y: number }, module: CombPlan, caseFloor: number, anvilTop: number): Part[] {
  const { sb } = combTinePlan(module, caseFloor);
  const pivot = { x: bridge.x + 40, y: sb.y - 20 };
  return [
    { name: 'follower-pivot-base', kind: 'box', x: pivot.x - 5, y: pivot.y - 5, z: caseFloor, w: 10, d: 10, h: 1.5, tone: 'lo' },
    { name: 'follower-pivot', kind: 'round', x: pivot.x, y: pivot.y, r: 2.6, z: caseFloor + 1.5, h: anvilTop - caseFloor - 1.5, tone: 'mid' },
    { name: 'follower-pivot-cap', kind: 'round', x: pivot.x, y: pivot.y, r: 4, z: anvilTop, h: 1.4, tone: 'mid' },
    { name: 'follower-anvil-post', kind: 'box', x: sb.x + 4, y: sb.y - 6, z: caseFloor, w: 4, d: 4, h: 8, tone: 'lo' },
    { name: 'follower-anvil', kind: 'box', x: sb.x + 2, y: sb.y - 8, z: caseFloor + 8, w: 8, d: 6, h: 1.6, tone: 'lo' },
    { name: 'follower-arm', kind: 'box', x: pivot.x - 1.2, y: sb.y + 1, z: anvilTop + 1.4, w: 2.4, d: pivot.y + 2.6 - (sb.y + 1), h: 1.4, tone: 'mid', motion: 'follower' },
  ];
}
/**
 * The transport lever, standing on the front rail beside the nameplate: a
 * base plate, a clevis pivot, a ball-tipped arm and a two-notch detent
 * plate. The arm sweeps between the detent stops; every contact is flush.
 * The arm's root stays clear of the carrying-handle slots on both layouts.
 */
export function leverParts(caseRect: { x: number; y: number; w: number; d: number }, caseH: number): Part[] {
  const railTop = caseH + 36; // the front rail's top face
  const x = caseRect.x + (caseRect.w > 450 ? 90 : 54);
  const y = caseRect.y + caseRect.d + 6;
  return [
    { name: 'lever-base', kind: 'box', x: x - 13, y: y - 9, z: railTop, w: 26, d: 18, h: 1.2, tone: 'lo' },
    { name: 'lever-detent', kind: 'box', x: x + 14, y: y - 7, z: railTop + 1.2, w: 5, d: 14, h: 1.2, tone: 'mid' },
    { name: 'lever-detent-stop-a', kind: 'round', x: x + 16.5, y: y - 3.6, z: railTop + 2.4, r: .9, h: 1.5, tone: 'hi' },
    { name: 'lever-detent-stop-b', kind: 'round', x: x + 16.5, y: y + 3.6, z: railTop + 2.4, r: .9, h: 1.5, tone: 'hi' },
    { name: 'lever-pivot-far', kind: 'box', x: x - 3.2, y: y - 3.4, z: railTop + 1.2, w: 4.4, d: 2.4, h: 4.4, tone: 'mid' },
    { name: 'lever-arm', kind: 'box', x: x - 1.4, y: y - 1.1, z: railTop + 2.6, w: 18.4, d: 2.2, h: 1.6, tone: 'hi' },
    { name: 'lever-knob', kind: 'round', x: x + 15.2, y, z: railTop + 4.2, r: 2.4, h: 2.6, tone: 'mid' },
    { name: 'lever-pivot-near', kind: 'box', x: x - 3.2, y: y + 1, z: railTop + 1.2, w: 4.4, d: 2.4, h: 4.4, tone: 'mid' },
    { name: 'lever-pivot-pin', kind: 'round', x, y, z: railTop + 4.2, r: 1.05, h: .8, tone: 'hi' },
  ];
}

/** The ink diaphragm: a taut head on the bay floor beside the ink record. */
export function diaphragmParts(bay: TransportPlan, floor: number): Part[] {
  const x = bay.x + 20, y = bay.y + bay.d / 2;
  return [
    { name: 'diaphragm-rim', kind: 'round', x, y, r: 16, z: floor, h: 1, tone: 'lo' },
    { name: 'diaphragm', kind: 'round', x, y, r: 13.5, z: floor + 1, h: .4, tone: 'hi', motion: 'diaphragm' },
    { name: 'diaphragm-pin', kind: 'round', x, y, r: 1.2, z: floor + 1.4, h: .4 },
  ];
}
