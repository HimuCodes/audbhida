// Figure 4 — Privacy Pi: the routing switchboard.
//
// Concept. A small desktop exchange, like an old telephone switchboard: a
// base plate carrying five relay stations — DNS filter, Unbound, WireGuard,
// Privoxy, Tor — in a row between a device jack (left) and the line out to
// the internet (right). A four-position mode lever on the front closes
// relays cumulatively: standard closes only the DNS filter, enhanced adds
// Unbound, maximum adds WireGuard and Privoxy, paranoid closes every relay
// including Tor. Closing a mode physically re-routes the patch cord: the
// cord runs from the device jack through each closed relay's jack and out;
// a cobalt packet travels the route on every change. The closed relays'
// flags stand up; the open ones lie flat.
//
// Parts (≈60 solids): base plate, 4 feet, groove, 4 corner screws, label
// plate + 3 rules + 2 dots, back rail + 8 rail screws, device jack post +
// socket ring + 2 dots, line-out post + socket ring + 2 dots, five relay
// stations (coil post, collar, armature lever, jack ring, flag, 2 dots),
// four-position mode lever (pivot post, detent plate with 4 detents +
// labels as ticks, lever arm, knob + knurl, pointer), patch cord (tube run
// with 2 ferrules), packet dot, 2 cord guides, ruler strip with ticks.
//
// Truth. The modules are the documented stack — Pi-hole, Unbound,
// WireGuard, Privoxy, Tor — and the modes are its documented privacy
// modes: standard, enhanced, maximum, paranoid. Each mode closes a
// cumulative set of relays; nothing else changes. The packet is a token,
// not traffic.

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

// ——— truth
const STATIONS = [
  { key: "dns", name: "DNS filter" },
  { key: "unbound", name: "Unbound" },
  { key: "wireguard", name: "WireGuard" },
  { key: "privoxy", name: "Privoxy" },
  { key: "tor", name: "Tor" },
];
const MODES = [
  { label: "standard", closes: ["dns"] },
  { label: "enhanced", closes: ["dns", "unbound"] },
  { label: "maximum", closes: ["dns", "unbound", "wireguard", "privoxy"] },
  { label: "paranoid", closes: ["dns", "unbound", "wireguard", "privoxy", "tor"] },
];
const REST_MODE = 3;

// ——— world
const BASE = { x: -178, y: -84, w: 356, d: 168, r: 9 };
const BASE_H = 10, FOOT_H = 5;
const LANE_Y = 6;                     // patch-cord lane
const IN_POST = [-152, LANE_Y];
const OUT_POST = [152, LANE_Y];
const STATION_X = [-104, -52, 0, 52, 104];
const POST_H = 22, COLLAR_H = 4;
const LEVER = [-178 + 34, BASE.y + BASE.d - 34];   // front-left corner
const RULER = { x: -66, w: 132, y: BASE.y + BASE.d - 13, d: 7, r: 1 };

const stationPos = (i) => [STATION_X[i], LANE_Y];

// the patch cord's route for a given closed set
function cordRoute(closed) {
  const pts = [[IN_POST[0] + 10, LANE_Y, 9]];
  for (let i = 0; i < STATIONS.length; i++) {
    if (closed.includes(STATIONS[i].key)) {
      const [sx] = stationPos(i);
      pts.push([sx, LANE_Y, 9]);
    }
  }
  pts.push([OUT_POST[0] - 10, LANE_Y, 9]);
  return pts;
}

const P = k.fitProjection(
  [...k.boxCorners(BASE, -BASE_H - FOOT_H, 0),
   [STATION_X[4], LANE_Y, POST_H + COLLAR_H + 10], [LEVER[0], LEVER[1], 30], [178, 0, 26]],
  WIDTH, HEIGHT, { pad: 26, azimuth: 40 },
);

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], a[1], 0], P));

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -BASE_H - FOOT_H, BASE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 24))) {
    out.push(S(k.cylinder(x, y, 6.4, -BASE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5, -BASE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BASE, -BASE_H, BASE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(BASE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.1, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => k.iso([x, y, 0], P)), { size: 0.5 }));
  out.push(S(k.slabOf(RULER, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(RULER.x + 4, RULER.x + RULER.w - 4, 5, 5, RULER.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  return out.join("");
}

function endPost(at, labelDot) {
  const out = [];
  out.push(S(k.cylinder(at[0], at[1], 4.2, 0, POST_H, P, 24), { tone: "mid" }));
  out.push(S(k.cylinder(at[0], at[1], 5.4, POST_H, COLLAR_H, P, 24, 0.6), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(at[0], at[1], 2.2, POST_H + COLLAR_H, P, 20), { tone: "lo" }));
  out.push(D([[at[0] - 6, at[1] - 7, 0], [at[0] + 6, at[1] - 7, 0]].map((p) => k.iso(p, P)), { size: 0.45 }));
  return out.join("");
}

function station(i, closed) {
  const [sx, sy] = stationPos(i);
  const isClosed = closed.includes(STATIONS[i].key);
  const out = [];
  out.push(S(k.cylinder(sx, sy, 2.8, 0, POST_H, P, 20), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(sx, sy, 4.6, POST_H, COLLAR_H, P, 20, 0.5), { tone: isClosed ? "hi" : "mid", crease: "lo" }));
  out.push(L(k.ring(sx, sy, 2, POST_H + COLLAR_H, P, 16), { tone: "lo" }));
  // armature lever: standing when closed, lying flat when open
  const lz = POST_H + COLLAR_H;
  if (isClosed) {
    out.push(S(k.slabOf({ x: sx - 1.6, y: sy - 9, w: 3.2, d: 9, r: 1 }, lz, 1.8, P, 2), { tone: "hi", crease: "lo" }));
    out.push(S(k.slabOf({ x: sx - 3.4, y: sy - 12.4, w: 6.8, d: 3.6, r: 1 }, lz + 1.8, 1.4, P, 2, 0.3), { tone: "hi", crease: "lo" }));
  } else {
    out.push(S(k.slabOf({ x: sx - 8, y: sy - 1.6, w: 8, d: 3.2, r: 1 }, lz, 1.8, P, 2), { tone: "mid" }));
    out.push(S(k.slabOf({ x: sx - 12.4, y: sy - 3.4, w: 3.6, d: 6.8, r: 1 }, lz + 1.8, 1.4, P, 2, 0.3), { tone: "mid" }));
  }
  out.push(D([[sx + 7, sy - 7, 0]].map((p) => k.iso(p, P)), { size: 0.45 }));
  return `<g class="it" data-station="${STATIONS[i].key}" ${isClosed ? 'data-on=""' : ""}>${out.join("")}</g>`;
}

function modeLever(mode) {
  const out = [];
  const [lx, ly] = LEVER;
  // detent plate: an inset outline with four ticks, edge to edge
  out.push(S(k.cylinder(lx, ly, 24, 0, 1, P, 40), { tone: "lo", crease: "none" }));
  out.push(L(k.ring(lx, ly, 20.5, 1, P, 40), { tone: "faint" }));
  out.push(L(k.ring(lx, ly, 16, 1, P, 40), { tone: "faint" }));
  const angles = [-60, -20, 20, 60].map((d) => (d * Math.PI) / 180);
  for (const a of angles) {
    out.push(L(k.lineOnTop([lx + Math.sin(a) * 16, ly - Math.cos(a) * 16], [lx + Math.sin(a) * 20.5, ly - Math.cos(a) * 20.5], 1, P), { tone: "lo" }));
  }
  // pivot post + arm + knob; the arm points at the chosen detent
  out.push(S(k.cylinder(lx, ly, 2.2, 1, 9, P, 18), { tone: "mid", crease: "none" }));
  const a = angles[mode];
  const armEnd = [lx + Math.sin(a) * 17, ly - Math.cos(a) * 17];
  out.push(`<path class="iso-line" data-tone="hi" style="stroke-width:1.4" data-part="lever-arm" d="${k.lineOnTop([lx, ly], armEnd, 10.4, P)}"/>`);
  out.push(`<g data-part="lever-knob">` + S(k.cylinder(armEnd[0], armEnd[1], 2.8, 8.4, 3.6, P, 20), { tone: "mid" })
    + L(k.knurl(armEnd[0], armEnd[1], 2.8, 8.4, 12, 14, P), { tone: "lo" }) + `</g>`);
  out.push(D([[lx, ly, 10.4]].map((p) => k.iso(p, P)), { size: 0.7, tone: "hi" }));
  return `<g data-part="lever">${out.join("")}</g>`;
}

// patch cord for a closed set; ferrules at the two end posts
function cord(closed) {
  const route = cordRoute(closed);
  const items = tubePieces(route, 1.5, P, { maxLength: 40 }).map((piece) => ({
    key: k.depthOf(piece.mid, P), svg: tubeSvg(piece, { tone: "hi" }),
  }));
  return items.sort((a, b) => a.key - b.key).map((i) => i.svg).join("");
}

const CORD_MARKUP = MODES.map((m) => cord(m.closes));
const restClosed = MODES[REST_MODE].closes;
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A privacy switchboard. A patch cord runs from the device jack through the closed relay stations — DNS filter, Unbound, WireGuard, Privoxy, Tor — to the line out. The four-position mode lever closes the relays cumulatively and the cord re-routes; a cobalt packet travels the active route.",
  body: [
    base(),
    endPost(IN_POST), endPost(OUT_POST),
    ...STATIONS.map((_, i) => station(i, restClosed)),
    modeLever(REST_MODE),
    `<g data-part="cord">${cord(restClosed)}</g>`,
    `<circle data-part="packet" class="pi-packet" r="2" cx="-9" cy="-9"/>`,
  ],
});

// ————————————————————————————————— live
const live = `
const P = ${JSON.stringify(P)};
const STATIONS = ${JSON.stringify(STATIONS)};
const MODES = ${JSON.stringify(MODES)};
const LANE_Y = ${LANE_Y}, IN_X = ${IN_POST[0] + 10}, OUT_X = ${OUT_POST[0] - 10}, CORD_Z = 10.6;
const STATION_X = ${JSON.stringify(STATION_X)};
const LEVER = ${JSON.stringify(LEVER)};
const ANGLES = [-60, -20, 20, 60].map((d) => (d * Math.PI) / 180);
const stage = document.querySelector(".iso-stage");
const svgEl = stage.querySelector("svg");
const cordEl = svgEl.querySelector('[data-part="cord"]');
const packetEl = svgEl.querySelector('[data-part="packet"]');
const stationEls = {};
STATIONS.forEach((s) => { stationEls[s.key] = svgEl.querySelectorAll('[data-station="' + s.key + '"]'); });
const leverArm = svgEl.querySelector('[data-part="lever-arm"]');
const leverKnob = svgEl.querySelector('[data-part="lever-knob"]');
const CORDS = ${JSON.stringify(CORD_MARKUP)};
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
let mode = ${REST_MODE}, arm = mode;      // arm: eased lever angle index
let travel = null;                        // packet journey { start, closed }
let frame = 0, last = 0, clock = 0, touring = !still.matches, visible = false, idleTimer = 0;
const routeOf = (closed) => {
  const xs = [IN_X];
  for (let i = 0; i < STATIONS.length; i++) if (closed.includes(STATIONS[i].key)) xs.push(STATION_X[i]);
  xs.push(OUT_X);
  return xs;
};
function sendPacket() { travel = { start: clock, closed: MODES[mode].closes.slice() }; }
function setMode(m, fire) {
  mode = clamp(m, 0, 3);
  const closed = MODES[mode].closes;
  STATIONS.forEach((s) => {
    stationEls[s.key].forEach((g) => {
      const on = closed.includes(s.key);
      if (on) g.setAttribute("data-on", ""); else g.removeAttribute("data-on");
    });
  });
  const stops = routeOf(closed);
  const msg = MODES[mode].label + " — " + closed.length + " of 5 relays closed · " + (stops.length - 2) + " stops";
  if (readout.textContent !== msg) readout.textContent = msg;
  stage.setAttribute("aria-valuenow", String(mode));
  stage.setAttribute("aria-valuetext", msg);
  cordEl.innerHTML = CORDS[mode];
  if (fire !== false) sendPacket();
}
const angOf = (v) => {
  const i = clamp(Math.floor(v), 0, 3), j = clamp(i + 1, 0, 3), f = v - i;
  return ANGLES[i] + (ANGLES[j] - ANGLES[i]) * f;
};
function leverDraw() {
  const a = angOf(arm);
  const sx = LEVER[0] + Math.sin(a) * 17, sy = LEVER[1] - Math.cos(a) * 17;
  leverArm.setAttribute("d", lineOnTop([LEVER[0], LEVER[1]], [sx, sy], 10.4, P));
  const r = ANGLES[${REST_MODE}];
  const bx = LEVER[0] + Math.sin(r) * 17, by = LEVER[1] - Math.cos(r) * 17;
  leverKnob.setAttribute("transform", translateAlong(P, [sx - bx, sy - by, 0]));
}
function packetDraw() {
  if (!travel) { packetEl.setAttribute("r", 0); return false; }
  const xs = routeOf(travel.closed);
  const total = xs[xs.length - 1] - xs[0];
  const dur = 1.15;
  const t = still.matches ? 1 : (clock - travel.start) / dur;
  if (t >= 1) { travel = null; packetEl.setAttribute("r", 0); return false; }
  const x = xs[0] + t * total;
  const p = iso([x, LANE_Y, CORD_Z], P);
  packetEl.setAttribute("cx", p[0]); packetEl.setAttribute("cy", p[1]); packetEl.setAttribute("r", 2);
  return true;
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now; clock += dt;
  if (touring) { const i = Math.floor(clock / 2.4) % 4; if (i !== mode) setMode(i); }
  if (arm !== mode) {
    arm = still.matches ? mode : arm + (mode - arm) * (1 - Math.exp(-dt / 0.18));
    if (Math.abs(mode - arm) < 0.004) arm = mode;
    leverDraw();
  }
  const busy = packetDraw() || touring || arm !== mode;
  frame = visible && busy ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
const steer = (m) => {
  touring = false; setMode(m);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 4200);
  run();
};
stage.addEventListener("pointermove", (event) => {
  const box = svgEl.getBoundingClientRect();
  const share = clamp(((event.clientX - box.left) / box.width - 0.18) / 0.64, 0, 1);
  steer(Math.round(share * 3));
});
stage.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === "ArrowUp") { event.preventDefault(); steer(mode + 1); }
  else if (event.key === "ArrowLeft" || event.key === "ArrowDown") { event.preventDefault(); steer(mode - 1); }
  else if (event.key === "Home") { event.preventDefault(); steer(0); }
  else if (event.key === "End") { event.preventDefault(); steer(3); }
  else if (event.key === " " || event.key === "Enter") { event.preventDefault(); steer(mode); }
});
setMode(mode, false); leverDraw();
`;

const EXTRA_CSS = `<style>
  .iso{--tdr-cobalt:#315bd6}
  .iso[data-theme=dark]{--tdr-cobalt:#8ba2f0}
  .iso .it[data-on] .iso-edge{stroke:var(--tdr-cobalt)}
  .iso .it[data-on] .iso-top{fill:var(--anatomy-lit-top)}
  .iso .pi-packet{fill:var(--tdr-cobalt);stroke:var(--anatomy-hi);stroke-width:.4}
  .iso-stage:focus-visible{outline:1px solid var(--anatomy-mid);outline-offset:6px}
</style>`;

const body = k.plateHtml({
  fig: "Fig 4",
  title: "Privacy Pi · the routing switchboard",
  hint: "Modes: ← → or hover · Space sends the packet",
  readout: `${MODES[REST_MODE].label} — ${MODES[REST_MODE].closes.length} of 5 relays closed · ${MODES[REST_MODE].closes.length} stops`,
  keys: [
    { mark: "lit", label: "The packet on the active route; closed relays in cobalt" },
    { mark: "raised", label: "Standing levers — closed relays of the current mode" },
  ],
  caption: "One small box changes the route your traffic takes. The relay stations are the documented stack — Pi-hole, Unbound, WireGuard, Privoxy, Tor — and the mode lever closes them cumulatively: standard filters DNS, enhanced resolves it locally, maximum tunnels and filters, paranoid adds Tor. The cord re-routes; the packet follows the closed path. No traffic is measured; the token only shows the shape of the route.",
  body: EXTRA_CSS + `<div class="iso-stage" tabindex="0" role="slider" aria-label="Privacy Pi switchboard: arrow keys change the privacy mode, Space sends a packet along the route" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${REST_MODE}">${svg}</div>`,
});

writeFileSync(join(HERE, `privacypi${LIGHT ? "-light" : ""}.html`),
  k.pageHtml({ title: "Privacy Pi · the routing switchboard", theme, body, script: kitScript() + live }));
console.log("wrote", `privacypi${LIGHT ? "-light" : ""}.html`);
