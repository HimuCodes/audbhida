// Figure 2 — Raspberry Pi 5: the board itself, as an object.
//
// Concept. The real board on four brass standoffs over a bench plate, every
// part in its true place: BCM2712 under its finned cooler, LPDDR4X beside
// it, the RP1 southbridge between them and the ports, gigabit Ethernet and
// the USB bank on the right edge, USB-C and the two micro-HDMI on the left,
// the 40-pin GPIO header along the front, camera, display, PCIe, RTC and
// fan headers along the back. Six subsystems light one at a time — power,
// SoC, memory, RP1, network, I/O — and the readout names the part with one
// true line. The board does not pretend to run; it is a portrait you
// inspect, station by station.
//
// Parts (≈60 solids): bench plate, 4 feet, groove, 4 corner screws, label
// plate + 3 rules + 2 dots, 4 standoffs + 4 board screws, PCB + outline +
// 4 mounting-hole rings + silkscreen rules, SoC + cooler (4 posts, shroud,
// 9 fins, fan ring, hub, 3 spokes), RAM + 8 pins, RP1 + 24-pin dots, GbE
// jack + 8 pins + PoE 4 dots, 2× USB 3 (case + tongue), 2× USB 2, 2×
// micro-HDMI (case + recess), USB-C (case + tongue), GPIO header + 40 pin
// dots, 2× CSI + DSI (case + recess), PCIe FFC + clip, RTC 3 dots, fan
// header 3 dots, power LED, activity LED.
//
// Truth. 85 × 56 mm board, drawn at 1.6 px/mm. BCM2712 (16 nm, 4×
// Cortex-A76), LPDDR4X 4/8 GB, RP1 southbridge, USB-C PD 5 V/5 A, 2× USB 3,
// 2× USB 2, 2× micro-HDMI, GbE + PoE header, 40-pin GPIO, 2× CSI, 1× DSI,
// PCIe 2.0 FFC, RTC + fan headers, 4 mounting holes.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../kit/iso-kit.mjs";
import { kitScript } from "../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const LIGHT = process.argv.includes("--light");
const theme = LIGHT ? "light" : "dark";

const WIDTH = 620, HEIGHT = 390;

const BENCH = { x: -120, y: -80, w: 240, d: 160, r: 8 };
const BENCH_H = 8, FOOT_H = 5;
const STAND_Z = 9;

const PCB = { x: -68, y: -45, w: 136, d: 90, r: 3, h: 1.6 };
const TOP = STAND_Z + PCB.h;

const P = k.fitProjection(
  [...k.boxCorners(BENCH, -BENCH_H - FOOT_H, 0),
   ...k.boxCorners(PCB, STAND_Z, TOP + 16),
   [-30, -14, TOP + 16], [62, 34, TOP + 12]],
  WIDTH, HEIGHT, { pad: 28, azimuth: 38 },
);

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);

// component item helper: draw sorted back-to-front by plan centre
const items = [];
const put = (station, at3, svg, bias = 0) => items.push({ key: k.depthOf(at3, P) + bias, station, svg });

// ————————————————————————————————— bench and standoffs
function bench() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BENCH, -BENCH_H - FOOT_H, BENCH_H, P)}"/>`];
  const bd = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of bd(k.corners(BENCH, 20))) {
    out.push(S(k.cylinder(x, y, 6, -BENCH_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 4.7, -BENCH_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BENCH, -BENCH_H, BENCH_H, P, 8, 1.4), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(BENCH, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(BENCH, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => k.iso([x, y, 0], P)), { size: 0.5 }));
  return out.join("");
}

function standoffs() {
  const out = [];
  for (const [x, y] of [[-62, -39], [62, -39], [-62, 39], [62, 39]]) {
    out.push(S(k.cylinder(x, y, 2.6, 0, STAND_Z, P, 20), { tone: "mid" }));
  }
  return out.join("");
}

function board() {
  const out = [];
  out.push(S(k.slabOf(PCB, STAND_Z, PCB.h, P, 6, 0.4), { tone: "hi", crease: "lo" }));
  for (const [x, y] of [[-62, -39], [62, -39], [-62, 39], [62, 39]]) {
    out.push(L(k.ring(x, y, 2.2, TOP, P, 20), { tone: "lo" }));
  }
  // silkscreen: two edge-to-edge rules and one printed-text row (free)
  out.push(L(k.lineOnTop([-68, -30], [68, -30], TOP, P), { tone: "faint" }));
  out.push(L(k.lineOnTop([-68, 36], [12, 36], TOP, P), { tone: "faint" }));
  out.push(L(k.lineOnTop([-64, 34], [-12, 34], TOP, P), { tone: "lo", free: true }));
  return out.join("");
}

// ————————————————————————————————— components
function socAndCooler() {
  const out = [];
  const soc = { x: -40, y: -22, w: 16, d: 16, r: 1 };
  out.push(S(k.slabOf(soc, TOP, 1.8, P, 4, 0.3), { tone: "mid" }));
  const shroud = { x: -46, y: -26, w: 30, d: 24, r: 2 };
  for (const [px, py] of [[-42, -22], [-22, -22], [-42, -6], [-22, -6]]) {
    out.push(S(k.cylinder(px, py, 1.6, TOP + 1.8, 1.6, P, 14), { tone: "mid" }));
  }
  out.push(S(k.slabOf(shroud, TOP + 3.4, 3, P, 4, 0.5), { tone: "mid" }));
  for (let i = 0; i <= 8; i++) {
    out.push(L(k.lineOnTop([-44 + i * 2.8, -26], [-44 + i * 2.8, -2], TOP + 6.4, P), { tone: "lo" }));
  }
  const fan = [-31, -14];
  out.push(S(k.cylinder(fan[0], fan[1], 8.4, TOP + 6.4, 1.8, P, 40), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(fan[0], fan[1], 6.6, TOP + 8.2, P, 40), { tone: "lo" }));
  out.push(S(k.cylinder(fan[0], fan[1], 2.2, TOP + 8.2, 1.4, P, 20), { tone: "mid" }));
  for (const a of [0.4, 2.4, 4.4]) {
    out.push(L(k.lineOnTop([fan[0] + Math.cos(a) * 2.2, fan[1] + Math.sin(a) * 2.2], [fan[0] + Math.cos(a) * 6.6, fan[1] + Math.sin(a) * 6.6], TOP + 8.2, P), { tone: "lo" }));
  }
  return out.join("");
}

function memory() {
  const out = [];
  const ram = { x: -42, y: 2, w: 20, d: 13, r: 1 };
  out.push(S(k.slabOf(ram, TOP, 1.4, P, 4, 0.3), { tone: "hi", crease: "lo" }));
  out.push(D(k.dotGrid(ram.x + 3, ram.y + 2.5, 7, 2, 2.4, TOP + 1.4, P), { size: 0.4, tone: "lo" }));
  return out.join("");
}

function rp1() {
  const out = [];
  const chip = { x: -12, y: -22, w: 17, d: 12, r: 1 };
  out.push(S(k.slabOf(chip, TOP, 1.6, P, 4, 0.3), { tone: "mid" }));
  out.push(D(k.dotGrid(chip.x + 2.5, chip.y + 2, 6, 4, 2.4, TOP + 1.6, P), { size: 0.38, tone: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(chip, 1.4), TOP + 1.6, P, 3), { tone: "faint" }));
  return out.join("");
}

function networkBlock() {
  const out = [];
  const eth = { x: 55, y: -38, w: 13, d: 16, r: 1 };
  out.push(S(k.slabOf(eth, TOP, 12, P, 4, 0.6), { tone: "mid" }));
  out.push(L(k.lineOnTop([eth.x + 2.5, eth.y], [eth.x + 2.5, eth.y + eth.d], TOP + 12, P), { tone: "lo" }));
  out.push(D(k.dotGrid(eth.x - 4.5, eth.y + 3, 1, 8, 1.4, TOP + 12, P), { size: 0.35, tone: "lo" }));
  out.push(L(k.planOutline({ x: 42, y: -42, w: 9, d: 5, r: 1 }, TOP, P, 3), { tone: "lo" }));
  out.push(D(k.dotGrid(43.5, -41, 4, 1, 2, TOP, P), { size: 0.4, tone: "lo" }));
  return out.join("");
}

function usbBank() {
  const out = [];
  const usb = (x, y, tall) => {
    const plan = { x, y, w: 13, d: 11, r: 1 };
    out.push(S(k.slabOf(plan, TOP, tall ? 6.6 : 6, P, 4, 0.5), { tone: tall ? "hi" : "mid", crease: "lo" }));
    out.push(L(k.lineOnTop([x + 0.5, y + 5.5], [x + 12.5, y + 5.5], TOP + (tall ? 6.6 : 6), P), { tone: "lo" }));
  };
  usb(55, -14, true); usb(55, 0, true);
  usb(55, 14, false); usb(55, 27, false);
  return out.join("");
}

function leftEdgePorts() {
  const out = [];
  for (const y of [-38, -20]) {
    const plan = { x: -68, y, w: 9, d: 12, r: 1 };
    out.push(S(k.slabOf(plan, TOP, 4, P, 4, 0.4), { tone: "hi", crease: "lo" }));
    out.push(L(k.lineOnTop([plan.x + 4.5, y], [plan.x + 4.5, y + 12], TOP + 4, P), { tone: "lo" }));
  }
  const c = { x: -68, y: 4, w: 10, d: 9, r: 1.6 };
  out.push(S(k.slabOf(c, TOP, 3.6, P, 4, 0.4), { tone: "mid" }));
  out.push(L(k.lineOnTop([c.x + 0.5, c.y + 4.5], [c.x + c.w - 0.5, c.y + 4.5], TOP + 3.6, P), { tone: "lo" }));
  return out.join("");
}

function gpioHeader() {
  const out = [];
  const plan = { x: -40, y: 36, w: 52, d: 6, r: 1 };
  out.push(S(k.slabOf(plan, TOP, 8, P, 4, 0.5), { tone: "hi", crease: "lo" }));
  out.push(D(k.dotGrid(plan.x + 2, plan.y + 1.5, 20, 2, 2.52, TOP + 8, P), { size: 0.42, tone: "lo" }));
  return out.join("");
}

function backHeaders() {
  const out = [];
  const conn = (x, label) => {
    const plan = { x, y: -45, w: 12, d: 6, r: 1 };
    out.push(S(k.slabOf(plan, TOP, 2.6, P, 4, 0.3), { tone: "mid" }));
    out.push(L(k.lineOnTop([x + 6, -45], [x + 6, -39], TOP + 2.6, P), { tone: "lo" }));
  };
  conn(-24); conn(-6); conn(12);
  out.push(L(k.planOutline({ x: 32, y: -45, w: 11, d: 7, r: 1 }, TOP, P, 3), { tone: "lo" }));
  out.push(L(k.lineOnTop([32, -41.5], [43, -41.5], TOP, P), { tone: "lo" }));
  out.push(D(k.dotGrid(50, -44, 3, 1, 2.2, TOP, P), { size: 0.4, tone: "lo" }));
  out.push(D(k.dotGrid(-52, -44, 3, 1, 2.2, TOP, P), { size: 0.4, tone: "lo" }));
  return out.join("");
}

function leds() {
  const out = [];
  out.push(`<circle class="pi-led" data-led="power" cx="0" cy="0" r="0"/>`);
  out.push(`<circle class="pi-led" data-led="activity" cx="0" cy="0" r="0"/>`);
  const p1 = k.iso([-60, 22, TOP + 0.1], P), p2 = k.iso([-60, 28, TOP + 0.1], P);
  out.push(D([[...p1, 0.9]], { size: 0.9, tone: "lo" }));
  out.push(D([[...p2, 0.9]], { size: 0.9, tone: "lo" }));
  return `<g data-part="leds" data-power="${p1.join(" ")}" data-activity="${p2.join(" ")}">${out.join("")}</g>`;
}

// ————————————————————————————————— assemble
const stations = {
  soc: { name: "SoC", note: "BCM2712 · 16 nm · 4× Cortex-A76 under the cooler" },
  memory: { name: "memory", note: "LPDDR4X · 4 or 8 GB beside the SoC" },
  rp1: { name: "RP1", note: "RP1 southbridge · the I/O chip" },
  power: { name: "power", note: "USB-C PD · 5 V / 5 A in" },
  network: { name: "network", note: "GbE + PoE header · real MAC" },
  io: { name: "I/O", note: "2× USB 3 · 2× USB 2 · 2× micro-HDMI · 40-pin GPIO" },
};

put("power", [-64, 8, TOP + 4], leftEdgePorts());
put("soc", [-31, -14, TOP + 8], socAndCooler());
put("memory", [-32, 8, TOP + 2], memory());
put("rp1", [-4, -16, TOP + 2], rp1());
put("network", [61, -30, TOP + 8], networkBlock());
put("io", [61, 20, TOP + 6], usbBank());
put("io", [-14, 39, TOP + 8], gpioHeader());
put("io", [-4, -43, TOP + 3], backHeaders());
items.sort((a, b) => a.key - b.key);

const startStation = "soc";
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A Raspberry Pi 5 single-board computer on standoffs, every part in its true place. One subsystem lights at a time: power, SoC, memory, RP1, network, then the ports.",
  body: [
    bench(),
    standoffs(),
    board(),
    ...items.map((item) => `<g class="it" data-station="${item.station}">${item.svg}</g>`),
    leds(),
  ],
});

// ————————————————————————————————— live
const live = `
const P = ${JSON.stringify(P)};
const STATIONS = ${JSON.stringify(stations)};
const ORDER = ["power", "soc", "memory", "rp1", "network", "io"];
const stage = document.querySelector(".iso-stage");
const svgEl = stage.querySelector("svg");
const groups = [...svgEl.querySelectorAll("[data-station]")];
const ledHost = svgEl.querySelector('[data-part="leds"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let station = "soc";
let frame = 0, last = 0, clock = 0, touring = !still.matches, visible = false, idleTimer = 0;
function select(name) {
  station = name;
  groups.forEach((g) => g.classList.toggle("data-on-proxy", false));
  groups.forEach((g) => (g.dataset.on = g.dataset.station === name ? "" : undefined));
  const spec = STATIONS[name];
  const msg = spec.name + " — " + spec.note;
  if (readout.textContent !== msg) readout.textContent = msg;
  stage.setAttribute("aria-valuenow", String(ORDER.indexOf(name)));
  stage.setAttribute("aria-valuetext", msg);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now; clock += dt;
  if (touring) { const i = Math.floor(clock / 2.3) % ORDER.length; if (ORDER[i] !== station) select(ORDER[i]); }
  else { frame = 0; return; }
  frame = visible && touring ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
const steer = (name) => {
  touring = false; if (frame) { cancelAnimationFrame(frame); frame = 0; }
  select(name);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 4200);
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
  .iso{--tdr-cobalt:#315bd6}
  .iso[data-theme=dark]{--tdr-cobalt:#8ba2f0}
  .iso .it[data-on] .iso-edge{stroke:var(--tdr-cobalt)}
  .iso .it[data-on] .iso-top{fill:var(--anatomy-lit-top)}
  .iso .it[data-on] .iso-shade{fill:var(--anatomy-lit-shade)}
  .iso .it[data-on] .iso-line{stroke:var(--tdr-cobalt)}
  .iso-stage:focus-visible{outline:1px solid var(--anatomy-mid);outline-offset:6px}
</style>`;

const body = k.plateHtml({
  fig: "Fig 2",
  title: "Raspberry Pi 5 · the board",
  hint: "Hover or arrow keys tour the subsystems",
  readout: `${stations[startStation].name} — ${stations[startStation].note}`,
  keys: [
    { mark: "lit", label: "The selected subsystem, in cobalt" },
    { mark: "raised", label: "The board on its standoffs — 85 × 56 mm" },
  ],
  caption: "The board the bench software runs on, drawn part for part: BCM2712 under its finned cooler, LPDDR4X beside it, the RP1 southbridge carrying the ports, USB-C power in, gigabit Ethernet out, and the 40-pin header along the front edge. Nothing on it pretends to run; it is the object, station by station.",
  body: EXTRA_CSS + `<div class="iso-stage" tabindex="0" role="group" aria-label="Raspberry Pi 5 board: arrow keys move between subsystems" aria-valuenow="1">${svg}</div>`,
});

writeFileSync(join(HERE, `rpi5${LIGHT ? "-light" : ""}.html`),
  k.pageHtml({ title: "Raspberry Pi 5 · the board", theme, body, script: kitScript() + live }));
console.log("wrote", `rpi5${LIGHT ? "-light" : ""}.html`);
