/** Memory Study's passive, lazy WebGL island. Audbhida has no dependency on it. */
import {createMemoryRenderer,type MemoryRenderer} from './memory/renderer.ts';

export function mountMemoryStudy(root: HTMLElement) {
  if(root.dataset.memoryMounted)return;
  root.dataset.memoryMounted='1';
  const canvas=root.querySelector<HTMLCanvasElement>('[data-memory-scene]');
  const still=root.querySelector<HTMLElement>('[data-memory-still]');
  if(!canvas)return;
  const preview=root.dataset.preview==='true', media=matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime=new AbortController(),{signal}=lifetime;
  let renderer: MemoryRenderer|null=null,disposed=false,visible=false,immersive=Boolean(document.body.dataset.audbhidaOpen);
  let raf=0,last=0,painted=0,time=0,mediaCheck=0;
  const frameMS=1000/(preview?18:root.clientWidth<650?24:30);
  const stop=()=>{cancelAnimationFrame(raf);raf=0;last=0;};
  const active=()=>renderer&&!disposed&&visible&&!document.hidden&&!immersive&&!media.matches;
  const loop=(now: number)=>{
    raf=0;if(!active()){last=0;return;}
    if(last)time+=Math.min(.1,(now-last)/1000);last=now;
    if(now-painted>=frameMS){renderer!.render(time);painted=now-(now-painted)%frameMS;}
    raf=requestAnimationFrame(loop);
  };
  const start=()=>{if(!raf&&active())raf=requestAnimationFrame(loop);};
  const mode=()=>{
    stop();if(media.matches)root.dataset.mode='still';else delete root.dataset.mode;
    renderer?.render(media.matches?0:time);start();
  };
  const fit=()=>{
    const cap=preview?560:root.clientWidth<650?720:1000;
    const width=Math.min(cap,Math.round(root.clientWidth*Math.min(devicePixelRatio||1,1.5)));
    canvas.width=Math.max(2,width);canvas.height=Math.round(canvas.width*.746);mode();
  };
  const init=async()=>{
    try {
      const next=await createMemoryRenderer(canvas,preview||root.clientWidth<650);
      if(disposed){next.dispose();return;}
      renderer=next;canvas.hidden=false;fit();
      if(canvas.getContext('webgl2')!.getError()!==0)throw new Error('Memory frame failed.');
      root.dataset.renderer='webgl2-pcss';root.dataset.leaves=String(next.stats.leaves);root.dataset.shadowSize=String(next.stats.shadowSize);
      root.dataset.ready='1';if(still)still.hidden=true;
    } catch(error) {
      if(import.meta.env.DEV)console.warn('Memory Study kept its fallback:',error);
      renderer?.dispose();renderer=null;stop();canvas.hidden=true;
      root.dataset.ready='0';delete root.dataset.renderer;if(still)still.hidden=false;
    }
  };
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else stop();});
  const resize=new ResizeObserver(()=>{if(renderer&&!disposed)fit();});observer.observe(root);resize.observe(root);
  const syncMotion=()=>{if(!document.hidden&&media.matches!==(root.dataset.mode==='still'))mode();};
  const watch=()=>{if(!mediaCheck)mediaCheck=window.setInterval(syncMotion,500);};watch();
  media.addEventListener('change',mode,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{syncMotion();start();}},{signal});
  document.addEventListener('audbhida:visibility',(event: Event)=>{
    immersive=(event as CustomEvent<boolean>).detail;if(immersive)stop();else start();
  },{signal});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();stop();renderer?.dispose();renderer=null;canvas.hidden=true;
    root.dataset.ready='0';delete root.dataset.renderer;if(still)still.hidden=false;
  },{signal});
  canvas.addEventListener('webglcontextrestored',()=>{if(!disposed)void init();},{signal});
  window.addEventListener('pagehide',event=>{
    stop();clearInterval(mediaCheck);mediaCheck=0;
    if(!event.persisted){disposed=true;observer.disconnect();resize.disconnect();lifetime.abort();renderer?.dispose();renderer=null;}
  },{signal});
  window.addEventListener('pageshow',()=>{watch();syncMotion();start();},{signal});
  void init();
}
