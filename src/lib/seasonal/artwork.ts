import {createRenderer} from './renderer.js';
import {choose} from './seasons.js';
import {createGrowth,feedGrowth,snapshotGrowth,windAt,type SeasonalGrowth} from './growth.ts';
import type {InstrumentArtwork} from '../signal/runtime.ts';

/** One event-owned botanical graph. Canvas only reveals its scheduled state. */
export function createSeasonalArtwork(seed:string,root:HTMLElement):InstrumentArtwork {
  const painting=document.createElement('canvas');
  let renderer:ReturnType<typeof createRenderer>|undefined,growth:SeasonalGrowth;
  let sheet=choose(`${seed}:canopy-season`),lastCanvas:HTMLCanvasElement|undefined;
  let disposed=false,lastAt=0,lastReduced=false,frames=0;
  const cpu:number[]=[];
  const counts=()=>({segments:growth?.shoots.length*3||0,shoots:growth?.shoots.length||0,blooms:growth?.shoots.filter(s=>s.bloomAt!==undefined).length||0});
  const adapter:InstrumentArtwork={
    ownsTopology:true,fps:30,
    reset(next){
      renderer?.dispose();seed=next;disposed=false;
      sheet=choose(`${seed}:canopy-season`);
      renderer=createRenderer(painting,`${seed}:canopy-scaffold`,sheet)??undefined;
      if(!renderer)throw new DOMException('Canvas2D unavailable','NotSupportedError');
      growth=createGrowth(seed,renderer.attachments(),matchMedia('(max-width: 600px)').matches);
      root.dataset.scene='seasonal-canopy';root.dataset.palette=sheet.name;root.dataset.sheet=sheet.id;
      frames=0;cpu.length=0;
    },
    feed(event,_garden,at,state){if(!disposed)feedGrowth(growth,event,at,state);},
    statistics:counts,
    inspect(){
      const sorted=cpu.slice().sort((a,b)=>a-b),info=renderer?.info();
      return{...counts(),seed,sheet:sheet.id,at:lastAt,reduced:lastReduced,frames,
        growth:snapshotGrowth(growth),resources:{...info,displayBytes:(lastCanvas?.width??0)*(lastCanvas?.height??0)*4,
          totalRasterBytes:(info?.bytes??0)+(lastCanvas?.width??0)*(lastCanvas?.height??0)*4},
        cpuP50:sorted[Math.floor(sorted.length*.5)]??0,cpuP95:sorted[Math.floor(sorted.length*.95)]??0,
        attachmentError:renderer?.attachmentError()??0};
    },
    draw(canvas,_garden,at,reduced,aim){
      if(disposed||!renderer)return;
      const started=performance.now(),ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return;
      const box=canvas.getBoundingClientRect(),preview=root.dataset.preview==='true';
      // Preserve the approved portrait sheet; wide screens give it quiet paper margins.
      // Both backing stores are bounded, including unusually large/high-DPR viewports.
      const scale=Math.min(preview?1:1.5,devicePixelRatio||1,1280/Math.max(1,box.width),1200/Math.max(1,box.height));
      const w=Math.max(1,Math.round(box.width*scale)),h=Math.max(1,Math.round(box.height*scale));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const fit=Math.min(w/900,h/1200),pw=Math.round(900*fit),ph=Math.round(1200*fit);
      const left=(w-pw)/2,top=(h-ph)/2;
      renderer.resize(pw,1);
      renderer.render(at,reduced?0:windAt(growth,at),growth,reduced);
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=sheet.palette.surround;ctx.fillRect(0,0,w,h);
      ctx.drawImage(painting,left,top,pw,ph);
      if(aim){
        const x=left+(65+aim.step/63*850)/1000*pw,y=top+(280-(aim.midi-72)*8)/500*ph;
        ctx.strokeStyle=sheet.palette.wood;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,7*scale,0,Math.PI*2);ctx.stroke();
      }
      const summary=counts();root.dataset.shoots=String(summary.shoots);root.dataset.flowers=String(summary.blooms);
      root.dataset.semanticEvents=String(growth.events);root.dataset.glyphs='0';root.dataset.holding='0';
      root.dataset.renderCount=String(++frames);lastCanvas=canvas;lastAt=at;lastReduced=reduced;
      cpu.push(performance.now()-started);if(cpu.length>180)cpu.shift();
    },
    exportPrint(){return{dataURL:painting.toDataURL('image/png'),extension:'png'};},
    input(x,y,width,height){
      const fit=Math.min(width/900,height/1200),left=(width-900*fit)/2,top=(height-1200*fit)/2;
      return{x:Math.max(0,Math.min(1000,(x-left)/(900*fit)*1000)),y:Math.max(0,Math.min(500,(y-top)/(1200*fit)*500))};
    },
    dispose(){disposed=true;renderer?.dispose();renderer=undefined;painting.width=painting.height=0;if(lastCanvas){lastCanvas.width=lastCanvas.height=0;lastCanvas=undefined;}growth=createGrowth(seed,[],true);cpu.length=0;},
  };
  return adapter;
}
