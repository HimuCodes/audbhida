import { createGarden, feedGarden, type BranchNode } from '../garden.ts';
import { createEcology, feedGlyphs } from '../glyph-events.ts';
import type { SignalEvent } from '../generator.ts';
import type { SignalState } from '../store.ts';
import { normalizeSeed, stream } from '../prng.ts';
import { blueSpring, flowerPigments } from './palettes.js';
import { branchCurve } from '../curves.ts';

export interface InkRun { id:string; nodes:number[]; born:number; duration:number; }
export interface InkOrgan {
  id:string; kind:'leaf'|'bud'|'flower'|'wash'|'grain'; node:number;
  born:number; duration:number; angle:number; length:number; width:number;
  color:string; opacity:number; exposure?:'current'|'recent'|'ghost';
  anchor?:{x:number;y:number}; sourceId?:string;
  flowerKind?:'open'|'cup'|'cluster'|'spray'; opening?:number; musicalEnergy?:number; role?:'anchor'|'companion'|'satellite'; life?:number; focus?:number;
}
export interface InkEcho { id:string; runId:string; born:number; life:number; dx:number; dy:number; opacity:number; }
interface Site {
  node:number; generation:number; kind:'leaf'|'bud'|'flower'; born:number; leafBorn:number;
  motif?:string; returns:number; support:number; lastCycle:number; colorIndex:number;
  bloomBorn?:number; bloomLifetime?:number; bloomEnergy?:number; supportEnergy?:number; lean?:number;
}
const clamp=(value:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,value));
const organLimit=96, accentLimit=24, memoryLimit=4, recentLimit=512, recentSeconds=120;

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
  const garden=createGarden(seed,requestedCap),ecology=createEcology(seed,options.glyphCap??16);
  const runs:InkRun[]=[],sites:Site[]=[];
  let organs:InkOrgan[]=[],afterimages:InkOrgan[]=[],accents:InkOrgan[]=[];
  let revision=0,events=0,flowerBirths=0,lastAt=0,newest=-Infinity,retiredBefore=-Infinity;
  let lastShoot=-Infinity,lastEcho=-Infinity,lastTransition=-Infinity,lastAccent=-Infinity,activeSite:Site|undefined;
  const motifReturns=new Map<string,{cycle:number;count:number;siteNode?:number}>(), echoes:InkEcho[]=[];
  const seen=new Map<string,number>();
  const retiredSequence={input:-1,score:-1};
  let steering:{x:number;y:number;until:number;remaining:number}|undefined;
  const compact=()=>requestedCap<=420;
  const flowerLimit=()=>compact()?7:9;
  const siteLimit=()=>compact()?24:32;
  const motifLimit=128;
  // Keep the musical territories, but give this drawing quiet outer margins.
  for(const target of garden.attractors){target.x=190+(target.x-85)/845*640;target.y=90+(target.y-45)/390*300;}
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
      const born=garden.nodes.length*2.1;
      const node:BranchNode={...p,parent,angle,thickness:trunk?2.7-indices.length*.22:1.55,
        born,duration:garden.nodes.length===0?0:2.1,energy:.5,layer:trunk?'body':'pulse',eventId:id,children:0,trunk,curvature:.75};
      if(from)from.children++;
      garden.nodes.push(node);parent=garden.nodes.length-1;indices.push(parent);
    }
    runs.push({id,nodes:indices,born:0,duration:20});
    return parent!;
  }
  garden.trunk=seedPath('seed:A',A,null,true);
  seedPath('seed:B',[point(541,427),point(627,370),point(678,335)],2,false);
  seedPath('seed:C',[point(386,291),point(355,283)],3,false);

  const siteMarks=(site:Site):InkOrgan[]=>{
    const random=stream(seed,'ink-organ',`${site.node}:${site.generation}`),leafRandom=stream(seed,'ink-leaf',site.node),node=garden.nodes[site.node];
    const leafAnchor=node.parent===null?undefined:branchCurve(garden.nodes[node.parent],node,.76).end;
    const common={node:site.node,born:site.born,duration:2,
      color:site.kind==='leaf'?blueSpring.moss:blueSpring.blush,opacity:site.kind==='flower'?.82:.62};
    const foliage=stream(seed,'ink-foliage',site.node),grown=site.node>=10;
    const sides=!grown||foliage()>.4?[-1,1]:[foliage()<.5?-1:1];
    const leaves=sides.map((side,i)=>({
      node:site.node,born:site.leafBorn,duration:2,opacity:.62,id:`site:${site.node}:leaf:${i}`,kind:'leaf' as const,
      anchor:leafAnchor,
      angle:node.angle+side*(.7+leafRandom()*.25)+(grown?(foliage()-.5)*.3:0),
      length:((site.node<10?28:15)+leafRandom()*14)*(grown?.8+foliage()*.4:1),
      width:((site.node<10?12:8)+leafRandom()*7)*(grown?.75+foliage()*.4:1),
      color:side<0?blueSpring.moss:blueSpring.cyan,
    }));
    if(site.kind==='leaf')return leaves;
    if(site.kind==='bud')return [{...common,id:`site:${site.node}:${site.generation}:bud`,kind:'bud',
      angle:node.angle,length:13,width:9},...leaves];
    const returning=site.generation>0&&site.generation%2===1;
    // The three named pigments - blush, washed blue, pollen - are the flower's
    // public read. Each one opens as a full head, at a size that still reads
    // as a flower inside the small homepage specimen.
    // Blue and pollen keep a smaller hierarchy than blush, but need enough
    // petal area after the homepage's portrait projection and downsampling.
    const length=(site.node===4?96:site.node===7?90:site.node===9?86:34+random()*12)*(returning&&[4,7,9].includes(site.node)?1.08:1);
    const role:InkOrgan['role']=site.node===4?'anchor':site.node===7||site.node===9?'companion':'satellite';
    const palette=flowerPigments?.[(site.colorIndex+(site.node>=10?site.generation*3:0))%flowerPigments.length]??blueSpring.blush;
    // A separate addressed stream preserves growth/music randomness and donor identity.
    const family=stream(seed,'ink-botanical-family',site.motif??`site:${site.node}`);
    const flowerKind:NonNullable<InkOrgan['flowerKind']>=site.node===4?'open':site.node===7?'cup':site.node===9?'cluster':(['open','cup','cluster','spray'] as const)[Math.floor(family()*4)];
    const energy=site.bloomEnergy??.5;
    const flower={...common,opacity:.76+energy*.13,id:`site:${site.node}:${site.generation}:flower`,kind:'flower' as const,
      angle:node.angle+(random()-.5)*.5+(site.lean??0),length,width:length*.93,color:palette,
      flowerKind,musicalEnergy:energy,opening:flowerKind==='cup'?.5+energy*.28:.82+energy*.18,role,focus:role==='anchor'?1.16:role==='companion'?1.06:1,
      born:site.bloomBorn??site.born,duration:8.5-energy*2.5};
    return [...leaves,flower];
  };
  function refreshOrgans(){organs=sites.flatMap(siteMarks).slice(0,organLimit);}
  function remember(organ:InkOrgan,at:number){
    const random=stream(seed,'ink-afterimage',organ.id);
    afterimages.push({...organ,id:`${organ.id}:memory`,sourceId:organ.sourceId??`${seed}:${organ.id}`,
      born:at,duration:.9,life:25+random()*15,exposure:'ghost',opacity:organ.opacity*.55,
      anchor:{x:garden.nodes[organ.node].x+(random()-.5)*8,y:garden.nodes[organ.node].y+(random()-.5)*8}});
    if(afterimages.length>memoryLimit)afterimages.splice(0,afterimages.length-memoryLimit);
  }
  function addSite(node:number,at:number,kind:Site['kind']='leaf'){
    if(sites.some(site=>site.node===node))return;
    if(sites.length>=siteLimit()){
      const candidates=sites.filter(site=>site.kind==='leaf'&&at-site.born>5).sort((a,b)=>a.born-b.born);
      if(!candidates.length)return;
      sites.splice(sites.indexOf(candidates[0]),1);
    }
    const colour=stream(seed,'ink-site-colour',node);
    const neighbour=node>=10&&sites.length&&colour()<.55?sites.reduce((best,site)=>{
      const target=garden.nodes[node],a=garden.nodes[site.node],b=garden.nodes[best.node];
      return Math.hypot(target.x-a.x,target.y-a.y)<Math.hypot(target.x-b.x,target.y-b.y)?site:best;
    }):undefined;
    const colorIndex=node===4?0:node===7?1:node===9?2:neighbour?neighbour.colorIndex:Math.floor(colour()*flowerPigments.length);
    sites.push({node,generation:0,kind,born:at,leafBorn:at,returns:0,support:0,lastCycle:-1,colorIndex});
  }
  for(const node of [2,3,6,8])addSite(node,garden.nodes[node].born+garden.nodes[node].duration);
  for(const node of [4,7,9])addSite(node,Math.max(20,garden.nodes[node].born+garden.nodes[node].duration),'bud');
  refreshOrgans();

  function ageSites(at:number){
    for(const site of sites){
      if(site.kind==='flower'&&site.bloomBorn!==undefined&&at-site.bloomBorn>=(site.bloomLifetime??48)){
        if((site.node===4||site.node===7||site.node===9)&&site.generation%2===0){
          const donor=siteMarks(site).find(mark=>mark.kind==='flower');
          if(donor)remember(donor,at);
        }
        site.kind='leaf';site.born=at;site.generation++;site.bloomBorn=undefined;site.bloomLifetime=undefined;site.bloomEnergy=undefined;site.supportEnergy=0;site.returns=0;
      }
    }
    afterimages=afterimages.filter(mark=>at-mark.born<(mark.life??35));
    accents=accents.filter(mark=>at-mark.born<4);
    refreshOrgans();
  }
  function motifCycle(id:string,at:number){
    const score=/^score:(\d+):/.exec(id);
    return score?Math.floor(Number(score[1])/16):Math.floor(at/3);
  }
  const diameter=(site:Site)=>(site.node===4?96:site.node===7?90:site.node===9?86:46)*(site.generation>0&&site.generation%2===1&&[4,7,9].includes(site.node)?1.08:1);
  function fitsBloom(site:Site){
    const node=garden.nodes[site.node];
    return sites.every(other=>other.kind!=='flower'||other===site||
      Math.hypot(node.x-garden.nodes[other.node].x,(node.y-garden.nodes[other.node].y)*1.5)>(diameter(site)+diameter(other))*.32+6);
  }
  function noteOccurrence(event:SignalEvent,at:number,id:string){
    if(event.layer==='body'&&activeSite){
      activeSite.support++;
      activeSite.supportEnergy=(activeSite.supportEnergy??0)*.7+clamp(event.velocity,0,1)*.3;
    }
    if(!event.motif)return{site:activeSite,returned:false,mature:false};
    const cycle=motifCycle(id,at),previous=motifReturns.get(event.motif);
    if(previous){motifReturns.delete(event.motif);motifReturns.set(event.motif,previous);}
    const returned=!!previous&&previous.cycle!==cycle;
    const nextCount=returned?previous!.count+1:previous?.count??1;
    if(previous?.cycle===cycle)return{site:activeSite,returned:false,mature:nextCount>=2};
    const available=sites.filter(candidate=>candidate.kind!=='flower'&&
      at>=candidate.leafBorn&&at>=garden.nodes[candidate.node].born+garden.nodes[candidate.node].duration&&fitsBloom(candidate));
    // A related return stays with an unfinished bud; after opening it visits a
    // different attached site. Persistent flowers cannot monopolise the motif.
    const existing=sites.find(candidate=>candidate.node===previous?.siteNode);
    let site=existing?.kind==='bud'&&available.includes(existing)?existing:undefined;
    site??=available.filter(candidate=>candidate.kind==='bud').sort((a,b)=>a.leafBorn-b.leafBorn)[0];
    // Leave room for a remembered head, then let the established flower sites
    // return before the drawing spends a whole minute with only tiny blossoms.
    site??=available.find(candidate=>[4,7,9].includes(candidate.node)&&candidate.generation>0&&at-candidate.born>=18);
    site??=available.filter(candidate=>candidate.motif===event.motif).sort((a,b)=>a.born-b.born)[0];
    site??=available.filter(candidate=>!candidate.motif).sort((a,b)=>a.generation-b.generation||a.leafBorn-b.leafBorn)[0];
    site??=available.sort((a,b)=>a.born-b.born)[0];
    motifReturns.set(event.motif,{cycle,count:nextCount,siteNode:site?.node});
    while(motifReturns.size>motifLimit){
      const protectedMotifs=new Set(sites.map(candidate=>candidate.motif).filter((value):value is string=>!!value));
      const evict=[...motifReturns.keys()].find(key=>!protectedMotifs.has(key));
      if(evict===undefined)break;
      motifReturns.delete(evict);
    }
    if(!site)return{site:activeSite,returned,mature:nextCount>=2};
    site.motif=event.motif;activeSite=site;
    if(returned&&site.lastCycle!==cycle)site.returns++;
    site.lastCycle=cycle;
    if(returned&&site.returns>=1&&site.support>=1&&site.kind!=='flower'&&at-lastTransition>=(at<60?8:6)&&
      at>=25&&at-site.born>=(site.kind==='bud'?5:14)&&
      sites.filter(candidate=>candidate.kind==='flower').length<flowerLimit()){
      if(site.kind==='leaf')site.kind='bud';
      else if(site.kind==='bud'){
        site.kind='flower';site.bloomBorn=at;
        // Capture the accepted musical passage once: later notes cannot repaint
        // this flower or its eventual remembered impression.
        site.bloomEnergy=clamp(clamp(event.velocity,0,1)*.65+(site.supportEnergy??0)*.35,0,1);
        site.bloomLifetime=([4,7,9].includes(site.node)?80:110)+stream(seed,'ink-bloom-life',`${site.node}:${site.generation}`)()*40;
        site.lean=garden.wind*.12;
        flowerBirths++;
      }
      site.born=at;site.returns=0;lastTransition=at;refreshOrgans();
    }
    return{site,returned,mature:nextCount>=2};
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
    get echoes(){return echoes;},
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
      if(at<0){revision++;return true;}
      ageSites(at);
      const occurrence=noteOccurrence(event,at,id);
      if(event.anchor&&(event.plant||event.intent)){
        const anchor={x:clamp(event.anchor.x,35,960),y:clamp(event.anchor.y,35,445)};
        steering={...anchor,until:at+5,remaining:3};
        garden.attractors.unshift({...anchor,reached:false});garden.attractors.length=Math.min(72,garden.attractors.length);
      }
      const moving=event.intent==='vector'&&event.gesture==='move';
      let growthEvent=event;
      const guidedPulse=!event.anchor&&!moving&&!!steering&&steering.until>=at&&steering.remaining>0&&event.layer==='pulse';
      if(guidedPulse)growthEvent={...event,anchor:{x:steering!.x,y:steering!.y}};
      const before=garden.nodes.length,leavesBefore=garden.leaves.length;
      const motifReady=!!event.motif&&occurrence.mature;
      const canShoot=at>=24&&at-lastShoot>=18&&occurrence.returned&&motifReady&&(occurrence.site?.support??0)>=1&&event.layer==='pulse'||
        !!event.plant&&!!event.anchor&&event.layer==='pulse'||
        guidedPulse;
      if(event.layer==='air')feedGarden(garden,event,at,state);
      if(event.layer==='body'){
        const limit=garden.cap;garden.cap=garden.nodes.length;
        feedGarden(garden,event,at,state);garden.cap=limit;
      }
      if(!moving&&canShoot){
        const quietEvent={...growthEvent,velocity:Math.min(.28,growthEvent.velocity),duration:Math.min(.28,growthEvent.duration)};
        feedGarden(garden,quietEvent,at,state);lastShoot=at;
        for(let index=before;index<garden.nodes.length;index++){
          garden.nodes[index].born=at+(index-before)*.45;garden.nodes[index].duration=.45;
        }
        if(guidedPulse&&garden.nodes.length>before)steering!.remaining--;
      }
      // The workbench's matureBloom has a lifetime cap of two/three. Suppress
      // it here only; this organism renews attached organ sites independently.
      const glyphOrdinal=ecology.events;
      const meaningful=event.gesture||event.intent||event.plant||event.layer!=='pulse'||
        occurrence.returned&&event.step%16===0;
      if(meaningful)feedGlyphs(ecology,garden,growthEvent,at,{...state,memory:0});
      if(meaningful&&event.anchor&&garden.nodes.length===before){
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
      if(occurrence.returned&&at>=35&&at-lastEcho>=18){
        const donor=runs.find(run=>run.nodes.includes(occurrence.site?.node??garden.trunk));
        if(donor){echoes.push({id:`echo:${id}`,runId:donor.id,born:at,life:6,dx:.9,dy:-.7,opacity:.2});
          if(echoes.length>3)echoes.shift();lastEcho=at;}
      }
      for(const leaf of garden.leaves.slice(leavesBefore))addSite(leaf.node,leaf.born);
      if(garden.leaves.length>organLimit)garden.leaves.splice(0,garden.leaves.length-organLimit);
      const memoryKeys=Object.keys(garden.memory);for(const key of memoryKeys.slice(0,Math.max(0,memoryKeys.length-128)))delete garden.memory[key];
      // Wet response remains audible/visible after topology reaches its budget;
      // the sparse accents are replaced, never baked repeatedly onto the paper.
      if(event.plant||event.intent||event.layer==='body'&&at>=30&&at-lastAccent>=18){accent(growthEvent,at,id);lastAccent=at;}
      echoes.splice(0,echoes.length,...echoes.filter(echo=>at-echo.born<echo.life));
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
      let attachmentError=0;
      for(const [index,node]of garden.nodes.entries()){
        if(![node.x,node.y,node.angle].every(Number.isFinite)){attachmentError++;continue;}
        if(index===0){if(node.parent!==null)attachmentError++;continue;}
        if(!Number.isInteger(node.parent)||node.parent===null||node.parent<0||node.parent>=index){attachmentError++;continue;}
        const curve=branchCurve(garden.nodes[node.parent],node);
        // Endpoint comparison allows sub-millipixel floating point drift.
        const parent=garden.nodes[node.parent];
        if(![curve.start.x,curve.start.y,curve.c1.x,curve.c1.y,curve.c2.x,curve.c2.y,curve.end.x,curve.end.y].every(Number.isFinite)||
          Math.hypot(curve.start.x-parent.x,curve.start.y-parent.y)>.001||
          Math.hypot(curve.end.x-node.x,curve.end.y-node.y)>.001)attachmentError++;
      }
      for(const mark of [...organs,...afterimages,...accents]){
        if(!Number.isInteger(mark.node)||mark.node<0||mark.node>=garden.nodes.length){attachmentError++;continue;}
        if(mark.anchor&&(!Number.isFinite(mark.anchor.x)||!Number.isFinite(mark.anchor.y))){attachmentError++;continue;}
        if(mark.kind==='leaf'&&mark.exposure!=='ghost'){
          const node=garden.nodes[mark.node];
          if(node.parent===null||mark.anchor===undefined){attachmentError++;continue;}
          if(!Number.isInteger(node.parent)||node.parent<0||node.parent>=garden.nodes.length){attachmentError++;continue;}
          const expected=branchCurve(garden.nodes[node.parent],node,.76).end;
          if(Math.hypot(expected.x-mark.anchor.x,expected.y-mark.anchor.y)>.001)attachmentError++;
        }else if((mark.kind==='bud'||mark.kind==='flower')&&mark.exposure!=='ghost'&&mark.anchor){
          const node=garden.nodes[mark.node];
          if(Math.hypot(node.x-mark.anchor.x,node.y-mark.anchor.y)>.001)attachmentError++;
        }
      }
      return{seed,nodes:garden.nodes.length,nodeCount:garden.nodes.length,segments:garden.nodes.length-1,eventCount:events,runCount:runs.length,
        leafCount:organs.filter(mark=>mark.kind==='leaf').length,budCount:organs.filter(mark=>mark.kind==='bud').length,
        flowerCount:organs.filter(mark=>mark.kind==='flower').length,flowerBirths,afterimageCount:afterimages.length,
        accentCount:accents.filter(mark=>at-mark.born<4).length,glyphCount:ecology.glyphs.filter(glyph=>at-glyph.born<glyph.lifetime).length,
        heldCount:ecology.glyphs.filter(glyph=>glyph.held&&at-glyph.born<glyph.lifetime).length,
        seenCount:seen.size,motifReturnCount:motifReturns.size,motifReturnCap:motifLimit,
        siteMotifCount:new Set(sites.map(site=>site.motif).filter(Boolean)).size,
        protectedMotifReturnCount:new Set(sites.map(site=>site.motif).filter((motif):motif is string=>!!motif&&motifReturns.has(motif))).size,
        attachmentError,requestedCap,nodeCap:garden.cap,revision};
    },
  };
  return model;
}
export type InkGarden=ReturnType<typeof createInkGarden>;
