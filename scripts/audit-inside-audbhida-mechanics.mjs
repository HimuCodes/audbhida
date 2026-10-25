import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {staticParts,movingParts,partSvg,sub,length,mul,add,view,springPoints,beltPoints,beltSections,wheelSpokes,orderCrank,CRANK_PARTS} from '../src/lib/inside-audbhida/geometry.ts';
import {projection} from '../src/lib/inside-audbhida/figure.ts';
import {drumScore,TAU} from '../src/lib/inside-audbhida/score.ts';
import {deriveSpecimen} from '../src/lib/inside-audbhida/model.ts';
import {mechanicalPose,WIND_ANGLE} from '../src/lib/inside-audbhida/kinetics.ts';
import {frameAlong} from '../src/lib/inside-audbhida/vendor/lathe.mjs';
const skill=process.env.ANATOMY_HOME??join(process.env.USERPROFILE??'C:/Users/himan','.agents/skills/anatomy');
const A=await import(pathToFileURL(join(skill,'kit/audit.mjs')));
const out='.qa/music-box';mkdirSync(out,{recursive:true});
// The low-scale camera preserves the exact azimuth/elevation and world geometry.
// .25px sampling here resolves features at about .25 world units.
const P={...projection('wide'),scale:.8,origin:[0,0]};
function shapeOf(p){
 const meta={name:p.id,ground:p.id==='plinth'};
 if(p.kind==='box')return A.slab({...p,r:p.radius??Math.min(1.1,p.w/4,p.d/4)},p.z,p.h,meta,4);
 if(p.id.startsWith('belt-'))return A.tube(beltSections(P)[p.id],.35,meta);
 const F=frameAlong(p.a,sub(p.b,p.a)),span=length(sub(p.b,p.a));
 if(p.teeth){
  const outer=Array.from({length:p.teeth*3},(_,i)=>{const a=i/(p.teeth*3)*TAU+(p.angle??0),r=i%3===0?p.r-.9:p.r;return[r*Math.cos(a),r*Math.sin(a)];});
  const inner=Array.from({length:49},(_,i)=>{const a=(48-i)/48*TAU;return[p.hole*Math.cos(a),p.hole*Math.sin(a)];});
  return A.prism({o:p.a,a:[1,0,0],u:[0,1,0],v:[0,0,1]},[...outer,outer[0],...inner,inner[0],outer[0]],0,span,meta);
 }
 if(p.id.startsWith('lane-ring-')||p.id.startsWith('drum-rim-')){
  const eye=view(P),start=Math.atan2(eye[2],eye[1])-Math.PI/2;
  const arc=(r,reverse)=>Array.from({length:49},(_,i)=>{const a=start+(reverse?48-i:i)/48*Math.PI;return[r*Math.cos(a),r*Math.sin(a)];});
  return A.prism({o:p.a,a:[1,0,0],u:[0,1,0],v:[0,0,1]},[...arc(p.r,false),...arc(p.hole,true)],0,span,meta);
 }
 return A.lathe(F,[[0,p.hole??0],[0,p.r],[span,p.r],[span,p.hole??0]],meta);
}
const center=p=>p.kind==='box'?[p.x+p.w/2,p.y+p.d/2,p.z+p.h/2]:mul(add(p.a,p.b),.5);
function record(lanes,angle,clutch=1,crank=WIND_ANGLE){
 const parts=[...staticParts(),...movingParts(lanes,angle,clutch,crank)],R=A.recorder(P);
 for(const p of parts){
  let shapes;
  if(p.spokes){
   const F={o:p.a,a:[1,0,0],u:[0,1,0],v:[0,0,1]},span=length(sub(p.b,p.a)),meta={owner:p.id};
   shapes=[A.ring(F,0,span,7,9,{...meta,name:p.id+'-rim'}),A.ring(F,0,span,1.4,2.2,{...meta,name:p.id+'-hub'}),
     ...wheelSpokes(p.angle??0).map((poly,i)=>A.prism(F,poly,0,span,{...meta,name:p.id+'-spoke-'+i}))];
  }else if(p.teeth){
   const F={o:p.a,a:[1,0,0],u:[0,1,0],v:[0,0,1]},span=length(sub(p.b,p.a)),meta={owner:p.id};
   shapes=[A.ring(F,0,span,p.hole,p.r-.9,{...meta,name:p.id+'-core'})];
   for(let i=0;i<p.teeth;i++){
    const points=[0,1,2,3].map(j=>{const a=(i*3+j)/(p.teeth*3)*TAU+(p.angle??0),r=j===0||j===3?p.r-.9:p.r;return[r*Math.cos(a),r*Math.sin(a)];});
    shapes.push(A.prism(F,points,0,span,{...meta,name:p.id+'-tooth-'+i}));
   }
  }else shapes=[shapeOf(p)];
  R.put({name:p.id,at:center(p),svg:partSvg(p,P),hidden:p.kind==='round'&&length(sub(p.b,p.a))<.00001,shapes:shapes.map(s=>R.solid(s))});
 }
 return {parts,R};
}
const rest=Array.from({length:4},()=>({load:0,ring:0,active:false,signal:false}));
const {R:home,parts:homeParts}=record(rest,0);
const physicalSupport = (R,clutch=1) => [...R.solids.filter(s=>!s.name.startsWith('axle-')&&!s.name.startsWith('belt-')&&!s.name.startsWith('paper-roller-')&&!(s.name.startsWith('feed-shaft')&&s.name!=='feed-shaft-bush')&&s.name!=='clutch'),
 A.disc(frameAlong([-106,-22,75],[1,0,0]),0,205,3.1,{name:'continuous-axle'}),
 A.disc(frameAlong([-71,104,10.45],[1,0,0]),0,8,1.4,{name:'lower-axle-left'}),
 A.disc(frameAlong([63,104,10.45],[1,0,0]),0,8,1.4,{name:'lower-axle-right'}),
 ...[94,104].map(y=>A.disc(frameAlong([-71,y,17],[1,0,0]),0,142,3,{name:'physical-roller-'+y})),
 A.disc(frameAlong([71,104,17],[1,0,0]),0,32,1.4,{name:'physical-feed-shaft'}),
 A.tube(beltPoints(),.35,{name:'physical-belt'}),
 A.ring(frameAlong([-88-(1-clutch)*3,-22,75],[1,0,0]),0,3,3.1,6.5,{name:'physical-clutch'})];
if(process.argv.includes('--probe')){
 for(const load of [0,1.5]){const {R}=record(rest.map(l=>({...l,load})),0);console.log(JSON.stringify({load,...A.supports(physicalSupport(R),[])},null,2));}
 process.exit(0);
}
A.settle(home,P,{step:.25,tolerance:.2,least:.12});
const homeDepth=A.depthOrder(home.items,P,{overlaps:home.settled.overlaps,solved:home.settled.solved});
if(process.argv.includes('--rest'))console.log('dropped',home.settled.solved.dropped.map(d=>({front:home.items[d.front].name,back:home.items[d.back].name,weight:d.weight})));
const keys=Object.fromEntries(home.items.map((p,i)=>[p.name,{key:p.key,center:center(homeParts[i])}]));
let failures=homeDepth.problems.map(p=>({phase:'rest',...p}));
const support=A.supports(physicalSupport(home),[]);failures.push(...support.loose.map(name=>({phase:'support',name})),...support.sunk.map(p=>({phase:'support',...p})));
const states=[...Array.from({length:36},(_,i)=>({name:'revolution-'+i,angle:TAU*i/36,lanes:rest,clutch:1})),
 ...Array.from({length:30},(_,i)=>({name:'winding-'+i,angle:0,lanes:rest,clutch:1,crank:TAU*i/30})),
 ...[.25,.5,.75,1,1.5].map(load=>({name:'contact-'+load,angle:0,lanes:rest.map(p=>({...p,load})),clutch:1})),
 {name:'disengaged',angle:Math.PI/2,lanes:rest,clutch:0}];
// Replay the live evaluator at actual incoming pin contacts as well.
const score=drumScore(deriveSpecimen('4C2A'));
for(const time of [0,.1,.2,.3,.44,.45,1,2,5,10,20,27]){const p=mechanicalPose(score,time);states.push({name:'score-'+time,angle:p.angle,lanes:p.lanes,clutch:p.clutch,crank:p.crankAngle});}
for(const pin of score.pins)for(const offset of [-.035,0]){const p=mechanicalPose(score,.45+pin.entry.at+offset);states.push({name:`event-${pin.entry.index}-${offset<0?'contact':'release'}`,angle:p.angle,lanes:p.lanes,clutch:p.clutch,crank:p.crankAngle});}
if(process.argv.includes('--rest'))states.length=0;
const summary=[], allPairs=[], allStates=[], measured=new Map();
const cacheFile=out+'/ray-measurements.json';
const stamp=createHash('sha256').update([shapeOf,record,staticParts,movingParts,beltPoints,beltSections,wheelSpokes].map(f=>f.toString()).join('')+readFileSync('src/lib/inside-audbhida/reference-motion.ts','utf8')+JSON.stringify(P)).digest('hex');
if(existsSync(cacheFile)){const cache=JSON.parse(readFileSync(cacheFile,'utf8'));if(cache.stamp===stamp)for(const [key,value]of cache.entries)measured.set(key,value);}
// Repeated wheel orientations are the same solid geometry (threefold symmetry).
// Reuse only snapshots equal to 1e-8 world units, far below the .2 audit tolerance.
const signature=parts=>JSON.stringify(parts.map(p=>p.kind==='box'?[p.id,p.x,p.y,p.z,p.w,p.d,p.h,p.radius??0]:[p.id,...p.a,...p.b,p.r,p.hole??0,p.teeth??0,p.spokes??0,
 p.angle===undefined?0:((p.angle%(TAU/(p.teeth??p.spokes??1)))+TAU/(p.teeth??p.spokes??1))%(TAU/(p.teeth??p.spokes??1))].map(v=>typeof v==='number'?Math.round(v*1e8)/1e8:v)));
measured.set(signature(homeParts),home.settled.overlaps);
for(const s of states){
 const {R,parts}=record(s.lanes,s.angle,s.clutch,s.crank),sig=signature(parts),cached=measured.get(sig);
 const overlaps=cached??A.overlapsOf(R.items,P,{step:.35,tolerance:.2,least:.12,skip:(a,b)=>a.hidden||b.hidden});
 if(!cached)measured.set(sig,overlaps);
 const state={label:s.name,shares:{}};
 const byName=new Map(R.items.map(p=>[p.name,p]));
 const crank=orderCrank(parts.filter(p=>CRANK_PARTS.has(p.id)),P).map(p=>byName.get(p.id));
 crank.forEach((p,i)=>state.shares[p.name]=i*.001/view(P)[2]);
 allStates.push(state);allPairs.push(...overlaps.pairs.map(p=>({...p,state})));
 summary.push({phase:s.name,pairs:overlaps.pairs.length,reused:!!cached});
 if(summary.length%10===0)console.log('audited poses',summary.length,'/',states.length);
 if(s.name.startsWith('contact')||s.name==='disengaged'||(s.name.startsWith('winding-')&&Number(s.name.slice(8))<5)){
  const held=A.supports(physicalSupport(R,s.clutch),[]);
  failures.push(...held.loose.map(name=>({phase:s.name,name})),...held.sunk.map(p=>({phase:s.name,...p})));
  // Each coil's endpoints are seated on the fixed anchor and moving tail.
  const tubes=s.lanes.map((p,i)=>A.tube(springPoints(i,p.load),.8/(.8*Math.sqrt(1.6))/2,{name:'return-spring-'+i,owner:'spring-anchor-'+i}));
  const ends=A.terminals(tubes,R.solids,{tolerance:.2});failures.push(...ends.map(p=>({phase:s.name,...p})));
 }
}
const union={pairs:allPairs,least:.12,V:view(P),states:allStates};
const crankIndex=home.items.findIndex(p=>p.name==='axle-0');
const groupIndex=i=>CRANK_PARTS.has(home.items[i].name)?crankIndex:i;
const collapsed={...union,pairs:allPairs.filter(p=>groupIndex(p.a)!==groupIndex(p.b)).map(p=>({...p,a:groupIndex(p.a),b:groupIndex(p.b)}))};
const solved=A.orderKeys(home.items,collapsed);
home.items.forEach((p,i)=>{p.key=solved.keys[groupIndex(i)];keys[p.name].key=p.key;if(CRANK_PARTS.has(p.name)){p.piece=p.name;p.ride=p.name;p.move=[0,0,1];}});
const movingDepth=A.depthOrder(home.items,P,{overlaps:union,solved});failures.push(...movingDepth.problems);
writeFileSync(cacheFile,JSON.stringify({stamp,entries:[...measured]}));
writeFileSync(out+'/mechanical-audit.json',JSON.stringify({support,homeDepth,summary,failures},null,2));
if(process.argv.includes('--write')&&failures.length===0)writeFileSync('src/lib/inside-audbhida/depth-order.ts','/** Anatomy ray-cast order; generated by scripts/audit-inside-audbhida-mechanics.mjs. */\nexport const depthOrder:Record<string,{key:number;center:number[]}>= '+JSON.stringify(keys)+';\n');
console.log(JSON.stringify({parts:homeParts.length,poses:summary.length,unsupported:support.loose.length,sunk:support.sunk.length,depth:homeDepth.problems.length,failures:failures.length,first:failures.slice(0,16)},null,2));
if(failures.length)process.exitCode=1;
