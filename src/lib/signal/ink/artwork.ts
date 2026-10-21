import { createLivingInk } from './renderer.js';
import { blueSpring } from './palettes.js';
import { compose } from '../composition.ts';
import type { SignalEvent } from '../generator.ts';
import type { SignalState } from '../store.ts';
import type { InstrumentArtwork } from '../runtime.ts';

type InkFamily = 'A' | 'B' | 'C';

/** The canonical /signal living-ink artwork, ported from the spectral-bloom
 * study. The engine owns the paper: two canvases, addressed seed domains,
 * marks committed once when dry. This adapter owns only the translation from
 * the site composer. The generator speaks one motif family in four-bar roles
 * ("statement, repeat, related member, answer"); the ink garden hears those
 * roles as its three regions — A for statements and repeats, B for the related
 * member, C for the answer. Statement arcs wrap 1..5 so a long session keeps
 * revisiting the backbone, while the bloom lifecycle keys on completion sets
 * and therefore flowers exactly once, like the study arc.
 * Planted notes and visitor gestures land as wet marks and steering
 * constraints ("touch / press / wait") without folding into statement arcs. */
export function createInkArtwork(seed:string,root:HTMLElement):InstrumentArtwork {
  const painting=document.createElement('canvas');
  let ink:ReturnType<typeof createLivingInk>|undefined,disposed=false;
  let projection=matchMedia('(max-width: 600px)').matches;
  let currentSeed=seed,frames=0,lastAt=0,lastReduced=false,lastCanvas:HTMLCanvasElement|undefined;
  const cpu:number[]=[];
  let statements:Record<InkFamily,number>={A:0,B:0,C:0};
  let noteBar=-1,noteIndex=0,grains=0,memberSeed='';
  let memberCounts=new Map<string,number>();
  const reference=(state:SignalState)=>{
    if(memberSeed===state.seed)return;
    memberSeed=state.seed;memberCounts=new Map();
    const family=compose(state.seed).motifFamily;
    memberCounts.set(family.base.id,family.base.notes.length);
    for(const member of family.members)memberCounts.set(member.id,member.notes.length);
  };
  const familyOf=(bar:number):InkFamily=>bar===2?'B':bar===3?'C':'A';
  const translate=(event:SignalEvent,at:number,state:SignalState)=>{
    if(!ink||disposed)return;
    reference(state);
    if(event.plant&&event.anchor){
      ink.constrain({id:event.id,x:event.anchor.x/1000,y:event.anchor.y/500,at});
      // A pressed note still leaves its wet mark; steering stays out of the arc.
      ink.feed(event,at,{occurrenceId:`${event.id}:plant`,motifFamily:'A',statement:1,noteIndex:1});
      return;
    }
    if(event.intent){
      // Mid-drag steering stays dry; a tap paints one blot without advancing
      // statements. hold/noise route through their body/air layers below.
      if(event.intent==='anchor'||event.intent==='echo'||event.intent==='vector'){
        if(event.intent==='vector'&&event.gesture==='move')return;
        ink.feed(event,at,{occurrenceId:`${event.id}:gesture`,motifFamily:'A',statement:1,noteIndex:1});
        return;
      }
    }
    if(event.layer==='pulse'){
      const bar=Math.floor(event.step/16);
      if(bar!==noteBar){noteBar=bar;noteIndex=0;}
      const family=familyOf(bar);
      if(noteIndex===0&&open&&open.family===family){
        // The previous phrase never met a closing note (a density drop ate
        // it). Close it as this return begins; seen-dedupe makes the attempt
        // safe whenever the real closure already fired.
        ink.feed(event,at,{occurrenceId:open.occurrenceId,motifFamily:open.family,statement:open.statement,noteIndex:Math.max(1,open.index),closesStatement:true});
        open=undefined;
      }
      if(noteIndex===0)statements[family]++;
      const count=statements[family],sent=((count-1)%5)+1;
      const memberNotes=memberCounts.get(event.motif??'')??3;
      const closesStatement=noteIndex===memberNotes-1;
      const memoryOf={family:family!=='A'&&sent===1?'A':family,statement:family==='C'&&sent===1?3:Math.max(1,sent-1)};
      ink.feed(event,at,{occurrenceId:`${family}:${count}:${noteIndex}`,motifFamily:family,statement:sent,noteIndex,closesStatement,memoryOf});
      open={occurrenceId:`${family}:${count}:${noteIndex}`,family,statement:sent,index:noteIndex};
      noteIndex++;
      return;
    }
    if(event.layer==='body'){ink.feed(event,at,{occurrenceId:`${event.id}:body`,motifFamily:'A',statement:1});return;}
    if(event.layer==='grain'){
      grains++;
      ink.feed(event,at,{occurrenceId:`${event.id}:grain`,motifFamily:familyOf(Math.floor(event.step/16)),statement:(grains%2)+1});
      return;
    }
    if(event.layer==='air'){ink.feed(event,at,{occurrenceId:`${event.id}:air`,motifFamily:'A',statement:1});return;}
  };
  let open:{occurrenceId:string;family:InkFamily;statement:number;index:number}|undefined;
  const adapter:InstrumentArtwork={
    ownsTopology:true,fps:30,
    reset(next){
      ink?.dispose();seed=next;currentSeed=next;disposed=false;
      statements={A:0,B:0,C:0};noteBar=-1;noteIndex=0;grains=0;memberSeed='';
      memberCounts=new Map();open=undefined;
      projection=matchMedia('(max-width: 600px)').matches;
      ink=createLivingInk(painting,{seed:next,projection:projection?'mobile':'desktop'});
      root.dataset.scene='living-ink';root.dataset.palette='blue-spring';
      frames=0;cpu.length=0;
    },
    feed(event,_garden,at,state){translate(event,at,state);},
    prefeed(events,timeOf,state){
      if(!ink)return;
      const rows=events.map(event=>({event,at:timeOf(event)}))
        .filter(row=>Number.isFinite(row.at)).sort((a,b)=>a.at-b.at);
      for(const row of rows)translate(row.event,row.at,state);
    },
    statistics(){
      const stats=ink?.statistics();
      return{segments:stats?stats.committedMarkCount:0};
    },
    inspect(){
      const sorted=cpu.slice().sort((a,b)=>a-b),stats=ink?.statistics(),info={
        segments:stats?stats.committedMarkCount:0,seed:currentSeed,scene:'living-ink',
        at:lastAt,reduced:lastReduced,frames,projection:stats?.projection,
        inkStats:stats,cpuP50:sorted[Math.floor(sorted.length*.5)]??0,
        cpuP95:sorted[Math.floor(sorted.length*.95)]??0,
        displayBytes:(lastCanvas?.width??0)*(lastCanvas?.height??0)*4,
        rasterBytes:stats?.rasterBytes??0,
      };
      return info;
    },
    draw(canvas,_garden,at,reduced,aim){
      if(disposed||!ink)return;
      const started=performance.now(),ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return;
      const box=canvas.getBoundingClientRect(),compact=matchMedia('(max-width: 600px)').matches;
      // Bounded backing stores; the ink sheet keeps the study's design-field
      // aspect with quiet paper margins where the viewport disagrees.
      const scale=Math.min(1.5,devicePixelRatio||1,(compact?720:1200)/Math.max(1,box.width));
      const w=Math.max(1,Math.round(box.width*scale)),h=Math.max(1,Math.round(box.height*scale));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      if(compact!==projection){
        // Orientation changed mid-session: restate the sheet in the other
        // design field. The arc bookkeeping survives; the remembered blooms
        // restart, which is an acceptable cost for a deliberate rotation.
        projection=compact;
        ink=createLivingInk(painting,{seed:currentSeed,projection:compact?'mobile':'desktop'});
      }
      const field=compact?{w:750,h:1000}:{w:1000,h:750};
      const fit=Math.min(w/field.w,h/field.h),pw=Math.max(1,Math.round(field.w*fit)),ph=Math.max(1,Math.round(field.h*fit));
      if(painting.width!==pw||painting.height!==ph){painting.width=pw;painting.height=ph;}
      ink.draw(at,reduced);
      const left=(w-pw)/2,top=(h-ph)/2;
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
      ctx.fillStyle=blueSpring.paper;ctx.fillRect(0,0,w,h);
      ctx.drawImage(painting,left,top,pw,ph);
      if(aim){
        const x=left+(65+aim.step/63*850)/1000*pw,y=top+(280-(aim.midi-72)*8)/500*ph;
        const ring=7*Math.max(.6,scale);
        ctx.strokeStyle=blueSpring.blue;ctx.lineWidth=1.5*Math.max(.6,scale);
        ctx.beginPath();ctx.arc(x,y,ring,0,Math.PI*2);ctx.stroke();
      }
      const stats=ink.statistics();
      root.dataset.scene='living-ink';root.dataset.palette='blue-spring';
      root.dataset.strokes=String(stats.committedMarkCount);root.dataset.shoots=String(stats.branchCount);
      root.dataset.flowers=String(stats.flowerCount);root.dataset.semanticEvents=String(stats.eventCount);
      root.dataset.renderCount=String(++frames);lastCanvas=canvas;lastAt=at;lastReduced=reduced;
      cpu.push(performance.now()-started);if(cpu.length>180)cpu.shift();
    },
    exportPrint(){return{dataURL:painting.toDataURL('image/png'),extension:'png'};},
    input(x,y,width,height){
      const compact=matchMedia('(max-width: 600px)').matches;
      const field=compact?{w:750,h:1000}:{w:1000,h:750};
      const fit=Math.min(width/field.w,height/field.h),left=(width-field.w*fit)/2,top=(height-field.h*fit)/2;
      return{x:Math.max(0,Math.min(1000,(x-left)/(field.w*fit)*1000)),y:Math.max(0,Math.min(500,(y-top)/(field.h*fit)*500))};
    },
    dispose(){
      disposed=true;ink?.dispose();ink=undefined;
      painting.width=painting.height=0;statements={A:0,B:0,C:0};open=undefined;cpu.length=0;
      if(lastCanvas){lastCanvas.width=lastCanvas.height=0;lastCanvas=undefined;}
    },
  };
  return adapter;
}
