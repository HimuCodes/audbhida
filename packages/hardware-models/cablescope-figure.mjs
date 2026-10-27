// Original CableScope geometry built with Ryan's MIT-licensed Anatomy toolkit.
// See THIRD_PARTY_NOTICES.md. Two rigid assemblies; no component-level explosion.
import * as k from './kit/iso-kit.mjs';
import * as G from './kit/lathe.mjs';
import * as A from './kit/audit.mjs';

export const MODEL = Object.freeze({ velocity: 2e8, roundTrip: 47.2e-9, distance: 2e8 * 47.2e-9 / 2, lift: 23, drop: 7 });
const P = { origin: [440, 355], scale: 4.25, azimuth: 125, elevation: 37 };
const project = p => k.iso(p, P);
const R = A.recorder(P, { order: ['nucleo', 'tdr'] });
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
  const move = [0, 0, piece === 'tdr' ? MODEL.lift : -MODEL.drop];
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
  const o=project([x,y,z]), ax=project([x+1,y,z]), ay=project([x,y+1,z]);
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
// White Nucleo base: exposed ST-LINK left, shield footprint right.
box('pcb','nucleo',-50,-35,100,70,0,1.6,'white',2.3);
for(const y of [-30,27]) header('nucleo',-18,y,64,1.6,7.4,24);
// USB mini-B shell and its dark recessed mouth.
box('usb','nucleo',-52,-13,9,9,1.6,4,'metal',.8);
box('usb-mouth','nucleo',-52.05,-11.8,.3,6.5,2.2,2.8,'black',.15);
wallX(R.items.at(-1),-52.06,-11,2.65,4.9,1.85);
chip('stlink-mcu','nucleo',-40,-2,9,9,1.6,7);
box('crystal','nucleo',-38,12,8,3,1.6,1.6,'metal',1.2);
chip('stm32-f303','nucleo',-5,-7,14,14,1.6,10);
for(const [x,y,mat] of [[-26,-18,'black'],[-26,15,'blue']]) {
  box('button-seat','nucleo',x-2.8,y-2.8,5.6,5.6,1.6,1,'metal');
  cylinder('button','nucleo',x,y,1.8,2.6,1.6,mat);
}
for(const y of [-24,-20,-16]) box('stlink-jumper','nucleo',-40,y,5,2,1.6,2,'black',.2);
for(let i=0;i<5;i++) box('stlink-passive','nucleo',-45+i*3.5,23,1.6,.9,1.6,.6,i%2?'cream':'black',.15);
box('power-led','nucleo',-43,-21,1.8,1,1.6,.5,'blue',.15);
for(const [x,y] of [[-46,-31],[-46,31],[46,-31],[46,31]]) pad('nucleo',x,y,1.61,1.5);
topText('base-name','nucleo',-45,29,1.62,'NUCLEO-F303RE',2.5,true);
topText('stlink','nucleo',-45,-28,1.62,'ST-LINK',2,true);
// Shield seats flush on the 9 mm header tops. All attached parts ride this group.
box('pcb','tdr',-19,-32,67,64,9,1.6,'green',2.4);
for(const y of [-29,26]) header('tdr',-11,y,36,10.6,3.4,14);
for(const [x,y] of [[-15,-28],[-15,28],[44,-28],[44,28]]) pad('tdr',x,y,10.62,1.5);
// Copper routing, rooted at round terminals and painted below the components.
for(let i=0;i<5;i++) trace('tdr',[[-8+i*2,-19],[-8+i*2,-12],[i*2,-5],[30+i*1.3,-5],[38+i*1.3,3]],10.62);
for(let i=0;i<4;i++) trace('tdr',[[-9+i*3,7],[-9+i*3,17],[i*3,23],[30,23]],10.62);
chip('comparator','tdr',-9,-7,16,7,10.6,7);
chip('pulse-driver','tdr',13,-1,11,7,10.6,4);
topText('ic-id','tdr',-6,-2,12.42,'LM319',1.7);
// Trimmer and screw slot.
box('trimmer','tdr',23,13,7.5,7.5,10.6,5.1,'blue',.5);
cylinder('trim-screw','tdr',26.75,16.75,1.8,15.7,.4,'metal');
decal('screw-slot','tdr',[26.75,16.75,16.12],`<path d="${k.planOutline({x:25.35,y:16.45,w:2.8,d:.6,r:.1},16.12,P,3)}" fill="#b4b4b8"/>`);
// Through-hole resistor bodies and their two end terminals.
for(const [x,y] of [[-7,-16],[6,-17],[15,-12],[-8,12],[4,16],[14,20],[34,7],[35,20]]) {
  box('resistor-terminal','tdr',x-1,y,1,1.5,10.6,.45,'metal',.15);
  box('resistor','tdr',x,y,4.4,1.5,10.6,1.2,'cream',.6);
  const bands=[.9,1.65,2.4,3.55].map(dx=>k.lineSvg(k.lineOnTop([x+dx,y],[x+dx,y+1.5],11.8,P),{tone:'lo'})).join('');
  decal('resistor-bands','tdr',[x+2,y+.75,11.8],bands);
  box('resistor-terminal','tdr',x+4.4,y,1,1.5,10.6,.45,'metal',.15);
}
// RJ45 shield at the outward edge, mouth facing along +x.
box('rj45','tdr',30,-24,18,14,10.6,12,'metal',1);
box('rj45-mouth','tdr',48,-22.5,.15,11,12,7.8,'black',.15);
for(let i=0;i<8;i++) box('rj45-contact','tdr',48.15,-21.4+i*1.15,.15,.5,17.9,1.2,'gold',.05);
// Horizontal BNC using Anatomy's turned solid helper, not an upright cylinder.
const F=G.frameAlong([42,12,17],[1,0,0]);
// Support block ends exactly at the connector body's underside.
box('bnc-seat','tdr',39,8,8,8,10.6,2.6,'white',.6);
const profile=[[0,3.8],[5,3.8],[5.4,4.5],[7,4.5],[7.4,3.8],[16,3.8],[16.6,3.4]];
put('bnc','tdr',[50,12,17],k.solidSvg(G.solidOf(profile,F,P,{smooth:false}),{className:'mat-metal',crease:'none',inner:k.lineSvg(G.ribsOf(F,8,15.8,3.8,32,P,{seams:true}),{tone:'lo'})}),A.solid(F,profile,{name:'tdr.bnc'}));
// Recess and centre contact are in the connector's true end plane.
const ring=(s,r,fill)=>`<path d="${k.pathOf(Array.from({length:49},(_,i)=>project(G.pointOf(F,s,r,i/48*Math.PI*2))),true)}" fill="${fill}"/>`;
decal('bnc-recess','tdr',[58.7,12,17],ring(16.7,2.8,'#b4b4b8')+ring(16.72,1.65,'#fbfbfa')+ring(16.74,.6,'#8a8a8f'));
topText('name','tdr',-9,24.8,10.63,'CableScope',3.2);
// Detail pass: each mark belongs to a real surface and each package to its PCB.
// Nucleo decoupling and ST-LINK support components.
for(const [x,y] of [[-46,-1],[-46,3],[-45,8],[-43,14],[-31,11],[-32,20],[-34,-9],[-28,-8],[-21,5],[-21,9],[-16,-13],[-10,-13],[12,-8],[12,-3],[12,3],[2,12],[-5,12]]) passive('nucleo',x,y,1.6);
for(const [x,y] of [[-42,18],[-37,19],[-33,-14],[-28,8],[-20,-20],[18,-15],[23,10],[29,15]]) via('nucleo',x,y,1.62);
for(let i=0;i<5;i++) trace('nucleo',[[-42+i*2,-4],[-42+i*2,-7],[-40+i*2,-10]],1.62);
for(let i=0;i<5;i++) trace('nucleo',[[1+i*1.5,9],[1+i*1.5,17],[8+i*1.5,22],[17+i*1.5,22]],1.62);
// The ST-LINK breakaway is a row of fabrication perforations.
for(let y=-25;y<26;y+=3) via('nucleo',-22,y,1.62,.3);
topText('main-chip','nucleo',-3,0,3.42,'STM32',2);
topText('main-chip-line','nucleo',-3,3,3.42,'F303RE',1.5);
// Oscillator lid and its two welded end pads.
const crystal=hosts.find(h=>h.item.name.startsWith('nucleo.crystal.'));
crystal.item.svg+=k.lineSvg(k.planOutline({x:-37.3,y:12.5,w:6.6,d:2,r:.8},3.2,P,8),{tone:'lo'});
// Shield-side decoupling, small analogue packages and test points.
for(const [x,y] of [[-12,-11],[-4,-11],[3,-11],[9,-7],[-11,4],[-3,6],[10,10],[16,11],[33,-6],[38,1],[35,26],[4,-23]]) passive('tdr',x,y,10.6);
for(const [x,y] of [[-16,-19],[-16,-14],[-16,-9],[-16,-4],[-16,1],[-16,6],[-16,11],[-16,16],[-16,21],[43,-5],[44,0],[44,5],[44,22],[20,-21],[25,-21],[25,8]]) via('tdr',x,y,10.62,.4);
for(let i=0;i<5;i++) trace('tdr',[[i*3-8,21],[i*3-8,24],[i*3-5,25]],10.62);
// Closed silkscreen footprints around the two signal-processing packages.
for(const q of [{x:-10.8,y:-9,w:19.6,d:11,r:.8},{x:11.2,y:-3,w:14.6,d:11,r:.8}])
  decal('silk-footprint','tdr',[q.x,q.y,10.63],k.lineSvg(k.planOutline(q,10.63,P,5),{tone:'faint'}));
// Screw heads and crossed driver slots at the shield's four mounting holes.
for(const [x,y] of [[-15,-28],[-15,28],[44,-28],[44,28]]) {
  cylinder('mount-screw','tdr',x,y,1.25,10.6,.55,'metal');
  const slots=[{x:x-.9,y:y-.16,w:1.8,d:.32,r:.08},{x:x-.16,y:y-.9,w:.32,d:1.8,r:.08}].map(q=>`<path d="${k.planOutline(q,11.16,P,3)}" fill="#b4b4b8"/>`).join('');
  decal('screw-driver','tdr',[x,y,11.16],slots);
}
// Stamped latch windows and folded seam on the visible RJ45 metal face.
const eth=R.items.find(i=>i.name.startsWith('tdr.rj45.'));
wallX(eth,29.99,-22,16.4,2,3,'#e5e5e2');
wallX(eth,29.99,-14,16.4,2,3,'#e5e5e2');
wallX(eth,29.99,-20,11.6,6,1,'#ededea');
// Closed top latch stamping with two minute terminal fasteners.
decal('eth-stamp','tdr',[34,-17,22.61],k.lineSvg(k.planOutline({x:33,y:-21,w:11,d:8,r:.6},22.61,P,5),{tone:'lo'}));
for(const x of [33,45]) pad('tdr',x,-12,22.61,.5);
// Solve actual overlapping geometry; render the solved order within each rigid group.
const POSES=Array.from({length:9},(_,i)=>i/8);
A.settle(R,P,{states:POSES});
const sorted=R.items.slice().sort((a,b)=>a.key-b.key);
const group=piece=>sorted.filter(i=>i.piece===piece).map(i=>i.svg).join('');
const start=project([58.8,12,17]);
const cableD=`M${start[0]} ${start[1]} C${start[0]+45} ${start[1]-32} 800 230 835 275 S875 340 895 310`;
export function buildFigure() {
  return {width:960,height:660,svg:`<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg cs-svg" viewBox="0 0 960 660" role="img" aria-label="CableScope: white STM32 Nucleo F303RE base with a green custom TDR shield, Ethernet and horizontal BNC connectors.">
  <defs><filter id="assembly-shadow" x="-40%" y="-50%" width="180%" height="220%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#55555a" flood-opacity=".08"/></filter><filter id="floor-blur" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="17"/></filter></defs>
  <ellipse class="floor-shadow" cx="440" cy="540" rx="185" ry="20" fill="#77777c" opacity=".08" filter="url(#floor-blur)"/>
  <g class="cs-drift"><g data-assembly="nucleo" filter="url(#assembly-shadow)">${group('nucleo')}</g><g data-assembly="tdr" filter="url(#assembly-shadow)">${group('tdr')}</g>
  <g class="cable-fx" opacity="0"><path class="signal-path" d="${cableD}"/><path class="signal-sheen" d="${cableD}" fill="none" stroke="#a3a9ac" stroke-width="1.1" transform="translate(0 -1)"/>
  <circle class="pulse-halo" r="12" fill="#0071e3" opacity=".12"/><circle class="pulse signal-light" r="4"/><circle class="echo signal-light" r="4"/>
  <circle class="fault" cx="895" cy="310" r="7" fill="#f2f2f4" stroke="#0071e3" stroke-width="2"/>
  </g></g></svg>`};
}
export function auditFigure() { A.auditOrExit(R,P,{frames:POSES}); }
