// Figure 3 — LoRaPwn: the radio that comes apart.
//
// Concept. A small LoRa radio unit on guide pillars: five layers stacked —
// application on top, then LoRaWAN MAC, cryptography, the custom HAL, and
// at the bottom the radio PHY with its antenna. Going deeper lifts the
// layers above out of the way; each layer's top face carries what it alone
// can see of the same packet — a packet at the application, header fields
// at the MAC, a sealed body at crypto, register ticks at the HAL, and the
// chirp itself at the PHY. The deeper you stand, the less the stack hides.
//
// Parts (≈58 solids): base plate, 4 feet, groove, 4 corner screws, label
// plate + 3 rules + 2 dots, 4 guide pillars + 4 top caps + 4 nuts, five
// layer trays (slab, seam, 4 screws, inset outline) with their engravings
// (packet body + dot, 3 header bars, sealed body + band, 4×3 register
// dots, chirp curve), antenna foot, two mast sections, tip ball, two
// bands, status LED, chirp tick row on the PHY.
//
// Truth. The layers are the real research stack: application/auditing over
// the vendor API, LoRaWAN MAC (join timing, duty cycle), ChaCha20-Poly1305
// on the constrained device, a custom HAL speaking registers over SPI, and
// the LoRa PHY where SF, BW and CR are set by hand. The radio is the same
// at every depth; what changes is how much of it you can touch.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../kit/iso-kit.mjs";
import { kitScript } from "../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const LIGHT = process.argv.includes("--light");
const theme = LIGHT ? "light" : "dark";

const WIDTH = 620, HEIGHT = 390;

const BASE = { x: -88, y: -64, w: 176, d: 128, r: 8 };
const BASE_H = 8, FOOT_H = 5, DECK = BASE_H;
const LAYER = { w: 92, d: 66, r: 4, h: 7 };
const LIFT = 26;                       // explode spacing per layer
const PILLARS = [[-40, -27], [40, -27], [-40, 27], [40, 27]];

const P = k.fitProjection(
  [...k.boxCorners(BASE, -BASE_H - FOOT_H, 0),
   [0, 0, DECK + 5 * LAYER.h + 4 * LIFT + 10], [PILLARS[1][0], PILLARS[1][1], DECK + 92]],
  WIDTH, HEIGHT, { pad: 26, azimuth: 40 },
);

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// layers counted from the bottom: 0 PHY … 4 application
const LAYERS = [
  { key: "phy", name: "LoRa PHY", note: "SF · BW · CR set by hand — the chirps themselves" },
  { key: "hal", name: "custom HAL", note: "bare-metal drivers — transceiver registers over SPI" },
  { key: "crypto", name: "cryptography", note: "ChaCha20-Poly1305 running on the device" },
  { key: "mac", name: "LoRaWAN MAC", note: "join timing and duty cycle above the radio" },
  { key: "app", name: "application", note: "auditing through the vendor API — the radio is a call" },
];
const layerZ = (b) => DECK + b * LAYER.h;   // assembled resting bottom face

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -BASE_H - FOOT_H, BASE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 20))) {
    out.push(S(k.cylinder(x, y, 6, -BASE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 4.7, -BASE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BASE, -BASE_H, BASE_H, P, 8, 1.4), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(BASE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => k.iso([x, y, 0], P)), { size: 0.5 }));
  return out.join("");
}

// guide pillars: the two behind the layers drawn first, the two in front last
function pillarsBack() {
  const out = [];
  for (const [x, y] of [PILLARS[0], PILLARS[1]]) {
    out.push(S(k.cylinder(x, y, 2.2, DECK, 86, P, 18), { tone: "mid", crease: "none" }));
    out.push(L(k.sideArc(x, y, 2.2, DECK + 30, P, 12), { tone: "faint" }));
    out.push(S(k.cylinder(x, y, 3.1, DECK + 86, 2.6, P, 18), { tone: "mid" }));
  }
  return out.join("");
}
function pillarsFront() {
  const out = [];
  for (const [x, y] of [PILLARS[2], PILLARS[3]]) {
    out.push(S(k.cylinder(x, y, 2.2, DECK, 86, P, 18), { tone: "mid", crease: "none" }));
    out.push(L(k.sideArc(x, y, 2.2, DECK + 30, P, 12), { tone: "faint" }));
    out.push(S(k.cylinder(x, y, 3.1, DECK + 86, 2.6, P, 18), { tone: "mid" }));
    out.push(D([[x, y, DECK + 88.6]].map((p) => k.iso(p, P)), { size: 0.5 }));
  }
  return out.join("");
}

// one layer tray, its engraving on the top face
function engraving(b) {
  const z = layerZ(b) + LAYER.h;
  const top = (pts) => k.onTop(pts, z, P, true);
  switch (b) {
    case 4: { // application: one packet body and a dot
      const plan = { x: -20, y: -12, w: 40, d: 24, r: 3 };
      return L(k.planOutline(plan, z, P, 4), { tone: "lo" }) + D([[30, 0, z]].map((p) => k.iso(p, P)), { size: 0.9, tone: "lo" });
    }
    case 3: // MAC: a field rule with three header bars ending on their own dots
      return L(k.lineOnTop([-34, -33], [-34, 33], z, P), { tone: "faint" })
        + L(k.lineOnTop([-34, -14], [10, -14], z, P), { tone: "lo" })
        + L(k.lineOnTop([-34, -4], [30, -4], z, P), { tone: "lo" })
        + L(k.lineOnTop([-34, 6], [-2, 6], z, P), { tone: "lo" })
        + D([[10, -14, z], [30, -4, z], [-2, 6, z]].map((p) => k.iso(p, P)), { size: 0.55, tone: "lo" });
    case 2: { // crypto: a sealed body with a band
      const plan = { x: -26, y: -13, w: 52, d: 26, r: 2 };
      return L(k.planOutline(plan, z, P, 4), { tone: "lo" })
        + L(k.lineOnTop([-8, -13], [-8, 13], z, P), { tone: "lo" })
        + D([[16, 0, z]].map((p) => k.iso(p, P)), { size: 0.8, tone: "lo" });
    }
    case 1: // HAL: a register grid
      return D(k.dotGrid(-30, -10, 6, 4, 8, z, P), { size: 0.5, tone: "lo" });
    case 0: { // PHY: the chirp, rising
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, x = -34 + t * 68;
        const y = -6 - Math.sin(t * Math.PI * 3.2) * (4 + t * 7) - t * 5;
        pts.push([x, y]);
      }
      return L(top(pts), { tone: "lo", className: "chirp" });
    }
  }
  return "";
}

function layerTray(b) {
  const plan = { x: -LAYER.w / 2, y: -LAYER.d / 2, w: LAYER.w, d: LAYER.d, r: LAYER.r };
  const z = layerZ(b);
  const out = [];
  out.push(S(k.slabOf(plan, z, LAYER.h, P, 6, 0.8),
    { tone: b === 0 ? "hi" : "mid", crease: "lo", inner: L(k.sideSeam(plan, z + LAYER.h * 0.6, P, 6), { tone: "faint" }) }));
  out.push(D([[-38, -29], [38, -29], [-38, 29], [38, 29]].map(([x, y]) => k.iso([x, y, z + LAYER.h], P)), { size: 0.42 }));
  out.push(engraving(b));
  if (b === 4) out.push(D([[36, -24, z + 1]].map((p) => k.iso(p, P)), { size: 0.9, tone: "lo" })); // status LED
  return out.join("");
}

// the antenna belongs to the PHY: foot, mast in two sections, bands, tip
function antenna() {
  const out = [];
  const [mx, my] = [-34, -25];
  out.push(S(k.cylinder(mx, my, 3.4, DECK + LAYER.h, 2.6, P, 20), { tone: "mid" }));
  out.push(S(k.cylinder(mx, my, 1.1, DECK + LAYER.h + 2.6, 44, P, 12), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(mx, my, 1.5, DECK + LAYER.h + 46.6, 12, P, 12), { tone: "mid", crease: "none" }));
  out.push(L(k.sideArc(mx, my, 1.5, DECK + LAYER.h + 52, P, 10), { tone: "lo" }));
  out.push(S(k.cylinder(mx, my, 2.1, DECK + LAYER.h + 58.6, 3.4, P, 14), { tone: "mid" }));
  return out.join("");
}

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A LoRa radio unit that comes apart on guide pillars. Going deeper lifts the abstraction layers out of the way — application, LoRaWAN MAC, cryptography, custom HAL — until only the radio PHY and its antenna remain.",
  body: [
    base(),
    pillarsBack(),
    ...[4, 3, 2, 1, 0].map((b) => `<g class="it" data-layer="${b}" data-part="layer-${b}">${b === 0 ? layerTray(b) + antenna() : layerTray(b)}</g>`),
    pillarsFront(),
  ],
});

// ————————————————————————————————— live
const live = `
const P = ${JSON.stringify(P)};
const LAYERS = ${JSON.stringify(LAYERS)};
const LIFT = ${LIFT};
const LAYER_H = ${LAYER.h};
const stage = document.querySelector(".iso-stage");
const svgEl = stage.querySelector("svg");
const groups = [4, 3, 2, 1, 0].map((b) => svgEl.querySelector('[data-part="layer-' + b + '"]'));
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let depth = 0, shown = 0;            // depth: 0 assembled … 4 at the PHY
let frame = 0, last = 0, clock = 0, touring = !still.matches, visible = false, idleTimer = 0;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function select(d) {
  depth = clamp(d, 0, 4);
  const b = 4 - Math.round(depth);
  groups.forEach((g) => (g.dataset.on = Number(g.dataset.layer) === b ? "" : undefined));
  const spec = LAYERS[b];
  const msg = spec.name + " — " + spec.note;
  if (readout.textContent !== msg) readout.textContent = msg;
  stage.setAttribute("aria-valuenow", String(b));
  stage.setAttribute("aria-valuetext", "depth " + b + " of 4: " + msg);
}
function draw() {
  groups.forEach((g) => {
    const b = Number(g.dataset.layer);
    const lift = Math.max(0, b - shown) * LIFT;
    g.setAttribute("transform", lift > 0.05 ? translateAlong(P, [0, 0, lift]) : "");
  });
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now; clock += dt;
  const calm = still.matches;
  if (touring) {
    const cycle = 16, t = clock % cycle;
    const path = t < 7 ? t / 7 : t < 8.6 ? 1 : t < 15.6 ? 1 - (t - 8.6) / 7 : 0;
    select(path * 4);
  }
  const target = depth;
  if (calm) shown = target;
  else shown += (target - shown) * (1 - Math.exp(-dt / 0.5));
  if (Math.abs(target - shown) < 0.002) shown = target;
  draw();
  const settled = shown === target && (!touring || false);
  frame = visible && !(settled && !touring) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
const steer = (d) => {
  touring = false; select(d);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 4200);
  run();
};
stage.addEventListener("pointermove", (event) => {
  const box = svgEl.getBoundingClientRect();
  const share = clamp(((event.clientY - box.top) / box.height - 0.12) / 0.76, 0, 1);
  steer((1 - share) * 4);
});
stage.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" || event.key === "ArrowRight") { event.preventDefault(); steer(depth + 1); }
  else if (event.key === "ArrowUp" || event.key === "ArrowLeft") { event.preventDefault(); steer(depth - 1); }
  else if (event.key === "Home") { event.preventDefault(); steer(0); }
  else if (event.key === "End") { event.preventDefault(); steer(4); }
});
select(0); draw();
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
  fig: "Fig 3",
  title: "LoRaPwn · the radio that comes apart",
  hint: "Go deeper: hover down or press ↓ · Home assembles",
  readout: `${LAYERS[0].name} — ${LAYERS[0].note}`,
  keys: [
    { mark: "lit", label: "The depth you are standing at" },
    { mark: "raised", label: "Layers above, lifted clear on their pillars" },
  ],
  caption: "The work became interesting where the vendor abstraction ended. Going deeper lifts the stack out of the way — application, LoRaWAN MAC, ChaCha20-Poly1305 on the device, the custom HAL — until what remains is the radio itself: one chirp, set by hand. The radio is the same at every depth; what changes is how much of it you can touch.",
  body: EXTRA_CSS + `<div class="iso-stage" tabindex="0" role="slider" aria-label="LoRaPwn radio stack: arrow down goes deeper through the layers, arrow up back up" aria-valuemin="0" aria-valuemax="4" aria-valuenow="0">${svg}</div>`,
});

writeFileSync(join(HERE, `lorapwn${LIGHT ? "-light" : ""}.html`),
  k.pageHtml({ title: "LoRaPwn · the radio that comes apart", theme, body, script: kitScript() + live }));
console.log("wrote", `lorapwn${LIGHT ? "-light" : ""}.html`);
