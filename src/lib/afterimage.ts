import {stream} from './signal/prng.ts';
import {canonicalGlyphs} from './signal/glyph-source.ts';
interface MemoryLayer {bitmap:HTMLCanvasElement;x:number;y:number;born:number;angle:number;life:number;}
export async function mountAfterimage(root:HTMLElement){
  const canvas=root.querySelector('canvas')!,still=root.querySelector<HTMLElement>('[data-memory-still]')!,images=[...still.querySelectorAll('img')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
  await Promise.all(images.map(img=>img.decode().catch(()=>{})));if(!images.some(img=>img.naturalWidth))return;
  const layers:MemoryLayer[]=[];let sequence=0,frame=0,lastFrame=0,lastInput=0,visible=true,immersive=false;
  const aim={x:.5,y:.5};
  const stamp=(x:number,y:number,initial=false)=>{
    const r=stream('afterimage','crop',sequence++),image=images.filter(img=>img.naturalWidth)[sequence%images.filter(img=>img.naturalWidth).length],bitmap=document.createElement('canvas');bitmap.width=280;bitmap.height=220;
    const ctx=bitmap.getContext('2d')!,size=Math.min(image.naturalWidth,image.naturalHeight)*(.4+r()*.3),sx=(image.naturalWidth-size)*r(),sy=(image.naturalHeight-size)*r();
    ctx.filter='blur(3px)';ctx.drawImage(image,sx,sy,size,size,0,0,280,220);ctx.filter='none';ctx.globalCompositeOperation='destination-in';ctx.save();ctx.translate(140,110);ctx.scale(140,110);const mask=ctx.createRadialGradient(0,0,.15,0,0,1);mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000');ctx.fillStyle=mask;ctx.fillRect(-1,-1,2,2);ctx.restore();
    layers.push({bitmap,x,y,born:performance.now(),angle:(r()-.5)*.25,life:initial?20000:9000+r()*4000});if(layers.length>8)layers.shift();root.dataset.layers=String(layers.length);start();
  };
  const draw=(now:number)=>{
    const ctx=canvas.getContext('2d')!,{width,height}=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,1.5);
    if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    for(let i=layers.length-1;i>=0;i--)if(now-layers[i].born>layers[i].life)layers.splice(i,1);
    for(const layer of layers){ctx.save();ctx.translate(layer.x*width,layer.y*height);ctx.rotate(layer.angle);ctx.globalAlpha=.42*Math.max(0,1-(now-layer.born)/layer.life);ctx.drawImage(layer.bitmap,-Math.min(140,width*.28),-110,Math.min(280,width*.56),220);ctx.restore();}
    if(layers.length){const newest=layers.at(-1)!;ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle=ctx.fillStyle='#5f5d56';ctx.translate(newest.x*width,newest.y*height);ctx.scale(.2,.2);ctx.translate(-75,-75);ctx.lineWidth=2;for(const mark of canonicalGlyphs.anchor){ctx.beginPath();if(mark.shape==='rect')ctx.rect(mark.x!,mark.y!,mark.width!,mark.height!);else if(mark.shape==='circle')ctx.arc(mark.cx!,mark.cy!,mark.r!,0,Math.PI*2);mark.fill?ctx.fill():ctx.stroke();}ctx.restore();}
    ctx.globalAlpha=1;root.dataset.layers=String(layers.length);
  };
  const loop=(now:number)=>{frame=0;if(reduced.matches){mode();return;}if(!visible||document.hidden||immersive)return;if(now-lastFrame>35){draw(now);lastFrame=now;}if(layers.length)frame=requestAnimationFrame(loop);};
  function start(){if(!frame&&visible&&!document.hidden&&!immersive&&!reduced.matches)frame=requestAnimationFrame(loop);}
  const stop=()=>{cancelAnimationFrame(frame);frame=0;};
  const input=(event:PointerEvent)=>{if(reduced.matches)return;if(event.type==='pointermove'&&event.pointerType==='touch'&&!event.buttons)return;if(performance.now()-lastInput<180)return;const box=canvas.getBoundingClientRect();aim.x=(event.clientX-box.left)/box.width;aim.y=(event.clientY-box.top)/box.height;lastInput=performance.now();stamp(aim.x,aim.y);};
  canvas.addEventListener('pointerdown',input);canvas.addEventListener('pointermove',input);
  canvas.addEventListener('keydown',event=>{if(/^Arrow/.test(event.key)){event.preventDefault();aim.x=Math.max(.1,Math.min(.9,aim.x+(event.key==='ArrowRight'?.12:event.key==='ArrowLeft'?-.12:0)));aim.y=Math.max(.1,Math.min(.9,aim.y+(event.key==='ArrowDown'?.12:event.key==='ArrowUp'?-.12:0)));}if(event.key==='Enter'||event.key===' '){event.preventDefault();stamp(aim.x,aim.y);}});
  const mode=()=>{canvas.hidden=reduced.matches;still.hidden=!reduced.matches&&root.dataset.preview!=='true';if(reduced.matches)stop();else start();};
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else stop();});observer.observe(root);
  reduced.addEventListener('change',mode);document.addEventListener('visibilitychange',()=>document.hidden?stop():start());document.addEventListener('audbhida:visibility',event=>{immersive=(event as CustomEvent<boolean>).detail;if(immersive)stop();else start();});
  window.addEventListener('pagehide',()=>{stop();observer.disconnect();layers.length=0;},{once:true});
  stamp(.35,.4,true);stamp(.6,.6,true);mode();
}
