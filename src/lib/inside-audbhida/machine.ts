import { chamberInk, createSpecimenGarden, type Specimen } from './model.ts';
import { glyphGeometry } from '../signal/glyphs.ts';
import { stream } from '../signal/prng.ts';

/**
 * Inside Audbhida — the machine.
 *
 * One isometric object, painted back to front, built from a small kit of
 * parts (slabs, drums, rails, engraved channels). Four paper tones carry
 * the structure; the single signal blue is reserved for whatever the
 * current event is doing — the reader cursor, the traveling pulse, the
 * struck resonator cap. No words inside the drawing: the seed digits are
 * the register's own readout, everything else is geometry.
 *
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

/* Paper tones — the site's surfaces, one step darker per face. */
const T = {
  top: '#ffffff',
  recess: '#f6f5f2',
  mid: '#efeeea',
  lo: '#e4e3df',
  deep: '#d8d7d2',
  ink: '#171714',
  accent: '#315bd6',
  body: '#81736e',
  leaf: '#6b8a70',
  mint: '#a8c4ad',
} as const;
const EDGE = `stroke="${T.ink}" stroke-opacity=".16"`;
const HAIR = `stroke="${T.ink}" stroke-opacity=".09"`;

export interface MachineLayout {
  deck: { x: number; y: number; w: number; d: number; h: number };
  housing: { x: number; y: number; w: number; d: number; h: number };
  platen: { x: number; y: number; w: number; d: number; h: number };
  bridgeX: number;
  tapeY: number;
  spoolLeft: number;
  spoolRight: number;
  rail: { x: number; y: number; w: number; d: number };
  bars: { x: number; h: number; voice: string }[];
  bed: { x: number; y: number; w: number; d: number };
  roller: { x: number; y0: number; y1: number };
  lever: { x: number; y: number };
  travelMs: number;
}

export const WIDE: MachineLayout = {
  deck: { x: 60, y: 70, w: 820, d: 340, h: 26 },
  housing: { x: 100, y: 95, w: 150, d: 130, h: 64 },
  platen: { x: 270, y: 130, w: 275, d: 40, h: 14 },
  bridgeX: 352, tapeY: 150, spoolLeft: 262, spoolRight: 553,
  rail: { x: 575, y: 235, w: 150, d: 65 },
  bars: [
    { x: 598, h: 58, voice: 'pulse' },
    { x: 638, h: 92, voice: 'body' },
    { x: 678, h: 40, voice: 'grain' },
    { x: 718, h: 74, voice: 'air' },
  ],
  bed: { x: 745, y: 100, w: 135, d: 310 },
  roller: { x: 737, y0: 160, y1: 350 },
  lever: { x: 315, y: 355 },
  travelMs: 900,
};

export const COMPACT: MachineLayout = {
  deck: { x: 90, y: 70, w: 480, d: 390, h: 24 },
  housing: { x: 110, y: 90, w: 130, d: 110, h: 56 },
  platen: { x: 130, y: 235, w: 250, d: 40, h: 12 },
  bridgeX: 205, tapeY: 255, spoolLeft: 122, spoolRight: 388,
  rail: { x: 400, y: 235, w: 140, d: 70 },
  bars: [
    { x: 420, h: 50, voice: 'pulse' },
    { x: 452, h: 78, voice: 'body' },
    { x: 484, h: 36, voice: 'grain' },
    { x: 516, h: 64, voice: 'air' },
  ],
  bed: { x: 150, y: 330, w: 290, d: 115 },
  roller: { x: 392, y0: 350, y1: 420 },
  lever: { x: 175, y: 195 },
  travelMs: 900,
};

/* ---------- part kit ---------- */

function slab(x: number, y: number, w: number, d: number, z0: number, h: number, opts: { top?: string; side?: string; shade?: string; edge?: boolean } = {}) {
  const top = opts.top ?? T.top, side = opts.side ?? T.mid, shade = opts.shade ?? T.lo;
  const x1 = x + w, y1 = y + d, zt = z0 + h;
  const faces =
    `<path d="${poly([[x, y1, zt], [x, y1, z0], [x1, y1, z0], [x1, y1, zt]])}" fill="${side}" ${EDGE}/>` +
    `<path d="${poly([[x1, y, zt], [x1, y, z0], [x1, y1, z0], [x1, y1, zt]])}" fill="${shade}" ${EDGE}/>`;
  const topFace = `<path d="${poly([[x, y, zt], [x1, y, zt], [x1, y1, zt], [x, y1, zt]])}" fill="${top}" ${EDGE}/>`;
  return { faces, topFace, all: faces + topFace };
}

function drum(cx: number, cy: number, z0: number, r: number, h: number, tone = T.mid, shade = T.lo) {
  const rx = r * Math.SQRT2 * K, ry = r * Math.SQRT2 * 0.5, ox = r / Math.SQRT2, oy = r / Math.SQRT2;
  const side = `M${P(cx - ox, cy + oy, z0)}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${P(cx + ox, cy - oy, z0)}L${P(cx + ox, cy - oy, z0 + h)}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${P(cx - ox, cy + oy, z0 + h)}Z`;
  return `<path d="${side}" fill="${shade}" ${EDGE}/>` +
    `<ellipse cx="${px(cx, cy).toFixed(1)}" cy="${py(cx, cy, z0 + h).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${tone}" ${EDGE}/>`;
}

/** A flat plate lying on a vertical +x-facing face, drawn in its own flat coordinate system. */
function facePlate(origin: [number, number, number], content: string) {
  const [x, y, z] = origin;
  return `<g transform="matrix(${K.toFixed(4)} -0.5 0 1 ${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)})">${content}</g>`;
}

/** An engraved channel on the deck: dark cut, paper floor. */
function channel(points: [number, number][]) {
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${P(x, y)}`).join('');
  return `<path d="${d}" fill="none" stroke="${T.deep}" stroke-width="3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${T.top}" stroke-width="1.2" stroke-linejoin="round"/>`;
}

const screw = (x: number, y: number, z: number) =>
  `<g transform="translate(${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)})"><ellipse rx="3.4" ry="2" fill="${T.recess}" ${HAIR}/><path d="M-2 0H2" stroke="${T.ink}" stroke-opacity=".28" stroke-width=".8"/></g>`;

/* ---------- seed-derived layers ---------- */

function seedRegister(specimen: Specimen, L: MachineLayout, ns: string) {
  const h = L.housing, digits = specimen.seed.split('');
  const r = stream(specimen.seed, 'ia-register');
  let out = '';
  // Counter plates read along the front face; the plate on the far right shows seed[0].
  const spacing = h.d > 120 ? 30 : 26, plateR = h.d > 120 ? 13 : 11;
  const startX = h.y + h.d - 24;
  for (let i = 0; i < 4; i++) {
    const cy = startX - i * spacing;
    const ticks = Array.from({ length: 8 }, (_, t) => {
      const a = t / 8 * Math.PI * 2, long = t % 2 === 0;
      return `M${(Math.cos(a) * (plateR - 2.5)).toFixed(1)} ${(Math.sin(a) * (plateR - 2.5) * 0.9).toFixed(1)}L${(Math.cos(a) * plateR).toFixed(1)} ${(Math.sin(a) * plateR * 0.9).toFixed(1)}`;
    }).join('');
    out += facePlate([h.x + h.w + 0.5, cy, L.deck.h + h.h * 0.62],
      `<g id="${ns}-wheel-${i}">
        <circle r="${plateR + 3}" fill="${T.recess}" ${HAIR}/>
        <circle r="${plateR}" fill="${T.top}" ${EDGE}/>
        <g class="ia-wheel-rot"><path d="${ticks}" stroke="${T.ink}" stroke-opacity=".22" stroke-width=".8" fill="none"/></g>
        <text class="ia-digit" data-digit="${digits[i]}" y="4.5" text-anchor="middle" font-size="13" fill="${T.ink}">${digits[i]}</text>
        <path d="M0 ${-plateR - 3.5}V${-plateR - 1}" stroke="${T.accent}" stroke-width="1.4"/>
      </g>`);
  }
  return out;
}

function tapeStrip(specimen: Specimen, L: MachineLayout, ns: string) {
  const h = L.platen, tapeZ = L.deck.h + h.h + 4;
  const x0 = L.spoolLeft, x1 = L.spoolRight, yc = L.tapeY, half = 9;
  const span = x1 - x0, stepX = (step: number) => x0 + 8 + step / 127 * (span - 16);
  let marks = '', sprockets = '';
  for (let s = 0; s <= 127; s += 4) {
    sprockets += `<circle cx="${px(stepX(s), yc).toFixed(1)}" cy="${py(stepX(s), yc, tapeZ).toFixed(1)}" r="1.1" fill="${T.deep}"/>`;
  }
  for (const entry of specimen.events) {
    const x = stepX(entry.phrase * 64 + entry.event.step), sx = px(x, yc).toFixed(1), sy = py(x, yc, tapeZ).toFixed(1);
    const layer = entry.event.layer, v = entry.event.velocity, at = `transform="translate(${sx} ${sy})"`;
    if (layer === 'pulse') marks += `<rect ${at} x="-1.6" y="${-(5 + v * 6).toFixed(1)}" width="3.2" height="${(10 + v * 12).toFixed(1)}" fill="${T.ink}"/>`;
    else if (layer === 'body') marks += `<rect ${at} x="-3.4" y="-9" width="6.8" height="18" fill="${T.body}"/>`;
    else if (layer === 'grain') marks += `<circle ${at} r="2.1" fill="${T.leaf}"/>`;
    else marks += `<rect ${at} x="-11" y="-1" width="22" height="2" fill="${T.lo}"/>`;
  }
  return `
  <clipPath id="${ns}-tape-clip"><rect x="${px(x0, yc).toFixed(1)}" y="${py(x0, yc, tapeZ + 16).toFixed(1)}" width="${((x1 - x0) * K).toFixed(1)}" height="${(16 + half).toFixed(1)}"/></clipPath>
  ${slab(h.x, h.y, h.w, h.d, L.deck.h, h.h).all}
  <g id="${ns}-tape" clip-path="url(#${ns}-tape-clip)">
    <path d="${poly([[x0 - 26, yc - half, tapeZ], [x1 + 26, yc - half, tapeZ], [x1 + 26, yc + half, tapeZ], [x0 - 26, yc + half, tapeZ]])}" fill="${T.top}" ${EDGE}/>
    <path d="${poly([[x0 - 26, yc + half, tapeZ], [x1 + 26, yc + half, tapeZ], [x1 + 26, yc + half, tapeZ - 3], [x0 - 26, yc + half, tapeZ - 3]])}" fill="${T.mid}"/>
    ${sprockets}${marks}
  </g>
  ${drum(L.spoolLeft, yc, L.deck.h + h.h - 2, 13, 12)}
  <g id="${ns}-spool"><g class="ia-spool-rot" transform="translate(${px(L.spoolRight, yc).toFixed(1)} ${py(L.spoolRight, yc, L.deck.h + h.h + 10).toFixed(1)})scale(1 .58)"><circle r="11" fill="none" stroke="${T.ink}" stroke-opacity=".2"/><path d="M-11 0H11M0 -11V11" stroke="${T.ink}" stroke-opacity=".2"/></g>${drum(L.spoolRight, yc, L.deck.h + h.h - 2, 13, 12)}</g>`;
}

function readerBridge(L: MachineLayout, ns: string) {
  const x = L.bridgeX, yc = L.tapeY, h = L.platen;
  const tapeZ = L.deck.h + h.h + 4, capZ = tapeZ + 34;
  const post = slab(x - 4, yc - h.d / 2 - 8, 8, 8, L.deck.h, capZ - L.deck.h);
  const post2 = slab(x - 4, yc + h.d / 2, 8, 8, L.deck.h, capZ - L.deck.h);
  const beam = slab(x - 10, yc - h.d / 2 - 10, 20, h.d + 20, capZ, 8);
  const shoe = `<path d="${poly([[x - 5, yc - 4, capZ], [x + 5, yc - 4, capZ], [x + 5, yc + 4, capZ], [x - 5, yc + 4, capZ]])}" fill="${T.deep}"/>
    <path d="M${P(x, yc, capZ)}L${P(x, yc, tapeZ + 8)}" stroke="${T.ink}" stroke-opacity=".3" stroke-width="1.6"/>`;
  const cursor = `<circle id="${ns}-cursor" cx="${px(x, yc).toFixed(1)}" cy="${py(x, yc, tapeZ + 5.5).toFixed(1)}" r="2.6" fill="${T.accent}"/>`;
  return post.all + post2.all + beam.all + shoe + cursor;
}

function voiceRank(specimen: Specimen, L: MachineLayout, ns: string) {
  const r = L.rail, base = slab(r.x, r.y, r.w, r.d, L.deck.h, 12);
  let bars = '';
  for (const bar of L.bars) {
    const mountZ = L.deck.h + 12, cy = r.y + r.d / 2;
    const ticks = 2 + Math.floor(stream(specimen.seed, 'ia-res', bar.voice)() * 3);
    let engraving = '';
    for (let t = 0; t < ticks; t++) engraving += `<path d="M${P(bar.x + 4, cy + 7 + t * 5, mountZ + 8 + t * 6)}L${P(bar.x + 10, cy + 7 + t * 5, mountZ + 8 + t * 6)}" stroke="${T.ink}" stroke-opacity=".18"/>`;
    const capY = py(bar.x, cy, mountZ + 6 + bar.h), capX = px(bar.x, cy);
    bars += `<g id="${ns}-res-${bar.voice}" data-voice="${bar.voice}">
      ${slab(bar.x - 12, cy - 10, 24, 20, mountZ, 6).all}
      ${slab(bar.x - 6, cy - 7, 12, 14, mountZ + 6, bar.h).all}
      ${engraving}
      <ellipse class="ia-res-cap" cx="${capX.toFixed(1)}" cy="${(capY - 4).toFixed(1)}" rx="8.2" ry="4.4" fill="${T.top}" ${EDGE}/>
    </g>`;
  }
  return base.all + bars;
}

function inkBed(specimen: Specimen, L: MachineLayout, ink: ReturnType<typeof chamberInk>, bloomOpen: number, profile: MachineProfile) {
  const b = L.bed, wall = 8, rimTop = L.deck.h + 14, floorZ = L.deck.h + 2;
  const x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.d;
  const ix0 = x0 + wall, iy0 = y0 + wall, ix1 = x1 - wall, iy1 = y1 - wall;
  const farWalls =
    `<path d="${poly([[x0, y0, rimTop], [x1, y0, rimTop], [x1, y0, L.deck.h], [x0, y0, L.deck.h]])}" fill="${T.mid}" ${EDGE}/>` +
    `<path d="${poly([[x0, y0, rimTop], [ix0, iy0, rimTop], [ix1, iy1, rimTop], [x1, y0, rimTop]])}" fill="${T.recess}" ${HAIR}/>` +
    `<path d="${poly([[x1, y0, rimTop], [x1, y1, rimTop], [x1, y1, L.deck.h], [x1, y0, L.deck.h]])}" fill="${T.lo}" ${EDGE}/>`;
  const floor = `<path d="${poly([[ix0, iy0, floorZ], [ix1, iy0, floorZ], [ix1, iy1, floorZ], [ix0, iy1, floorZ]])}" fill="${T.top}" ${HAIR}/>`;
  const nearWalls =
    `<path d="${poly([[x0, y1, rimTop], [x1, y1, rimTop], [x1, y1, L.deck.h], [x0, y1, L.deck.h]])}" fill="${T.lo}" ${EDGE}/>` +
    `<path d="${poly([[x0, y0, rimTop], [x0, y1, rimTop], [ix0, iy1, rimTop], [ix0, iy0, rimTop]])}" fill="${T.recess}" ${HAIR}/>` +
    `<path d="${poly([[x0, y1, rimTop], [x1, y1, rimTop], [ix1, iy1, rimTop], [ix0, iy1, rimTop]])}" fill="${T.mid}" ${HAIR}/>`;
  return { farWalls, floor, inkGroup: renderInk(specimen, profile, ink, bloomOpen), nearWalls, bed: b, inner: { ix0, iy0, ix1, iy1 }, floorZ };
}

/** The ink group (and closing bloom) — rebuilt live by the controller as the garden grows. */
export function renderInk(specimen: Specimen, profile: MachineProfile, ink: ReturnType<typeof chamberInk>, bloomOpen: number): string {
  const L = profile === 'wide' ? WIDE : COMPACT, ns = profile === 'wide' ? 'iaw' : 'iac';
  const b = L.bed, wall = 8, floorZ = L.deck.h + 2;
  const ix0 = b.x + wall, iy0 = b.y + wall, ix1 = b.x + b.w - wall, iy1 = b.y + b.d - wall;
  const sx = (ix1 - ix0) / 500, sy = (iy1 - iy0) / 1000;
  const e = px(ix0, iy0), f = py(ix0, iy0, floorZ);
  const m = `matrix(${(sy * K).toFixed(4)} ${(sy * .5).toFixed(4)} ${(-sx * K).toFixed(4)} ${(sx * .5).toFixed(4)} ${e.toFixed(1)} ${f.toFixed(1)})`;
  const inkScale = Math.sqrt(sx * sy);
  const strokes = ink.strokes.map(s => `<path d="${s.d}" fill="none" stroke="${s.tone}" stroke-width="${Math.max(.5, parseFloat(s.width) * inkScale * 1.6).toFixed(2)}"/>`).join('');
  const leaves = ink.leaves.length ? `<path d="${ink.leaves.join('')}" fill="${T.mint}" fill-opacity=".24" stroke="${T.leaf}" stroke-width=".7"/>` : '';
  const spores = ink.spores ? `<path d="${ink.spores}" fill="${T.leaf}"/>` : '';
  const buds = ink.buds ? `<path d="${ink.buds}" fill="${T.ink}"/>` : '';
  let bloom = '';
  if (bloomOpen > 0) {
    const r = stream(specimen.seed, 'ia-bloom', 0), petals = 4 + Math.floor(r() * 2), radius = (17 + r() * 7) * 1.5;
    const tip = inkTip(ink);
    if (tip) {
      const angle = (i: number) => i / petals * Math.PI * 2, rad = radius;
      const petalD = Array.from({ length: petals }, (_, i) => {
        const a = angle(i), x = Math.cos(a) * rad, y = Math.sin(a) * rad;
        return `M0 0C${(x * .35 - y * .3).toFixed(1)} ${(y * .35 + x * .3).toFixed(1)} ${(x - y * .25).toFixed(1)} ${(y + x * .25).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}C${(x + y * .25).toFixed(1)} ${(y - x * .25).toFixed(1)} ${(x * .35 + y * .3).toFixed(1)} ${(y * .35 - x * .3).toFixed(1)} 0 0`;
      }).join('');
      bloom = `<g id="${ns}-bloom" transform="translate(${tip.x} ${tip.y}) scale(${bloomOpen.toFixed(3)})"><path d="${petalD}" fill="${T.mint}" fill-opacity=".5" stroke="${T.leaf}" stroke-width=".9"/></g>`;
    }
  }
  return `<g id="${ns}-ink" transform="${m}">${strokes}${leaves}${spores}${buds}</g>${bloom}`;
}

/** The ink group is drawn in garden space; the bloom anchors on the newest stroke tip. */
function inkTip(ink: ReturnType<typeof chamberInk>): { x: number; y: number } | undefined {
  const last = ink.strokes.at(-1);
  if (!last) return;
  const match = last.d.match(/C[-\d.]+ [-\d.]+ [-\d.]+ [-\d.]+ ([-\d.]+) ([-\d.]+)Z?$/);
  if (match) return { x: parseFloat(match[1]), y: parseFloat(match[2]) };
}

function roller(L: MachineLayout) {
  const { x, y0, y1 } = L.roller, z = L.deck.h + 22, r = 9;
  const postA = slab(x - 4, y0 - 4, 8, 8, L.deck.h, z - L.deck.h - r);
  const postB = slab(x - 4, y1 - 4, 8, 8, L.deck.h, z - L.deck.h - r);
  const cap = (y: number) => `<g transform="matrix(${K.toFixed(4)} 0.5 0 1 ${px(x, y).toFixed(1)} ${py(x, y, z).toFixed(1)})"><circle r="${r}" fill="${T.mid}" ${EDGE}/><circle r="2.2" fill="${T.deep}"/></g>`;
  const body = `<path d="M${P(x, y0, z)}L${P(x, y1, z)}" stroke="${T.lo}" stroke-width="${(r * K * 2).toFixed(1)}" stroke-linecap="butt"/>`;
  return postA.all + postB.all + body + cap(y0) + cap(y1);
}

function lever(L: MachineLayout, ns: string) {
  const { x, y } = L.lever, base = slab(x - 13, y - 13, 26, 26, L.deck.h, 8);
  const pivot = `${px(x, y).toFixed(1)} ${py(x, y, L.deck.h + 8).toFixed(1)}`;
  return `${base.all}<g id="${ns}-lever"><g transform="translate(${pivot})">
    <rect class="ia-lever-arm" x="-2.4" y="-40" width="4.8" height="40" rx="2.4" fill="${T.ink}" fill-opacity=".85" transform="rotate(24)"/>
    <circle r="3.6" fill="${T.deep}" stroke="${T.ink}" stroke-opacity=".3"/>
  </g></g>`;
}

function routes(L: MachineLayout, ns: string) {
  const start: [number, number, number] = [L.bridgeX, L.tapeY, L.deck.h + L.platen.h + 6];
  const cy = L.rail.y + L.rail.d / 2;
  let out = `<g id="${ns}-routes" fill="none" stroke="none">`;
  for (const bar of L.bars) {
    const capZ = L.deck.h + 18 + bar.h;
    const pts: [number, number, number][] = [
      start,
      [L.bridgeX + 10, L.tapeY + 22, L.deck.h],
      [bar.x - 26, cy + 44, L.deck.h],
      [bar.x, cy + 14, capZ],
      [bar.x, cy, L.deck.h + 14],
      [L.roller.x, (L.roller.y0 + L.roller.y1) / 2, L.deck.h + 31],
      [L.bed.x + L.bed.w / 2, L.bed.y + L.bed.d / 2, L.deck.h + 4],
    ];
    const d = pts.map(([x, y, z], i) => `${i ? 'L' : 'M'}${P(x, y, z)}`).join('');
    out += `<path id="${ns}-route-${bar.voice}" data-voice="${bar.voice}" d="${d}"/>`;
  }
  return out + '</g>';
}

const junction = (x: number, y: number, z: number) =>
  `<circle cx="${px(x, y).toFixed(1)}" cy="${py(x, y, z).toFixed(1)}" r="2.2" fill="${T.deep}"/>`;

/* ---------- assembly ---------- */

export interface MachineOptions {
  /** Pre-fed garden ink for the static plate; empty chamber when omitted. */
  ink?: ReturnType<typeof chamberInk>;
  /** 0..1 bloom openness for the static plate. */
  bloomOpen?: number;
}

export interface MachineAnchors {
  /** Screen x of the reader bridge contact. */
  bridgeX: number;
  /** Screen x of the tape mark for a global step (0..127). */
  markXAt: (globalStep: number) => number;
  travelMs: number;
}

/** Screen-space anchors the controller needs to move tape, spool and pulse. */
export function machineAnchors(profile: MachineProfile): MachineAnchors {
  const L = profile === 'wide' ? WIDE : COMPACT;
  const x0 = L.spoolLeft, span = L.spoolRight - L.spoolLeft, yc = L.tapeY;
  const stepX = (step: number) => x0 + 8 + Math.min(127, Math.max(0, step)) / 127 * (span - 16);
  return { bridgeX: px(L.bridgeX, yc), markXAt: step => px(stepX(step), yc), travelMs: L.travelMs };
}

export function buildMachine(specimen: Specimen, profile: MachineProfile, options: MachineOptions = {}): string {
  const L = profile === 'wide' ? WIDE : COMPACT;
  const d = L.deck;
  const ink = options.ink ?? chamberInk(createSpecimenGarden(specimen), 0);
  const ns = profile === 'wide' ? 'iaw' : 'iac';
  const bed = inkBed(specimen, L, ink, options.bloomOpen ?? 0, profile);

  // Painter's order: back (small x+y) to front (large x+y).
  const shadow = `<ellipse cx="${px(d.x + d.w / 2, d.y + d.d / 2).toFixed(1)}" cy="${py(d.x + d.w / 2 + 8, d.y + d.d / 2 + 6, -2).toFixed(1)}" rx="${((d.w + d.d) / 2 * K).toFixed(1)}" ry="${((d.w + d.d) / 4 * .62).toFixed(1)}" fill="${T.ink}" fill-opacity=".045"/>`;
  const plinth = slab(d.x, d.y, d.w, d.d, 0, L.deck.h, { top: T.top, side: T.mid, shade: T.lo });
  const border = `<path d="${poly([[d.x + 12, d.y + 12, L.deck.h], [d.x + d.w - 12, d.y + 12, L.deck.h], [d.x + d.w - 12, d.y + d.d - 12, L.deck.h], [d.x + 12, d.y + d.d - 12, L.deck.h]])}" fill="none" ${HAIR}/>`;
  const glyph = facePlate([d.x + d.w - 60, d.y + d.d, L.deck.h], `<g transform="translate(10 8) scale(.42)" stroke="${T.ink}" stroke-opacity=".35" stroke-width="1.6" fill="none">${glyphGeometry('anchor', 0).map(mark => `<path d="${mark.d}"/>`).join('')}</g>`);

  const chA = channel([[L.bridgeX + 10, L.tapeY + 22], [L.rail.x - 20, L.rail.y + L.rail.d + 20], [L.rail.x + 40, L.rail.y + L.rail.d]]);
  const chB = channel([[L.rail.x + L.rail.w, L.rail.y + L.rail.d / 2], [L.roller.x - 6, (L.roller.y0 + L.roller.y1) / 2], [L.bed.x + 10, L.bed.y + L.bed.d / 2]]);
  const junctions = junction(L.bridgeX + 10, L.tapeY + 22, L.deck.h) + junction(L.rail.x + 40, L.rail.y + L.rail.d, L.deck.h) + junction(L.roller.x - 6, (L.roller.y0 + L.roller.y1) / 2, L.deck.h);

  const screws = [[d.x + 26, d.y + 26], [d.x + d.w - 26, d.y + 26], [d.x + 26, d.y + d.d - 26], [d.x + d.w - 26, d.y + d.d - 26]].map(([x, y]) => screw(x, y, L.deck.h)).join('');

  const body = [
    shadow,
    plinth.faces, glyph, border,
    `<g data-ia-region="seed">${seedRegister(specimen, L, ns)}</g>`,
    chA, junctions,
    `<g data-ia-region="tape">${tapeStrip(specimen, L, ns)}${readerBridge(L, ns)}</g>`,
    lever(L, ns),
    `<g data-ia-region="voice">${voiceRank(specimen, L, ns)}${chB}</g>`,
    `<g data-ia-region="bed">${bed.farWalls}${bed.floor}<g data-ia-inkhost>${bed.inkGroup}</g>${bed.nearWalls}${roller(L)}</g>`,
    routes(L, ns),
    screws,
    `<g id="${ns}-dot" opacity="0"><circle r="3" fill="${T.accent}"/><circle r="6" fill="none" stroke="${T.accent}" stroke-opacity=".35"/></g>`,
  ].join('');

  const xs: number[] = [], ys: number[] = [];
  const collect = (x: number, y: number, z = 0) => { xs.push(px(x, y)); ys.push(py(x, y, z)); };
  collect(d.x, d.y + d.d, L.housing.h + L.deck.h + 30); collect(d.x + d.w, d.y, -14); collect(d.x + d.w, d.y + d.d, -14); collect(d.x, d.y, L.housing.h + L.deck.h + 30);
  const minX = Math.min(...xs) - 24, maxX = Math.max(...xs) + 24, minY = Math.min(...ys) - 24, maxY = Math.max(...ys) + 18;
  return `<svg class="ia-machine" data-profile="${profile}" viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" role="img" aria-label="Inside Audbhida — a mechanical specimen that turns one seed into timing, tone and ink growth" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}
