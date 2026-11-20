// Original Slipper Zero ESP32-C6 geometry built with Ryan's MIT-licensed Anatomy toolkit.
// See THIRD_PARTY_NOTICES.md. Two rigid assemblies; no component-level explosion.
import * as k from './kit/iso-kit.mjs';
import * as G from './kit/lathe.mjs';
import * as A from './kit/audit.mjs';

export const MODEL = Object.freeze({board:0,module:18,scale:7.3,elevation:37});
const P = { origin: [470, 350], scale: 7.3, azimuth: 235, elevation: 37 };
const project = p => k.iso(p, P);
const R = A.recorder(P, { order: ['board', 'module'] });
let serial = 0;
const hosts = [];
// Match the pre-existing raspberry-pi-5-light figure: paper solids, fine grey
// construction lines, four neutral side tones. Material classes retain semantics.
export const materialCss = `
.cs-svg{overflow:visible;--anatomy-paper:#fbfbfa;--anatomy-face:#fff;--anatomy-top:#fff;
--anatomy-shade-0:#dcdcd9;--anatomy-shade-1:#e5e5e2;--anatomy-shade-2:#ededea;--anatomy-shade-3:#f4f4f1;
--anatomy-hi:#26262a;--anatomy-mid:#8a8a8f;--anatomy-lo:#b4b4b8;--anatomy-faint:#d4d4d6;
--anatomy-dot:#3a3a3e;--anatomy-blue:#0071e3;--anatomy-weight:.6px}
.cs-svg .iso-line{stroke-width:.6;vector-effect:non-scaling-stroke}
.cs-svg .iso-edge{stroke-width:.6}
.cs-svg .iso-bevel{stroke-width:.45}
.cs-svg .iso-crease{stroke-width:.45}
.cs-svg .iso-face-text{font-family:ui-monospace,'Courier New',monospace;font-weight:400;letter-spacing:.04em;fill:#8a8a8f}
.cs-svg .board-print{fill:#8a8a8f}
.cs-svg .pin-hole{fill:#ededea;stroke:#8a8a8f;stroke-width:.55}
.cs-svg .signal-path{fill:none;stroke:#b4b4b8;stroke-width:5;stroke-linecap:round}
.cs-svg .signal-light{fill:#0071e3}
.cs-svg .mat-blue{--anatomy-paper:#bdd9f0;--anatomy-top:#4792cc;--anatomy-shade-0:#246493;--anatomy-shade-1:#337cad;--anatomy-shade-2:#60a1cf;--anatomy-shade-3:#93bfdc;--anatomy-hi:#2f6488;--anatomy-faint:#b2d2e8}
.cs-svg .mat-metal{--anatomy-top:#f4f5f5;--anatomy-shade-0:#ccd0d1;--anatomy-shade-1:#dadee0;--anatomy-shade-2:#e5e8e9;--anatomy-shade-3:#eff1f2}
.cs-svg .surface-recess{fill:#e0e2e2;stroke:#8a8a8f;stroke-width:.5}
.cs-svg .solder-land{fill:#e5e5e2;stroke:#b4b4b8;stroke-width:.35}
.cs-svg .copper-via{fill:#fbfbfa;stroke:#b4b4b8;stroke-width:.45}
`;

function put(name, piece, at, svg, shape) {
  const move = [0, 0, MODEL[piece]];
  R.put({name: `${piece}.${name}.${serial++}`, piece, at, move, svg, shapes: shape ? [R.solid(shape)] : []});
}
function box(name,piece,x,y,w,d,z,h,mat='black',r=.6,inner='') {
  const plan={x,y,w,d,r};
  const svg=k.solidSvg(k.slabOf(plan,z,h,P,6,Math.min(.35,h/3)),{className:`mat-${mat}`,tone:name==='pcb'?'mid':'hi',crease:'faint',inner:inner + (w>3 && d>3 ? k.lineSvg(k.planOutline(k.insetPlan(plan,.65),z+h,P,6),{tone:'faint'}) : '')});
  put(name,piece,[x+w/2,y+d/2,z+h/2],svg,A.slab(plan,z,h,{name:`${piece}.${name}.${serial}`,ground:name==='pcb'} ,6));
  hosts.push({item:R.items.at(-1),piece,x,y,w,d,z:z+h});
}
function cylinder(name,piece,x,y,r,z,h,mat='metal',inner='') {
  put(name,piece,[x,y,z+h/2],k.solidSvg(k.cylinder(x,y,r,z,h,P,32),{className:`mat-${mat}`,crease:'none',inner}), A.cylinder(x,y,r,z,h,{name:`${piece}.${name}.${serial}`}));
  hosts.push({item:R.items.at(-1),piece,x:x-r,y:y-r,w:r*2,d:r*2,z:z+h});
}
function decal(name,piece,at,svg) {
  // Surface marks belong to their true host, so the host's solved depth order
  // also occludes the ink. They are not free-standing phantom solids.
  const host = hosts.findLast(h => h.piece===piece && Math.abs(h.z-at[2])<.08 && at[0]>=h.x-.1 && at[0]<=h.x+h.w+.1 && at[1]>=h.y-.1 && at[1]<=h.y+h.d+.1);
  const item = name==='bnc-recess' ? R.items.find(i=>i.name.startsWith('tdr.bnc.')) : host?.item;
  if(!item) throw Error('No physical surface for '+piece+'.'+name+' at '+at);
  item.svg += svg;
}
function topText(name,piece,x,y,z,text,size=2.2,color) {
  const reverse=piece==='module' && ['maker','module-name','band'].includes(name);
  if(reverse){x=18;y=name==='maker'?5:name==='module-name'?1.8:-4;}
  const o=project([x,y,z]), ax=project([x+(reverse?-1:1),y,z]), ay=project([x,y+(reverse?-1:1),z]);
  const t=`matrix(${ax[0]-o[0]} ${ax[1]-o[1]} ${ay[0]-o[0]} ${ay[1]-o[1]} ${o[0]} ${o[1]})`;
  decal(name,piece,[x,y,z],`<text transform="${t}" font-size="${size}" class="iso-face-text ${color?'board-print':''}">${text}</text>`);
}
function pad(piece,x,y,z,r=.65) {
  const svg=`<path d="${k.ring(x,y,r,z,P,20)}" fill="#dcdcd9" stroke="#b4b4b8" stroke-width=".5"/><path d="${k.ring(x,y,r*.45,z,P,16)}" fill="#fbfbfa" stroke="#8a8a8f" stroke-width=".45"/>`;
  decal('pad',piece,[x,y,z],svg);
}
function trace(piece,points,z) {
  // Every copper run terminates on its round solder pad.
  const svg=k.lineSvg(k.onTop(points,z,P),{tone:'faint'}) + k.dotsSvg([project([...points[0],z]),project([...points.at(-1),z])],{size:1.1,tone:'lo'});
  decal('copper',piece,[points[0][0],points[0][1],z],svg);
}
function chip(name,piece,x,y,w,d,z,pins=7) {
  for(let i=0;i<pins;i++) {
    const px=x+.7+i*(w-1.4)/(pins-1);
    box(`${name}-lead`,piece,px,y-1.2,.55,1.2,z,.35,'metal',.1);
    box(`${name}-lead`,piece,px,y+d,.55,1.2,z,.35,'metal',.1);
  }
  if(d>=w*.8) for(let i=0;i<pins;i++) {
    const py=y+.9+i*(d-1.8)/(pins-1);
    box(`${name}-side-lead`,piece,x-1.2,py,1.2,.45,z,.35,'metal',.08);
    box(`${name}-side-lead`,piece,x+w,py,1.2,.45,z,.35,'metal',.08);
  }
  box(name,piece,x,y,w,d,z,1.8,'black',.6);
  const p=project([x+1,y+1,z+1.81]);
  decal('pin-one',piece,[x+1,y+1,z+1.81],`<circle cx="${p[0]}" cy="${p[1]}" r="1.6" fill="#b4b4b8"/>`);
}
function header(piece,x,y,length,z,h,count) {
  box('header',piece,x,y,length,2.9,z,h,'black',.35);
  for(let i=0;i<count;i++) {
    const px=x+1.3+i*(length-2.6)/(count-1), py=y+1.45;
    decal('socket',piece,[px,py,z+h+.01],`<path class="pin-hole" d="${k.planOutline({x:px-.6,y:py-.6,w:1.2,d:1.2,r:.12},z+h+.01,P,3)}"/>`);
  }
}
function via(piece,x,y,z,r=.36) {
  decal('via',piece,[x,y,z],`<path class="copper-via" d="${k.ring(x,y,r,z,P,16)}"/>`);
}
function passive(piece,x,y,z,w=2.3,d=1.15) {
  box('passive-end',piece,x,y,.45,d,z,.45,'metal',.08);
  box('passive-body',piece,x+.45,y,w-.9,d,z,.65,'cream',.15);
  box('passive-end',piece,x+w-.45,y,.45,d,z,.45,'metal',.08);
  for(const dx of [.2,w-.2]) pad(piece,x+dx,y+d/2,z+.01,.5);
}
function wallX(item,x,y,z,w,h,fill='#e0e2e2') {
  const plan=k.roundedPlan({x:y,y:z,w,d:h,r:.35},5);
  const d=k.pathOf(plan.map(([py,pz])=>project([x,py,pz])),true);
  item.svg+=`<path d="${d}" fill="${fill}" stroke="#8a8a8f" stroke-width=".55"/>`;
}
// ESP32-C6-DevKitC-1 outline: 51.8 x 25.4 mm; two 16-pin rows at 2.54 mm.
// Shape/layout based on the supplied photo and Espressif's public board drawing.
box('pcb','board',-25.9,-12.7,51.8,25.4,0,1.6,'white',.6);
const near=['3V3','RST','4','5','6','7','0','1','8','10','11','2','3','5V','G','NC'];
const far=['G','TX','RX','15','23','22','21','20','19','18','9','G','13','12','G','NC'];
for(const [y,names] of [[-11.43,near],[11.43,far]]) {
  box('header-body','board',-23.12,y-1.2,40.64,2.4,-2.5,2.5,'black',.15);
  for(let i=0;i<16;i++) {
    const x=15.0-i*2.54;
    box('header-pin','board',x-.28,y-.28,.56,.56,-6,3.5,'metal',.04);
    pad('board',x,y,1.61,.66);
    cylinder('pin-tip','board',x,y,.28,1.6,.45,'metal');
    topText('pin-label','board',x-.4,y<0?y+2.6:y-1.9,1.62,names[i],.64,true);
  }
}
// Dual USB-C ports overhang the connector end and retain distinct native/UART identities.
for(const y of [-9.85,1.45]) {
  box('usb-c-shell','board',-28,y,8.3,8.4,1.6,3.2,'metal',.7);
  const shell=R.items.at(-1);
  wallX(shell,-28.01,y+.75,2.05,6.9,2.1,'#dcdcd9');
  wallX(shell,-28.02,y+1.55,2.65,5.3,.55,'#f7f7f5');
  for(const dx of [-26.5,-21.2]) {
    decal('usb-tab','board',[dx,y+4.2,4.82],k.lineSvg(k.planOutline({x:dx,y:y+1.6,w:.55,d:5.1,r:.18},4.82,P,3),{tone:'lo'}));
  }
}
topText('usb-label','board',-24,-.4,1.62,'USB / UART',.8,true);
// Tactile BOOT / RESET switches with metal feet and recessed driver faces.
for(const [y,label] of [[-6.8,'BOOT'],[6.8,'RST']]) {
  box('switch-seat','board',-18.3,y-2.1,4.2,4.2,1.6,.6,'metal',.35);
  for(const dx of [-18.6,-14.2]) for(const dy of [-1.3,.8])box('switch-tab','board',dx,y+dy,.3,.5,1.6,.45,'metal',.04);
  cylinder('switch-plunger','board',-16.2,y,1.15,2.2,1.05,label==='BOOT'?'blue':'black');
  topText('switch-name','board',-18.1,y+3.4,1.62,label,.8,true);
}
chip('uart-bridge','board',-12,-.3,4.8,4.8,1.6,5);
box('ldo','board',-5.6,-6.6,4.3,3.5,1.6,1.2,'black',.25);
for(let i=0;i<3;i++)box('ldo-lead','board',-5.2+i*1.2,-7.7,.5,1.1,1.6,.3,'metal',.06);
box('rgb-led','board',-11,-7.7,3.2,3.2,1.6,.8,'white',.35);
decal('led-lens','board',[-9.4,-6.1,2.42],`<path d="${k.ring(-9.4,-6.1,.8,2.42,P,24)}" fill="#7caed4" stroke="#4a84b0" stroke-width=".45"/>`);
// Current measurement jumper and shorting bridge.
box('j5-seat','board',-.7,6.7,2.7,2.5,1.6,1.8,'black',.15);
for(const x of [-.15,1.4])cylinder('j5-pin','board',x,7.95,.25,3.4,1.5,'metal');
box('j5-bridge','board',-.4,7.7,2.05,.5,4.9,.35,'metal',.1);
// Purposeful support passives fill the regulator, USB and UART regions.
for(const [x,y] of [[-18,-1.9],[-15,-1.6],[-13,-7.8],[-6.5,-8.8],[-4,-8.8],[-1.5,-8.8],[-6,3.7],[-6,6],[-4,6],[-13,5.5],[-11,6.8],[-7,8],[.3,-4],[.3,-1.5],[.3,1],[.3,3.5],[-21,-.4],[-23,.2]])passive('board',x,y,1.6,1.4,.7);
for(let i=0;i<6;i++)trace('board',[[-18+i*1.3,-3],[-18+i*1.3,-4],[-14+i*1.3,-4]],1.62);
for(let i=0;i<5;i++)trace('board',[[-6+i*1.2,0],[-3+i*1.2,3],[2+i*1.2,3]],1.62);
for(const x of [-22,-18,-14,-10,-6,-2,2])for(const y of [-9.1,9.1])via('board',x,y,1.62,.22);
// The complete processor module floats: RF shield, module PCB and antenna stay together.
box('module-pcb','module',3,-9,22.9,18,1.6,.8,'white',.3);
for(let i=0;i<11;i++) for(const y of [-9.3,9])box('castellated-pad','module',4+i*1.27,y,.65,.3,1.6,.8,'metal',.08);
// Under-module landing pattern remains visible on the main board when lifted.
for(let i=0;i<11;i++)for(const y of [-8.7,8.1])pad('board',4.3+i*1.27,y,1.61,.32);
box('rf-shield','module',3.6,-8.5,15.7,17,2.4,2.8,'metal',.35);
const rf=R.items.at(-1);
rf.svg+=k.lineSvg(k.sideSeam({x:3.6,y:-8.5,w:15.7,d:17,r:.35},4.8,P,6),{tone:'faint'});
topText('maker','module',5,-4.8,5.22,'ESPRESSIF',1.45);
topText('module-name','module',5,-1.5,5.22,'ESP32-C6-WROOM-1',.9);
topText('band','module',5,4.6,5.22,'RF / 2.4 GHz',.8);
// Etched PCB antenna, rooted at terminals on its own module plane.
const ant=[[20,-7.5],[24.8,-7.5],[24.8,-4.5],[21,-4.5],[21,-1.5],[24.8,-1.5],[24.8,1.5],[21,1.5],[21,4.5],[24.8,4.5],[24.8,7.4],[20,7.4]];
decal('antenna','module',[20,-7.5,2.42],k.lineSvg(k.onTop(ant,2.42,P),{tone:'mid'})+k.dotsSvg([project([20,-7.5,2.42]),project([20,7.4,2.42])],{size:1.2,tone:'mid'}));
for(const x of [4.5,7.5,10.5,13.5,16.5,19.5])for(const y of [-7.7,7.7])via('module',x,y,2.42,.22);
// Module footprint: closed silk border and a few solder test lands, not a fake die.
decal('module-footprint','board',[3,-9,1.63],k.lineSvg(k.planOutline({x:2.5,y:-9.5,w:23.2,d:19,r:.35},1.63,P,4),{tone:'faint'}));
topText('board-id','board',-1,-.5,1.62,'C6',1.2,true);
const POSES=Array.from({length:9},(_,i)=>i/8);
A.settle(R,P,{states:POSES});
const sorted=R.items.slice().sort((a,b)=>a.key-b.key);
let body='',piece=null;
for(const item of sorted){if(item.piece!==piece){if(piece!==null)body+='</g>';piece=item.piece;body+=`<g data-assembly="${piece}">`;}body+=item.svg;}body+='</g>';
const antenna=project([25.8,0,2.4]);
const arc=r=>k.pathOf(Array.from({length:33},(_,i)=>{const a=-2.5-.6+i/32*1.2;return [antenna[0]+r*Math.cos(a),antenna[1]+r*Math.sin(a)];}));
const fx=`<g class="cable-fx" opacity="0"><path class="signal-path" d="${arc(40)}"/><path class="signal-out" d="${arc(75)}" fill="none" stroke="#0071e3" stroke-width="1.2"/><path d="${arc(110)}" fill="none" stroke="#0071e3" stroke-width=".8" opacity=".4"/><circle class="pulse" r="3"/><circle class="echo" r="3"/><circle class="pulse-halo" r="9" fill="#0071e3" opacity=".1"/></g>`;
export function buildFigure(){return {width:960,height:660,svg:`<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg cs-svg" viewBox="0 0 960 660" role="img" aria-label="Slipper Zero using the supplied ESP32-C6 board: dual USB-C, two rows of sixteen header pins, BOOT and RESET switches, RGB LED and ESP32-C6-WROOM-1 processor module with PCB antenna. The processor module lifts above the board on scroll."><defs><filter id="slipper-floor" x="-100%" y="-200%" width="300%" height="500%"><feGaussianBlur stdDeviation="17"/></filter></defs><ellipse class="floor-shadow" cx="470" cy="525" rx="175" ry="20" fill="#77777c" opacity=".1" filter="url(#slipper-floor)"/><g class="cs-drift">${body}${fx}</g></svg>`};}
export function auditFigure(){return A.auditOrExit(R,P,{frames:POSES});}
