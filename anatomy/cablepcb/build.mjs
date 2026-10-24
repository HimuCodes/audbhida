// Figure — CableScope: the acquisition board, STM32-style.
//
// Concept. The PCB that does the measuring, drawn like the object it is:
// an STM32F303RE in its 64-pin LQFP at the centre, the pulse connector at
// one edge with the front-end between it and the MCU, the USB-C that
// carries power and the UART to the Go gateway at the other edge, the
// crystal, SWD header, reset and boot buttons, decoupling pairs, vias,
// mounting holes and the silkscreen. Three stations light in turn — the
// pulse path, the microcontroller, the UART out — and while the pulse
// path is lit, a cobalt dot leaves the connector, crosses the front-end
// to the MCU and comes back: one launch, one reflection, on one board.
//
// Parts (≈55 solids): bench plate, 4 feet, groove, 4 corner screws, label
// plate + inset + 3 free rules + 2 dots, 4 standoffs + 4 board screws,
// PCB + outline + 4 mounting-hole rings + 3 silk rules + engraved name,
// STM32 LQFP64 (body, 64 pin dots in four rows, pin-1 mark, 4 decoupling
// pairs), crystal slab + 2 load dots, SWD header outline + 4 dots, reset
// and boot buttons (case + recess dot each), USB-C (case + tongue), two
// status LEDs, BNC (base, barrel, ring, bore), front-end SOIC (case +
// 8 pin dots), trace segments, 8 vias.
//
// Truth. STM32F303RE (Cortex-M4F, 64-pin LQFP) running Rust / Embassy
// firmware: it launches the pulse, samples the returning waveform on its
// ADC, and speaks UART over USB-C to the Go serial gateway that runs on
// the Raspberry Pi 5. The connector and front-end stand for the analog
// path; nothing on the board is a measured value. One engraved silkscreen
// name, no other text in the drawing.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../kit/iso-kit.mjs";
import { kitScript } from "../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const LIGHT = process.argv.includes("--light");
const ASTRO = process.argv.includes("--astro");
const theme = LIGHT ? "light" : "dark";

const WIDTH = 620, HEIGHT = 390;

const BENCH = { x: -118, y: -78, w: 236, d: 156, r: 8 };
const BENCH_H = 8, FOOT_H = 5;
const STAND_Z = 9;

const PCB = { x: -64, y: -42, w: 128, d: 84, r: 3, h: 1.6 };
const TOP = STAND_Z + PCB.h;

// STM32F303RE, LQFP64: 11×11 body, 16 pins a side
const MCU = { x: -27, y: -5.5, w: 11, d: 11, r: 0.8 };
const AMP = { x: 14, y: -3.5, w: 8, d: 7, r: 0.6 };       // front-end SOIC-8
const BNC = [56, 0];                                        // pulse connector
const USBC = { x: -64, y: 2, w: 10, d: 9, r: 1.6 };
// pulse trace: connector pad → front-end → MCU (points land on outlines)
const TRACE = [[51, 0], [AMP.x + AMP.w, 0], [AMP.x, 0], [MCU.x + MCU.w + 1.3, 0]];

const STATIONS = [
  { key: "pulse", name: "pulse path", note: "one pulse out of the connector, the reflection back through the front end" },
  { key: "mcu", name: "STM32F303RE", note: "Cortex-M4F · 64-pin LQFP · Rust / Embassy firmware" },
  { key: "uart", name: "UART out", note: "over USB-C to the Go gateway on the Raspberry Pi 5" },
  { key: "board", name: "the board", note: "crystal, SWD, boot and reset, decoupling, vias" },
];
const REST_STATION = 1;

const P = k.fitProjection(
  [...k.boxCorners(BENCH, -BENCH_H - FOOT_H, 0),
   ...k.boxCorners(PCB, STAND_Z, TOP + 14), [BNC[0] + 6, BNC[1], TOP + 14], [-64, 24, TOP + 8]],
  WIDTH, HEIGHT, { pad: 28, azimuth: 38 },
);

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function bench() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BENCH, -BENCH_H - FOOT_H, BENCH_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BENCH, 20))) {
    out.push(S(k.cylinder(x, y, 6, -BENCH_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 4.7, -BENCH_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BENCH, -BENCH_H, BENCH_H, P, 8, 1.4), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(BENCH, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(BENCH, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => k.iso([x, y, 0], P)), { size: 0.5 }));
  const label = { x: 62, y: BENCH.y + 10, w: 50, d: 18, r: 2 };
  out.push(S(k.slabOf(label, 0, 0.8, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(label, 2), 0.8, P, 3), { tone: "faint" }));
  out.push(L(k.lineOnTop([label.x + 5, label.y + 5.5], [label.x + 38, label.y + 5.5], 0.8, P), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([label.x + 5, label.y + 9.5], [label.x + 31, label.y + 9.5], 0.8, P), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([label.x + 5, label.y + 13.5], [label.x + 26, label.y + 13.5], 0.8, P), { tone: "lo", free: true }));
  out.push(D([[label.x + 42, label.y + 4.5, 0.8], [label.x + 42, label.y + label.d - 4.5, 0.8]].map((p) => k.iso(p, P)), { size: 0.45 }));
  return out.join("");
}

function standoffs() {
  const out = [];
  for (const [x, y] of [[-58, -36], [58, -36], [-58, 36], [58, 36]]) {
    out.push(S(k.cylinder(x, y, 2.6, 0, STAND_Z, P, 20), { tone: "mid" }));
    out.push(D([[x, y, TOP]].map((p) => k.iso(p, P)), { size: 0.5 }));
  }
  return out.join("");
}

function board() {
  const out = [];
  out.push(S(k.slabOf(PCB, STAND_Z, PCB.h, P, 6, 0.4), { tone: "hi", crease: "lo" }));
  for (const [x, y] of [[-58, -36], [58, -36], [-58, 36], [58, 36]]) {
    out.push(L(k.ring(x, y, 2.2, TOP, P, 20), { tone: "lo" }));
  }
  out.push(L(k.lineOnTop([-64, -30], [64, -30], TOP, P), { tone: "faint" }));
  out.push(L(k.lineOnTop([-64, 32], [64, 32], TOP, P), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([-60, 27], TOP, P, "x"), "CABLESCOPE", { size: 6.5, tone: "lo" }));
  return out.join("");
}

// LQFP64: body + four pin rows + pin-1 mark + decoupling pairs at the corners
function mcu() {
  const out = [];
  out.push(S(k.slabOf(MCU, TOP, 1.8, P, 4, 0.3), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(MCU, 1.2), TOP + 1.8, P, 3), { tone: "faint" }));
  const pins = [];
  for (let i = 0; i < 16; i++) {
    const t = -4.8 + i * 0.64;
    pins.push([MCU.x + MCU.w / 2 + 1.3, MCU.y + MCU.d / 2 + 0.6 + t + 4.8 - 0.6]); // placeholder, replaced below
  }
  // four rows: right, bottom, left, top (in draw order by depth)
  const rows = [
    { pts: Array.from({ length: 16 }, (_, i) => [MCU.x + MCU.w + 1.3, MCU.y + 0.15 - 4.8 + i * 0.64]) },
    { pts: Array.from({ length: 16 }, (_, i) => [MCU.x + 0.15 - 4.8 + i * 0.64, MCU.y + MCU.d + 1.3]) },
    { pts: Array.from({ length: 16 }, (_, i) => [MCU.x - 1.3, MCU.y + 0.15 - 4.8 + i * 0.64]) },
    { pts: Array.from({ length: 16 }, (_, i) => [MCU.x + 0.15 - 4.8 + i * 0.64, MCU.y - 1.3]) },
  ];
  rows.forEach((row, r) => {
    out.push(D(row.pts.map(([x, y]) => {
      const q = k.iso([x, y, TOP + 0.9], P);
      return [...q, 1];
    }), { size: 0.55, tone: "lo" }));
  });
  // pin-1 mark
  out.push(D([[MCU.x - MCU.w / 2 + 1.6, MCU.y - MCU.d / 2 + 1.6, TOP + 1.8]].map((p) => k.iso(p, P)), { size: 0.6, tone: "mid" }));
  // decoupling pairs at the four corners just outside the pin rows
  for (const [cx, cy] of [[-40, -13], [-6, -13], [-40, 6], [-6, 6]]) {
    out.push(D([[cx, cy, TOP], [cx + 2.4, cy, TOP]].map((p) => k.iso(p, P)), { size: 0.5, tone: "lo" }));
  }
  return out.join("");
}

function supportParts() {
  const out = [];
  // crystal + load dots
  const xtal = { x: -30, y: 8, w: 5, d: 3, r: 0.6 };
  out.push(S(k.slabOf(xtal, TOP, 1.2, P, 3, 0.2), { tone: "hi", crease: "lo" }));
  out.push(D([[xtal.x - 2, xtal.y + 1.5, TOP], [xtal.x + xtal.w + 2, xtal.y + 1.5, TOP]].map((p) => k.iso(p, P)), { size: 0.45, tone: "lo" }));
  // SWD header
  const swd = { x: -52, y: -34, w: 12, d: 6, r: 1 };
  out.push(L(k.planOutline(swd, TOP, P, 3), { tone: "lo" }));
  out.push(D(k.dotGrid(swd.x + 2, swd.y + 1.5, 4, 2, 2.6, TOP, P), { size: 0.45, tone: "lo" }));
  // reset + boot buttons
  for (const [bx, by] of [[-52, -18], [-52, -8]]) {
    out.push(S(k.slabOf({ x: bx, y: by, w: 5, d: 5, r: 1 }, TOP, 2.4, P, 3, 0.3), { tone: "mid" }));
    out.push(D([[bx + 2.5, by + 2.5, TOP + 2.4]].map((p) => k.iso(p, P)), { size: 0.55, tone: "lo" }));
  }
  // vias along the trace region
  out.push(D([[40, -8], [46, 8], [30, -10], [22, 9], [-2, -16], [8, 14], [-16, 18], [34, 16]].map((p) => k.iso([p[0], p[1], TOP], P)), { size: 0.4, tone: "faint" }));
  // status LEDs: power and pulse
  out.push(D([[...k.iso([-46, 24, TOP], P), 0.9]], { size: 0.9, tone: "lo" }));
  out.push(D([[...k.iso([44, -14, TOP], P), 0.9]], { size: 0.9, tone: "lo" }));
  return out.join("");
}

function uartPort() {
  const out = [];
  out.push(S(k.slabOf(USBC, TOP, 3.6, P, 4, 0.4), { tone: "mid" }));
  out.push(L(k.lineOnTop([USBC.x + 0.5, USBC.y + 4.5], [USBC.x + USBC.w - 0.5, USBC.y + 4.5], TOP + 3.6, P), { tone: "lo" }));
  return out.join("");
}

function bncConnector() {
  const out = [];
  const [bx, by] = BNC;
  out.push(S(k.slabOf({ x: bx - 5, y: by - 6, w: 10, d: 12, r: 1 }, TOP, 5, P, 4, 0.4), { tone: "mid" }));
  out.push(S(k.cylinder(bx, by, 3.4, TOP + 5, 6, P, 28), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(bx, by, 3.4, TOP + 6.5, TOP + 9.5, 22, P), { tone: "lo" }));
  out.push(L(k.ring(bx, by, 1.6, TOP + 11, P, 20), { tone: "lo" }));
  return out.join("");
}

function frontEnd() {
  const out = [];
  out.push(S(k.slabOf(AMP, TOP, 1.4, P, 3, 0.25), { tone: "hi", crease: "lo" }));
  out.push(D([...k.dotGrid(AMP.x + 0.8, AMP.y - 1.4, 2, 1, 2.4, TOP, P), ...k.dotGrid(AMP.x + AMP.w - 3.2, AMP.y - 1.4, 2, 1, 2.4, TOP, P),
    ...k.dotGrid(AMP.x + 0.8, AMP.y + AMP.d + 0.4, 2, 1, 2.4, TOP, P), ...k.dotGrid(AMP.x + AMP.w - 3.2, AMP.y + AMP.d + 0.4, 2, 1, 2.4, TOP, P)], { size: 0.42, tone: "lo" }));
  return out.join("");
}

// the pulse trace: connector → front-end → MCU, landing on each outline
function pulseTrace() {
  const seg = (a, b) => k.lineOnTop(a, b, TOP + 0.1, P);
  return L([seg(TRACE[0], TRACE[1]), seg(TRACE[2], TRACE[3])].join(""), { tone: "mid", className: "pcb-trace" });
}

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "The CableScope acquisition board: an STM32F303RE in its 64-pin package, the pulse connector and front-end on one side, USB-C to the gateway on the other. A cobalt pulse leaves the connector, crosses the front-end to the microcontroller and returns.",
  body: [
    bench(),
    standoffs(),
    board(),
    `<g class="it" data-station="uart">${uartPort()}</g>`,
    `<g class="it" data-station="mcu">${mcu()}</g>`,
    `<g class="it" data-station="board">${supportParts()}</g>`,
    `<g class="it" data-station="pulse">${bncConnector()}${frontEnd()}</g>`,
    `<g class="it" data-station="pulse">${pulseTrace()}</g>`,
    `<g class="it" data-station="pulse">${D([TRACE[0], TRACE[3]].map((q) => k.iso([q[0], q[1], TOP + 0.1], P)), { size: 0.7, tone: "mid" })}</g>`,
    `<circle data-part="pulse-dot" class="pcb-pulse" r="0" cx="-9" cy="-9"/>`,
  ],
});

// ——————————————————————————————————————— standalone page (review + line check)
if (!ASTRO) {
  const live = `
const P = ${JSON.stringify(P)};
const STATIONS = ${JSON.stringify(STATIONS)};
const TRACE = ${JSON.stringify(TRACE)};
const TOP = ${TOP};
const ORDER = ["pulse", "mcu", "uart", "board"];
const stage = document.querySelector(".iso-stage");
const svgEl = stage.querySelector("svg");
const groups = [...svgEl.querySelectorAll("[data-station]")];
const dot = svgEl.querySelector('[data-part="pulse-dot"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let station = ORDER[${REST_STATION}];
let frame = 0, last = 0, clock = 0, touring = !still.matches, visible = false, idleTimer = 0;
function select(name) {
  station = name;
  groups.forEach((g) => (g.dataset.on = g.dataset.station === name ? "" : undefined));
  const spec = STATIONS.find((s) => s.key === name);
  const msg = spec.name + " — " + spec.note;
  if (readout.textContent !== msg) readout.textContent = msg;
  stage.setAttribute("aria-valuenow", String(ORDER.indexOf(name)));
  stage.setAttribute("aria-valuetext", msg);
}
function pulseDraw() {
  if (station !== "pulse" || still.matches) { dot.setAttribute("r", 0); return station === "pulse"; }
  const t = clock % 2.4;
  const path = [...TRACE, [...TRACE[2]], [...TRACE[1]], [...TRACE[0]]];
  const outT = 0.9, backT = 0.9, pause = 0.35;
  let p = null, r = 2;
  if (t < outT) p = [TRACE[0][0] + (TRACE[3][0] - TRACE[0][0]) * (t / outT), 0];
  else if (t < outT + pause) p = TRACE[3];
  else if (t < outT + pause + backT) { const f = (t - outT - pause) / backT; p = [TRACE[3][0] + (TRACE[0][0] - TRACE[3][0]) * f, 0]; r = 1.5; }
  if (!p) { dot.setAttribute("r", 0); return true; }
  const q = iso([p[0], p[1], TOP + 2], P);
  dot.setAttribute("cx", q[0]); dot.setAttribute("cy", q[1]); dot.setAttribute("r", r);
  return true;
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now; clock += dt;
  if (touring) { const i = Math.floor(clock / 2.6) % ORDER.length; if (ORDER[i] !== station) select(ORDER[i]); }
  pulseDraw();
  frame = visible && (touring || station === "pulse") ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
const steer = (name) => {
  touring = false; select(name); clock = 0;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 4200);
  run();
};
stage.addEventListener("pointermove", (event) => {
  const box = svgEl.getBoundingClientRect();
  const share = Math.min(0.999, Math.max(0, (event.clientX - box.left) / box.width));
  steer(ORDER[Math.floor(share * ORDER.length)]);
});
stage.addEventListener("keydown", (event) => {
  const i = ORDER.indexOf(station);
  if (event.key === "ArrowRight" || event.key === "ArrowUp") { event.preventDefault(); steer(ORDER[(i + 1) % ORDER.length]); }
  else if (event.key === "ArrowLeft" || event.key === "ArrowDown") { event.preventDefault(); steer(ORDER[(i - 1 + ORDER.length) % ORDER.length]); }
  else if (event.key === "Home") { event.preventDefault(); steer(ORDER[0]); }
  else if (event.key === "End") { event.preventDefault(); steer(ORDER[ORDER.length - 1]); }
});
select(station);
`;
  const EXTRA_CSS = `<style>
  .iso .it[data-on] .iso-edge{stroke:var(--anatomy-lit)}
  .iso .it[data-on] .iso-top{fill:var(--anatomy-lit-top)}
  .iso .it[data-on] .iso-line{stroke:var(--anatomy-lit)}
  .iso .pcb-pulse{fill:var(--anatomy-lit);stroke:var(--anatomy-hi);stroke-width:.4}
  .iso .iso-stage:focus-visible{outline:1px solid var(--anatomy-mid);outline-offset:6px}
</style>`;
  const body = k.plateHtml({
    fig: "Fig 5",
    title: "CableScope · the acquisition board",
    hint: "Hover or arrow keys tour the board",
    readout: `${STATIONS[REST_STATION].name} — ${STATIONS[REST_STATION].note}`,
    keys: [
      { mark: "lit", label: "The selected station, and the pulse on its path" },
      { mark: "raised", label: "The board on its standoffs" },
    ],
    caption: "The board that does the measuring: an STM32F303RE launching the pulse and sampling what returns, a front-end between it and the connector, and USB-C carrying power and the UART to the Go gateway on the Raspberry Pi 5. An idealised portrait of the acquisition hardware, not a measured value in sight.",
    body: EXTRA_CSS + `<div class="iso-stage" tabindex="0" role="group" aria-label="CableScope acquisition board: arrow keys move between the pulse path, the microcontroller, the UART and the board" aria-valuenow="${REST_STATION}">${svg}</div>`,
  });
  writeFileSync(join(HERE, `cablepcb${LIGHT ? "-light" : ""}.html`),
    k.pageHtml({ title: "CableScope · the acquisition board", theme, body, script: kitScript() + live }));
  console.log("wrote", `cablepcb${LIGHT ? "-light" : ""}.html`);
} else {
  // ——————————————————————————————————————— Astro emit: src/lib/anatomy/iso/cablepcb.ts
  const ts = `// Generated by anatomy/cablepcb/build.mjs --astro. Do not edit.
export const svg = ${JSON.stringify(svg)};
export const P = ${JSON.stringify(P)};
export const STATIONS = ${JSON.stringify(STATIONS)};
export const TRACE = ${JSON.stringify(TRACE)};
export const TOP = ${TOP};
const RAD = Math.PI / 180;
const cam = (Pr) => { const a = (Pr.azimuth ?? 45) * RAD, e = (Pr.elevation ?? 30) * RAD; return { sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e), k: Pr.scale * Math.SQRT1_6 * 4 }; };
export const iso = (p, Pr) => { const c = cam(Pr); return [Pr.origin[0] + (p[0] * c.sinA - p[1] * c.cosA) * c.k, Pr.origin[1] + ((p[0] * c.cosA + p[1] * c.sinA) * c.sinE - p[2] * c.cosE) * c.k]; };
`;
  // the kit's real UNIT keeps client projection identical to build-time projection
  const UNIT_LINE = 'const UNIT = Math.sqrt(1.6);';
  const tsFixed = ts.replace('Math.SQRT1_6 * 4', 'Math.sqrt(1.6)');
  writeFileSync(join(HERE, "../../src/lib/anatomy/iso/cablepcb.ts"), `// Generated by anatomy/cablepcb/build.mjs --astro. Do not edit.\n` + tsFixed.slice(tsFixed.indexOf('export const svg')));
  console.log("wrote src/lib/anatomy/iso/cablepcb.ts");
}
