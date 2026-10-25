import { chamberInk, createSpecimenGarden, type Specimen } from './model.ts';
import { stream } from '../signal/prng.ts';
import { partSvg, transportParts, resonatorParts, writerParts, writerPoint, projectPart } from './parts.ts';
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
 * Every module embodies a real part of the engine: the clock dial is the
 * scheduler's sixteen sixteenths, the form plates carry the actual
 * progression and chord intervals, the motif knob holds the A/A1–A5 family,
 * the pulse voice is a damped string, the grain reel shows the material slot
 * caps, the display reports the run, and the ink bay accumulates the same
 * garden topology the live instrument grows.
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
const CABLE = `stroke="${T.ink}" stroke-opacity=".38"`;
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
    clock: { cx: 62, cy: 216, r: 21 },
    motif: { cx: 141, cy: 216, r: 12 },
    tape: { x: 170, y: 20, w: 54, d: 272 },
    bus: { x: 232, y: 28, w: 20, d: 256 },
    voices: [
      { x: 260, y: 20, w: 112, d: 66 },
      { x: 260, y: 94, w: 112, d: 64 },
      { x: 260, y: 166, w: 112, d: 52 },
      { x: 260, y: 226, w: 112, d: 58 },
    ],
    bay: { x: 380, y: 20, w: 108, d: 192 },
    form: { x: 380, y: 222, w: 108, d: 74 },
    fx: { x: 30, y: 294, w: 330, d: 16 },
    knobs: [[252, 302], [278, 302]],
  },
  bridge: { x: 197, y: 156 },
  travelMs: 900,
};

export const COMPACT: MachineLayout = {
  case: { x: 0, y: 0, w: 400, d: 344, h: 10 },
  modules: {
    display: { x: 18, y: 16, w: 170, d: 66 },
    seed: { x: 18, y: 90, w: 170, d: 76 },
    tape: { x: 18, y: 176, w: 364, d: 44 },
    voices: [
      { x: 196, y: 16, w: 88, d: 68 },
      { x: 290, y: 16, w: 92, d: 68 },
      { x: 196, y: 92, w: 88, d: 68 },
      { x: 290, y: 92, w: 92, d: 68 },
    ],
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

/** Engine cable(): cubic arc between two sockets, sag from a seeded bend. */
function cableD(a: [number, number, number], b: [number, number, number], bend: number, absolute = false) {
  const [ax, ay, az] = a, [bx, by, bz] = b;
  const c1x = ax + (bx - ax) * .1 + bend, c1y = ay + (by - ay) * .5;
  const c2x = bx - (bx - ax) * .1 - bend, c2y = by - (by - ay) * .5;
  return absolute
    ? `M${P(ax, ay, az)}C${P(c1x, c1y, az)} ${P(c2x, c2y, bz)} ${P(bx, by, bz)}`
    : `C${P(c1x, c1y, az)} ${P(c2x, c2y, bz)} ${P(bx, by, bz)}`;
}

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
      <rect id="${ns}-caret" class="ia-caret" x="9" y="${y1 + 3}" width="6" height="2.2" fill="${T.screenAccent}"/>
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
  let wheels = '';
  for (let i = 0; i < 4; i++) {
    const cx = m.x + 17 + i * step, cy = m.y + 22;
    const ticks = Array.from({ length: 16 }, (_, t) => discTick(cx, cy, z + 5, t / 16 * Math.PI * 2, r - (t % 4 === 0 ? 4.5 : 3), r)).join('');
    wheels += `<g id="${ns}-wheel-${i}">${disc(cx, cy, z + 5, r + 3.5, T.recess, HAIR)}${disc(cx, cy, z + 5, r, T.top, EDGE)}${ticks}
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

function clockModule(L: MachineLayout, ns: string) {
  const c = L.modules.clock!, z = L.case.h;
  const ticks = Array.from({ length: 16 }, (_, t) => discTick(c.cx, c.cy, z, t / 16 * Math.PI * 2, c.r - (t % 4 === 0 ? 7 : 4), c.r)).join('');
  const [hx, hy] = discPoint(0, c.r - 9);
  // Sub-dial: which bar of the form is sounding (eight bars per form).
  const scx = c.cx + 33, scy = c.cy - 15, sr = 9;
  const subTicks = Array.from({ length: 8 }, (_, t) => discTick(scx, scy, z, t / 8 * Math.PI * 2, sr - 2.5, sr, .6)).join('');
  const [sx2, sy2] = discPoint(0, sr - 3);
  return disc(c.cx, c.cy, z, c.r + 6, T.mid, EDGE) + disc(c.cx, c.cy, z, c.r, T.top, EDGE) + ticks +
    `<line id="${ns}-clock-hand" data-r="${c.r - 9}" x1="${px(c.cx, c.cy).toFixed(1)}" y1="${py(c.cx, c.cy, z).toFixed(1)}" x2="${(px(c.cx, c.cy) + hx).toFixed(1)}" y2="${(py(c.cx, c.cy, z) + hy).toFixed(1)}" stroke="${T.accent}" stroke-width="1.6"/>` +
    `<circle cx="${px(c.cx, c.cy).toFixed(1)}" cy="${py(c.cx, c.cy, z).toFixed(1)}" r="2.2" fill="${T.ink}" fill-opacity=".7"/>` +
    disc(scx, scy, z, sr, T.recess, HAIR) + subTicks +
    `<line id="${ns}-sub-hand" data-r="${sr - 3}" x1="${px(scx, scy).toFixed(1)}" y1="${py(scx, scy, z).toFixed(1)}" x2="${(px(scx, scy) + sx2).toFixed(1)}" y2="${(py(scx, scy, z) + sy2).toFixed(1)}" stroke="${T.ink}" stroke-opacity=".6" stroke-width="1.1"/>` +
    socket(c.cx + c.r + 14, c.cy + 12, z, ns);
}

function motifModule(specimen: Specimen, L: MachineLayout, ns: string) {
  const mo = L.modules.motif!, z = L.case.h;
  const r = stream(specimen.seed, 'ia-motif');
  const turn = (-140 + r() * 280) * Math.PI / 180;
  // Outer ring: the family's eight rhythm cells; inner knob: the member.
  const cells = Array.from({ length: 8 }, (_, t) => discTick(mo.cx, mo.cy, z, t / 8 * Math.PI * 2, mo.r + 5, mo.r + 8, .6)).join('');
  const detents = Array.from({ length: 6 }, (_, t) => discTick(mo.cx, mo.cy, z, (-140 + t * 56) * Math.PI / 180, mo.r - 5, mo.r - 2, .6)).join('');
  const [tx, ty] = discPoint(turn, mo.r - 6);
  return disc(mo.cx, mo.cy, z, mo.r + 9, T.recess, HAIR) + cells +
    disc(mo.cx, mo.cy, z, mo.r, T.mid, EDGE) + disc(mo.cx, mo.cy, z, mo.r - 4, T.top, HAIR) + detents +
    `<line id="${ns}-motif-pointer" data-r="${mo.r - 6}" x1="${px(mo.cx, mo.cy).toFixed(1)}" y1="${py(mo.cx, mo.cy, z).toFixed(1)}" x2="${(px(mo.cx, mo.cy) + tx).toFixed(1)}" y2="${(py(mo.cx, mo.cy, z) + ty).toFixed(1)}" stroke="${T.ink}" stroke-opacity=".55" stroke-width="1.4"/>` +
    socket(mo.cx + 42, mo.cy, z, ns);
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

function voiceModules(L: MachineLayout, ns: string) {
  const z = L.case.h;
  const voices = ['pulse', 'body', 'grain', 'air'] as const;
  let out = '';
  L.modules.voices.forEach((m, i) => {
    const voice = voices[i], cy = m.y + m.d / 2, left = m.x, right = m.x + m.w;
    let art = '';
    if (voice === 'pulse') {
      const order = mechanicalOrder[profileOf(L)] ?? {};
      const hardware = resonatorParts(m, z + 5).sort((a, b) => (order[a.name] ?? 0) - (order[b.name] ?? 0));
      art = `<path id="${ns}-string" class="iso-line" data-ia-string d="${stringPath(profileOf(L), 0, 0)}" fill="none" stroke="${T.ink}" stroke-opacity=".8" stroke-width="1.15"/>` + hardware.map(p => {
        const moving = p.name === 'striker-stem' || p.name === 'striker-tip';
        return moving ? `<g id="${ns}-${p.name}">${partSvg(p)}</g>` : partSvg(p);
      }).join('') +
        disc(right - 8, cy, z + 5, 1.6, T.accent);
    } else if (voice === 'body') {
      let posts = '';
      for (let p = 0; p < 4; p++) {
        const x = left + 32 + p * (m.w - 64) / 3;
        const foot = disc(x, cy, z + 5, 4.5, T.lo, EDGE);
        const stem = slab(x - 2, cy - 2, 4, 4, z + 5, 3).all;
        posts += `<g data-ia-post>${foot}${stem}${disc(x, cy, z + 8, 4, T.rose, `stroke="${T.ink}" stroke-opacity=".32"`)}</g>`;
      }
      art = posts;
    } else if (voice === 'grain') {
      const rx = left + 26;
      const spokes = [0, Math.PI / 2].map(a => {
        const [dx, dy] = discPoint(a, 10);
        return `<line class="ia-reel-spoke" x1="${(px(rx, cy) - dx).toFixed(1)}" y1="${(py(rx, cy, z + 5) - dy).toFixed(1)}" x2="${(px(rx, cy) + dx).toFixed(1)}" y2="${(py(rx, cy, z + 5) + dy).toFixed(1)}" stroke="${T.ink}" stroke-opacity=".18" stroke-width="1"/>`;
      }).join('');
      const slots = [0, 1, 2, 3].map(s => disc(left + 62 + s * 13, cy, z + 5, 3.2, s < 2 ? T.deep : s === 2 ? T.mint : T.top, EDGE)).join('');
      art = disc(rx, cy, z + 5, 10, T.mid, EDGE) + disc(rx, cy, z + 5, 2.2, T.leaf) + spokes +
        `<g data-ia-slots>${slots}</g>`;
    } else {
      const fx0 = left + 22, fx1 = right - 18;
      art = `<path d="M${P(fx0, cy - 4, z + 5)}L${P(fx1, cy - 12, z + 5)}M${P(fx0, cy + 4, z + 5)}L${P(fx1, cy + 12, z + 5)}" stroke="${T.amber}" stroke-opacity=".55" stroke-width="1" fill="none"/>` +
        [1, 2, 3].map(b => `<path d="M${P(fx0 + (fx1 - fx0) * b / 4, cy - 4 - 8 * b / 4, z + 5)}L${P(fx0 + (fx1 - fx0) * b / 4, cy + 4 + 8 * b / 4, z + 5)}" stroke="${T.amber}" stroke-opacity=".22" stroke-width=".8"/>`).join('') +
        `<rect data-ia-band x="${px(fx0, cy).toFixed(1)}" y="${(py(fx0, cy, z + 5) - 9).toFixed(1)}" width="${((fx1 - fx0) * K).toFixed(1)}" height="18" fill="${T.amber}" fill-opacity="0"/>`;
    }
    out += `<g id="${ns}-res-${voice}" data-voice="${voice}">${slab(m.x, m.y, m.w, m.d, z, 5).all}${art}${screw(m.x + 7, m.y + 7, z + 5)}</g>`
      + socket(left - 6, cy, z, ns);
  });
  return out;
}

export function stringPath(profile: MachineProfile, amplitude: number, phase: number): string {
  const L = profile === 'wide' ? WIDE : COMPACT, m = L.modules.voices[0];
  const x0 = m.x + 24, x1 = m.x + m.w - 24, y = m.y + m.d / 2, z = L.case.h + 12.3;
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return `${i ? 'L' : 'M'}${P(x0 + (x1 - x0) * t, y, z + stringDisplacement(t, amplitude, phase))}`;
  }).join('');
}

export function strikerParts(profile: MachineProfile, lift: number) {
  const L = profile === 'wide' ? WIDE : COMPACT;
  return resonatorParts(L.modules.voices[0], L.case.h + 5, lift).filter(p => p.name === 'striker-stem' || p.name === 'striker-tip');
}

function formModule(specimen: Specimen, L: MachineLayout, ns: string) {
  const f = L.modules.form!, z = L.case.h;
  let out = slab(f.x, f.y, f.w, f.d, z, 5).all;
  // Four stacked plates: the progression, each with its real chord intervals.
  specimen.composition.progression.forEach((chord, i) => {
    const x = f.x + 8, y = f.y + 10 + i * 16;
    const w = f.w - 16, ruler = w - 16;
    const dots = chord.intervals.map(iv => disc(x + 8 + iv / 14 * ruler, y, z + 5, 1.8, iv === 0 ? T.accent : T.ink, iv === 0 ? '' : 'fill-opacity=".62"')).join('');
    const ticks = Array.from({ length: 13 }, (_, t) =>
      `<path d="M${P(x + 8 + t / 12 * ruler, y, z + 5)}L${P(x + 8 + t / 12 * ruler, y, z + 6.6)}" stroke="${T.ink}" stroke-opacity=".14" stroke-width=".6"/>`).join('');
    out += topPlate([x, y, z + 5], `<g id="${ns}-chord-${i}" data-chord="${i}">
      <rect x="0" y="-6" width="${w}" height="12" rx="1.5" fill="${T.top}" ${EDGE}/>
    </g>`) + ticks + dots;
  });
  return out;
}

/** Small flat hex nut, as used on the bus junctions. */
function hexNut(x: number, y: number, z: number, r: number) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const [dx, dy] = discPoint(i / 6 * Math.PI * 2, r);
    return `${(px(x, y) + dx).toFixed(1)} ${(py(x, y, z) + dy).toFixed(1)}`;
  }).join('L');
  return `<path d="M${pts}Z" fill="${T.lo}" ${HAIR}/>` + disc(x, y, z, r * .4, T.deep);
}

function fxStrip(specimen: Specimen, L: MachineLayout, ns: string) {
  const f = L.modules.fx!, z = L.case.h, cy = f.y + f.d / 2;
  // One chain, every free end on a terminal post: spring → lead → loop. No
  // line stops in mid-air, and the spring's lead continues flush from its coil.
  const jack = (x: number, y = cy) => disc(x, y, z + 4, 1.2, T.deep);
  const springStart = f.x + 22, springEnd = springStart + 5 * 6 * K;
  const spring = jack(springStart) +
    `<path d="M${P(springStart, cy, z + 4)}q${3 * K} -3 ${6 * K} 0t${6 * K} 0t${6 * K} 0t${6 * K} 0t${6 * K} 0" fill="none" ${ENGRAVE} stroke-width=".9"/>` +
    `<path d="M${P(springEnd, cy, z + 4)}L${P(f.x + 64, cy, z + 4)}" ${ENGRAVE} stroke-width=".9"/>` + jack(f.x + 64);
  const loop = jack(f.x + 104) +
    `<path d="M${P(f.x + 104, cy, z + 4)}L${P(f.x + 122, cy, z + 4)}a${5 * K} ${2.5} 0 0 1 0 -10L${P(f.x + 92, cy - 10, z + 4)}" fill="none" ${ENGRAVE} stroke-width=".9"/>` +
    `<path d="M${P(f.x + 96, cy - 5, z + 4)}l${4 * K} 2 -${4 * K} 2" fill="none" ${ENGRAVE} stroke-width=".9"/>` +
    jack(f.x + 92, cy - 10);
  const limiter = topPlate([f.x + 158, cy, z + 4], `<rect x="0" y="-6" width="22" height="12" rx="1.5" fill="${T.lo}" ${HAIR}/>`) +
    `<path d="M${P(f.x + 159, cy, z + 4)}L${P(f.x + 179, cy, z + 4)}" stroke="${T.ink}" stroke-opacity=".3" stroke-width="1.2"/>`;
  // VU gauge: needle kicks with event velocity, settles back by itself.
  const vx = f.x + 288, vr = 11;
  const arc = Array.from({ length: 7 }, (_, i) => {
    const a = (-150 + i * 26) * Math.PI / 180;
    const [dx, dy] = discPoint(a, vr + 2);
    return `${i ? 'L' : 'M'}${(px(vx, cy) + dx).toFixed(1)} ${(py(vx, cy, z + 4) + dy).toFixed(1)}`;
  }).join('');
  const vuTicks = [-150, -98, -46].map(deg => {
    const a = deg * Math.PI / 180;
    const [x0, y0] = discPoint(a, vr - 1), [x1, y1] = discPoint(a, vr + 1);
    return `<path d="M${(px(vx, cy) + x0).toFixed(1)} ${(py(vx, cy, z + 4) + y0).toFixed(1)}L${(px(vx, cy) + x1).toFixed(1)} ${(py(vx, cy, z + 4) + y1).toFixed(1)}" ${ENGRAVE} stroke-width=".8"/>`;
  }).join('');
  const [rx0, ry0] = discPoint(-150 * Math.PI / 180, vr);
  const knobs = (L.modules.knobs ?? []).map(([x, y], i) => {
    const turns = i === 0 ? (-140 + .31 * 280) * Math.PI / 180 : (-140 + 5 / 8 * 280) * Math.PI / 180;
    const detents = Array.from({ length: 9 }, (_, t) => discTick(x, y, z, (-140 + t * 35) * Math.PI / 180, 10, 12)).join('');
    const [tx, ty] = discPoint(turns, 5.5);
    return disc(x, y, z, 8, T.mid, EDGE) + disc(x, y, z, 5.5, T.top, HAIR) + detents +
      `<line id="${ns}-${i === 0 ? 'knob-ent' : 'knob-mem'}" x1="${px(x, y).toFixed(1)}" y1="${py(x, y, z).toFixed(1)}" x2="${(px(x, y) + tx).toFixed(1)}" y2="${(py(x, y, z) + ty).toFixed(1)}" stroke="${T.ink}" stroke-opacity=".55" stroke-width="1.2"/>`;
  }).join('');
  return slab(f.x, f.y, f.w, f.d, z, 4).all + spring + loop + limiter + knobs +
    `<path d="${arc}" fill="none" ${HAIR}/>` + vuTicks + hexNut(vx, cy, z + 4, 3) +
    `<line id="${ns}-vu-needle" data-r="${vr}" x1="${px(vx, cy).toFixed(1)}" y1="${py(vx, cy, z + 4).toFixed(1)}" x2="${(px(vx, cy) + rx0).toFixed(1)}" y2="${(py(vx, cy, z + 4) + ry0).toFixed(1)}" stroke="${T.accent}" stroke-width="1.2"/>` +
    screw(f.x + 6, cy, z + 4) + screw(f.x + f.w - 78, cy, z + 4);
}

/* ---------- bay, ink, nameplate ---------- */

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

export function writerHardware(profile: MachineProfile, lift = 4) {
  const L = profile === 'wide' ? WIDE : COMPACT;
  return writerParts(L.modules.bay, profile === 'wide', L.case.h - 3, { x: 65, y: 280 }, lift);
}
export function writerTranslation(profile: MachineProfile, point: { x: number; y: number }) {
  const L = profile === 'wide' ? WIDE : COMPACT, vertical = profile === 'wide';
  const base = writerPoint(L.modules.bay, vertical, { x: 65, y: 280 });
  const next = writerPoint(L.modules.bay, vertical, point);
  const bridge = projectPart(vertical ? 0 : next.x - base.x, vertical ? next.y - base.y : 0);
  return { bridge, carriage: projectPart(next.x - base.x, next.y - base.y) };
}
function writerMachine(profile: MachineProfile): string {
  const ns = profile === 'wide' ? 'iaw' : 'iac', order = mechanicalOrder[profile] ?? {};
  return `<g data-ia-writer>${writerHardware(profile).sort((a, b) => (order[a.name] ?? 0) - (order[b.name] ?? 0)).map(p => {
    let art = partSvg(p);
    if (p.kind === 'box' && p.name === 'writer-carriage') art += disc(p.x + p.w / 2, p.y + p.d / 2, p.z + p.h + .1, 1, T.accent, `id="${ns}-writer-eye" opacity=".25"`);
    return `<g id="${ns}-${p.name}"${p.motion ? ` data-writer-motion="${p.motion}"` : ''}>${art}</g>`;
  }).join('')}</g>`;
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

function patchCables(specimen: Specimen, L: MachineLayout, ns: string): { visible: string; guide: string } {
  const z = L.case.h + 5;
  const t = L.modules.tape, vertical = t.w < t.d;
  const voices = ['pulse', 'body', 'grain', 'air'] as const;
  const bend = (id: string, scale: number) => (stream(specimen.seed, 'ia-cable', id)() - .5) * scale;
  const voiceSocket = (i: number): [number, number, number] => {
    const m = L.modules.voices[i], cy = m.y + m.d / 2;
    return [m.x - 6, cy, z];
  };
  const tapeSocket: [number, number, number] = vertical ? [t.x + t.w / 2, t.y + t.d - 8, z] : [L.bridge.x, L.bridge.y + 13, z];
  let visible = '', guides: { voice: string; d: string }[] = [];
  const bay = L.modules.bay;
  if (L.modules.bus) {
    const bus = L.modules.bus;
    const busAt = (y: number): [number, number, number] => [bus.x + bus.w / 2, y, z];
    const busBottom = busAt(bus.y + bus.d - 5), busTop = busAt(bus.y + 8);
    visible += `<path id="${ns}-cable-tape" d="${cableD(tapeSocket, busBottom, bend('tape', 24), true)}" fill="none" ${CABLE} stroke-width="1.5"/>`;
    voices.forEach((voice, i) => {
      visible += `<path id="${ns}-cable-${voice}" data-cable="${voice}" d="${cableD(busAt(bus.y + 30 + i * 66), voiceSocket(i), bend(voice, 14), true)}" fill="none" ${CABLE} stroke-width="1.5"/>`;
    });
    const bedSocket: [number, number, number] = [bay.x - 5, bay.y + bay.d / 2, z];
    visible += `<path id="${ns}-cable-commit" data-cable="commit" d="${cableD(busTop, bedSocket, bend('commit', -90), true)}" fill="none" ${CABLE} stroke-width="1.5"/>`;
    voices.forEach((voice, i) => {
      const via = voiceSocket(i), at = busAt(bus.y + 30 + i * 66);
      guides.push({
        voice,
        d: cableD(tapeSocket, busBottom, bend('tape', 24), true).replace(/^M[^C]+/, 'M' + P(tapeSocket[0], tapeSocket[1], z)) +
          `L${P(at[0], at[1], z)}` +
          cableD(at, via, bend(voice, 14)) +
          `L${P(busTop[0], busTop[1], z)}` +
          cableD(busTop, bedSocket, bend('commit', -90)),
      });
    });
  } else {
    const bedSocket: [number, number, number] = [bay.x + bay.w / 2, bay.y - 5, z];
    voices.forEach((voice, i) => {
      const via = voiceSocket(i), b = bend(voice, 18) + 8;
      visible += `<path id="${ns}-cable-${voice}" data-cable="${voice}" d="${cableD(tapeSocket, via, b, true)}" fill="none" ${CABLE} stroke-width="1.5"/>`;
      guides.push({ voice, d: cableD(tapeSocket, via, b, true) + `L${P(bedSocket[0], bedSocket[1], z)}` });
    });
    const commitFrom: [number, number, number] = [L.modules.voices[1].x + 44, L.modules.voices[1].y + L.modules.voices[1].d + 6, z];
    visible += `<path id="${ns}-cable-commit" data-cable="commit" d="${cableD(commitFrom, bedSocket, bend('commit', -40), true)}" fill="none" ${CABLE} stroke-width="1.5"/>`;
  }
  const guidePaths = guides.map(g => `<path id="${ns}-route-${g.voice}" data-voice="${g.voice}" d="${g.d}" fill="none" stroke="none"/>`).join('');
  return { visible, guide: `<g id="${ns}-routes">${guidePaths}</g>` };
}

/* ---------- assembly ---------- */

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
  clock?: { x: number; y: number };
  sub?: { x: number; y: number };
  vu?: { x: number; y: number; rest: number };
  reel?: { x: number; y: number };
}

export function machineLandmarks(profile: MachineProfile): MachineLandmarks {
  const L = profile === 'wide' ? WIDE : COMPACT, z = L.case.h;
  const out: MachineLandmarks = {};
  if (L.modules.clock) {
    out.clock = { x: px(L.modules.clock.cx, L.modules.clock.cy), y: py(L.modules.clock.cx, L.modules.clock.cy, z) };
    out.sub = { x: px(L.modules.clock.cx + 33, L.modules.clock.cy - 15), y: py(L.modules.clock.cx + 33, L.modules.clock.cy - 15, z) };
  }
  if (L.modules.fx) {
    const vx = L.modules.fx.x + 288, vy = L.modules.fx.y + L.modules.fx.d / 2;
    out.vu = { x: px(vx, vy), y: py(vx, vy, z + 4), rest: -150 * Math.PI / 180 };
  }
  const grainVoice = L.modules.voices[2];
  out.reel = { x: px(grainVoice.x + 26, grainVoice.y + grainVoice.d / 2), y: py(grainVoice.x + 26, grainVoice.y + grainVoice.d / 2, z + 5) };
  return out;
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
  const clock = L.modules.clock ? clockModule(L, ns) : '';
  const motif = L.modules.motif ? motifModule(specimen, L, ns) : '';
  const tape = tapeModule(specimen, L, ns);
  const bus = L.modules.bus
    ? slab(L.modules.bus.x, L.modules.bus.y, L.modules.bus.w, L.modules.bus.d, c.h, 5).all +
      [0, 1, 2, 3].map(i => socket(L.modules.bus!.x + L.modules.bus!.w / 2, L.modules.bus!.y + 30 + i * 66, c.h + 5, ns, `bus-${i}`) +
        hexNut(L.modules.bus!.x + L.modules.bus!.w / 2, L.modules.bus!.y + 30 + i * 66, c.h + 5, 5)).join('') +
      socket(L.modules.bus!.x + L.modules.bus!.w / 2, L.modules.bus!.y + 8, c.h + 5, ns, 'bus-top') +
      socket(L.modules.bus!.x + L.modules.bus!.w / 2, L.modules.bus!.y + L.modules.bus!.d - 5, c.h + 5, ns, 'bus-bottom')
    : '';
  const voices = voiceModules(L, ns);
  const form = L.modules.form ? formModule(specimen, L, ns) : '';
  const fx = L.modules.fx ? fxStrip(specimen, L, ns) : '';
  const order = (mechanicalOrder as Record<string, Record<string, number>>)[profile] ?? {};
  const readerParts = transportParts(L.modules.tape, L.bridge, c.h + 6);
  const reader = `<g id="${ns}-reader">${readerParts.sort((a, b) => (order[a.name] ?? 0) - (order[b.name] ?? 0)).map(part => {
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

  const body = [
    shadow,
    feet,
    floor.all,
    railBack.all,
    vents,
    wallLeft.all, wallRight.all,
    `<g data-ia-region="display">${display}</g>`,
    `<g data-ia-region="seed">${seed}</g>`,
    clock ? `<g data-ia-region="clock">${clock}</g>` : '',
    motif ? `<g data-ia-region="motif">${motif}</g>` : '',
    `<g data-ia-region="tape">${tape}${reader}</g>`,
    bus,
    `<g data-ia-region="voice">${voices}</g>`,
    form ? `<g data-ia-region="form">${form}</g>` : '',
    fx ? `<g data-ia-region="fx">${fx}</g>` : '',
    `<g data-ia-region="bed">${bay.far}${bay.floor}<g data-ia-inkhost>${renderInk(specimen, profile, ink, options.bloomOpen ?? 0)}</g>${writerMachine(profile)}${bay.pins}${roller}${bay.near}</g>`,
    patchCables(specimen, L, ns).visible,
    railFront.all,
    handles,
    brackets,
    nameplate(L),
    patchCables(specimen, L, ns).guide,
    `<g id="${ns}-dot" opacity="0"><circle r="2.6" fill="${T.accent}"/><circle r="5.4" fill="none" stroke="${T.accent}" stroke-opacity=".35"/></g>`,
  ].join('');

  const xs: number[] = [], ys: number[] = [];
  const collect = (x: number, y: number, z = 0) => { xs.push(px(x, y)); ys.push(py(x, y, z)); };
  collect(c.x - 14, c.y - 20, c.h + 38); collect(c.x + c.w + 14, c.y - 20, c.h + 38);
  collect(c.x - 14, c.y + c.d + 20, -8); collect(c.x + c.w + 14, c.y + c.d + 20, -8);
  if (profile === 'compact') collect(L.modules.display.x + 5, L.modules.display.y + 24, c.h + 105);
  const minX = Math.min(...xs) - 20, maxX = Math.max(...xs) + 20, minY = Math.min(...ys) - 20, maxY = Math.max(...ys) + 20;
  return `<svg class="ia-machine" data-profile="${profile}" viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" role="img" aria-label="Inside Audbhida — a modular instrument that turns one seed into timing, tone and ink growth" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}
