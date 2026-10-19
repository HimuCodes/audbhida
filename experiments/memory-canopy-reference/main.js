import {createGeometry} from './geometry.js';
import {createRenderer} from './renderer.js';

const canvas=document.querySelector('#canopy'),stage=document.querySelector('#stage');
const controls=document.querySelector('#controls'),windInput=document.querySelector('#wind');
const playButton=document.querySelector('#play'),shadowInput=document.querySelector('#shadows'),transmissionInput=document.querySelector('#transmission');
const haloInput=document.querySelector('#halo');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const compact=innerWidth<650,mesh=createGeometry();
let renderer,contextTest,disposed=false,lost=false,visible=true,playing=!motion.matches,raf=0,time=3.4,frames=0,startTime=time,startAt=0,lastPaint=0;
let options={wind:.7,shadows:true,transmission:true,halo:true,view:'finished'};
function draw(){if(renderer&&!disposed&&!lost){renderer.render(time,options);frames++;}}
function stop(){cancelAnimationFrame(raf);raf=0;startAt=0;}
function active(){return playing&&!motion.matches&&!document.hidden&&visible&&!lost&&!disposed&&options.wind>0;}
function frame(now){
  raf=0;if(!active())return;
  if(now-lastPaint>=1000/(compact?24:30)-1){time=startTime+Math.max(0,now-startAt)/1000;draw();lastPaint=now;}
  raf=requestAnimationFrame(frame);
}
function resume(){if(!raf&&active()){startTime=time;startAt=performance.now();lastPaint=0;raf=requestAnimationFrame(frame);}}
function setPlaying(value){playing=Boolean(value)&&!motion.matches;playButton.textContent=motion.matches?'Still':playing?'Pause':'Play';playButton.disabled=motion.matches;playButton.setAttribute('aria-pressed',String(!playing));stop();resume();}
function resize(){
  const width=Math.min(compact?560:736,Math.round(stage.clientWidth*Math.min(devicePixelRatio||1,compact?1.5:1.75)));
  const height=Math.round(width*1308/736);
  if(width>0&&(canvas.width!==width||canvas.height!==height)){canvas.width=width;canvas.height=height;draw();}
}
function setOptions(changes){options={...options,...changes};windInput.value=String(options.wind);shadowInput.checked=options.shadows;transmissionInput.checked=options.transmission;haloInput.checked=options.halo;draw();stop();resume();}
async function mount(){
  try{renderer=await createRenderer(canvas,mesh,compact);if(disposed){renderer.dispose();return;}lost=false;resize();draw();stage.classList.add('live');controls.hidden=false;setPlaying(playing);}
  catch(error){stage.classList.remove('live');controls.hidden=true;stage.dataset.fallback=String(error.message);stop();}
}
function onVisibility(){stop();resume();}
function onMotion(){stop();time=3.4;setPlaying(!motion.matches);draw();}
function onWind(){setOptions({wind:Number(windInput.value)});}
function onShadow(){setOptions({shadows:shadowInput.checked});}
function onTransmission(){setOptions({transmission:transmissionInput.checked});}
function onHalo(){setOptions({halo:haloInput.checked});}
function onPlay(){setPlaying(!playing);}
function onLost(e){e.preventDefault();lost=true;stop();renderer?.dispose();renderer=undefined;stage.classList.remove('live');controls.hidden=true;}
function onRestored(){mount();}
function dispose(){if(disposed)return;disposed=true;stop();renderer?.dispose();observer.disconnect();intersection.disconnect();document.removeEventListener('visibilitychange',onVisibility);motion.removeEventListener('change',onMotion);canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);windInput.removeEventListener('input',onWind);shadowInput.removeEventListener('change',onShadow);transmissionInput.removeEventListener('change',onTransmission);haloInput.removeEventListener('change',onHalo);playButton.removeEventListener('click',onPlay);}
const observer=new ResizeObserver(resize);observer.observe(stage);
const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;stop();resume();});intersection.observe(stage);
document.addEventListener('visibilitychange',onVisibility);motion.addEventListener('change',onMotion);
windInput.addEventListener('input',onWind);shadowInput.addEventListener('change',onShadow);transmissionInput.addEventListener('change',onTransmission);playButton.addEventListener('click',onPlay);
haloInput.addEventListener('change',onHalo);
canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
window.addEventListener('pagehide',e=>{if(e.persisted)stop();else dispose();});window.addEventListener('pageshow',e=>{if(e.persisted)resume();});
await mount();
if(new URLSearchParams(location.search).has('inspect'))window.canopyReference={
  seek(at){setPlaying(false);time=Math.max(0,Number(at)||0);draw();},setOptions,pause(){setPlaying(false);},play(){setPlaying(true);},dispose,
  snapshot(){draw();return canvas.toDataURL('image/png');},
  loseContext(){contextTest=canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');contextTest?.loseContext();return Boolean(contextTest);},
  restoreContext(){contextTest?.restoreContext();},
  get state(){return{time,frames,playing,reduced:motion.matches,visible,lost,disposed,options:{...options},width:canvas.width,height:canvas.height};},
  get stats(){return{...renderer?.stats,woodVertices:mesh.woodVertices,sourceLeaves:mesh.sourceLeaves};}
};
