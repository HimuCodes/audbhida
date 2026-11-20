// Pi geometry reused from the existing local Raspberry Pi 5 Anatomy figure.
// Bare-board privacy-network story. MIT toolkit: refs/anatomy/LICENSE.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as A from "./kit/audit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));


// World units are millimetres: the board is its true 85.6 × 56.5 size.
const WIDTH = 960;
const HEIGHT = 660;

const BASE = { x: -76, y: -60, w: 152, d: 120, r: 9 };
const BOARD = { x: -42.8, y: -28.25, w: 85.6, d: 56.5, r: 3 };
const STAND_H = 8;
const PCB_Z = 8;          // board bottom
const PCB_T = 1.6;        // board thickness
const TOP = PCB_Z + PCB_T; // 9.6, everything on the board stands here

// Mounting holes / standoffs (true-ish Pi 5 positions)
const HOLES = [
  ["tl", -16.2, -24.5],
  ["tr", 39.2, -24.75],
  ["br", 39.8, 24.2],
  ["bl", -22.75, 24.75],
];

// Left edge (USB side), back → front
const USBC = { x: -46.0, y: -27.4, w: 7.4, d: 8.8, r: 1.2 };
const USB3 = { x: -45.5, y: -17.5, w: 15, d: 14.5, r: 1.5 };
const USB2 = { x: -45.5, y: -1.5, w: 15, d: 14.5, r: 1.5 };
const ETH = { x: -45.5, y: 14.4, w: 14.5, d: 13.5, r: 1.5 };
// Right edge (HDMI side)
const HDMI0 = { x: 37.0, y: -16.5, w: 8.8, d: 7.5, r: 1 };
const HDMI1 = { x: 37.0, y: -4.5, w: 8.8, d: 7.5, r: 1 };
// Back edge
const GPIO = { x: -13.8, y: -27.7, w: 50.8, d: 5, r: 0.8 };
// Front edge
const CSI = { x: -2, y: 24.3, w: 10, d: 3.4, r: 0.6 };
const DSI = { x: 14, y: 24.3, w: 10, d: 3.4, r: 0.6 };
const PCIE = { x: 27, y: 24.5, w: 10, d: 3, r: 0.6 };
const SDSLOT = { x: -19, y: 24.9, w: 13, d: 3.6, r: 0.8 };
// Headers
const FAN = { x: 35, y: 20, w: 6.5, d: 2.6, r: 0.5 };
const RTCHDR = { x: 34.5, y: 15, w: 5.1, d: 2.6, r: 0.5 };
const POE = { x: -30, y: 19.8, w: 4.6, d: 4.6, r: 0.8 };
const UART = { x: 26.5, y: -19, w: 7, d: 2.6, r: 0.5 };
// Chips
const SOC = { x: -17, y: -8, w: 15, d: 15, r: 0.8 };
const RP1 = { x: 12, y: -5.4, w: 14.8, d: 14.8, r: 0.8 };
const SHIELD = { x: -25, y: -26, w: 7.5, d: 8, r: 0.8 };
const EEPROM = { x: 34.5, y: -22, w: 6, d: 5, r: 0.5 };
const PMIC = { x: -28, y: -14, w: 5, d: 5, r: 0.5 };
const IND = [
  { x: -30, y: -3.5, w: 4, d: 4, r: 0.6 },
  { x: -24, y: -3.5, w: 4, d: 4, r: 0.6 },
];
const PHY = { x: -26, y: 10, w: 5, d: 5, r: 0.5 };
const RTCCHIP = { x: 27.5, y: 20, w: 4, d: 4, r: 0.5 };
// LEDs (true colours)
const PWR_AT = [-23.5, 22.5];
const ACT_AT = [-21.2, 22.5];

const P = {origin:[465,410],scale:3.8,azimuth:125,elevation:37};
export const MODEL = {board:0,cooler:16,scale:3.8,elevation:37};
const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const T = (p) => k.depthOf(p, P);
const cx = (plan) => plan.x + plan.w / 2;
const cy = (plan) => plan.y + plan.d / 2;
const part = (id, svg) => `<g class="pi-part" data-part="${id}">${svg}</g>`;
const faceX = (fx, y0, y1, z0, z1, r = 1, steps = 4) =>
  k.pathOf(k.roundedPlan({ x: y0, y: z0, w: y1 - y0, d: z1 - z0, r }, steps).map(([u, z]) => at([fx, u, z])), true);
const faceY = (fy, x0, x1, z0, z1, r = 1, steps = 4) =>
  k.pathOf(k.roundedPlan({ x: x0, y: z0, w: x1 - x0, d: z1 - z0, r }, steps).map(([u, z]) => at([u, fy, z])), true);
const recess = (d) => `<path class="pi-dark" d="${d}"/>${L(d, { tone: "lo" })}`;
const lip = (d) => `<path class="pi-lip" d="${d}"/>${L(d, { tone: "lo" })}`;
const dot = (p, size, cls) => `<circle class="${cls}" cx="${at(p)[0].toFixed(1)}" cy="${at(p)[1].toFixed(1)}" r="${size}"/>`;

const R = A.recorder(P,{order:['board','cooler']});
const put = (name, atPt, svg, shapes, extra = {}) => {
  const piece=extra.piece || 'board';
  return R.put({name,at:atPt,svg,shapes,piece,move:[0,0,MODEL[piece]],...extra});
};
const slabShape = (name, plan, z, h, steps = 8) => R.solid(A.slab(plan, z, h, { name }, steps));
const cylShape = (name, x, y, r, z, h) => R.solid(A.cylinder(x, y, r, z, h, { name }));

// ------------------------------------------------------------------ pcb
function pcb() {
  const silk = [];
  const grow = (plan, by) => L(k.planOutline(k.insetPlan(plan, -by), TOP, P, 4), { tone: "faint" });
  for (const plan of [GPIO, HDMI0, HDMI1, CSI, DSI, PCIE, SDSLOT, SHIELD, EEPROM])
    silk.push(grow(plan, 1));
  silk.push(grow(SOC, 1.5), grow(RP1, 1.2));
  silk.push(L(k.planOutline({ x: -30.6, y: -14.9, w: 11.2, d: 16.4, r: 1 }, TOP, P, 4), { tone: "faint" }));
  silk.push(L(k.planOutline({ x: -46.8, y: -27.9, w: 16.6, d: 55.6, r: 2 }, TOP, P, 5), { tone: "faint" }));
  // Antenna: nested etched triangles (part of the wireless module)
  const A0 = [-35.8, -27.2];
  const tri = (t) => {
    const p = (v) => [A0[0] + (v[0] - A0[0]) * t, A0[1] + (v[1] - A0[1]) * t];
    const pts = [p([-27.7, -27.2]), p([-35.8, -19.3]), A0];
    return k.pathOf(pts.map(([u, v]) => at([u, v, TOP + 0.01])), true);
  };
  const antenna = part("wifi", L(tri(1) + tri(0.62) + tri(0.3), { tone: "faint" }));
  // Test pads, fiducials, pin-1 marks
  const pads = Array.from({ length: 6 }, (_, i) => {
    const a = (15 + i * 30) * Math.PI / 180;
    return at([24.5 + Math.cos(a) * 4.2, 13.2 + Math.sin(a) * 3.2, TOP]);
  });
  const marks = D([
    at([-14.7, -25.2, TOP]), at([-33.5, 6.5, TOP]), at([28.5, -20.5, TOP]), at([9, 16.5, TOP]),
    ...pads,
  ], { size: 0.45, tone: "lo" });
  const text = k.faceTextSvg(k.topMatrix([2, 20.5], TOP, P, "x"), "Raspberry Pi 5", { size: 2.3, tone: "lo", anchor: "middle" });
  put("board.pcb", [0, 0, PCB_Z + PCB_T / 2],
    part("board",
      S(k.slabOf(BOARD, PCB_Z, PCB_T, P, 8, 0.8), { tone: "hi", crease: "lo" }) +
      silk.join("") + antenna + marks + text),
    [slabShape("board.pcb", BOARD, PCB_Z, PCB_T)]);
  return [R.items[R.items.length - 1].svg];
}

// ---------------------------------------------------------------- chips
function chips() {
  const out = [];
  put("board.soc", [cx(SOC), cy(SOC), TOP + 0.85],
    part("soc",
      S(k.slabOf(SOC, TOP, 1.7, P, 4, 0.4), { tone: "hi", crease: "lo" }) +
      L(k.planOutline(k.insetPlan(SOC, 1.8), TOP + 1.7, P, 3), { tone: "faint" }) +
      L(k.planOutline(k.insetPlan(SOC, 5.2), TOP + 1.7, P, 3), { tone: "faint" }) +
      D([at([SOC.x + 1.2, SOC.y + 1.2, TOP + 1.7])], { size: 0.4, tone: "lo" })),
    [slabShape("board.soc", SOC, TOP, 1.7, 4)]);
  out.push(R.items[R.items.length - 1].svg);
  put("board.rp1", [cx(RP1), cy(RP1), TOP + 0.8],
    part("rp1",
      S(k.slabOf(RP1, TOP, 1.6, P, 4, 0.4), { tone: "hi", crease: "lo" }) +
      L(k.planOutline(k.insetPlan(RP1, 1.6), TOP + 1.6, P, 3), { tone: "faint" })),
    [slabShape("board.rp1", RP1, TOP, 1.6, 4)]);
  out.push(R.items[R.items.length - 1].svg);
  put("board.shield", [cx(SHIELD), cy(SHIELD), TOP + 0.85],
    part("wifi",
      S(k.slabOf(SHIELD, TOP, 1.7, P, 3, 0.3), { tone: "mid", crease: "lo" }) +
      L(k.planOutline(k.insetPlan(SHIELD, 1.1), TOP + 1.7, P, 3), { tone: "faint" }) +
      D([at([cx(SHIELD) - 1.5, cy(SHIELD), TOP + 1.7]), at([cx(SHIELD) + 1.5, cy(SHIELD), TOP + 1.7])], { size: 0.4, tone: "lo" })),
    [slabShape("board.shield", SHIELD, TOP, 1.7, 3)]);
  out.push(R.items[R.items.length - 1].svg);
  const small = (name, id, plan, h, inset) => {
    put(name, [cx(plan), cy(plan), TOP + h / 2],
      part(id, S(k.slabOf(plan, TOP, h, P, 3, 0.3), { tone: "mid", crease: "lo" }) +
        (inset ? L(k.planOutline(k.insetPlan(plan, 0.8), TOP + h, P, 3), { tone: "faint" }) : "")),
      [slabShape(name, plan, TOP, h, 3)]);
    out.push(R.items[R.items.length - 1].svg);
  };
  small("board.eeprom", "eeprom", EEPROM, 1.4, true);
  small("board.pmic", "pmic", PMIC, 1.2, true);
  small("board.phy", "eth", PHY, 1.2, true);
  small("board.rtcchip", "rtc", RTCCHIP, 1.2, true);
  IND.forEach((plan, i) => small(`board.inductor-${i + 1}`, "pmic", plan, 3.4, true));
  return out;
}

// ----------------------------------------------------------- connectors
function usbStack(name, id, plan) {
  const cyv = cy(plan);
  const face = plan.x;
  const opening = (z0, z1) => faceX(face, cyv - 5.9, cyv + 5.9, z0, z1, 1.1, 5);
  const tongue = (z0) => lip(faceX(face, cyv - 4.6, cyv + 4.6, z0, z0 + 1.4, 0.7, 4));
  put(name, [cx(plan), cyv, TOP + 8.3],
    part(id,
      S(k.slabOf(plan, TOP, 16.6, P, 3, 0.6), { tone: "mid", crease: "lo" }) +
      recess(opening(TOP + 0.9, TOP + 6.5)) + tongue(TOP + 1.4) +
      recess(opening(TOP + 9.6, TOP + 15.2)) + tongue(TOP + 10.1) +
      L(k.sideSeam(plan, TOP + 8.3, P, 3), { tone: "lo" }) +
      L(k.planOutline(k.insetPlan(plan, 1.2), TOP + 16.6, P, 3), { tone: "faint" }),
      ), [slabShape(name, plan, TOP, 16.6, 3)]);
  return R.items[R.items.length - 1].svg;
}

function connectors() {
  const out = [];
  out.push(usbStack("board.usb3", "usb3", USB3));
  out.push(usbStack("board.usb2", "usb2", USB2));
  // Ethernet
  put("board.eth", [cx(ETH), cy(ETH), TOP + 6.75],
    part("eth",
      S(k.slabOf(ETH, TOP, 13.5, P, 3, 0.6), { tone: "mid", crease: "lo" }) +
      recess(faceX(ETH.x, cy(ETH) - 5.5, cy(ETH) + 5.5, TOP + 2.2, TOP + 11.2, 2.2, 6)) +
      lip(faceX(ETH.x, cy(ETH) - 4.6, cy(ETH) + 4.6, TOP + 2.8, TOP + 4.2, 0.7, 4)) +
      dot([ETH.x + 0.05, cy(ETH) + 5.75, TOP + 10.3], 0.45, "pi-dot-green") +
      dot([ETH.x + 0.05, cy(ETH) + 5.75, TOP + 8.8], 0.45, "pi-dot-dim") +
      L(k.sideSeam(ETH, TOP + 12.3, P, 3), { tone: "lo" }) +
      L(k.planOutline(k.insetPlan(ETH, 1.2), TOP + 13.5, P, 3), { tone: "faint" })),
    [slabShape("board.eth", ETH, TOP, 13.5, 3)]);
  out.push(R.items[R.items.length - 1].svg);
  // USB-C
  put("board.usbc", [cx(USBC), cy(USBC), TOP + 1.7],
    part("usbc",
      S(k.slabOf(USBC, TOP, 3.4, P, 3, 0.4), { tone: "mid", crease: "lo" }) +
      recess(faceX(USBC.x, cy(USBC) - 3.2, cy(USBC) + 3.2, TOP + 1, TOP + 2.6, 0.8, 5)) +
      lip(faceX(USBC.x, cy(USBC) - 1.5, cy(USBC) + 1.5, TOP + 1.5, TOP + 2.1, 0.3, 3))),
    [slabShape("board.usbc", USBC, TOP, 3.4, 3)]);
  out.push(R.items[R.items.length - 1].svg);
  // micro-HDMI ×2 (outward faces point away from the camera: tops carry the detail)
  for (const [name, plan] of [["board.hdmi0", HDMI0], ["board.hdmi1", HDMI1]]) {
    put(name, [cx(plan), cy(plan), TOP + 1.65],
      part("hdmi",
        S(k.slabOf(plan, TOP, 3.3, P, 3, 0.4), { tone: "mid", crease: "lo" }) +
        L(k.sideSeam(plan, TOP + 2.4, P, 3), { tone: "faint" }) +
        L(k.planOutline(k.insetPlan(plan, 1), TOP + 3.3, P, 3), { tone: "faint" })),
      [slabShape(name, plan, TOP, 3.3, 3)]);
    out.push(R.items[R.items.length - 1].svg);
  }
  // GPIO: shroud + 40 pins
  const pins = [];
  for (let i = 0; i < 20; i++) {
    for (const y of [-26.45, -23.95]) {
      const x = GPIO.x + 1.6 + i * 2.54;
      pins.push({ x, y, key: T([x, y, 14.9]) });
    }
  }
  pins.sort((a, b) => a.key - b.key);
  const pinSvg = pins.map((p) => S(k.cylinder(p.x, p.y, 0.66, TOP + 2.3, 6, P, 8), { tone: "hi", crease: "none" })).join("");
  const pinCaps = D(pins.map((p) => at([p.x, p.y, TOP + 8.3])), { size: 0.34, tone: "hi" });
  put("board.gpio", [cx(GPIO), cy(GPIO), TOP + 2],
    part("gpio",
      S(k.slabOf(GPIO, TOP, 2.3, P, 3, 0.4), { tone: "mid", crease: "lo" }) +
      recess(faceX(GPIO.x, GPIO.y + 0.9, GPIO.y + 4.1, TOP + 0.5, TOP + 1.8, 0.4, 3)) +
      pinSvg + pinCaps),
    [slabShape("board.gpio", GPIO, TOP, 2.3, 3),
      ...pins.map((p, i) => cylShape(`board.pin-${i + 1}`, p.x, p.y, 0.66, TOP + 2.3, 6))]);
  out.push(R.items[R.items.length - 1].svg);
  // FPC connectors: CSI, DSI, PCIe
  for (const [name, id, plan, h] of [["board.csi", "mipi", CSI, 2], ["board.dsi", "mipi", DSI, 2], ["board.pcie", "pcie", PCIE, 1.7]]) {
    put(name, [cx(plan), cy(plan), TOP + h / 2],
      part(id,
        S(k.slabOf(plan, TOP, h, P, 3, 0.3), { tone: "mid", crease: "lo" }) +
        L(k.lineOnTop([plan.x, plan.y + plan.d - 0.6], [plan.x + plan.w, plan.y + plan.d - 0.6], TOP + h, P), { tone: "lo" })),
      [slabShape(name, plan, TOP, h, 3)]);
    out.push(R.items[R.items.length - 1].svg);
  }
  // microSD slot
  put("board.sd", [cx(SDSLOT), cy(SDSLOT), TOP + 1.05],
    part("sd",
      S(k.slabOf(SDSLOT, TOP, 2.1, P, 3, 0.3), { tone: "mid", crease: "lo" }) +
      recess(faceY(SDSLOT.y + SDSLOT.d, SDSLOT.x + 1.5, SDSLOT.x + SDSLOT.w - 1.5, TOP + 0.8, TOP + 1.6, 0.4, 3)) +
      L(k.planOutline(k.insetPlan(SDSLOT, 0.7), TOP + 2.1, P, 3), { tone: "faint" })),
    [slabShape("board.sd", SDSLOT, TOP, 2.1, 3)]);
  out.push(R.items[R.items.length - 1].svg);
  // Headers: fan (3-pin), RTC (2-pin), PoE (2×2), UART (3-pin)
  const header = (name, id, plan, pinsAt, pinH) => {
    const pinList = pinsAt.map(([px, py]) => ({ px, py, key: T([px, py, TOP + 2 + pinH / 2]) })).sort((a, b) => a.key - b.key);
    put(name, [cx(plan), cy(plan), TOP + 2],
      part(id,
        S(k.slabOf(plan, TOP, 2, P, 2, 0.2), { tone: "mid", crease: "lo" }) +
        pinList.map((p) => S(k.cylinder(p.px, p.py, 0.5, TOP + 2, pinH, P, 8), { tone: "hi", crease: "none" })).join("")),
      [slabShape(name, plan, TOP, 2, 2),
        ...pinList.map((p, i) => cylShape(`${name}-pin-${i + 1}`, p.px, p.py, 0.5, TOP + 2, pinH))]);
    out.push(R.items[R.items.length - 1].svg);
  };
  header("board.fan", "fan", FAN, [[36.3, 21.3], [38.8, 21.3], [41.3, 21.3]], 5);
  header("board.rtchdr", "rtc", RTCHDR, [[35.8, 16.3], [38.3, 16.3]], 6);
  header("board.poe", "poe", POE, [[-28.8, 21], [-26.7, 21], [-28.8, 23.2], [-26.7, 23.2]], 3.8);
  header("board.uart", "board", UART, [[28.2, -17.7], [30.7, -17.7], [33.2, -17.7]], 5);
  return out;
}

// ----------------------------------------------------------------- leds + screws
function finish() {
  const out = [];
  for (const [name, id, p, cls] of [
    ["board.led-pwr", "leds", PWR_AT, "pi-led-pwr"],
    ["board.led-act", "leds", ACT_AT, "pi-led-act"],
  ]) {
    put(name, [p[0], p[1], TOP + 0.35],
      part("leds", S(k.slabOf({ x: p[0] - 0.85, y: p[1] - 0.5, w: 1.7, d: 1, r: 0.4 }, TOP, 0.7, P, 2), { tone: "mid", crease: "none", className: cls })),
      [slabShape(name, { x: p[0] - 0.85, y: p[1] - 0.5, w: 1.7, d: 1, r: 0.4 }, TOP, 0.7, 2)]);
    out.push(R.items[R.items.length - 1].svg);
  }
  return out;
}

// Bare Raspberry Pi: no enclosure, bench or external mounting frame.
function shellBox(name,plan,z,h,piece='board',inner='',tone='mid') {
  const shape=slabShape(name,plan,z,h,6);
  put(name,[cx(plan),cy(plan),z+h/2],S(k.slabOf(plan,z,h,P,6,Math.min(.4,h/3)),{tone,crease:'faint',inner}),[shape],{piece});
  return R.items.at(-1);
}
pcb();chips();connectors();finish();
R.solids.find(s=>s.name==='board.pcb').ground=true;
// Aluminium cooling fins contact the processor package, all riding the PCB.
const sink={x:-17,y:-8,w:15,d:15,r:.4};
shellBox('board.sink.base',sink,TOP+1.7,1.2,'cooler','', 'hi');
for(let i=0;i<8;i++) shellBox('board.sink.fin.'+i,{x:-16.5+i*1.8,y:-7.5,w:.65,d:14,r:.1},TOP+2.9,4.2,'cooler','', 'mid');
// Rooted PCB routes and vias enrich the board without changing the reference's chip placement.
const boardItem=R.items.find(i=>i.name==='board.pcb');
for(const [,x,y] of HOLES) boardItem.svg+=L(k.ring(x,y,1.55,TOP,P,16),{tone:'lo'});
for(let i=0;i<7;i++) {
  const points=[[i*2-8,10],[i*2-8,15],[i*2-3,20]];
  boardItem.svg+=L(k.onTop(points,TOP+.01,P),{tone:'faint'})+D([at([...points[0],TOP]),at([...points.at(-1),TOP])],{size:1,tone:'lo'});
}
for(const x of [-15,-9,-3,3,9,15,21,27,33]) for(const y of [-18,18]) boardItem.svg+=L(k.ring(x,y,.3,TOP+.01,P,12),{tone:'lo'});
// A few decoupling capacitors occupy real clear areas around the compute core.
for(const [i,x,y] of [[0,-10,10],[1,-4,10],[2,2,10],[3,8,12],[4,26,14],[5,27,-16],[6,20,-17],[7,-18,-16],[8,-12,-20],[9,1,-18]]) {
  shellBox('board.passive.'+i,{x,y,w:2,d:1.1,r:.15},TOP,.7,'board','', 'mid');
}
// Audit-driven painter order; consecutive runs retain only three logical assemblies.
const POSES=Array.from({length:9},(_,i)=>i/8);
A.settle(R,P,{states:POSES});
const items=R.items.slice().sort((a,b)=>a.key-b.key);
let body='',piece=null;
for(const item of items) {
  if(item.piece!==piece){if(piece!==null)body+='</g>';piece=item.piece;body+=`<g data-assembly="${piece}">`;}
  body+=item.svg;
}
body+='</g>';
const port=at([-46,21,TOP+6]);
const flowIn=`M55 490 C130 490 165 435 ${port[0]} ${port[1]}`;
const flowOut=`M${port[0]} ${port[1]+8} C185 465 130 540 55 540`;
export const materialCss=`
.cs-svg{overflow:visible;--anatomy-paper:#fbfbfa;--anatomy-face:#fff;--anatomy-top:#fff;--anatomy-shade-0:#dcdcd9;--anatomy-shade-1:#e5e5e2;--anatomy-shade-2:#ededea;--anatomy-shade-3:#f4f4f1;--anatomy-hi:#26262a;--anatomy-mid:#8a8a8f;--anatomy-lo:#b4b4b8;--anatomy-faint:#d4d4d6;--anatomy-dot:#3a3a3e;--anatomy-blue:#0071e3;--anatomy-weight:.6px;--anatomy-green:#6b9eab;--anatomy-red:#8c959e}
.cs-svg .iso-line{stroke-width:.6;vector-effect:non-scaling-stroke}.cs-svg .iso-face-text{font-family:ui-monospace,'Courier New',monospace;font-weight:400;letter-spacing:.04em}.pi-dark{fill:#dcdcd9;stroke:none}.pi-lip{fill:#fff;stroke:none}.pi-part[data-part="usb3"] .pi-lip{fill:#78a9cf}.pi-dot-green{fill:#0071e3}.pi-dot-dim{fill:#b4b4b8}.pi-vent{fill:#e5e5e2;stroke:#b4b4b8;stroke-width:.5}.pi-side-vent{fill:#e5e5e2;stroke:#b4b4b8;stroke-width:.5}.status-window,.case-status{fill:#0071e3;stroke:#4c88ba;stroke-width:.5}.cs-svg .signal-path{fill:none;stroke:#a5adb6;stroke-width:1.7}.cs-svg .signal-out{stroke:#0071e3}.pulse,.echo{fill:#0071e3}.pulse-halo{fill:#0071e3}
`;
export function buildFigure(){return {width:960,height:660,svg:`<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg cs-svg" viewBox="0 0 960 660" role="img" aria-label="Privacy Pi: a detailed, exposed Raspberry Pi 5 with forty GPIO pins, stacked USB ports, Ethernet, processor, cooling fins and small board components. Only the cooling assembly lifts off on scroll."><defs><filter id="pi-shadow" x="-100%" y="-200%" width="300%" height="500%"><feGaussianBlur stdDeviation="16"/></filter></defs><ellipse class="floor-shadow" cx="460" cy="570" rx="185" ry="19" fill="#77777c" opacity=".1" filter="url(#pi-shadow)"/><g class="cs-drift">${body}<g class="cable-fx" opacity="0"><path class="signal-path" d="${flowIn}"/><path class="signal-out" d="${flowOut}" fill="none" stroke-width="1.7"/><circle class="pulse" r="4"/><circle class="echo" r="3.5"/><circle class="pulse-halo" r="10" opacity=".1"/></g></g></svg>`};}
export function auditFigure(){return A.auditOrExit(R,P,{frames:POSES});}
