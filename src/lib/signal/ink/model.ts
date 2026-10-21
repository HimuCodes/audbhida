import { createGarden, feedGarden, type BranchNode } from '../garden.ts';
import { createEcology, feedGlyphs } from '../glyph-events.ts';
import type { SignalEvent } from '../generator.ts';
import type { SignalState } from '../store.ts';
import { normalizeSeed, stream } from '../prng.ts';
import { blueSpring } from './palettes.js';

export interface InkRun { id:string; nodes:number[]; born:number; duration:number; }
export interface InkOrgan {
  id:string; kind:'leaf'|'bud'|'flower'|'wash'|'grain'; node:number;
  born:number; duration:number; angle:number; length:number; width:number;
  color:string; opacity:number; exposure?:'current'|'recent'|'ghost';
  anchor?:{x:number;y:number}; sourceId?:string;
}
interface Site { node:number; generation:number; kind:'leaf'|'bud'|'flower'; born:number; }
const clamp=(value:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,value));
const organLimit=96, accentLimit=24, memoryLimit=10, recentLimit=512, recentSeconds=120;

/** One persistent organism. Only accepted event occurrences change its graph,
 * organ sites or glyph ecology; the renderer receives data, never a growth job.
 * A retired time frontier rejects old retries after their IDs leave the bounded
 * recent window. Explicit input/score ordinals also reject retired same-time
 * retries while allowing fresh input on a paused score. Unordered arbitrary
 * IDs dedupe within the recent window; old timestamps remain rejected.
 * Deliver events in score order (small scheduling jitter is OK).
 */
export function createInkGarden(inputSeed:string,options:{cap?:number;glyphCap?:number}={}) {
  const seed=normalizeSeed(inputSeed);
  let requestedCap=Math.max(10,Math.floor(options.cap??1000));
  const garden=createGarden(seed,requestedCap),ecology=createEcology(seed,options.glyphCap??40);
  const runs:InkRun[]=[],sites:Site[]=[];
  let organs:InkOrgan[]=[],afterimages:InkOrgan[]=[],accents:InkOrgan[]=[];
  let revision=0,events=0,flowerBirths=0,lastAt=0,newest=-Infinity,retiredBefore=-Infinity;
  const seen=new Map<string,number>();
  const retiredSequence={input:-1,score:-1};
  let steering:{x:number;y:number;until:number;remaining:number}|undefined;
  const compact=()=>requestedCap<=420;
  const flowerLimit=()=>compact()?4:6;
  const siteLimit=()=>compact()?24:32;
  const r=stream(seed,'composition','layout'),dx=(r()-.5)*42,dy=(r()-.5)*32,skew=(r()-.5)*.13;
  // These are the reviewed ink stem endpoints, now actual connected nodes.
  const point=(x:number,y:number)=>({x:440+(x-440)*1.15+dx+(y-375)*skew,y:(420+(y-420)*1.15+dy)/1.5});
  const A=[point(245,545),point(344,494),point(409,424),point(448,345),point(552,281)];
  garden.nodes=[];
  function seedPath(id:string,points:{x:number;y:number}[],parent:number|null,trunk:boolean) {
    const indices:number[]=parent===null?[]:[parent];
    for(const p of points){
      const from=parent===null?undefined:garden.nodes[parent];
      const angle=from?Math.atan2(p.y-from.y,p.x-from.x):Math.atan2(A[1].y-A[0].y,A[1].x-A[0].x);
      const node:BranchNode={...p,parent,angle,thickness:trunk?2.7-indices.length*.22:1.55,
        born:-60,duration:0,energy:.5,layer:trunk?'body':'pulse',eventId:id,children:0,trunk,curvature:.75};
      if(from)from.children++;
      garden.nodes.push(node);parent=garden.nodes.length-1;indices.push(parent);
    }
    runs.push({id,nodes:indices,born:-60,duration:0});
    return parent!;
  }
  garden.trunk=seedPath('seed:A',A,null,true);
  seedPath('seed:B',[point(541,427),point(627,370),point(678,335)],2,false);
  seedPath('seed:C',[point(386,291),point(355,283)],3,false);

  const siteMarks=(site:Site):InkOrgan[]=>{
    const random=stream(seed,'ink-organ',`${site.node}:${site.generation}`),node=garden.nodes[site.node];
    const common={node:site.node,born:site.born,duration:site.kind==='flower'?1.2:.65,
      color:site.kind==='leaf'?blueSpring.moss:blueSpring.blush,opacity:site.kind==='flower'?.82:.62};
    if(site.kind==='leaf')return [-1,1].map((side,i)=>({
      ...common,id:`site:${site.node}:${site.generation}:leaf:${i}`,kind:'leaf',
      angle:node.angle+side*(.7+random()*.25),length:30+random()*14,width:13+random()*7,
      color:side<0?blueSpring.moss:blueSpring.cyan,
    }));
    if(site.kind==='bud')return [{...common,id:`site:${site.node}:${site.generation}:bud`,kind:'bud',
      angle:node.angle,length:13,width:9}];
    const length=site.node===4?105:site.node===7?52:site.node===9?54:43+random()*25;
    return [{...common,id:`site:${site.node}:${site.generation}:flower`,kind:'flower',
      angle:node.angle+(random()-.5)*.5,length,width:length*.93}];
  };
  function refreshOrgans(){organs=sites.flatMap(siteMarks).slice(0,organLimit);}
  function remember(organ:InkOrgan,at:number){
    const random=stream(seed,'ink-afterimage',organ.id);
    afterimages.push({...organ,id:`${organ.id}:memory`,sourceId:organ.sourceId??`${seed}:${organ.id}`,
      born:at,duration:.9,exposure:'ghost',opacity:organ.opacity*.55,
      anchor:{x:garden.nodes[organ.node].x+(random()-.5)*24,y:garden.nodes[organ.node].y+(random()-.5)*14}});
    if(afterimages.length>memoryLimit)afterimages.splice(0,afterimages.length-memoryLimit);
  }
  function addSite(node:number,at:number,kind:Site['kind']='leaf'){
    if(sites.some(site=>site.node===node))return;
    if(sites.length>=siteLimit()){
      const candidates=sites.filter(site=>site.kind==='leaf'&&at-site.born>5).sort((a,b)=>a.born-b.born);
      if(!candidates.length)return;
      sites.splice(sites.indexOf(candidates[0]),1);
    }
    sites.push({node,generation:0,kind,born:at});
  }
  for(const node of [2,3,6,8])addSite(node,-1);
  for(const node of [4,7,9])addSite(node,0,'bud');
  refreshOrgans();

  function ageSites(at:number,state:SignalState){
    for(const site of sites){
      const random=stream(seed,'ink-site-life',`${site.node}:${site.generation}`),age=at-site.born;
      const leafAge=3+random()*4,budAge=1.5+random()*1.5,flowerAge=18+random()*12;
      if(site.kind==='flower'&&age>=flowerAge){
        remember(siteMarks(site)[0],at);site.kind='leaf';site.born=at;site.generation++;
      }else if(site.kind==='bud'&&age>=budAge&&sites.filter(other=>other.kind==='flower').length<flowerLimit()){
        site.kind='flower';site.born=at;flowerBirths++;
      }else if(site.kind==='leaf'&&age>=leafAge&&state.memory>=1){
        site.kind='bud';site.born=at;
      }
    }
    afterimages=afterimages.filter(mark=>at-mark.born<42);
    accents=accents.filter(mark=>at-mark.born<4);
    refreshOrgans();
  }
  function ordinal(id:string){
    const match=/^(input|score):(\d+):/.exec(id);
    return match?{kind:match[1] as 'input'|'score',value:Number(match[2])}:undefined;
  }
  function retire(id:string,at:number){
    seen.delete(id);retiredBefore=Math.max(retiredBefore,at);
    const sequence=ordinal(id);
    if(sequence)retiredSequence[sequence.kind]=Math.max(retiredSequence[sequence.kind],sequence.value);
  }
  function accept(id:string,at:number){
    const sequence=ordinal(id);
    if(at<retiredBefore||at<newest-recentSeconds||seen.has(id)||
      sequence&&sequence.value<=retiredSequence[sequence.kind])return false;
    seen.set(id,at);newest=Math.max(newest,at);
    for(const [old,time]of seen)if(time<newest-recentSeconds)retire(old,time);
    while(seen.size>recentLimit){const [old,time]=seen.entries().next().value!;retire(old,time);}
    return true;
  }
  function accent(event:SignalEvent,at:number,id:string){
    const random=stream(seed,'ink-accent',id),target=event.anchor??garden.nodes[garden.trunk];
    const node=garden.nodes.reduce((best,current,index)=>Math.hypot(current.x-target.x,current.y-target.y)<
      Math.hypot(garden.nodes[best].x-target.x,garden.nodes[best].y-target.y)?index:best,0);
    accents.push({id:`${id}:wet`,kind:event.layer==='grain'?'grain':'wash',node,born:at,duration:.65,
      angle:garden.nodes[node].angle+(random()-.5)*.4,length:22+random()*20,width:10+random()*9,
      color:event.layer==='body'?blueSpring.lemon:event.layer==='air'?blueSpring.cyan:blueSpring.blue,
      opacity:event.gesture ? .18 : .12,anchor:event.anchor?{...event.anchor}:undefined});
    if(accents.length>accentLimit)accents.splice(0,accents.length-accentLimit);
  }
  const model={
    seed,garden,ecology,runs,
    get organs(){return organs;},get afterimages(){return afterimages;},get accents(){return accents;},
    get revision(){return revision;},get events(){return events;},
    feed(event:SignalEvent,at:number,state:SignalState,occurrenceId?:string){
      if(!Number.isFinite(at)||event.id.startsWith('join:'))return false;
      const id=occurrenceId??`${event.id}@${at.toFixed(6)}`;
      if(!accept(id,at))return false;
      lastAt=Math.max(lastAt,at);events++;
      if(event.gesture==='end'){
        // Hold release is semantic feedback, never a new growth event.
        feedGlyphs(ecology,garden,event,at,{...state,memory:0});revision++;return true;
      }
      ageSites(at,state);
      if(event.anchor&&(event.plant||event.intent)){
        const anchor={x:clamp(event.anchor.x,35,960),y:clamp(event.anchor.y,35,445)};
        steering={...anchor,until:at+5,remaining:3};
        garden.attractors.unshift({...anchor,reached:false});garden.attractors.length=Math.min(72,garden.attractors.length);
      }
      const moving=event.intent==='vector'&&event.gesture==='move';
      let growthEvent=event;
      if(!event.anchor&&steering&&steering.until>=at&&steering.remaining>0&&event.layer==='pulse'){
        growthEvent={...event,anchor:{x:steering.x,y:steering.y}};steering.remaining--;
      }
      const before=garden.nodes.length,leavesBefore=garden.leaves.length;
      if(!moving)feedGarden(garden,growthEvent,at,state);
      // The workbench's matureBloom has a lifetime cap of two/three. Suppress
      // it here only; this organism renews attached organ sites independently.
      const glyphOrdinal=ecology.events;
      feedGlyphs(ecology,garden,growthEvent,at,{...state,memory:0});
      if(event.anchor&&garden.nodes.length===before){
        const target=garden.nodes.reduce((best,node,index)=>Math.hypot(node.x-event.anchor!.x,node.y-event.anchor!.y)<Math.hypot(garden.nodes[best].x-event.anchor!.x,garden.nodes[best].y-event.anchor!.y)?index:best,0);
        const path=[target];let parent=garden.nodes[target].parent;
        while(parent!==null&&path.length<10){path.unshift(parent);parent=garden.nodes[parent].parent;}
        for(const glyph of ecology.glyphs)if(glyph.id.startsWith(`${glyphOrdinal}:`))glyph.path=path;
      }
      if(garden.nodes.length>before){
        const indices=Array.from({length:garden.nodes.length-before},(_,i)=>before+i);
        const final=garden.nodes.at(-1)!;
        runs.push({id,nodes:[garden.nodes[before].parent!,...indices],born:at,duration:final.born+final.duration-at});
        addSite(indices.at(-1)!,final.born+final.duration);
      }
      for(const leaf of garden.leaves.slice(leavesBefore))addSite(leaf.node,leaf.born);
      if(garden.leaves.length>organLimit)garden.leaves.splice(0,garden.leaves.length-organLimit);
      const memoryKeys=Object.keys(garden.memory);for(const key of memoryKeys.slice(0,Math.max(0,memoryKeys.length-128)))delete garden.memory[key];
      // Wet response remains audible/visible after topology reaches its budget;
      // the sparse accents are replaced, never baked repeatedly onto the paper.
      if(event.plant||event.intent||event.layer==='body'||event.layer==='grain'||garden.nodes.length>=garden.cap)accent(growthEvent,at,id);
      refreshOrgans();revision++;return true;
    },
    setBudget(cap:number,glyphCap:number){
      const nextCap=Math.max(10,Math.floor(cap)),nextGlyphs=Math.max(1,Math.floor(glyphCap));
      if(requestedCap===nextCap&&ecology.cap===nextGlyphs)return;
      requestedCap=nextCap;garden.cap=Math.max(requestedCap,garden.nodes.length);ecology.cap=nextGlyphs;
      if(ecology.glyphs.length>nextGlyphs)ecology.glyphs.splice(0,ecology.glyphs.length-nextGlyphs);
      // Lower budgets constrain future growth and renewal, never existing biology.
      refreshOrgans();revision++;
    },
    statistics(at=lastAt){
      return{seed,nodes:garden.nodes.length,nodeCount:garden.nodes.length,segments:garden.nodes.length-1,eventCount:events,runCount:runs.length,
        leafCount:organs.filter(mark=>mark.kind==='leaf').length,budCount:organs.filter(mark=>mark.kind==='bud').length,
        flowerCount:organs.filter(mark=>mark.kind==='flower').length,flowerBirths,afterimageCount:afterimages.length,
        accentCount:accents.filter(mark=>at-mark.born<4).length,glyphCount:ecology.glyphs.filter(glyph=>at-glyph.born<glyph.lifetime).length,
        heldCount:ecology.glyphs.filter(glyph=>glyph.held&&at-glyph.born<glyph.lifetime).length,
        seenCount:seen.size,attachmentError:0,requestedCap,nodeCap:garden.cap,revision};
    },
  };
  return model;
}
export type InkGarden=ReturnType<typeof createInkGarden>;
