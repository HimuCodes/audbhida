import {approach} from './motion';
import type {WaterSurface} from './hero-water-renderer';

export function mountHeroWater(root:HTMLButtonElement):(()=>void)|undefined{
  const canvas=root.querySelector<HTMLCanvasElement>('canvas'),still=root.querySelector<HTMLImageElement>('[data-water-still]');
  if(!canvas||!still)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width:760px)');
  const listeners=new AbortController(),options={signal:listeners.signal};
  let surface:WaterSurface|null=null,loading:Promise<void>|undefined;
  let visible=false,immersive=false,memory=false,disposed=false,lost=false;
  let raf=0,last=0,painted=0,time=0,ordinal=0;
  let observeFrame=0,observeFrame2=0;
  let targetX=0,targetY=0,lightX=0,lightY=0;
  const allowed=()=>visible&&!document.hidden&&!immersive&&!memory&&!disposed;
  const stop=()=>{cancelAnimationFrame(raf);raf=0;last=0;};
  const tick=(now:number)=>{
    if(!allowed()||reduced.matches){stop();return;}
    const elapsed=last?Math.min((now-last)/1000,.08):0;last=now;time+=elapsed*.48;
    const spring=approach(elapsed,.1);lightX+=(targetX-lightX)*spring;lightY+=(targetY-lightY)*spring;
    const interval=1000/(narrow.matches?30:60);
    if(now-painted>=interval-.5){surface?.render(time,lightX,lightY);painted=now-(Math.max(0,now-painted-interval)%interval);}
    raf=requestAnimationFrame(tick);
  };
  const sync=()=>{
    stop();if(!allowed()||!surface)return;
    if(reduced.matches)surface.render(0,targetX,targetY);
    else raf=requestAnimationFrame(tick);
  };
  const load=()=>{
    if(!loading&&!lost)loading=import('./hero-water-renderer').then(({createWaterSurface})=>{
      if(!allowed()){loading=undefined;return;}
      surface=createWaterSurface(canvas);if(!surface){root.disabled=true;return;}
      // Keep the first live frame continuous with the current light, including
      // an activation made while the renderer was still loading.
      if(reduced.matches){lightX=targetX;lightY=targetY;}
      surface.render(reduced.matches?0:time,lightX,lightY);canvas.hidden=false;still.hidden=true;root.dataset.waterReady='true';sync();
    }).catch(()=>{root.disabled=true;});
    return loading;
  };
  const aim=(x:number,y:number)=>{
    targetX=x;targetY=y;
    if(surface&&reduced.matches)surface.render(0,x,y);
    else if(allowed())void load();
  };
  const locate=(event:PointerEvent)=>{
    const box=root.getBoundingClientRect();
    return {x:Math.max(-1,Math.min(1,(event.clientX-box.left)/box.width*2-1)),y:Math.max(-1,Math.min(1,(event.clientY-box.top)/box.height*2-1))};
  };
  const observer=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible&&!surface&&!reduced.matches)void load();else sync();
  });
  // Let the photograph-free canonical print and page text paint before initializing the GPU.
  observeFrame=requestAnimationFrame(()=>{observeFrame2=requestAnimationFrame(()=>{if(!disposed)observer.observe(root);});});
  root.disabled=false;
  root.addEventListener('pointermove',event=>{if(event.pointerType==='mouse'&&!reduced.matches){const p=locate(event);aim(p.x,p.y);}},options);
  root.addEventListener('pointerdown',event=>{if(event.isPrimary&&event.button===0){const p=locate(event);aim(p.x,p.y);}},options);
  root.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){targetX=0;targetY=0;}},options);
  root.addEventListener('click',event=>{if(event.detail===0)aim(Math.sin(++ordinal*1.7)*.8,Math.cos(ordinal*1.1)*.6);},options);
  document.addEventListener('visibilitychange',()=>{if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  document.addEventListener('audbhida:visibility',event=>{immersive=(event as CustomEvent<boolean>).detail;if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  document.addEventListener('memory:visibility',event=>{memory=(event as CustomEvent<boolean>).detail;if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  reduced.addEventListener('change',()=>{if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  const resize=new ResizeObserver(()=>{if(surface){surface.resize();if(allowed())surface.render(reduced.matches?0:time,lightX,lightY);}});resize.observe(root);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();surface=null;loading=undefined;lost=true;canvas.hidden=true;still.hidden=false;delete root.dataset.waterReady;},options);
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;if(allowed())void load();},options);
  const dispose=()=>{
    if(disposed)return;
    disposed=true;stop();cancelAnimationFrame(observeFrame);cancelAnimationFrame(observeFrame2);
    observer.disconnect();resize.disconnect();listeners.abort();surface?.dispose();surface=null;
  };
  window.addEventListener('pagehide',event=>{stop();if(!event.persisted)dispose();},options);
  window.addEventListener('pageshow',event=>{if(event.persisted)sync();},options);
  return dispose;
}
