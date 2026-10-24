import {approach,onScrollActivity} from './motion';
import type {WaterSurface} from './hero-water-renderer';

export function mountHeroWater(root:HTMLButtonElement):(()=>void)|undefined{
  const canvas=root.querySelector<HTMLCanvasElement>('canvas'),still=root.querySelector<HTMLImageElement>('[data-water-still]');
  if(!canvas||!still)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width:760px)');
  const listeners=new AbortController(),options={signal:listeners.signal};
  let surface:WaterSurface|null=null,loading:Promise<void>|undefined;
  let visible=false,immersive=false,memory=false,scrolling=false,disposed=false,lost=false;
  let raf=0,last=0,painted=0,time=0,ordinal=0;
  let observeFrame=0,observeFrame2=0;
  let targetX=0,targetY=0,lightX=0,lightY=0;
  let pending:{u:number;v:number}|undefined;
  let gesture:{id:number;x:number;y:number;cancelled:boolean}|undefined;
  let completed:{u:number;v:number}|undefined;
  const disturb=(u:number,v:number)=>{
    if(!allowed())return;
    if(!surface){pending={u,v};void load();return;}
    surface.disturb(u,v,reduced.matches?0:time,reduced.matches);
    if(reduced.matches)surface.render(0,targetX,targetY);
  };
  const allowed=()=>visible&&!document.hidden&&!immersive&&!memory&&!scrolling&&!disposed;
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
      if(pending){surface.disturb(pending.u,pending.v,reduced.matches?0:time,reduced.matches);pending=undefined;}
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
  root.addEventListener('pointermove',event=>{
    if(gesture?.id===event.pointerId&&Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>8)gesture.cancelled=true;
    if(event.pointerType==='mouse'&&!reduced.matches){const p=locate(event);aim(p.x,p.y);}
  },options);
  root.addEventListener('pointerdown',event=>{
    completed=undefined;gesture=undefined;
    if(event.isPrimary&&event.button===0){gesture={id:event.pointerId,x:event.clientX,y:event.clientY,cancelled:false};if(event.pointerType==='mouse'&&!reduced.matches){const p=locate(event);aim(p.x,p.y);}}
  },options);
  root.addEventListener('pointerup',event=>{
    if(gesture?.id===event.pointerId&&!gesture.cancelled&&Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<=8){const p=locate(event);completed={u:(p.x+1)/2,v:(p.y+1)/2};}
    gesture=undefined;
  },options);
  root.addEventListener('pointercancel',()=>{gesture=undefined;completed=undefined;},options);
  root.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){targetX=0;targetY=0;}},options);
  root.addEventListener('click',event=>{
    const contact=event.detail===0?{u:.5,v:.5}:completed;
    completed=undefined;
    if(!contact)return;
    if(event.detail===0)aim(Math.sin(++ordinal*1.7)*.8,Math.cos(ordinal*1.1)*.6);
    else aim(contact.u*2-1,contact.v*2-1);
    disturb(contact.u,contact.v);
  },options);
  document.addEventListener('visibilitychange',()=>{gesture=undefined;completed=undefined;if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  document.addEventListener('audbhida:visibility',event=>{immersive=(event as CustomEvent<boolean>).detail;if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  document.addEventListener('memory:visibility',event=>{memory=(event as CustomEvent<boolean>).detail;if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  reduced.addEventListener('change',()=>{if(allowed()&&!surface&&!reduced.matches)void load();else sync();},options);
  const disposeScroll=onScrollActivity(active=>{scrolling=active;if(reduced.matches)return;if(allowed()&&!surface)void load();else sync();});
  const resize=new ResizeObserver(()=>{if(surface){surface.resize();if(allowed())surface.render(reduced.matches?0:time,lightX,lightY);}});resize.observe(root);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();surface=null;loading=undefined;lost=true;canvas.hidden=true;still.hidden=false;delete root.dataset.waterReady;},options);
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;if(allowed())void load();},options);
  const dispose=()=>{
    if(disposed)return;
    disposed=true;pending=undefined;gesture=undefined;completed=undefined;stop();cancelAnimationFrame(observeFrame);cancelAnimationFrame(observeFrame2);
    disposeScroll();observer.disconnect();resize.disconnect();listeners.abort();surface?.dispose();surface=null;
  };
  window.addEventListener('pagehide',event=>{stop();if(!event.persisted)dispose();},options);
  window.addEventListener('pageshow',event=>{if(event.persisted)sync();},options);
  return dispose;
}
