import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {staticParts,movingParts,partSvg,sub,length,mul,add,view,springPoints,CRANK_PARTS} from '../src/lib/inside-audbhida/geometry.ts';
import {projection} from '../src/lib/inside-audbhida/figure.ts';
import {drumScore,machinePose,TAU} from '../src/lib/inside-audbhida/score.ts';
import {deriveSpecimen} from '../src/lib/inside-audbhida/model.ts';
import {frameAlong} from '../src/lib/inside-audbhida/vendor/lathe.mjs';
const skill=process.env.ANATOMY_HOME??join(process.env.USERPROFILE??'C:/Users/himan','.agents/skills/anatomy');
const A=await import(pathToFileURL(join(skill,'kit/audit.mjs')));
const out='.qa/music-box';mkdirSync(out,{recursive:true});
// The low-scale camera preserves the exact azimuth/elevation and world geometry.
// .25px sampling here resolves features at about .25 world units.
const P={...projection('wide'),scale:.8,origin:[0,0]};
function shapeOf(p){
 const meta={name:p.id,ground:p.id==='plinth'};
 if(p.kind==='box')return A.slab({...p,r:Math.min(1.1,p.w/4,p.d/4)},p.z,p.h,meta,4);
 const F=frameAlong(p.a,sub(p.b,p.a)),span=length(sub(p.b,p.a));
 if(p.id.startsWith('lane-ring-')||p.id.startsWith('drum-rim-')){
  const eye=view(P),start=Math.atan2(eye[2],eye[1])-Math.PI/2;
  const arc=(r,reverse)=>Array.from({length:49},(_,i)=>{const a=start+(reverse?48-i:i)/48*Math.PI;return[r*Math.cos(a),r*Math.sin(a)];});
  return A.prism({o:p.a,a:[1,0,0],u:[0,1,0],v:[0,0,1]},[...arc(p.r,false),...arc(p.hole,true)],0,span,meta);
 }
 return A.lathe(F,[[0,p.hole??0],[0,p.r],[span,p.r],[span,p.hole??0]],meta);
}
const center=p=>p.kind==='box'?[p.x+p.w/2,p.y+p.d/2,p.z+p.h/2]:mul(add(p.a,p.b),.5);
function record(lanes,angle,clutch=1){
 const parts=[...staticParts(),...movingParts(lanes,angle,clutch)],R=A.recorder(P);
 for(const p of parts)R.put({name:p.id,at:center(p),svg:partSvg(p,P),hidden:p.kind==='round'&&length(sub(p.b,p.a))<.00001,shapes:[R.solid(shapeOf(p))]});
 return {parts,R};
}
const rest=Array.from({length:4},()=>({load:0,ring:0,active:false,signal:false}));
const {R:home,parts:homeParts}=record(rest,0);
A.settle(home,P,{step:.25,tolerance:.2,least:.12});
const homeDepth=A.depthOrder(home.items,P,{overlaps:home.settled.overlaps,solved:home.settled.solved});
const keys=Object.fromEntries(home.items.map((p,i)=>[p.name,{key:p.key,center:center(homeParts[i])}]));
let failures=homeDepth.problems.map(p=>({phase:'rest',...p}));
const physicalSupport = (R,clutch=1) => [...R.solids.filter(s=>!s.name.startsWith('axle-')&&s.name!=='clutch'), A.disc(frameAlong([-100,-22,87],[1,0,0]),0,191,3.1,{name:'continuous-axle'}),A.ring(frameAlong([-88-(1-clutch)*3,-22,87],[1,0,0]),0,3,3.1,6.5,{name:'physical-clutch'})];
const support=A.supports(physicalSupport(home),[]);failures.push(...support.loose.map(name=>({phase:'support',name})),...support.sunk.map(p=>({phase:'support',...p})));
const states=[...Array.from({length:36},(_,i)=>({name:'revolution-'+i,angle:TAU*i/36,lanes:rest,clutch:1})),
 ...[.25,.5,.75,1,1.05].map(load=>({name:'contact-'+load,angle:0,lanes:rest.map(p=>({...p,load})),clutch:1})),
 {name:'disengaged',angle:Math.PI/2,lanes:rest,clutch:0}];
// Replay the live evaluator at actual incoming pin contacts as well.
const score=drumScore(deriveSpecimen('4C2A'));
for(const time of [0,.1,.3,.44,.45,1,2,5,10,20,27]){const p=machinePose(score,time);states.push({name:'score-'+time,angle:p.angle,lanes:p.lanes,clutch:p.clutch});}
for(const pin of score.pins)for(const offset of [-.035,0]){const p=machinePose(score,.45+pin.entry.at+offset);states.push({name:`event-${pin.entry.index}-${offset<0?'contact':'release'}`,angle:p.angle,lanes:p.lanes,clutch:p.clutch});}
const summary=[], allPairs=[], allStates=[];
for(const s of states){
 const {R}=record(s.lanes,s.angle,s.clutch);
 const overlaps=A.overlapsOf(R.items,P,{step:.35,tolerance:.2,least:.12,skip:(a,b)=>a.hidden||b.hidden});
 const state={label:s.name,shares:{}};
 const crank=R.items.filter(p=>CRANK_PARTS.has(p.name)).sort((a,b)=>a.key-b.key);
 crank.forEach((p,i)=>state.shares[p.name]=i*.001/view(P)[2]);
 allStates.push(state);allPairs.push(...overlaps.pairs.map(p=>({...p,state})));
 summary.push({phase:s.name,pairs:overlaps.pairs.length});
 if(summary.length%10===0)console.log('audited poses',summary.length,'/',states.length);
 if(s.name.startsWith('contact')||s.name==='disengaged'){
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
writeFileSync(out+'/mechanical-audit.json',JSON.stringify({support,homeDepth,summary,failures},null,2));
if(process.argv.includes('--write')&&failures.length===0)writeFileSync('src/lib/inside-audbhida/depth-order.ts','/** Anatomy ray-cast order; generated by scripts/audit-inside-audbhida-mechanics.mjs. */\nexport const depthOrder:Record<string,{key:number;center:number[]}>= '+JSON.stringify(keys)+';\n');
console.log(JSON.stringify({parts:homeParts.length,poses:summary.length,unsupported:support.loose.length,sunk:support.sunk.length,depth:homeDepth.problems.length,failures:failures.length,first:failures.slice(0,16)},null,2));
if(failures.length)process.exitCode=1;
