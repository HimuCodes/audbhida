import { chamberInk, createSpecimenGarden, type Specimen } from './model.ts';
import { stream } from '../signal/prng.ts';
import { partSvg, transportParts, combParts, combTinePlan, pickFrameParts, pickHeadParts, linkageParts, diaphragmParts, leverParts, TINE_LAYERS, projectPart, type TineLayer } from './parts.ts';
import { tineBendProfile } from './mechanics.ts';
export type { TineLayer };
import { stringDisplacement } from './mechanics.ts';
import { mechanicalOrder } from './mechanical-order.ts';

/**
 * Inside Audbhida — the machine (v2: modular synth case).
 *
 * One isometric object in the manner of a technical specimen: a raised case
 * with side rails, flat modules screwed to the floor, patch sockets joined by
 * pre-patched cables, a dark display, an engraved nameplate and an open ink
 * bay. Four paper tones carry the structure; the single signal blue is
 * reserved for whatever the current event is doing — the reader cursor, the
 * hot cable, the lit resonator, the display's event line.
 *
 * The machine is one causal chain: seed register -> tape transport -> reader
 * -> voices -> ink bay. The tape transport is the protagonist; everything else
 * is instrumentation. The display reports the run and the ink bay accumulates
 * the same garden topology the live instrument grows.
 *
 * Flat circles are drawn as their exact projected ellipse — rx = r·K,
 * ry = r/2 — with ticks placed parametrically; the controller moves hands
 * and pointers through discPoint() so rotation stays projection-true.
 * Geometry is a pure function of (specimen, profile) so the server plate,
 * the no-JS fallback and the live controller share one machine.
 */

export type MachineProfile = 'wide' | 'compact';

const K = Math.cos(Math.PI / 6);
/** Isometric projection: +x runs to the lower right, +y to the lower left, +z up. */
const px = (x: number, y: number) => (x - y) * K;
const py = (x: number, y: number, z: number) => (x + y) * 0.5 - z;
const P = (x: number, y: number, z = 0) => `${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)}`;
const poly = (points: [number, number, number][]) => `M${points.map(([x, y, z]) => P(x, y, z)).join('L')}Z`;

/** A point of radius r at world-plane angle a, as screen offsets from a disc centre. */
export function discPoint(a: number, r: number): [number, number] {
  return [((Math.cos(a) - Math.sin(a)) * r * K), ((Math.cos(a) + Math.sin(a)) * r * .5)];
}

/* Paper tones — the site's surfaces, one step darker per face. */
const T = {
  top: '#ffffff',
  recess: '#f6f5f2',
  mid: '#efeeea',
  lo: '#e4e3df',
  deep: '#d8d7d2',
  ink: '#171714',
  accent: '#315bd6',
  screen: '#1d1e1b',
  screenText: '#e9e7df',
  screenAccent: '#8fb0f2',
  body: '#81736e',
  rose: '#c6a4a6',
  leaf: '#6b8a70',
  mint: '#a8c4ad',
  amber: '#b58a4a',
} as const;
const EDGE = `stroke="${T.ink}" stroke-opacity=".16"`;
const HAIR = `stroke="${T.ink}" stroke-opacity=".09"`;
const ENGRAVE = `stroke="${T.ink}" stroke-opacity=".2"`;
const MONO = `font-family="'IBM Plex Mono',monospace"`;

export interface MachineLayout {
  case: { x: number; y: number; w: number; d: number; h: number };
  modules: {
    display: { x: number; y: number; w: number; d: number };
    seed: { x: number; y: number; w: number; d: number };
    clock?: { cx: number; cy: number; r: number };
    motif?: { cx: number; cy: number; r: number };
    tape: { x: number; y: number; w: number; d: number };
    bus?: { x: number; y: number; w: number; d: number };
    voices: { x: number; y: number; w: number; d: number }[];
    bay: { x: number; y: number; w: number; d: number };
    form?: { x: number; y: number; w: number; d: number };
    fx?: { x: number; y: number; w: number; d: number };
    knobs?: [number, number][];
  };
  bridge: { x: number; y: number };
  travelMs: number;
}

export const WIDE: MachineLayout = {
  case: { x: 0, y: 0, w: 500, d: 312, h: 10 },
  modules: {
    display: { x: 30, y: 20, w: 126, d: 72 },
    seed: { x: 30, y: 100, w: 126, d: 74 },
    tape: { x: 170, y: 20, w: 74, d: 272 },
    voices: [{ x: 258, y: 20, w: 110, d: 264 }],
    bay: { x: 380, y: 20, w: 108, d: 192 },
  },
  bridge: { x: 207, y: 156 },
  travelMs: 900,
};

export const COMPACT: MachineLayout = {
  case: { x: 0, y: 0, w: 400, d: 344, h: 10 },
  modules: {
    display: { x: 18, y: 16, w: 170, d: 66 },
    seed: { x: 18, y: 90, w: 170, d: 76 },
    tape: { x: 18, y: 176, w: 364, d: 44 },
    voices: [{ x: 196, y: 16, w: 186, d: 170 }],
    bay: { x: 18, y: 228, w: 364, d: 104 },
  },
  bridge: { x: 200, y: 198 },
  travelMs: 900,
};

/* ---------- part kit ---------- */

function slab(x: number, y: number, w: number, d: number, z0: number, h: number, opts: { top?: string; side?: string; shade?: string } = {}) {
  const top = opts.top ?? T.top, side = opts.side ?? T.mid, shade = opts.shade ?? T.lo;
  const x1 = x + w, y1 = y + d, zt = z0 + h;
  const faces =
    `<path d="${poly([[x, y1, zt], [x, y1, z0], [x1, y1, z0], [x1, y1, zt]])}" fill="${side}" ${EDGE}/>` +
    `<path d="${poly([[x1, y, zt], [x1, y, z0], [x1, y1, z0], [x1, y1, zt]])}" fill="${shade}" ${EDGE}/>`;
  const topFace = `<path d="${poly([[x, y, zt], [x1, y, zt], [x1, y1, zt], [x, y1, zt]])}" fill="${top}" ${EDGE}/>`;
  return { faces, topFace, all: faces + topFace };
}

/** Content on a top face: local u runs along world +x, local v along world +y. */
function topPlate(origin: [number, number, number], content: string) {
  const [x, y, z] = origin;
  return `<g transform="matrix(${K.toFixed(4)} 0.5 ${(-K).toFixed(4)} 0.5 ${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)})">${content}</g>`;
}

/** Flat circle on a top face: the exact projected ellipse. */
function disc(cx: number, cy: number, z: number, r: number, fill: string, extra = '') {
  return `<ellipse cx="${px(cx, cy).toFixed(1)}" cy="${py(cx, cy, z).toFixed(1)}" rx="${(r * K).toFixed(2)}" ry="${(r * .5).toFixed(2)}" fill="${fill}" ${extra}/>`;
}

/** Tick on a flat disc, from world-plane angle a, between radii r0 and r1. */
const discTick = (cx: number, cy: number, z: number, a: number, r0: number, r1: number, width = .8) => {
  const [x0, y0] = discPoint(a, r0), [x1, y1] = discPoint(a, r1);
  return `<path d="M${(px(cx, cy) + x0).toFixed(1)} ${(py(cx, cy, z) + y0).toFixed(1)}L${(px(cx, cy) + x1).toFixed(1)} ${(py(cx, cy, z) + y1).toFixed(1)}" fill="none" stroke="${T.ink}" stroke-opacity=".2" stroke-width="${width}"/>`;
};

const screw = (x: number, y: number, z: number) =>
  `<g transform="translate(${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)})"><ellipse rx="3" ry="1.8" fill="${T.recess}" ${HAIR}/><path d="M-1.8 0H1.8" ${ENGRAVE} stroke-width=".8"/></g>`;

const socket = (x: number, y: number, z: number, ns: string, id?: string) =>
  `<g ${id ? `id="${ns}-${id}"` : ''} transform="translate(${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)})">
    <ellipse rx="4.6" ry="2.7" fill="${T.deep}" ${EDGE}/><ellipse rx="2.1" ry="1.3" fill="${T.ink}" fill-opacity=".55"/>
  </g>`;

/* ---------- modules ---------- */

function displayModule(specimen: Specimen, L: MachineLayout, ns: string, growth: number) {
  const m = L.modules.display, z = L.case.h;
  const plate = slab(m.x, m.y, m.w, m.d, z, 5);
  const big = profileOf(L) === 'compact';
  const sw = m.w - 20, sd = big ? 94 : m.d - 24;
  const fs = big ? 20 : 10, fs2 = fs;
  const spacing = big ? .5 : 1.6, spacing2 = big ? .5 : .8;
  const y1 = big ? 23 : 12, y2 = big ? 54 : 28, y3 = big ? 85 : 44;
  const content = `
    <rect width="${sw}" height="${sd}" rx="2.5" fill="${T.screen}"/>
    <rect x="1.2" y="1.2" width="${sw - 2.4}" height="${sd - 2.4}" rx="2" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>
    <clipPath id="${ns}-screen-clip"><rect width="${sw}" height="${sd}" rx="2.5"/></clipPath>
    <g clip-path="url(#${ns}-screen-clip)">
      <text id="${ns}-disp-seed" x="9" y="${y1}" font-size="${fs}" letter-spacing="${spacing}" fill="${T.screenText}" ${MONO}>SEED ${specimen.seed}</text>
      <text id="${ns}-disp-event" x="9" y="${y2}" font-size="${fs}" letter-spacing="${spacing}" fill="${T.screenAccent}" ${MONO}>E-- ·-----</text>
      <text id="${ns}-disp-growth" x="9" y="${y3}" font-size="${fs2}" letter-spacing="${spacing2}" fill="${T.screenText}" fill-opacity=".82" ${MONO}>G${String(growth).padStart(3, '0')} · ${big ? '' : 'ENT '}${specimen.entropy.toFixed(2).replace(/^0/, '')}</text>
    </g>`;
  // At phone scale a flat face cannot hold three readable rows. A small
  // upright housing keeps the type on a real face, with its base on the plate.
  const housing = big ? slab(m.x + 5, m.y + 24, m.w - 10, 6, z + 5, 100).all : '';
  const screen = big
    ? `<g data-ia-screen data-width="${sw}" data-height="${sd}" transform="matrix(${K.toFixed(4)} .5 0 1 ${px(m.x + 10, m.y + 30).toFixed(1)} ${py(m.x + 10, m.y + 30, z + 102).toFixed(1)})">${content}</g>`
    : topPlate([m.x + 11, m.y + 13, z + 5], `<g data-ia-screen data-width="${sw}" data-height="${sd}">${content}</g>`);
  const led = `<circle id="${ns}-led" cx="${px(m.x + m.w - 7, m.y + 6).toFixed(1)}" cy="${py(m.x + m.w - 7, m.y + 6, z + 5).toFixed(1)}" r="2.6" fill="${T.accent}" opacity="0"/>`;
  return `${plate.all}${housing}${screen}${led}${screw(m.x + 6, m.y + m.d - 7, z + 5)}`;
}

function seedModule(specimen: Specimen, L: MachineLayout, ns: string) {
  const m = L.modules.seed, z = L.case.h;
  const digits = specimen.seed.split('');
  const step = (m.w - 34) / 3;
  const r = 11;
  // Hit pads carry each thumbwheel toward a full touch target where the
  // register's pitch allows it: the wide plate renders above unit scale, so
  // r+9 lands past 44 px at the 900 px layout. On compact the wheels sit
  // 39 user units apart — r+8 is the largest circle that never reaches a
  // neighbour, which is as far as the pitch permits.
  const hitPad = profileOf(L) === 'compact' ? 8 : 9;
  let wheels = '';
  for (let i = 0; i < 4; i++) {
    const cx = m.x + 17 + i * step, cy = m.y + 22;
    const ticks = Array.from({ length: 16 }, (_, t) => discTick(cx, cy, z + 5, t / 16 * Math.PI * 2, r - (t % 4 === 0 ? 4.5 : 3), r)).join('');
    wheels += `<g id="${ns}-wheel-${i}" tabindex="0" role="button" aria-label="hex digit ${i + 1} of the seed — now ${digits[i]}; tap or press Enter to advance"><circle cx="${px(cx, cy).toFixed(1)}" cy="${py(cx, cy, z + 5).toFixed(1)}" r="${(r + hitPad).toFixed(1)}" fill="#000" fill-opacity="0"/>${disc(cx, cy, z + 5, r + 3.5, T.recess, HAIR)}${disc(cx, cy, z + 5, r, T.top, EDGE)}${ticks}
      <g transform="translate(${px(cx, cy).toFixed(1)} ${py(cx, cy, z + 5).toFixed(1)})"><g class="ia-wheel-rot"><text x="0" y="${(r * .38).toFixed(1)}" text-anchor="middle" font-size="${(r * 1.1).toFixed(1)}" fill="${T.ink}" class="ia-digit" data-digit="${digits[i]}">${digits[i]}</text></g></g>
      <path d="M${px(cx, cy).toFixed(1)} ${(py(cx, cy, z + 5) - r * .5 - 5).toFixed(1)}V${(py(cx, cy, z + 5) - r * .5 - 2).toFixed(1)}" stroke="${T.accent}" stroke-width="1.6"/>
    </g>`;
  }
  // Idler gear train coupling the wheels to the socket.
  let gears = '';
  for (let i = 0; i < 3; i++) {
    const gx = m.x + 30 + i * 30, gy = m.y + m.d - 13;
    const teeth = Array.from({ length: 8 }, (_, t) => discTick(gx, gy, z + 5, t / 8 * Math.PI * 2, 3.4, 5)).join('');
    gears += `<g class="ia-gear" id="${ns}-gear-${i}" data-pivot-x="${px(gx, gy).toFixed(1)}" data-pivot-y="${py(gx, gy, z + 5).toFixed(1)}">${disc(gx, gy, z + 5, 5, T.mid, EDGE)}${teeth}${disc(gx, gy, z + 5, 1.4, T.deep)}</g>`;
  }
  return slab(m.x, m.y, m.w, m.d, z, 5).all + wheels + gears +
    screw(m.x + 7, m.y + 7, z + 5) + screw(m.x + m.w - 7, m.y + m.d - 7, z + 5) +
    socket(m.x + m.w + 6, m.y + m.d / 2, z + 5, ns);
}

/** The tape cartridge: events sprocketed along its length; the head rides fixed. */
function tapeModule(specimen: Specimen, L: MachineLayout, ns: string) {
  const t = L.modules.tape, z = L.case.h;
  const vertical = t.w < t.d;
  const length = vertical ? t.d : t.w, inset = 14;
  const at = (step: number) => vertical
    ? { x: t.x + t.w / 2, y: t.y + 7 + step / 127 * (length - inset) }
    : { x: t.x + 20 + step / 127 * (length - 40), y: t.y + t.d / 2 };
  let marks = '', sprockets = '';
  for (let s = 0; s <= 127; s += 4) {
    const p = at(s);
    sprockets += `<circle cx="${px(p.x, p.y).toFixed(1)}" cy="${py(p.x, p.y, z + 6).toFixed(1)}" r="1" fill="${T.deep}"/>`;
  }
  for (const entry of specimen.events) {
    const p = at(entry.at * specimen.bpm / 60 * 4), v = entry.event.velocity;
    const sx = px(p.x, p.y).toFixed(1), sy = py(p.x, p.y, z + 6).toFixed(1), tf = `transform="translate(${sx} ${sy})" data-event="${entry.index}"`;
    if (entry.event.layer === 'pulse') marks += `<rect ${tf} x="-1.4" y="${(-(4 + v * 5)).toFixed(1)}" width="2.8" height="${(8 + v * 10).toFixed(1)}" fill="${T.ink}"/>`;
    else if (entry.event.layer === 'body') marks += `<rect ${tf} x="-3" y="-7.5" width="6" height="15" fill="${T.body}"/>`;
    else if (entry.event.layer === 'grain') marks += `<circle ${tf} r="1.9" fill="${T.leaf}"/>`;
    else marks += vertical
      ? `<rect ${tf} x="-13" y="-.8" width="26" height="1.6" fill="${T.lo}"/>`
      : `<rect ${tf} x="-.8" y="-6" width="1.6" height="12" fill="${T.lo}"/>`;
  }
  const clip = `<clipPath id="${ns}-tape-clip"><path d="${poly([
    [t.x + 2, t.y + 2, z + 6], [t.x + t.w - 2, t.y + 2, z + 6], [t.x + t.w - 2, t.y + t.d - 2, z + 6], [t.x + 2, t.y + t.d - 2, z + 6],
  ])}"/></clipPath>`;
  // Sprocket teeth on the cartridge edge — the tape slides behind them.
  let teeth = '';
  for (let s = 0; s <= 127; s += 8) {
    const p = at(s);
    teeth += vertical
      ? `<path d="M${(px(p.x - t.w / 2 + 1, p.y) - 1.4).toFixed(1)} ${(py(p.x - t.w / 2 + 1, p.y, z + 5) + 2).toFixed(1)}L${(px(p.x - t.w / 2 + 1, p.y) - 1.4).toFixed(1)} ${(py(p.x - t.w / 2 + 1, p.y, z + 5) - 2).toFixed(1)}L${(px(p.x - t.w / 2 + 1, p.y) + 2.6).toFixed(1)} ${(py(p.x - t.w / 2 + 1, p.y, z + 5)).toFixed(1)}Z" fill="${T.deep}"/>`
      : `<path d="M${(px(p.x, p.y - t.d / 2 + 1) - 2).toFixed(1)} ${(py(p.x, p.y - t.d / 2 + 1, z + 5) - 1.4).toFixed(1)}L${(px(p.x, p.y - t.d / 2 + 1) + 2).toFixed(1)} ${(py(p.x, p.y - t.d / 2 + 1, z + 5) - 1.4).toFixed(1)}L${(px(p.x, p.y - t.d / 2 + 1)).toFixed(1)} ${(py(p.x, p.y - t.d / 2 + 1, z + 5) + 2.6).toFixed(1)}Z" fill="${T.deep}"/>`;
  }
  return slab(t.x, t.y, t.w, t.d, z, 6).all + teeth + clip + `<g clip-path="url(#${ns}-tape-clip)"><g id="${ns}-tape">${sprockets}${marks}</g></g>`;
}

/**
 * A tine blade: a slender bar from its fixed root to the free tip, bending
 * on the shared cantilever profile. Two strokes read as a shaded slender
 * solid (ink under, paper over); the identity disc rides the tip.
 */
export function tineBladePath(profile: MachineProfile, layer: TineLayer, bend: number): string {
  const L = profile === 'wide' ? WIDE : COMPACT, z = L.case.h;
  const tines = combTinePlan(L.modules.voices[0], z).tines;
  const tine = tines.find(t => t.layer === layer)!;
  const cx = tine.x + tine.w / 2, y0 = tine.y + 4, y1 = tine.y + tine.d - 2, zb = z + 8.8;
  return Array.from({ length: 25 }, (_, i) => {
    const u = i / 24, y = y0 + (y1 - y0) * u, zz = zb + tineBendProfile(u, bend);
    return `${i ? 'L' : 'M'}${px(cx, y).toFixed(1)} ${py(cx, y, zz).toFixed(1)}`;
  }).join('');
}

function combModule(L: MachineLayout, ns: string) {
  const z = L.case.h, m = L.modules.voices[0];
  const order = (mechanicalOrder as Record<string, Record<string, number>>)[profileOf(L)] ?? {};
  const plan = combTinePlan(m, z);
  const { tines } = plan;
  const tineX = tines[0].x + tines[0].w / 2;
  const anvilTop = z + 9.6;
  const parts = [
    ...combParts(m, z),
    ...pickFrameParts(m, z),
    ...pickHeadParts(m, z, tineX),
    ...linkageParts(L.bridge, m, z, anvilTop),
  ].sort((a, b) => (order[a.name] ?? 0) - (order[b.name] ?? 0));
  // Identity tips keep the voice colour language: accent, rose, mint, amber.
  const tips: Record<TineLayer, string> = { pulse: T.accent, body: T.rose, grain: T.mint, air: T.amber };
  let blades = '';
  for (const tine of tines) {
    const cx = tine.x + tine.w / 2, tipY = tine.y + tine.d - 2;
    blades += `<g data-motion="tine" data-layer="${tine.layer}" data-part-id="${ns}-tine-${tine.layer}">
      <path data-tine-blade d="${tineBladePath(profileOf(L), tine.layer, 0)}" fill="none" stroke="${T.ink}" stroke-opacity=".38" stroke-width="6.4" stroke-linecap="round"/>
      <path data-tine-blade d="${tineBladePath(profileOf(L), tine.layer, 0)}" fill="none" stroke="#fdfdfc" stroke-width="5.4" stroke-linecap="round"/>
      <circle data-tine-tip cx="${px(cx, tipY).toFixed(1)}" cy="${py(cx, tipY, z + 8.8).toFixed(1)}" r="1.5" fill="${tips[tine.layer]}"/>
    </g>`;
  }
  let out = '';
  for (const p of parts) {
    let art = partSvg(p);
    if (p.name.startsWith('striker-stem') || p.name.startsWith('striker-tip')) continue; // drawn in the pick group
    if (p.motion === 'follower') art = `<g data-motion="follower">${art}</g>`;
    out += `<g id="${ns}-${p.name}">${art}</g>`;
  }
  // The pick head hangs from the overarm above the pulse tine at rest; the
  // controller slides it along the rank and dips it onto the struck tip.
  const pickHead = pickHeadParts(m, z, tineX)
    .sort((x, y) => (order[x.name] ?? 0) - (order[y.name] ?? 0))
    .map(p => partSvg(p)).join('');
  const pick = `<g data-motion="pick" data-part-id="${ns}-pick">${pickHead}</g>`;
  return out + pick + blades;
}

/* ---------- bay, ink, nameplate ---------- *//* ---------- bay, ink, nameplate ---------- */

function inkBay(L: MachineLayout) {
  const b = L.modules.bay, z = L.case.h;
  const wall = 6, depth = 8;
  const x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.d;
  const ix0 = x0 + wall, iy0 = y0 + wall, ix1 = x1 - wall, iy1 = y1 - wall;
  const rimZ = z + 5, floorZ = z - depth + 5;
  const far =
    `<path d="${poly([[x0, y0, rimZ], [x1, y0, rimZ], [x1, y0, floorZ], [x0, y0, floorZ]])}" fill="${T.lo}" ${EDGE}/>` +
    `<path d="${poly([[x1, y0, rimZ], [x1, y1, rimZ], [x1, y1, floorZ], [x1, y0, floorZ]])}" fill="${T.mid}" ${EDGE}/>`;
  const floor = `<path data-ia-bay-floor d="${poly([[ix0, iy0, floorZ], [ix1, iy0, floorZ], [ix1, iy1, floorZ], [ix0, iy1, floorZ]])}" fill="${T.recess}" ${HAIR}/>` +
    // Printmaker's crop marks at the bed corners.
    [[ix0 + 5, iy0 + 5, 1, 1], [ix1 - 5, iy0 + 5, -1, 1], [ix0 + 5, iy1 - 5, 1, -1], [ix1 - 5, iy1 - 5, -1, -1]]
      .map(([x, y, dx, dy]) => `<path d="M${P(x, y, floorZ)}L${P(x + 7 * dx, y, floorZ)}M${P(x, y, floorZ)}L${P(x, y + 7 * dy, floorZ)}" stroke="${T.ink}" stroke-opacity=".15" stroke-width=".7"/>`).join('');
  const pins = [[ix0 + 2.5, iy0 + 2.5], [ix1 - 2.5, iy0 + 2.5], [ix0 + 2.5, iy1 - 2.5], [ix1 - 2.5, iy1 - 2.5]]
    .map(([x, y]) => disc(x, y, rimZ, 2.2, T.deep)).join('');
  const near =
    `<path d="${poly([[x0, y1, rimZ], [x1, y1, rimZ], [x1, y1, floorZ], [x0, y1, floorZ]])}" fill="${T.lo}" ${EDGE}/>` +
    `<path d="${poly([[x0, y0, rimZ], [x0, y1, rimZ], [ix0, iy1, rimZ], [ix0, iy0, rimZ]])}" fill="${T.recess}" ${HAIR}/>`;
  return { far, floor, near, pins, inner: { ix0, iy0, ix1, iy1, floorZ } };
}

export function renderInk(specimen: Specimen, profile: MachineProfile, ink: ReturnType<typeof chamberInk>, bloomOpen: number): string {
  const L = profile === 'wide' ? WIDE : COMPACT, ns = profile === 'wide' ? 'iaw' : 'iac';
  const { inner } = inkBay(L);
  const floorZ = inner.floorZ;
  // Garden x (0..1000) runs along the bay's long axis; garden y (0..500) across it.
  const longX = profile === 'wide';
  const su = longX ? (inner.iy1 - inner.iy0) / 1000 : (inner.ix1 - inner.ix0) / 1000;
  const sv = longX ? (inner.ix1 - inner.ix0) / 500 : (inner.iy1 - inner.iy0) / 500;
  const e = px(inner.ix0, inner.iy0), f = py(inner.ix0, inner.iy0, floorZ);
  const m = longX
    ? `matrix(${(-su * K).toFixed(4)} ${(su * .5).toFixed(4)} ${(sv * K).toFixed(4)} ${(sv * .5).toFixed(4)} ${e.toFixed(1)} ${f.toFixed(1)})`
    : `matrix(${(su * K).toFixed(4)} ${(su * .5).toFixed(4)} ${(-sv * K).toFixed(4)} ${(sv * .5).toFixed(4)} ${e.toFixed(1)} ${f.toFixed(1)})`;
  const inkScale = Math.sqrt(su * sv);
  // Widths are already converted to the bay's projected scale. Keep SVG from
  // shrinking them a second time through the garden-to-bay matrix.
  const strokes = ink.strokes.map(s => `<path d="${s.d}" fill="none" stroke="${s.tone}" vector-effect="non-scaling-stroke" stroke-width="${Math.max(.65, parseFloat(s.width) * inkScale * 1.9).toFixed(2)}"/>`).join('');
  const leaves = ink.leaves.length ? `<path d="${ink.leaves.join('')}" fill="${T.mint}" fill-opacity=".26" stroke="${T.leaf}" stroke-width=".65"/>` : '';
  const spores = ink.spores ? `<path d="${ink.spores}" fill="${T.leaf}"/>` : '';
  const buds = ink.buds ? `<path d="${ink.buds}" fill="${T.ink}"/>` : '';
  let bloom = '';
  if (bloomOpen > 0) {
    const r = stream(specimen.seed, 'ia-bloom', 0), petals = 4 + Math.floor(r() * 2), radius = (17 + r() * 7) * 1.6;
    const tip = inkTip(ink);
    if (tip) {
      // Each petal opens in its own window of the bloom's progress — a
      // staggered unfurling, not one scale. A soft halo sits underneath.
      const petalScale = (i: number) => {
        const t = Math.min(1, Math.max(0, (bloomOpen - i * .14) / .58));
        return t * t * (3 - 2 * t);
      };
      const petalPaths = Array.from({ length: petals }, (_, i) => {
        const a = i / petals * Math.PI * 2, x = Math.cos(a) * radius, y = Math.sin(a) * radius;
        const d = `M0 0C${(x * .35 - y * .3).toFixed(1)} ${(y * .35 + x * .3).toFixed(1)} ${(x - y * .25).toFixed(1)} ${(y + x * .25).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}C${(x + y * .25).toFixed(1)} ${(y - x * .25).toFixed(1)} ${(x * .35 + y * .3).toFixed(1)} ${(y * .35 - x * .3).toFixed(1)} 0 0`;
        return `<path d="${d}" transform="scale(${petalScale(i).toFixed(3)})" fill="${T.mint}" fill-opacity=".55" stroke="${T.leaf}" stroke-width=".8"/>`;
      }).join('');
      const halo = `<ellipse rx="${(radius * 1.2 * bloomOpen).toFixed(1)}" ry="${(radius * .6 * bloomOpen).toFixed(1)}" fill="${T.mint}" opacity=".14"/>`;
      bloom = `<g id="${ns}-bloom" transform="translate(${tip.x} ${tip.y})">${halo}${petalPaths}</g>`;
    }
  }
  return `<g id="${ns}-ink" transform="${m}">${strokes}${leaves}${spores}${buds}${bloom}</g>`;
}

function inkTip(ink: ReturnType<typeof chamberInk>): { x: number; y: number } | undefined {
  const last = ink.strokes.at(-1);
  if (!last) return;
  const match = last.d.match(/C[-\d.]+ [-\d.]+ [-\d.]+ [-\d.]+ ([-\d.]+) ([-\d.]+)$/);
  if (match) return { x: parseFloat(match[1]), y: parseFloat(match[2]) };
}

function nameplate(L: MachineLayout) {
  const c = L.case;
  const z = c.h + 36.5;
  return topPlate([c.x + c.w * .5 - 65, c.y + c.d - 2, z], `
    <rect width="130" height="14" rx="2" fill="${T.recess}" ${EDGE}/>
    <text x="65" y="10" text-anchor="middle" font-size="8" letter-spacing="2" fill="${T.ink}" fill-opacity=".62" ${MONO}>AUDBHIDA · औद्भिद</text>`);
}

/* ---------- cables ---------- */

export interface MachineOptions {
  /** Pre-fed garden ink for the static plate; empty chamber when omitted. */
  ink?: ReturnType<typeof chamberInk>;
  /** 0..1 bloom openness for the static plate. */
  bloomOpen?: number;
  /** Committed segments represented by the server-rendered ink record. */
  growth?: number;
}

export interface MachineAnchors {
  /** Screen-space translation that brings `step` under the reader head. */
  shiftAt: (step: number) => [number, number];
  travelMs: number;
  distanceAt: (step: number) => number;
}

function profileOf(L: MachineLayout): MachineProfile {
  return L === WIDE ? 'wide' : 'compact';
}

export function machineAnchors(profile: MachineProfile): MachineAnchors {
  const L = profile === 'wide' ? WIDE : COMPACT;
  const t = L.modules.tape, vertical = t.w < t.d;
  const bridge = L.bridge;
  if (vertical) {
    const stepY = (step: number) => t.y + 7 + Math.min(127, Math.max(0, step)) / 127 * (t.d - 14);
    return { shiftAt: step => {
      const dy = bridge.y - stepY(step);
      return [px(0, dy), py(0, dy, 0)];
    }, distanceAt: step => step / 127 * (t.d - 14), travelMs: L.travelMs };
  }
  const stepX = (step: number) => t.x + 20 + Math.min(127, Math.max(0, step)) / 127 * (t.w - 40);
  return { shiftAt: step => {
    const dx = bridge.x - stepX(step);
    return [px(dx, 0), py(dx, 0, 0)];
  }, distanceAt: step => step / 127 * (t.w - 40), travelMs: L.travelMs };
}

/** Screen-space points the controller animates (hands, pointers, reels, LED). */
export interface MachineLandmarks {
  tines: { layer: TineLayer; x: number; y: number; tip: [number, number]; root: [number, number] }[];
  diaphragm: { x: number; y: number };
  follower: { x: number; y: number };
  pick: { restTip: [number, number] };
}

export function machineLandmarks(profile: MachineProfile): MachineLandmarks {
  const L = profile === 'wide' ? WIDE : COMPACT, z = L.case.h;
  const m = L.modules.voices[0];
  const { sb, tines } = combTinePlan(m, z);
  const pivot = { x: L.bridge.x + 40, y: sb.y - 20 };
  return {
    tines: tines.map(t => {
      const tip = projectPart(t.x + t.w / 2, t.y + t.d - 2, z + 8.8);
      const root = projectPart(t.x + t.w / 2, t.y + 4, z + 8.8);
      return { layer: t.layer, x: tip[0], y: tip[1], tip: [tip[0], tip[1]] as [number, number], root: [root[0], root[1]] as [number, number] };
    }),
    diaphragm: (() => { const [x, y] = projectPart(L.modules.bay.x + 20, L.modules.bay.y + L.modules.bay.d / 2, z - 3); return { x, y }; })(),
    follower: (() => { const [x, y] = projectPart(pivot.x, pivot.y, z + 11); return { x, y }; })(),
    pick: (() => {
      const tineX = tines[0].x + tines[0].w / 2, pillarY = sb.y + sb.d + 2;
      const [x, y] = projectPart(tineX, pillarY - 3, z + 9.6);
      return { restTip: [x, y] as [number, number] };
    })(),
  };
}

function diaphragmGroups(L: MachineLayout, ns: string) {
  const order = (mechanicalOrder as Record<string, Record<string, number>>)[profileOf(L)] ?? {};
  return diaphragmParts(L.modules.bay, L.case.h - 3)
    .sort((a, b) => (order[a.name] ?? 0) - (order[b.name] ?? 0))
    .map(p => {
      const art = partSvg(p);
      return p.motion === 'diaphragm'
        ? `<g data-motion="diaphragm" id="${ns}-diaphragm-plate">${art}</g>`
        : `<g id="${ns}-${p.name}">${art}</g>`;
    }).join('');
}

export function buildMachine(specimen: Specimen, profile: MachineProfile, options: MachineOptions = {}): string {
  const L = profile === 'wide' ? WIDE : COMPACT;
  const ns = profile === 'wide' ? 'iaw' : 'iac';
  const c = L.case;
  const ink = options.ink ?? chamberInk(createSpecimenGarden(specimen), 0);
  const bay = inkBay(L);

  const shadow = `<ellipse cx="${px(c.x + c.w / 2, c.y + c.d / 2).toFixed(1)}" cy="${py(c.x + c.w / 2 + 6, c.y + c.d / 2 + 4, -4).toFixed(1)}" rx="${((c.w + c.d) / 2 * K).toFixed(1)}" ry="${((c.w + c.d) / 4 * .58).toFixed(1)}" fill="${T.ink}" fill-opacity=".05"/>`;
  const floor = slab(c.x, c.y, c.w, c.d, 0, c.h, { top: T.recess, side: T.mid, shade: T.lo });
  // Raised lips: rails on the two long sides, low walls on the short ends.
  const railBack = slab(c.x - 12, c.y - 18, c.w + 24, 26, 0, c.h + 36);
  const railFront = slab(c.x - 12, c.y + c.d - 8, c.w + 24, 26, 0, c.h + 36);
  const wallLeft = slab(c.x - 12, c.y + 8, 20, c.d - 16, 0, c.h + 14);
  const wallRight = slab(c.x + c.w - 8, c.y + 8, 20, c.d - 16, 0, c.h + 14);
  // Carrying handle slots in the front rail; vent group on the back rail.
  const railZ = c.h + 36;
  const handles = [c.x + c.w * .3, c.x + c.w * .7].map(hx =>
    topPlate([hx - 27, c.y + c.d + 1, railZ], `<rect width="54" height="9" rx="4.5" fill="${T.recess}" ${HAIR}/>`)).join('');
  const vents = Array.from({ length: 5 }, (_, i) =>
    topPlate([c.x + 352 + i * 7, c.y - 8, railZ], `<rect width="5" height="10" rx="2.5" fill="${T.recess}" ${HAIR}/>`)).join('');
  const brackets = [[c.x - 4, c.y - 12], [c.x + c.w + 4, c.y - 12], [c.x - 4, c.y + c.d + 4], [c.x + c.w + 4, c.y + c.d + 4]]
    .map(([bx, by]) => topPlate([bx - 8, by - 8, railZ], `<path d="M0 0H16M0 0V16" stroke="${T.ink}" stroke-opacity=".28" stroke-width="2"/>`) + screw(bx, by, railZ)).join('');
  const feet = [[c.x + 30, c.y + 26], [c.x + c.w - 44, c.y + 26], [c.x + 30, c.y + c.d - 40], [c.x + c.w - 44, c.y + c.d - 40]]
    .map(([x, y]) => `<path d="${poly([[x, y, 0], [x + 14, y, 0], [x + 14, y + 14, 0], [x, y + 14, 0]])}" fill="${T.lo}" ${EDGE}/>` +
      `<path d="M${P(x + 3, y + 5, 2)}L${P(x + 11, y + 5, 2)}M${P(x + 3, y + 9, 2)}L${P(x + 11, y + 9, 2)}" stroke="${T.ink}" stroke-opacity=".12" stroke-width=".8"/>`).join('');

  const display = displayModule(specimen, L, ns, options.growth ?? 0);
  const seed = seedModule(specimen, L, ns);
  const tape = tapeModule(specimen, L, ns);
  const voices = combModule(L, ns);
  const readerParts = transportParts(L.modules.tape, L.bridge, c.h + 6);
  const reader = `<g id="${ns}-reader">${readerParts.map(part => {
    let art = partSvg(part);
    if (part.name === 'reader-window') art += `<path id="${ns}-reader-eye" d="${poly([[L.bridge.x - 1, L.bridge.y - 1, c.h + 18.5], [L.bridge.x + 1, L.bridge.y - 1, c.h + 18.5], [L.bridge.x + 1, L.bridge.y + 1, c.h + 18.5], [L.bridge.x - 1, L.bridge.y + 1, c.h + 18.5]])}" fill="${T.accent}" opacity=".35"/>`;
    if (part.kind === 'round' && part.name.startsWith('capstan-hub')) {
      const [cx, cy] = projectPart(part.x, part.y, part.z + part.h);
      art += `<g data-ia-capstan data-cx="${cx}" data-cy="${cy}" data-radius="3.5" data-direction="${part.name.includes('--1') ? -1 : 1}"><line class="iso-line" data-free x1="${cx}" y1="${cy}" x2="${cx + 2}" y2="${cy}" stroke="${T.ink}" stroke-opacity=".65" stroke-width=".8"/></g>`;
    }
    return art;
  }).join('')}</g>`;
  const roller = (() => {
    const b = L.modules.bay, z = c.h + 20, r = 7;
    const y0 = b.y + 12, y1 = b.y + b.d - 12, x = b.x - 2;
    const post = (y: number) => slab(x - 3, y - 3, 6, 6, c.h, z - c.h - r);
    const cap = (y: number) => `<g transform="translate(${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)})"><ellipse rx="${(r * K).toFixed(1)}" ry="${(r * .5).toFixed(1)}" fill="${T.mid}" ${EDGE}/><ellipse rx="${(1.8 * K).toFixed(1)}" ry="1" fill="${T.deep}"/></g>`;
    return post(y0).all + post(y1).all +
      `<path d="M${P(x, y0, z)}L${P(x, y1, z)}" stroke="${T.lo}" stroke-width="${(r * K * 2).toFixed(1)}" stroke-linecap="butt"/>` +
      cap(y0) + cap(y1);
  })();

  // The one mechanical chain, as invisible guides the narrator dot follows:
  // reader shoe -> voice socket -> bay floor. Sound and growth read the same route.
  const chainGuides = (() => {
    const z = c.h + 5;
    const readerSocket: [number, number, number] = [L.bridge.x, L.bridge.y + 13, z];
    const { tines } = combTinePlan(L.modules.voices[0], z);
    const dia: [number, number, number] = [L.modules.bay.x + 20, L.modules.bay.y + L.modules.bay.d / 2, c.h - 3];
    const bed: [number, number, number] = [L.modules.bay.x + L.modules.bay.w / 2, L.modules.bay.y + L.modules.bay.d / 2, c.h + 4];
    return '<g id="' + ns + '-routes">' + TINE_LAYERS.map(layer => {
      const tine = tines.find(t => t.layer === layer)!;
      const via: [number, number, number] = [tine.x + tine.w / 2, tine.y + tine.d - 2, z + 9];
      const d = 'M' + P(readerSocket[0], readerSocket[1], z) + 'L' + P(via[0], via[1], z) + 'L' + P(dia[0], dia[1], c.h - 3) + 'L' + P(bed[0], bed[1], c.h + 4);
      return '<path id="' + ns + '-route-' + layer + '" data-voice="' + layer + '" d="' + d + '" fill="none" stroke="none"/>';
    }).join('') + '</g>';
  })();

  const leverKit = leverParts(c, c.h);
  const xs: number[] = [], ys: number[] = [];
  const collect = (x: number, y: number, z = 0) => { xs.push(px(x, y)); ys.push(py(x, y, z)); };
  collect(c.x - 14, c.y - 20, c.h + 38); collect(c.x + c.w + 14, c.y - 20, c.h + 38);
  collect(c.x - 14, c.y + c.d + 20, -8); collect(c.x + c.w + 14, c.y + c.d + 20, -8);
  if (profile === 'compact') collect(L.modules.display.x + 5, L.modules.display.y + 24, c.h + 105);
  // Keep the viewBox honest about the lever assembly on the front rail.
  const leverBase = leverKit[0] as Extract<(typeof leverKit)[number], { kind: 'box' }>;
  collect(leverBase.x, leverBase.y, c.h + 45);
  collect(leverBase.x, leverBase.y + leverBase.d, c.h + 40);
  collect(leverBase.x + 27, leverBase.y + leverBase.d / 2, c.h + 40);
  const minX = Math.min(...xs) - 20, maxX = Math.max(...xs) + 20, minY = Math.min(...ys) - 20, maxY = Math.max(...ys) + 20;
  const lever = leverAssembly(leverKit, minX, minY);

  const body = [
    shadow,
    feet,
    floor.all,
    railBack.all,
    vents,
    wallLeft.all, wallRight.all,
    `<g data-ia-region="display">${display}</g>`,
    `<g data-ia-region="seed">${seed}</g>`,
    `<g data-ia-region="tape">${tape}${reader}</g>`,
    `<g data-ia-region="voice">${voices}</g>`,
    `<g data-ia-region="bed">${bay.far}${bay.floor}<g data-ia-inkhost>${renderInk(specimen, profile, ink, options.bloomOpen ?? 0)}</g>${bay.pins}${roller}${diaphragmGroups(L, ns)}${bay.near}</g>`,
    railFront.all,
    lever,
    handles,
    brackets,
    nameplate(L),
    chainGuides,
    `<g id="${ns}-dot" opacity="0"><circle r="2.6" fill="${T.accent}"/><circle r="5.4" fill="none" stroke="${T.accent}" stroke-opacity=".35"/></g>`,
  ].join('');

  return `<svg class="ia-machine" data-profile="${profile}" viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" role="img" aria-label="Inside Audbhida — a modular instrument that turns one seed into timing, tone and ink growth" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}

/** The transport lever as one focusable control: kit solids, the arm free to swing in CSS. */
function leverAssembly(kit: ReturnType<typeof leverParts>, minX: number, minY: number) {
  const pin = kit.find(p => p.name === 'lever-pivot-pin')!;
  const arm = kit.find(p => p.name === 'lever-arm')!;
  // The CSS reference box is the viewBox, so the pivot origin is measured from
  // its corner — exact user space, no fill-box drift in any engine.
  const ox = (px(pin.x, pin.y) - minX).toFixed(1), oy = (py(pin.x, pin.y, arm.z + arm.h / 2) - minY).toFixed(1);
  let head = '', armSvg = '', tail = '';
  for (const p of kit) {
    const svg = partSvg(p);
    if (p.name === 'lever-arm' || p.name === 'lever-knob') armSvg += svg;
    else if (!armSvg) head += svg;
    else tail += svg;
  }
  // The hit pad grows from the kit's own projected bounds. partSvg() emits raw
  // user space — the svg root carries no transform — so the rect is absolute
  // user space too: the lever solids anchor it, never the viewBox corner.
  let hx0 = Infinity, hx1 = -Infinity, hy0 = Infinity, hy1 = -Infinity;
  const grow = (sx: number, sy: number) => {
    if (sx < hx0) hx0 = sx;
    if (sx > hx1) hx1 = sx;
    if (sy < hy0) hy0 = sy;
    if (sy > hy1) hy1 = sy;
  };
  for (const p of kit) {
    if (p.kind === 'box') {
      for (const [x, y] of [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.d], [p.x + p.w, p.y + p.d]] as const) {
        grow(px(x, y), py(x, y, p.z));
        grow(px(x, y), py(x, y, p.z + p.h));
      }
    } else {
      // A projected disc spans ±r around its projected centre; its height is
      // dominated by the z column it stands on.
      const cx = px(p.x, p.y);
      grow(cx - p.r, py(p.x, p.y, p.z));
      grow(cx + p.r, py(p.x, p.y, p.z));
      grow(cx - p.r, py(p.x, p.y, p.z + p.h));
      grow(cx + p.r, py(p.x, p.y, p.z + p.h));
    }
  }
  // The compact plate sits near half scale (~743 user units across ~346 CSS
  // px at a 390 px layout), so its pad carries the target to the 44 px touch
  // minimum; the wide plate renders above unit scale and 12 units is enough.
  // leverParts offsets the kit by caseRect.w > 450 ? 90 : 54 — the base's
  // world x says which machine this is.
  const pad = kit[0].x < 60 ? 38 : 12;
  const hit = `<rect x="${(hx0 - pad).toFixed(1)}" y="${(hy0 - pad).toFixed(1)}" width="${(hx1 - hx0 + pad * 2).toFixed(1)}" height="${(hy1 - hy0 + pad * 2).toFixed(1)}" fill="#000" fill-opacity="0"/>`;
  return `<g data-ia-lever tabindex="0" role="button" aria-label="run the specimen (Enter)">${hit}${head}<g class="ia-lever-arm" style="transform-origin:${ox}px ${oy}px">${armSvg}</g>${tail}</g>`;
}
