import { cameraOf, slabOf, pathOf, sideSeam, type Point3, type Projection } from './vendor/iso-kit.ts';
import { frameAlong, lathe } from './vendor/lathe.mjs';
import { FOLLOWER, LANE_X, TRANSPORT, TAU, clamp, type LanePose } from './score.ts';
import { pulleyTangents, circularArc, ringPoint } from './reference-motion.ts';
import { WIND_ANGLE } from './kinetics.ts';

export type V = Point3;
export type Material = 'base' | 'metal' | 'bright' | 'dark' | 'paper';
export type Box = { id: string; kind: 'box'; x: number; y: number; z: number; w: number; d: number; h: number; material: Material; radius?: number };
export type Round = { id: string; kind: 'round'; a: V; b: V; r: number; material: Material; hole?: number; teeth?: number; angle?: number; spokes?: number };
export type Part = Box | Round;
export const CRANK_PARTS = new Set(['axle-0', 'crank-arm', 'crank-pin', 'crank-grip', 'winding-ratchet', 'winding-pawl']);
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V, n: number): V => [a[0] * n, a[1] * n, a[2] * n];
export const sub = (a: V, b: V): V => add(a, mul(b, -1));
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: V) => Math.hypot(...a);
export const unit = (a: V): V => mul(a, 1 / (length(a) || 1));
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const f = (x: number) => x.toFixed(2);
const cameras = new WeakMap<Projection, ReturnType<typeof cameraOf>>();
const camera = (P: Projection) => { let c = cameras.get(P); if (!c) { c = cameraOf(P); cameras.set(P, c); } return c; };
/** Same Anatomy projection; retain the fixed camera instead of recomputing trig per vertex. */
export const project = ([x, y, z]: V, P: Projection): [number, number] => {
  const c = camera(P);
  return [P.origin[0] + (x * c.sinA - y * c.cosA) * c.k, P.origin[1] + ((x * c.cosA + y * c.sinA) * c.sinE - z * c.cosE) * c.k];
};
const tenth = (n: number) => String(Math.round(n * 10) / 10);
export const outline = (points: V[], P: Projection, close = false) => points.map((p, i) => { const q = project(p, P); return `${i ? 'L' : 'M'}${tenth(q[0])} ${tenth(q[1])}`; }).join('') + (close ? 'Z' : '');
export function view(P: Projection): V { const c = camera(P); return [c.cosA * c.cosE, c.sinA * c.cosE, c.sinE]; }
/** The ratchet's near axial plane covers the winding arm; the pawl sits outside it. */
export function orderCrank(parts:Part[],P:Projection):Part[]{
  const rank=(p:Part)=>p.id==='winding-pawl'?2:p.id==='winding-ratchet'?1:0;
  const depth=(p:Part)=>dot(p.kind==='box'?[p.x+p.w/2,p.y+p.d/2,p.z+p.h/2]:mul(add(p.a,p.b),.5),view(P));
  return [...parts].sort((a,b)=>rank(a)-rank(b)||depth(a)-depth(b));
}
export const box = (id: string, x: number, y: number, z: number, w: number, d: number, h: number, material: Material = 'metal', radius?: number): Box => ({ id, kind: 'box', x, y, z, w, d, h, material, radius });
export const round = (id: string, a: V, b: V, r: number, material: Material = 'metal', hole?: number): Round => ({ id, kind: 'round', a, b, r, material, hole });

function hull(points: [number, number][]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of list) { while (out.length > 1) { const a = out[out.length - 2], b = out[out.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; out.pop(); } out.push(p); }
    out.pop(); return out;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Anatomy solids: opaque fills, four facing tones, separate silhouette and end rim.
 * Round parts are analytic cylinders on their actual 3D axis, not flat ellipses
 * rotated in screen space. The identical endpoints/radii feed the solid audit. */
export function partPaths(p: Part, P: Projection): string[] {
  if(p.kind==='round'&&p.spokes){
    const outer=circularArc([0,0],9,0,TAU,72),holes=wheelHoles(p.angle??0),center=circularArc([0,0],1.4,0,TAU,32);
    const at=(x:number,ring:[number,number][]):V[]=>ring.map(([y,z])=>[x,p.a[1]+y,p.a[2]+z]);
    const cap=[outer,...holes,center].map(r=>outline(at(p.b[0],r),P,true)).join('');
    const shades=['','','',''],eye=view(P);
    for(const [index,ring] of [outer,...holes,center].entries())for(let i=0;i<ring.length-1;i++){
      const u=ring[i],v=ring[i+1],normal=unit([0,(v[1]-u[1])*(index===0?1:-1),(u[0]-v[0])*(index===0?1:-1)]);
      if(dot(normal,eye)<=0)continue;
      const shade=Math.min(3,Math.max(0,Math.floor((normal[2]+1)*2)));
      shades[shade]+=outline(at(p.a[0],[u,v]).concat(at(p.b[0],[v,u])),P,true);
    }
    return ['',...shades,cap,cap,'',''];
  }
  if(p.id.startsWith('belt-')){
    const points=beltSections(P)[p.id],edge=(sign:number)=>points.map((q,i)=>{
      const d=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));return add(q,[0,-d[2]*.35*sign,d[1]*.35*sign]);
    });
    const outer=edge(1),inner=edge(-1),band=outline([...outer,...inner.reverse()],P,true);
    return [band,band,'','','','',outline(outer,P,true)+outline(inner,P,true),''];
  }
  if (p.kind === 'box') {
    const plan = { x: p.x, y: p.y, w: p.w, d: p.d, r: p.radius ?? Math.min(1.1, p.w / 4, p.d / 4) };
    const s = slabOf(plan, p.z, p.h, P, 4, Math.min(.5, p.h / 4));
    const detail = p.id === 'plinth' || p.id.startsWith('case-wall') ? sideSeam(plan, p.z + p.h * .45, P, 4) : '';
    return [s.fill, ...Array.from({ length: 4 }, (_, i) => s.shades[i] || ''), s.top, s.outline, s.crease || '', detail];
  }
  if (p.teeth) {
    const n = p.teeth * 3, rim = (origin: V) => Array.from({ length: n }, (_, i) => {
      const a = i / n * TAU + (p.angle ?? 0), r = i % 3 === 0 ? p.r - .9 : p.r;
      return ringPoint(origin[0], origin[1], origin[2], r, a);
    });
    const a = rim(p.a), b = rim(p.b), shades = ['', '', '', ''], eye = view(P);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, normal = unit(cross(sub(b[i], a[i]), sub(a[j], a[i])));
      if (dot(normal, eye) > 0) shades[Math.min(3, Math.max(0, Math.floor((normal[2] + 1) * 2)))] += outline([a[i], a[j], b[j], b[i]], P, true);
    }
    const cap = dot(sub(p.b, p.a), eye) > 0 ? b : a, center = cap === b ? p.b : p.a;
    const hole = circularArc([center[1], center[2]], p.hole ?? 0, 0, TAU).reverse().map(([y, z]): V => [center[0], y, z]);
    const shell = pathOf(hull([...a, ...b].map(q => project(q, P))), true);
    return [shell, ...shades, outline(cap, P, true) + outline(hole, P, true), shell, outline(cap, P, true), ''];
  }
  if (p.r > 4) {
    if (p.id.startsWith('lane-ring-') || p.id.startsWith('drum-rim-')) {
      const eye = view(P), start = Math.atan2(eye[2], eye[1]) - Math.PI / 2;
      const arc = (x: number, reverse = false) => Array.from({ length: 49 }, (_, i): V => {
        const angle = start + (reverse ? 48 - i : i) / 48 * Math.PI;
        return [x, p.a[1] + p.r * Math.cos(angle), p.a[2] + p.r * Math.sin(angle)];
      });
      const d = outline([...arc(p.a[0]), ...arc(p.b[0], true)], P, true);
      return [d, '', '', d, '', '', outline(arc(p.b[0]), P), ''];
    }
    // Unmodified Anatomy lathe: the drum and its bearings use the donor's
    // true axis, facing tones, circular silhouette and annular end openings.
    const axis = sub(p.b, p.a), span = length(axis);
    if (span < .00001) return Array.from({ length: 8 }, () => '');
    const paths = lathe([[0, p.hole ?? 0], [0, p.r], [span, p.r], [span, p.hole ?? 0]], frameAlong(p.a, axis), P,
      { steps: p.r > 15 ? 64 : 32, bevel: .25, hole: p.hole ? [span, p.hole] : null });
    return [paths.fill, ...Array.from({ length: 4 }, (_, i) => paths.shades[i] || ''), paths.top, paths.outline, paths.crease || ''];
  }
  const axis = unit(sub(p.b, p.a)), u = unit(cross(axis, Math.abs(axis[2]) > .9 ? [0, 1, 0] : [0, 0, 1])), v = cross(axis, u);
  const n = 24, eye = view(P), light = unit([-Math.sin((P.azimuth ?? 50) * Math.PI / 180), Math.cos((P.azimuth ?? 50) * Math.PI / 180), .8]);
  const rim = (origin: V, radius: number) => Array.from({ length: n }, (_, i) => add(origin, add(mul(u, radius * Math.cos(i * Math.PI * 2 / n)), mul(v, radius * Math.sin(i * Math.PI * 2 / n)))));
  const a = rim(p.a, p.r), b = rim(p.b, p.r), shades = ['', '', '', ''];
  for (let i = 0; i < n; i++) {
    const normal = add(mul(u, Math.cos((i + .5) * Math.PI * 2 / n)), mul(v, Math.sin((i + .5) * Math.PI * 2 / n)));
    if (dot(normal, eye) <= 0) continue;
    const shade = Math.min(3, Math.max(0, Math.floor((dot(normal, light) + 1) * 2)));
    shades[shade] += outline([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], P, true);
  }
  const cap = dot(axis, eye) > 0 ? b : a, center = dot(axis, eye) > 0 ? p.b : p.a;
  const shell = pathOf(hull([...a, ...b].map(q => project(q, P))), true);
  let detail = '';
  if (/screw|bolt|fastener|fixing/.test(p.id)) {
    const slot = [add(center, add(mul(u, -.65 * p.r), mul(v, -.12 * p.r))), add(center, add(mul(u, .65 * p.r), mul(v, -.12 * p.r))), add(center, add(mul(u, .65 * p.r), mul(v, .12 * p.r))), add(center, add(mul(u, -.65 * p.r), mul(v, .12 * p.r)))];
    detail += outline(slot, P, true);
  }
  if (p.id === 'crank-grip') for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8, normal = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    if (dot(normal, eye) > .1) detail += outline([add(p.a, mul(normal, p.r)), add(p.b, mul(normal, p.r))], P);
  }
  return [shell, ...shades, outline(cap, P, true) + (p.hole ? outline(rim(center, p.hole).reverse(), P, true) : ''), shell, outline(cap, P, true), detail];
}

export function partSvg(p: Part, P: Projection, moving = false): string {
  return `<g data-part="${p.id}" data-material="${p.material}"${moving ? ' data-moving' : ''}>${partPaths(p, P).map((d, i) => `<path data-face="${i}" class="ia-face ia-face-${i}${i === 8 ? ' ia-detail iso-line' : ''}" d="${d || 'M0 0'}"/>`).join('')}</g>`;
}

/** Enigma's case/deck construction: actual walls around open, recessed workings. */
export function staticParts(): Part[] {
  const p: Part[] = [box('plinth', -98, -56, 0, 196, 170, 6.4, 'base', 5),
    box('plinth-back',-98,-56,6.4,196,155.9,3.6,'base',1),
    box('plinth-front',-98,108.1,6.4,196,5.9,3.6,'base',1),
    box('plinth-side--1',-98,99.9,6.4,26,8.2,3.6,'base',.5),
    box('plinth-side-1',72,99.9,6.4,26,8.2,3.6,'base',.5)];
  for (const x of [-83, 83]) for (const y of [-42, 98]) {
    const fx=Math.sign(x)*91,fy=y<0?-49:108;
    p.push(round('foot-'+x+'-'+y, [x,y,-6], [x,y,0], 6, 'dark'), round('fixing-'+x+'-'+y, [fx,fy,10], [fx,fy,10.7], 1.4, 'bright'));
  }
  for (const side of [-1,1]) {
    const x=side*77;
    p.push(box('case-wall-'+side,side<0?-83:71,-44,10,12,84,54,'metal',1),
      box('case-middle-'+side,side<0?-83:71,40,10,12,28,34,'metal',1),
      box('case-front-'+side,side<0?-83:71,68,10,12,32.5,20,'metal',1),
      box('case-front-end-'+side,side<0?-83:71,107.5,10,12,6.5,20,'metal',.5),
      box('case-bore-bottom-'+side,side<0?-83:71,100.5,10,12,7,5.5,'metal',.3),
      box('case-bore-top-'+side,side<0?-83:71,100.5,18.5,12,7,11.5,'metal',.3),
      box('case-ledge-'+side,side<0?-71:63,28,10,8,44,10,'metal',.5),
      box('case-guide-seat-'+side,side<0?-71:67,72,10,4,10,10,'metal',.5),
      box('reader-cheek-'+side,side<0?-71:65,32,20,6,8,50.7,'metal',.5),
      box('rocker-cheek-'+side,side<0?-71:65,60,20,6,4,23.8,'metal',.5),
      round('bearing-'+side,[x-6,-22,75],[x+6,-22,75],11,'bright',3.1),
      round('collar-'+side,[side<0?-71:68,-22,75],[side<0?-68:71,-22,75],6.8,'metal',3.1),
      round('bearing-retainer-'+side,[x+6,-22,75],[x+7,-22,75],11.7,'metal',9.5));
    for(let k=0;k<4;k++){
      const a=k*TAU/4+TAU/8,y=-22+Math.cos(a)*10.5,z=75+Math.sin(a)*10.5;
      p.push(round('retainer-screw-'+side+'-'+k,[x+7,y,z],[x+7.7,y,z],.65,'dark'));
    }
    for(const y of [-40,88]){const z=y<0?64:30;p.push(round('case-screw-'+side+'-'+y,[x,y,z],[x,y,z+.8],1.3,'bright'));}
    p.push(box('roller-bearing-'+side+'-94',side*67-4,90,10,8,8,2.5));
    for(const y of [94,104])p.push(round('roller-bush-'+side+'-'+y,[side*67-4,y,17],[side*67+4,y,17],4.5,'bright',3.05));
    p.push(box('lower-bearing-seat-'+side,side*67-4,100,6.4,8,8,2.05,'metal',.3),
      round('lower-bearing-'+side,[side*67-4,104,10.45],[side*67+4,104,10.45],2,'bright',1.45));
  }
  p.push(box('rear-deck',-70,-44,10,140,37,8,'base',2),
    box('comb-pedestal',-64,19,10,128,7,32),box('comb-root',-64,19,42,128,7,4,'dark'),
    box('comb-clamp',-64,19,46,128,3,2,'bright'),box('soundboard',-67,9,19,134,10,2,'base'),
    box('paper-bed',-63,31,10,126,66,3.45,'dark'),
    box('rocker-beam',-65,60,41.6,130,4,2.2),
    box('slot-lower',-71,110,10,142,4,2.9,'bright',.6),
    box('slot-upper',-71,110,20.1,142,4,7.9,'bright',.6));
  const pivotGaps=[-65,-52,-50,-18,-16,16,18,50,52,65];
  for(let i=0;i<pivotGaps.length;i+=2)p.push(box('pivot-beam-'+i,pivotGaps[i],32,65.7,pivotGaps[i+1]-pivotGaps[i],4,5));
  const guideGaps=[-67,-54.2,-47.8,-20.2,-13.8,13.8,20.2,47.8,54.2,67];
  for(let i=0;i<guideGaps.length;i+=2)p.push(box('ink-guide-beam-'+i,guideGaps[i],73,20,guideGaps[i+1]-guideGaps[i],6,4));
  for(const y of [94,104])p.push(round('paper-roller-'+y,[-63,y,17],[63,y,17],3,'dark'));
  p.push(round('paper-lower-roller',[-63,104,10.45],[63,104,10.45],3,'dark'));
  LANE_X.forEach((x,i)=>{
    p.push(round('pivot-'+i,[x-4,36,74],[x+4,36,74],3.3,'bright'),
      round('rocker-pivot-'+i,[x-3,62,46],[x+7,62,46],2.2,'dark'),
      round('ink-gland-'+i,[x,76,20],[x,76,27],3.2,'bright',1.2),
      round('gland-collar-'+i,[x,76,27],[x,76,28],3.8,'metal',1.2),
      round('comb-fastener-'+i,[x,20.5,48],[x,20.5,49],1.05,'bright'),
      round('spring-anchor-'+i,[x,36,68],[x,37,68],1.6,'metal'),
      round('pivot-cap-'+i,[x+4,36,74],[x+5.2,36,74],3.3,'metal',1.1));
  });
  for(const side of [-1,1]){
    const x=side*64;
    p.push(box('paper-guide-foot-'+side,x-1,82,10,2,8,3.45,'metal',.3),box('paper-guide-'+side,x-1,82,13.45,2,8,1.1,'bright'));
    for(const y of [84,88])p.push(round('guide-screw-'+side+'-'+y,[x,y,14.55],[x,y,15.15],.75,'metal'));
  }
  p.push(round('axle-0',[-106,-22,75],[-102,-22,75],3.1,'dark'),
    round('axle-1',[-85,-22,75],[-83,-22,75],3.1,'dark'),round('axle-2',[83,-22,75],[94,-22,75],3.1,'dark'),round('axle-3',[98,-22,75],[99,-22,75],3.1,'dark'),
    round('drive-hub',[-100,-22,75],[-94,-22,75],14,'metal',3.1),
    round('drive-socket',[-94,-22,75],[-88,-22,75],8,'metal',6.5),
    round('drive-pulley',[94,-22,75],[98,-22,75],18,'metal',3.1),
    round('belt-top',[96,-22,75],[96,104,17],.35,'dark'),
    round('belt-bottom',[96,-22,75],[96,104,17],.35,'dark'),
    round('belt-drive',[96,-22,75],[96,-21,75],.35,'dark'),
    round('belt-feed',[96,104,17],[96,105,17],.35,'dark'),
    round('feed-shaft',[83,104,17],[94,104,17],1.4,'dark'),
    round('feed-shaft-1',[98,104,17],[100,104,17],1.4,'dark'),
    round('feed-shaft-2',[102,104,17],[103,104,17],1.4,'dark'),
    round('feed-shaft-bush',[71,104,17],[83,104,17],1.5,'metal',1.45),
    round('feed-pulley',[94,104,17],[98,104,17],3,'metal',1.4),
    box('pawl-bracket-foot',-94,-9,75,2,5,2,'metal',.4),
    box('pawl-bracket',-94,-6,77,2,2,8,'metal',.3),
    round('pawl-pivot',[-102,-5,83],[-94,-5,83],1.5,'bright'));
  p.push(round('drum',[-68,-22,75],[68,-22,75],31,'metal',3.1));
  for(const side of [-1,1])p.push(round('drum-rim-'+side,[side<0?-68:66,-22,75],[side<0?-66:68,-22,75],32,'bright',31));
  for(const x of [-34,0,34])p.push(round('lane-ring-'+x,[x-.3,-22,75],[x+.3,-22,75],31.2,'metal',31));
  return p;
}

export interface Linkage { roller: V; pivot: V; tail: V; input: V; center: V; output: V; head: V; nib: V; bend: number; }
const rotateYZ = (p: V, origin: V, angle: number): V => {
  const y = p[1] - origin[1], z = p[2] - origin[2];
  return [p[0], origin[1] + y * Math.cos(angle) - z * Math.sin(angle), origin[2] + y * Math.sin(angle) + z * Math.cos(angle)];
};
/** A closed four-bar linkage; the coupler has a fixed length at every pose. */
export function linkage(lane: number, pose: LanePose): Linkage {
  const x = LANE_X[lane], pivot: V = [x, 36, 74], center: V = [x, 62, 46];
  const angle = -.14 * pose.load;
  const roller = rotateYZ([x, FOLLOWER.y, FOLLOWER.z], pivot, angle), tail = rotateYZ([x, 52, 63], pivot, angle);
  const d = Math.hypot(tail[1] - 62, tail[2] - 46), r = 14, rod = Math.sqrt(305);
  const a = (r * r - rod * rod + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
  const uy = (tail[1] - 62) / d, uz = (tail[2] - 46) / d;
  const input: V = [x, 62 + a * uy - h * uz, 46 + a * uz + h * uy];
  const output: V = [x, 124 - input[1], 92 - input[2]];
  const head: V = [x, 76, output[2] - Math.sqrt(15 * 15 - (76 - output[1]) ** 2)];
  const nib: V = [x, 76, head[2] - 17];
  return { roller, pivot, tail, input, center, output, head, nib, bend: input[2] - 46 + pose.ring * 1.2 };
}
export function movingParts(lanes: LanePose[], rotation: number, clutch = 1, crankAngle = WIND_ANGLE): Part[] {
  const parts: Part[] = [];
  const link = (id: string, a: V, b: V, r: number, trimA: number, trimB: number, material: Material = 'bright') => {
    const axis = unit(sub(b, a)); return round(id, add(a, mul(axis, trimA)), add(b, mul(axis, -trimB)), r, material);
  };
  LANE_X.forEach((_, i) => {
    const l = linkage(i, lanes[i]);
    parts.push(link(`follower-${i}`, l.roller, l.pivot, 2.1, 4, 3.3), link(`follower-tail-${i}`, l.pivot, l.tail, 2.1, 3.3, 2),
      round(`reader-roller-${i}`, add(l.roller, [-3, 0, 0]), add(l.roller, [3, 0, 0]), 4, 'dark'),
      link(`coupler-${i}`, l.tail, l.input, 1.1, 2, 2), link(`rocker-in-${i}`, l.input, l.center, 1.35, 2, 2.2, 'metal'), link(`rocker-out-${i}`, l.center, l.output, 1.35, 2.2, 2, 'metal'),
      link(`plunger-link-${i}`, l.output, l.head, 1.1, 2, 2),
      round(`plunger-low-${i}`, add(l.nib, [0, 0, 1.2]), [l.head[0], 76, 20], 1.15, 'bright'),
      round(`plunger-high-${i}`, [l.head[0], 76, 28], add(l.head, [0, 0, -2]), 1.15, 'bright'),
      round(`nib-${i}`, l.nib, add(l.nib, [0, 0, 1.2]), .8, 'dark'));
    for (const side of [-1, 1]) parts.push(link(`reader-fork-${side}-${i}`, add(l.roller, [side * 3.6, 0, 0]), add(l.pivot, [side * 3.6, 0, 0]), .8, 0, 3.3, 'metal'));
    for (const [name, q] of [['tail', l.tail], ['input', l.input], ['output', l.output], ['head', l.head]] as const)
      parts.push(round(`joint-${name}-${i}`, add(q, [-2, 0, 0]), add(q, [2, 0, 0]), 2, 'bright'));
    parts.push(round(`reader-axle-cap-${i}`, add(l.roller, [4.2, 0, 0]), add(l.roller, [5.2, 0, 0]), 1.25, 'bright'));
  });
  const end: V = [-106, -22 + Math.sin(crankAngle) * 18, 75 + Math.cos(crankAngle) * 18];
  parts.push(link('crank-arm', [-106, -22, 75], end, 2, 3.1, 1.7), round('crank-pin', end, add(end, [-7, 0, 0]), 1.7, 'dark'),
    round('crank-grip', add(end, [-17, 0, 0]), add(end, [-7, 0, 0]), 3.5, 'dark'),
    // Only the sleeve outside the socket is drawn. Its hidden run retracts
    // into the real counterbore, rather than showing through the housing.
    round('clutch', [-88, -22, 75], [-88 + 3 * clutch, -22, 75], 6.5, 'bright', 3.1),
    {...round('winding-ratchet',[-102,-22,75],[-100,-22,75],15.5,'bright',3.1),teeth:24,angle:crankAngle});
  // A flexural pawl: fixed heel, compliant nose bearing on the passing tooth.
  const tooth = ratchetRadius(.6-crankAngle), tip: V = [-101,-22+(tooth+.7)*Math.cos(.6),75+(tooth+.7)*Math.sin(.6)];
  parts.push(link('winding-pawl',[-101,-5,83],tip,.7,1.5,0,'dark'));
  parts.push({...round('feed-wheel',[100,104,17],[102,104,17],9,'bright',1.4),spokes:3,angle:rotation*TRANSPORT.ratio});
  return parts;
}

/** Three apertures in one cast handwheel; shared with the physical audit. */
export function wheelHoles(angle:number):[number,number][][] {
  return Array.from({length:3},(_,i)=>{
    const a=angle+i*TAU/3+.1,b=angle+(i+1)*TAU/3-.1;
    return [...circularArc([0,0],7,a,b,24),...circularArc([0,0],2.2,b,a,12),[7*Math.cos(a),7*Math.sin(a)]];
  });
}
export function wheelSpokes(angle:number):[number,number][][] {
  return Array.from({length:3},(_,i)=>{
    const a=angle+i*TAU/3-.1,b=a+.2;
    return [...circularArc([0,0],7,a,b,4),...circularArc([0,0],2.2,b,a,4)];
  });
}

/** Radius of the actual polygonal ratchet, at a ray in its local frame. */
export function ratchetRadius(angle: number): number {
  const n=72,a=((angle%TAU)+TAU)%TAU,i=Math.floor(a/TAU*n),a0=i*TAU/n,a1=(i+1)*TAU/n;
  const r0=i%3===0?14.6:15.5,r1=(i+1)%3===0?14.6:15.5;
  const p=[r0*Math.cos(a0),r0*Math.sin(a0)],q=[r1*Math.cos(a1),r1*Math.sin(a1)],d=[q[0]-p[0],q[1]-p[1]];
  return (p[0]*d[1]-p[1]*d[0])/(Math.cos(a)*d[1]-Math.sin(a)*d[0]);
}

/** Film Projector's unequal-pulley tangents and sampled wrap arcs. */
export function beltPoints(): V[] {
  const a:[number,number]=[-22,75],b:[number,number]=[104,17],ra=18.35,rb=3.35;
  const [[a0,b0],[a1,b1]]=pulleyTangents(a,ra,b,rb);
  const angle=(p:[number,number],c:[number,number])=>Math.atan2(p[1]-c[1],p[0]-c[0]);
  const clockwise=(from:number,to:number)=>{while(to>=from)to-=TAU;return to;};
  const bStart=angle(b0,b),bEnd=clockwise(bStart,angle(b1,b)),aStart=angle(a1,a),aEnd=clockwise(aStart,angle(a0,a));
  return [a0,...circularArc(b,rb,bStart,bEnd),...circularArc(a,ra,aStart,aEnd)].map(([y,z])=>[96,y,z]);
}

/** Only the near wrap is exposed; the far belt runs inside the pulley silhouette. */
export function beltSections(P:Projection):Record<string,V[]> {
  const a:[number,number]=[-22,75],b:[number,number]=[104,17],ra=18.35,rb=3.35;
  const [[a0,b0],[a1,b1]]=pulleyTangents(a,ra,b,rb),eye=view(P);
  const angle=(p:[number,number],c:[number,number])=>Math.atan2(p[1]-c[1],p[0]-c[0]);
  const end=(s:number,e:number)=>{while(e>=s)e-=TAU;return e;};
  const near=(c:[number,number],r:number,from:number,to:number)=>circularArc(c,r,from,to,96).filter(p=>((p[0]-c[0])*eye[1]+(p[1]-c[1])*eye[2])/r>.08);
  const world=(pts:[number,number][]):V[]=>pts.map(([y,z])=>[96,y,z]);
  const bs=angle(b0,b),as=angle(a1,a);
  return {'belt-top':world([a0,b0]),'belt-bottom':world([b1,a1]),
    'belt-drive':world(near(a,ra,as,end(as,angle(a0,a)))),
    'belt-feed':world(near(b,rb,bs,end(bs,angle(b1,b))))};
}

export function springPoints(i: number, load = 0): V[] {
  const l = linkage(i, { load, ring: 0, active: false, signal: false }), a: V = [LANE_X[i], 37, 68];
  const b = add(l.tail, mul(unit(sub(a, l.tail)), 2)), axis = sub(b, a), direction = unit(axis);
  const u: V = [1, 0, 0], v = cross(direction, u), n = 96;
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n, end = Math.min(1, t * 12, (1 - t) * 12), angle = t * Math.PI * 12;
    return add(add(a, mul(axis, t)), add(mul(u, Math.sin(angle) * 1.25 * end), mul(v, Math.cos(angle) * 1.25 * end)));
  });
}
export function tinePoints(i: number, load: number, ring: number): V[] {
  const x = LANE_X[i], l = linkage(i, { load, ring, active: false, signal: false });
  const side = (sign: number) => Array.from({ length: 13 }, (_, k): V => {
    const t = sign > 0 ? k / 12 : 1 - k / 12;
    return [x + sign * (3.2 - .8 * t), 25 + (l.input[1] - 27) * t, 46 + l.bend * (3 * t * t - t * t * t) / 2];
  });
  return [...side(1), ...side(-1)];
}

/** Material coordinates are advected over a flat bed into a cylindrical curl. */
export function paperPoint(x: number, y: number, progress: number, _compact = false, underside = false): V {
  const distance = TRANSPORT.leader + clamp(progress) * TRANSPORT.travel - x * TRANSPORT.travel / 1000;
  const s = Math.max(0, distance - TRANSPORT.flat), a = s / TRANSPORT.curlRadius;
  return [-63 + y * .252, TRANSPORT.exit + (distance <= TRANSPORT.flat ? distance : TRANSPORT.flat + TRANSPORT.curlRadius * Math.sin(a)),
    14 + (distance <= TRANSPORT.flat ? 0 : TRANSPORT.curlRadius * (1 - Math.cos(a))) - (underside ? .55 : 0)];
}
