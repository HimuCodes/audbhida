// Figure 1 — CableScope: a time-domain reflectometry bench.
//
// Concept. One laboratory apparatus on a base plate: a pulse launch unit,
// a coax spool that pays into a measured run, a fault clamp riding a ruler
// rail (position = distance) that carries a four-position termination
// selector (OPEN / SHORT / 3×Z₀ / Z₀), and a small scope whose face draws
// the launch step and the returning reflection. One cobalt pulse leaves the
// spool eye, meets the clamp, and either reflects (polarity and size are Γ)
// or continues to the matched drain and is absorbed. The reflection step
// lands at 2·d/v of the time axis.
//
// Parts (≈58 solids): base plate, 4 feet, groove, 4 corner screws, ruler
// strip + ticks + 2 end dots, launch case + seam + 4 screws + BNC boss +
// bore ring + LED + engraved label, drum bracket + axle + 2 flanges + core +
// 3 wrap seams, feed-eye post + eye ring, sense cable + 2 terminal dots,
// scope case + seam + 4 screws + bezel + screen + graticule + power knob +
// knurl, 2 rails + 4 rail screws + 2 end stops, end block + 4 screws +
// drain can + LED, carriage plate + 4 bushings + 4 dots + 4 rivets, fault
// block + inset + selector boss + knob + knurl + ring + 4 detents, bridge
// (back post, front post, bar, 2 dots), ruler caret, coax run (tube pieces)
// + 2 ferrules + 2 bands, pulse dot, trace + sweep dot.
//
// Truth. Γ = (ZL−Z0)/(ZL+Z0): open +1, short −1, 3×Z₀ +0.5, matched 0.
// Distance in bench px, illustrative — never a measured scan.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../kit/iso-kit.mjs";
import { tubePieces, tubeSvg } from "../kit/tube.mjs";
import { kitScript } from "../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const LIGHT = process.argv.includes("--light");
const theme = LIGHT ? "light" : "dark";

const WIDTH = 620, HEIGHT = 390;

// ——— model truth
const TERMS = [
  { label: "OPEN", rho: 1 },
  { label: "SHORT", rho: -1 },
  { label: "3×Z₀", rho: 0.5 },
  { label: "Z₀", rho: 0 },
];
const FRAC_MIN = 0.2, FRAC_MAX = 0.9, REST_FRAC = 0.62, REST_TERM = 0;

// ——— world layout
const PLATE = { x: -178, y: -88, w: 356, d: 176, r: 9 };
const PLATE_H = 10, FOOT_H = 5;

const LAUNCH = { x: -172, y: -80, w: 58, d: 46, r: 4 };
const LAUNCH_H = 30;

const DRUM = { x: -128, y: -34, r: 17, flange: 2.6, core: 7, coreH: 13, z: 12 };
const EYE = { x: -104, y: 8, z: 30 };

const LANE = { y: 8, x0: -96, x1: 156, r: 1.7, z: 10.4 };
const clampX = (frac) => LANE.x0 + frac * (LANE.x1 - LANE.x0);
const CL0 = clampX(REST_FRAC);

const RAIL = { x: -66, x1: 168, yA: -8, yB: 26, d: 5, h: 3 };
const RULER = { x: -66, w: 234, y: PLATE.y + PLATE.d - 13, d: 7, r: 1 };

const END = { x: 148, y: -14, w: 28, d: 44, r: 3, h: 18 };
const DRAIN = [END.x + END.w / 2, LANE.y];

const SCOPE = { x: 26, y: -86, w: 122, d: 44, r: 5, h: 46 };
const SCREEN = { u: 22, v: 8, w: 86, h: 30 };
const LAUNCH_U = 0.07, MARK_SPAN = [0.14, 0.92];
const markFrac = (frac) => MARK_SPAN[0] + (MARK_SPAN[1] - MARK_SPAN[0]) * frac;

const BLOCK = { w: 28, d: 22, r: 2, h: 15 };
const CAR_H = 5, CAR_Z = 3;
const KNOB_R = 5.6;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
   [DRUM.x, DRUM.y, DRUM.z + DRUM.coreH + DRUM.flange * 2 + 5],
   [SCOPE.x + SCOPE.w, SCOPE.y + SCOPE.d, SCOPE.h],
   [clampX(FRAC_MAX) + 24, 12, CAR_Z + CAR_H + BLOCK.h + 10]],
  WIDTH, HEIGHT, { pad: 26, azimuth: 40 },
);

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// ——— static parts
function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 24))) {
    out.push(S(k.cylinder(x, y, 6.4, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.1, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => k.iso([x, y, 0], P)), { size: 0.5 }));
  out.push(S(k.slabOf(RULER, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(RULER.x + 4, RULER.x + RULER.w - 4, 5, 5, RULER.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([[RULER.x + 2, RULER.y + 3.5, 0.6], [RULER.x + RULER.w - 2, RULER.y + 3.5, 0.6]].map((p) => k.iso(p, P)), { size: 0.45 }));
  return out.join("");
}

function launchUnit() {
  const out = [];
  out.push(S(k.slabOf(LAUNCH, 0, LAUNCH_H, P, 6, 0.8),
    { tone: "mid", inner: L(k.sideSeam(LAUNCH, LAUNCH_H * 0.72, P, 6), { tone: "faint" }) }));
  out.push(D(k.corners(LAUNCH, 7).map(([x, y]) => k.iso([x, y, LAUNCH_H], P)), { size: 0.45 }));
  const bx = LAUNCH.x + 20, by = LAUNCH.y + LAUNCH.d;
  out.push(S(k.cylinder(bx, by + 2.4, 3.2, LAUNCH_H - 12, 7, P, 20), { tone: "mid" }));
  out.push(L(k.ring(bx, by + 2.4 + 3.2, 3.2, LAUNCH_H - 5, P, 16), { tone: "lo" }));
  out.push(D([[LAUNCH.x + 48, by - 5, 20]].map((p) => k.iso(p, P)), { size: 0.9, tone: "lo" }));
  out.push(k.faceTextSvg(k.sideMatrix([LAUNCH.x + 8, by], 7, P, "left"), "PULSE", { size: 4.6, tone: "lo" }));
  return out.join("");
}

function drum() {
  const out = [];
  const { x, y, z } = DRUM;
  out.push(S(k.slabOf({ x: x - 5, y: y - 5, w: 10, d: 10, r: 2 }, 0, z, P, 3, 0.5), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, 2.4, z, DRUM.coreH + DRUM.flange * 2 + 4, P, 20), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(x, y, DRUM.r, z, DRUM.flange, P, 48, 0.6), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, DRUM.core, z + DRUM.flange, DRUM.coreH, P, 36), { tone: "hi", crease: "lo" }));
  for (const t of [0.3, 0.62, 0.9]) {
    out.push(L(k.sideArc(x, y, DRUM.core + 1.2, z + DRUM.flange + t * DRUM.coreH, P, 24), { tone: "lo" }));
  }
  out.push(S(k.cylinder(x, y, DRUM.r, z + DRUM.flange + DRUM.coreH, DRUM.flange, P, 48, 0.6), { tone: "mid" }));
  out.push(L(k.ring(x, y, DRUM.r - 3.4, z + DRUM.flange * 2 + DRUM.coreH, P, 48), { tone: "lo" }));
  out.push(S(k.cylinder(EYE.x, EYE.y, 1.6, 0, EYE.z, P, 16), { tone: "mid", crease: "none" }));
  out.push(L(k.ring(EYE.x, EYE.y, 3.2, EYE.z, P, 16), { tone: "mid" }));
  return out.join("");
}

function scopeUnit() {
  const out = [];
  out.push(S(k.slabOf(SCOPE, 0, SCOPE.h, P, 6, 0.8),
    { tone: "mid", inner: L(k.sideSeam(SCOPE, SCOPE.h - 8, P, 6), { tone: "faint" }) }));
  out.push(D(k.corners({ x: SCOPE.x + 4, y: SCOPE.y + 4, w: SCOPE.w - 8, d: SCOPE.d - 8, r: 3 }, 5)
    .map(([x, y]) => k.iso([x, y, SCOPE.h], P)), { size: 0.45 }));
  const px = SCOPE.x + 12, py = SCOPE.y + SCOPE.d;
  out.push(S(k.cylinder(px, py + 2.4, 2.4, 8, 4.6, P, 20), { tone: "mid" }));
  out.push(L(k.knurl(px, py + 2.4, 2.4, 8, 12.6, 14, P), { tone: "lo" }));
  return out.join("");
}

const FACE = k.sideMatrix([SCOPE.x, SCOPE.y + SCOPE.d], 6, P, "left");
function scopeScreen() {
  return `<g transform="${FACE}">
    <rect x="${SCREEN.u - 2.8}" y="${SCREEN.v - 2.8}" width="${SCREEN.w + 5.6}" height="${SCREEN.h + 5.6}" rx="4.5" class="tdr-bezel"/>
    <rect x="${SCREEN.u}" y="${SCREEN.v}" width="${SCREEN.w}" height="${SCREEN.h}" rx="3" class="tdr-screen"/>
    <g class="tdr-graticule">
      ${[0.25, 0.5, 0.75].map((f) => `<line x1="${(SCREEN.u + f * SCREEN.w).toFixed(1)}" y1="${SCREEN.v + 2}" x2="${(SCREEN.u + f * SCREEN.w).toFixed(1)}" y2="${SCREEN.v + SCREEN.h - 2}"/>`).join("")}
      <line x1="${SCREEN.u + 2}" y1="${(SCREEN.v + SCREEN.h * 0.34).toFixed(1)}" x2="${SCREEN.u + SCREEN.w - 2}" y2="${(SCREEN.v + SCREEN.h * 0.34).toFixed(1)}"/>
    </g>
    <clipPath id="tdr-clip"><rect x="${SCREEN.u}" y="${SCREEN.v}" width="${SCREEN.w}" height="${SCREEN.h}" rx="3"/></clipPath>
    <g clip-path="url(#tdr-clip)">
      <path data-part="trace" class="tdr-trace" d=""/>
      <circle data-part="sweep" class="tdr-sweep" r="1.3" cx="-9" cy="-9"/>
    </g>
  </g>`;
}

function railsAndEnd() {
  const out = [];
  for (const y of [RAIL.yA, RAIL.yB]) {
    out.push(S(k.slabOf({ x: RAIL.x, y, w: RAIL.x1 - RAIL.x, d: RAIL.d, r: 1 }, 0, RAIL.h, P, 3, 0.4), { tone: "mid" }));
    out.push(D([[RAIL.x + 5, y + 2.5, RAIL.h], [RAIL.x1 - 5, y + 2.5, RAIL.h]].map((p) => k.iso(p, P)), { size: 0.4 }));
  }
  for (const x of [RAIL.x - 5, RAIL.x1]) {
    out.push(S(k.slabOf({ x, y: RAIL.yA - 4, w: 5, d: RAIL.yB - RAIL.yA + 13, r: 1.2 }, 0, 7, P, 3, 0.5), { tone: "mid" }));
  }
  out.push(S(k.slabOf(END, 0, END.h, P, 4, 0.6), { tone: "mid" }));
  out.push(D(k.corners(END, 5).map(([x, y]) => k.iso([x, y, END.h], P)), { size: 0.4 }));
  out.push(S(k.cylinder(DRAIN[0], DRAIN[1], 3.1, END.h, 3, P, 20), { tone: "hi", crease: "lo" }));
  out.push(D([[END.x + END.w - 6, END.y + 6, END.h - 6]].map((p) => k.iso(p, P)), { size: 0.8, tone: "lo" }));
  return out.join("");
}

function senseCable() {
  return k.wireSvg(
    [LAUNCH.x + 48, LAUNCH.y + 8, LAUNCH_H - 3],
    [SCOPE.x + SCOPE.w - 10, SCOPE.y + 6, SCOPE.h - 6],
    { via: [[LAUNCH.x + 70, SCOPE.y - 8, 32], [SCOPE.x + SCOPE.w - 10, SCOPE.y - 10, 32]], tone: "lo", size: 1.4 },
  );
}

// ——— the coax: one static run from the eye, along the lane, into the drain
function coax() {
  const route = [
    [EYE.x - 4, EYE.y, EYE.z - 6.5], [LANE.x0 + 8, LANE.y, LANE.z], [LANE.x1 - 6, LANE.y, LANE.z],
    [DRAIN[0] - 3, DRAIN[1], LANE.z], [DRAIN[0], DRAIN[1], END.h - 1.4],
  ];
  const items = tubePieces(route, LANE.r, P, { maxLength: 60 }).map((piece) => ({
    key: k.depthOf(piece.mid, P), svg: tubeSvg(piece, { tone: "hi" }),
  }));
  for (const fx of [LANE.x0 + 12, LANE.x1 - 12]) {
    items.push({ key: k.depthOf([fx, LANE.y, LANE.z], P) + 0.3, svg: S(k.cylinder(fx, LANE.y, LANE.r + 0.9, LANE.z - 3.6, 5, P, 20), { tone: "mid" }) });
  }
  for (const bx of [LANE.x0 + 66, LANE.x1 - 62]) {
    items.push({ key: k.depthOf([bx, LANE.y, LANE.z], P) + 0.3, svg: S(k.cylinder(bx, LANE.y, LANE.r + 0.55, LANE.z - 2.8, 3.2, P, 20), { tone: "mid" }) });
  }
  return items.sort((a, b) => a.key - b.key).map((item) => item.svg).join("");
}

// ——— the fault carriage, in two painter groups moved by one transform
const BLOCK_Z = CAR_Z + CAR_H;
function carriageBack() {
  return S(k.slabOf({ x: CL0 - 15.5, y: LANE.y - 9.4, w: 5, d: 4.8, r: 1 }, BLOCK_Z, 8, P, 2), { tone: "mid" });
}
function carriageFront() {
  const out = [];
  const plan = { x: CL0 - 22, y: -14, w: 44, d: 46, r: 3 };
  out.push(S(k.slabOf(plan, CAR_Z, CAR_H, P, 5, 0.6), { tone: "mid" }));
  for (const [x, y] of k.corners(plan, 5)) {
    out.push(S(k.slabOf({ x: x - 2.4, y: y - 2.4, w: 4.8, d: 4.8, r: 1 }, CAR_Z + CAR_H, 2.6, P, 2), { tone: "mid" }));
    out.push(D([[x, y, CAR_Z + CAR_H + 2.6]].map((p) => k.iso(p, P)), { size: 0.4 }));
  }
  out.push(D([-14, -6, 2, 10].map((dx) => [plan.x + dx, plan.y + 3, CAR_Z + CAR_H]).map((p) => k.iso(p, P)), { size: 0.4, tone: "lo" }));
  const block = { x: CL0 - BLOCK.w / 2, y: LANE.y - 15, w: BLOCK.w, d: BLOCK.d, r: BLOCK.r };
  out.push(S(k.slabOf(block, BLOCK_Z, BLOCK.h, P, 4, 0.6), { tone: "hi", crease: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(block, 2.2), BLOCK_Z + BLOCK.h, P, 3), { tone: "faint" }));
  const knob = [CL0, LANE.y - 4];
  out.push(S(k.cylinder(knob[0], knob[1], KNOB_R, BLOCK_Z + BLOCK.h, 4.4, P, 32), { tone: "mid" }));
  out.push(L(k.knurl(knob[0], knob[1], KNOB_R, BLOCK_Z + BLOCK.h, BLOCK_Z + BLOCK.h + 4.4, 30, P), { tone: "lo" }));
  out.push(L(k.ring(knob[0], knob[1], KNOB_R, BLOCK_Z + BLOCK.h + 4.4, P, 32), { tone: "lo" }));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    out.push(D([[...k.iso([knob[0] + Math.sin(a) * (KNOB_R - 1.6), knob[1] - Math.cos(a) * (KNOB_R - 1.6), BLOCK_Z + BLOCK.h + 4.4], P), 0.55]], { size: 0.4, tone: "lo" }));
  }
  out.push(L(k.ring(knob[0], knob[1], 1.4, BLOCK_Z + BLOCK.h + 4.4, P, 16), { tone: "mid" }));
  // bridge over the coax: front post (back post is in carriageBack), bar, screws
  out.push(S(k.slabOf({ x: CL0 + 10.5, y: LANE.y + 0.6, w: 5, d: 4.8, r: 1 }, BLOCK_Z, 8, P, 2), { tone: "mid" }));
  out.push(S(k.slabOf({ x: CL0 - 15.5, y: LANE.y - 3.6, w: 31, d: 7.2, r: 1.6 }, BLOCK_Z + 8, 2.6, P, 3, 0.4), { tone: "mid" }));
  out.push(D([[CL0 - 13, LANE.y, BLOCK_Z + 10.6], [CL0 + 13, LANE.y, BLOCK_Z + 10.6]].map((p) => k.iso(p, P)), { size: 0.4 }));
  // ruler caret
  const c = [[CL0, RULER.y + 6.5], [CL0 - 3.5, RULER.y - 2], [CL0 + 3.5, RULER.y - 2]];
  out.push(`<path class="iso-line" data-tone="mid" d="${c.map((p, i) => (i ? "L" : "M") + k.iso([p[0], p[1], 0.6], P).join(" ")).join(" ")} Z"/>`);
  return out.join("");
}

const KNOB_TOP = BLOCK_Z + BLOCK.h + 4.6;
const knobPointer = (term) => {
  const a = (term * Math.PI) / 2;
  return k.lineOnTop(
    [CL0 - Math.sin(a) * 1.6, LANE.y - 4 + Math.cos(a) * 1.6],
    [CL0 + Math.sin(a) * (KNOB_R - 1), LANE.y - 4 - Math.cos(a) * (KNOB_R - 1)],
    KNOB_TOP, P,
  );
};

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A time-domain reflectometry bench. A cobalt pulse travels a coax run to a fault clamp whose rail position is the distance and whose selector sets the termination; the scope face draws the launch step and the returning reflection.",
  body: [
    base(),
    launchUnit(),
    drum(),
    scopeUnit(),
    scopeScreen(),
    senseCable(),
    railsAndEnd(),
    `<g data-part="carriage-back">${carriageBack()}</g>`,
    coax(),
    `<g data-part="carriage-front">${carriageFront()}</g>`,
    `<path data-part="pointer" class="iso-line" data-tone="lit" style="stroke-width:1.1" d="${knobPointer(REST_TERM)}"/>`,
    `<circle data-part="pulse" class="tdr-pulse" r="0" cx="-9" cy="-9"/>`,
  ],
});

// ——— live
const live = `
const P = ${JSON.stringify(P)};
const TERMS = ${JSON.stringify(TERMS)};
const LANE = { x0: ${LANE.x0}, x1: ${LANE.x1}, y: ${LANE.y}, z: ${LANE.z} };
const EYE_X = ${EYE.x}, DRAIN_X = ${DRAIN[0]}, CL0 = ${CL0};
const FRAC_MIN = ${FRAC_MIN}, FRAC_MAX = ${FRAC_MAX};
const SCREEN = ${JSON.stringify(SCREEN)};
const MARK_SPAN = ${JSON.stringify(MARK_SPAN)}, LAUNCH_U = ${LAUNCH_U};
const KNOB = { x: ${CL0}, y: ${LANE.y - 4}, z: ${KNOB_TOP}, r: ${KNOB_R} };
const T_SW = 1.9;
const clampX = (f) => LANE.x0 + f * (LANE.x1 - LANE.x0);
const markFrac = (f) => MARK_SPAN[0] + (MARK_SPAN[1] - MARK_SPAN[0]) * f;
const stage = document.querySelector(".iso-stage");
const svgEl = stage.querySelector("svg");
const backEl = svgEl.querySelector('[data-part="carriage-back"]');
const frontEl = svgEl.querySelector('[data-part="carriage-front"]');
const pointerEl = svgEl.querySelector('[data-part="pointer"]');
const pulseEl = svgEl.querySelector('[data-part="pulse"]');
const traceEl = svgEl.querySelector('[data-part="trace"]');
const sweepEl = svgEl.querySelector('[data-part="sweep"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
let frac = ${REST_FRAC}, term = ${REST_TERM}, fire = null;
let frame = 0, last = 0, clock = 0, touring = !still.matches, visible = false, idleTimer = 0;
const fireNow = () => { fire = { start: clock, rho: TERMS[term].rho }; };
function traceAt(sweepFrac, rho, fracNow) {
  const u0 = SCREEN.u + 3, u1 = SCREEN.u + SCREEN.w - 3;
  const base = SCREEN.v + SCREEN.h - 5, stepH = SCREEN.h * 0.30;
  const launchU = u0 + LAUNCH_U * (u1 - u0);
  const markU = u0 + markFrac(fracNow) * (u1 - u0);
  const su = Math.min(sweepFrac, 1) * (u1 - u0) + u0;
  const pts = [[u0, base]];
  if (su > launchU) pts.push([launchU, base], [launchU, base - stepH]);
  const hit = rho !== 0 && su > markU;
  if (hit) pts.push([markU, base - stepH], [markU, base - stepH - rho * stepH * 0.9]);
  const level = hit ? base - stepH - rho * stepH * 0.9 : su > launchU ? base - stepH : base;
  pts.push([Math.min(su, u1), level]);
  return { d: pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" "), sweep: [Math.min(su, u1), level] };
}
function placePulse(t, rho, fracNow) {
  const cx = clampX(fracNow);
  const t1 = markFrac(fracNow) * T_SW;
  let x = null, kind = "pulse";
  if (t <= t1) { x = EYE_X + (t / t1) * (cx - EYE_X); }
  else if (rho === 0) {
    const t2 = (1 - markFrac(fracNow)) * T_SW * 0.7 + t1;
    if (t <= t2) { x = cx + ((t - t1) / (t2 - t1)) * (DRAIN_X - cx); }
  } else if (t <= 2 * t1) { x = cx - ((t - t1) / t1) * (cx - EYE_X); kind = rho < 0 ? "ring" : "pulse"; }
  if (x === null) { pulseEl.setAttribute("r", 0); return true; }
  const p = iso([x, LANE.y, LANE.z + 1.2], P);
  pulseEl.setAttribute("cx", p[0]); pulseEl.setAttribute("cy", p[1]);
  pulseEl.setAttribute("r", kind === "ring" ? 2.6 : 2);
  pulseEl.setAttribute("class", kind === "ring" ? "tdr-return" : "tdr-pulse");
  return false;
}
function drawSettled() {
  const rho = TERMS[term].rho;
  const tr = traceAt(1, rho, frac);
  traceEl.setAttribute("d", tr.d);
  sweepEl.setAttribute("cx", -9); sweepEl.setAttribute("cy", -9);
  pulseEl.setAttribute("r", 0);
}
function tourAt(t) {
  const cycle = 6.4, at = t % cycle;
  const plan = [[0.1, 0.3, 0], [1.7, 0.3, 1], [3.3, 0.55, 2], [4.9, 0.85, 3]];
  for (const [t0, f, tm] of plan) if (at >= t0 && at < t0 + 1.5) return { f, tm, fire: at < t0 + 0.12 };
  return null;
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now; clock += dt;
  const calm = still.matches;
  if (touring) {
    const step = tourAt(clock);
    if (step) {
      frac = step.f; term = step.tm;
      if (step.fire && (!fire || clock - fire.start > 1.4)) fireNow();
    }
  }
  const dx = clampX(frac) - CL0;
  const transform = translateAlong(P, [dx, 0, 0]);
  backEl.setAttribute("transform", transform);
  frontEl.setAttribute("transform", transform);
  const a = (term * Math.PI) / 2;
  const kx = KNOB.x + dx;
  pointerEl.setAttribute("d", lineOnTop(
    [kx - Math.sin(a) * 1.6, KNOB.y + Math.cos(a) * 1.6],
    [kx + Math.sin(a) * (KNOB.r - 1), KNOB.y - Math.cos(a) * (KNOB.r - 1)], KNOB.z, P));
  let busy = touring;
  if (fire) {
    const t = calm ? 9 : clock - fire.start;
    const sweepFrac = Math.min(t / T_SW, 1);
    const tr = traceAt(sweepFrac, fire.rho, frac);
    traceEl.setAttribute("d", tr.d);
    sweepEl.setAttribute("cx", tr.sweep[0]); sweepEl.setAttribute("cy", tr.sweep[1]);
    if (placePulse(t, fire.rho, frac)) { fire = null; }
    else busy = true;
  } else drawSettled();
  const t = TERMS[term];
  const msg = t.label + " · Γ " + (t.rho === 0 ? "0" : (t.rho > 0 ? "+" : "−") + Math.abs(t.rho).toFixed(2))
    + " · fault " + Math.round(clampX(frac) - LANE.x0) + " px · Δt 2d/v";
  if (readout.textContent !== msg) readout.textContent = msg;
  stage.setAttribute("aria-valuenow", String(Math.round(clampX(frac) - LANE.x0)));
  stage.setAttribute("aria-valuetext", msg);
  frame = visible && (busy || fire) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
const steer = (nextFrac, nextTerm) => {
  touring = false;
  if (nextFrac != null) frac = clamp(nextFrac, FRAC_MIN, FRAC_MAX);
  if (nextTerm != null) term = nextTerm;
  fireNow();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 3600);
  run();
};
stage.addEventListener("pointermove", (event) => {
  const box = svgEl.getBoundingClientRect();
  const share = clamp(((event.clientX - box.left) / box.width - 0.24) / 0.5, 0, 1);
  steer(FRAC_MIN + share * (FRAC_MAX - FRAC_MIN), null);
});
stage.addEventListener("pointerleave", () => { fireNow(); run(); });
stage.addEventListener("keydown", (event) => {
  const step = event.shiftKey ? 0.1 : 0.025;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") { event.preventDefault(); steer(frac + step, null); }
  else if (event.key === "ArrowLeft" || event.key === "ArrowDown") { event.preventDefault(); steer(frac - step, null); }
  else if (event.key === "Home") { event.preventDefault(); steer(FRAC_MIN, null); }
  else if (event.key === "End") { event.preventDefault(); steer(FRAC_MAX, null); }
  else if (/^[1-4]$/.test(event.key)) { event.preventDefault(); steer(null, Number(event.key) - 1); }
  else if (event.key === " " || event.key === "Enter") { event.preventDefault(); steer(null, null); }
});
drawSettled();
`;

const EXTRA_CSS = `<style>
  .iso{--tdr-cobalt:#315bd6}
  .iso[data-theme=dark]{--tdr-cobalt:#8ba2f0}
  .iso .tdr-bezel{fill:none;stroke:var(--anatomy-lo);stroke-width:.8}
  .iso .tdr-screen{fill:var(--anatomy-paper);stroke:var(--anatomy-lo);stroke-width:.8}
  .iso .tdr-graticule line{stroke:var(--anatomy-faint);stroke-width:.5;stroke-dasharray:1.5 3}
  .iso .tdr-trace{fill:none;stroke:var(--tdr-cobalt);stroke-width:1.2}
  .iso .tdr-sweep{fill:var(--tdr-cobalt)}
  .iso .tdr-pulse{fill:var(--tdr-cobalt);stroke:var(--anatomy-hi);stroke-width:.4}
  .iso .tdr-return{fill:none;stroke:var(--tdr-cobalt);stroke-width:1.3}
  .iso [data-tone=lit]{stroke:var(--tdr-cobalt)}
  .iso-stage:focus-visible{outline:1px solid var(--anatomy-mid);outline-offset:6px}
</style>`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "CableScope · reflection bench",
  hint: "Hover moves the fault · 1–4 set the end · Space fires",
  readout: `OPEN · Γ +1.00 · fault ${Math.round(clampX(REST_FRAC) - LANE.x0)} px · Δt 2d/v`,
  keys: [
    { mark: "lit", label: "The cobalt pulse, and the trace it writes on the scope" },
    { mark: "raised", label: "Fault clamp — rail position is distance, selector is termination" },
  ],
  caption: "Send a pulse down a cable and watch what returns. The clamp rides a ruler rail — its position is the fault distance — and its selector sets the discontinuity: open, short, 3×Z₀ or matched. The scope draws the launch step, then the reflection at 2·d/v: same polarity, inverted, reduced, or nothing when the drain absorbs it. An idealised bench, not a measured scan.",
  body: EXTRA_CSS + `<div class="iso-stage" tabindex="0" role="slider" aria-label="CableScope reflection bench: arrow keys move the fault along the rail, 1 to 4 set the termination, Space fires the pulse" aria-valuemin="0" aria-valuemax="226" aria-valuenow="${Math.round(clampX(REST_FRAC) - LANE.x0)}">${svg}</div>`,
});

writeFileSync(join(HERE, `cablescope${LIGHT ? "-light" : ""}.html`),
  k.pageHtml({ title: "CableScope · reflection bench", theme, body, script: kitScript() + live }));
console.log("wrote", `cablescope${LIGHT ? "-light" : ""}.html`);
