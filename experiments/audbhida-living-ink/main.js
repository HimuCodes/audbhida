import {createLivingInk} from './renderer.js';
import {makeFixture} from './score-fixture.js';
import {normalizeSeed} from './prng.js';

const canvas=document.querySelector('#artwork'),poster=document.querySelector('#poster');
const controls=document.querySelector('#controls'),playButton=document.querySelector('#play');
const seedInput=document.querySelector('#seed'),status=document.querySelector('#status');
const elapsed=document.querySelector('#elapsed'),debug=document.querySelector('#debug'),aim=document.querySelector('#aim');
const params=new URLSearchParams(location.search),media=matchMedia('(prefers-reduced-motion: reduce)');
const listeners=new AbortController(),duration=60;
let seed=normalizeSeed(params.get('seed')||'73F2'),fixture=makeFixture(seed),artwork;
let at=0,cursor=0,constraintCursor=0,playing=false,animating=false;
let origin=0,timer=0,disposed=false,isVisible=true,projection='desktop',inputSerial=0;
let constraints=[],pointerStart;
const target={x:.56,y:.43};
const clamp=n=>Math.max(.04,Math.min(.96,n));
const format=seconds=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;

function updateUI(){
  playButton.textContent=playing?'Pause':at>=duration?'Play again':'Play study';
  playButton.setAttribute('aria-pressed',String(playing));elapsed.textContent=format(at);
  document.querySelector('#art-seed').textContent=seed;seedInput.value=seed;
  for(const button of document.querySelectorAll('[data-time]'))button.setAttribute('aria-pressed',String(!playing&&Math.abs(Number(button.dataset.time)-at)<.01));
  if(params.has('inspect')){debug.hidden=false;debug.textContent=JSON.stringify(statistics(),null,2);}
}
function updateURL(){
  const url=new URL(location.href);url.searchParams.set('seed',seed);url.searchParams.set('time',String(Math.round(at*1000)/1000));history.replaceState(null,'',url);
}
function showAim(){
  aim.style.left=`${canvas.offsetLeft+target.x*canvas.clientWidth}px`;
  aim.style.top=`${canvas.offsetTop+target.y*canvas.clientHeight}px`;aim.hidden=false;
}
function feedThrough(time){
  while(true){
    const row=fixture[cursor],point=constraints[constraintCursor];
    const eventAt=row?.at??Infinity,inputAt=point?.at??Infinity;
    if(Math.min(eventAt,inputAt)>time)break;
    if(inputAt<=eventAt){artwork.constrain(point);constraintCursor++;}
    else{artwork.feed(row.event,row.at,row.state);cursor++;}
  }
}
function syncPosition(){
  if(playing){at=Math.min(duration,(performance.now()-origin)/1000);feedThrough(at);}
}
function pause(){
  if(playing){syncPosition();artwork.draw(at,media.matches);}
  clearTimeout(timer);timer=0;playing=false;animating=false;updateUI();updateURL();
}
function tick(){
  timer=0;if(!playing||disposed)return;
  syncPosition();animating=Boolean(artwork.draw(at,media.matches));updateUI();
  if(at>=duration){playing=false;animating=false;updateUI();updateURL();status.textContent='Sixty seconds. Pigment and remembered petals, settled.';return;}
  const next=Math.min(fixture[cursor]?.at??duration,constraints[constraintCursor]?.at??duration);
  timer=setTimeout(tick,animating&&!media.matches?1000/30:Math.max(1,(next-at)*1000));
}
function play(){
  if(disposed||playing||document.hidden||!isVisible)return;
  if(at>=duration)seek(0);
  playing=true;origin=performance.now()-at*1000;status.textContent='Silent playback.';updateUI();tick();
}
function seek(seconds){
  clearTimeout(timer);timer=0;playing=false;animating=false;at=Math.max(0,Math.min(duration,Number(seconds)||0));
  cursor=0;constraintCursor=0;artwork.reset(seed);feedThrough(at);artwork.draw(at,media.matches);updateUI();updateURL();return statistics();
}
function reset(nextSeed=seed){
  constraints=[];inputSerial=0;seed=normalizeSeed(nextSeed);fixture=makeFixture(seed);seek(0);aim.hidden=true;status.textContent=`Seed ${seed}.`;
}
function constrain(x=target.x,y=target.y){
  if(disposed||!artwork.constrain)return;
  syncPosition();
  if(at>=duration){status.textContent='The drawing has settled. Replay to influence a new phrase.';return;}
  target.x=clamp(x);target.y=clamp(y);
  const point={id:`input:${inputSerial++}`,x:target.x,y:target.y,at};
  constraints.push(point);constraints.sort((a,b)=>a.at-b.at||Number(a.id.slice(6))-Number(b.id.slice(6)));
  artwork.constrain(point);constraintCursor=constraints.filter(p=>p.at<=at).length;
  artwork.draw(at,media.matches);showAim();status.textContent='A point for the next phrase.';updateUI();
  if(playing){clearTimeout(timer);tick();}
  return point;
}
function statistics(){return{...artwork?.statistics(),at,playing,animating,audioEnabled:false,seed,duration,projection,constraintCount:constraints.length};}
function sizeCanvas(){
  if(disposed)return;
  const nextProjection=matchMedia('(max-width:650px)').matches?'mobile':'desktop';
  const width=Math.min(nextProjection==='mobile'?720:1200,Math.round(canvas.getBoundingClientRect().width*Math.min(devicePixelRatio||1,1.5)));
  const height=Math.round(width*(nextProjection==='mobile'?4/3:.75));
  if(canvas.width===width&&canvas.height===height&&projection===nextProjection&&artwork)return;
  const wasPlaying=playing;if(artwork){pause();artwork.dispose();}
  const position=at;projection=nextProjection;canvas.width=Math.max(1,width);canvas.height=Math.max(1,height);
  artwork=createLivingInk(canvas,{seed,reducedMotion:media.matches,projection});seek(position);aim.hidden=true;if(wasPlaying)play();
}
function dispose(){
  if(disposed)return;pause();disposed=true;listeners.abort();resize.disconnect();visibility.disconnect();artwork.dispose();aim.hidden=true;
}

if(!canvas.getContext('2d',{alpha:false})){
  status.textContent='Canvas is unavailable. The canonical sixty-second print remains visible.';
}else{
  canvas.hidden=false;poster.hidden=true;controls.hidden=false;sizeCanvas();seek(params.get('time')||0);
  playButton.addEventListener('click',()=>playing?pause():play(),{signal:listeners.signal});
  document.querySelector('#replay').addEventListener('click',()=>{seek(0);play();},{signal:listeners.signal});
  document.querySelector('#seed-form').addEventListener('submit',event=>{event.preventDefault();reset(seedInput.value);},{signal:listeners.signal});
  for(const button of document.querySelectorAll('[data-time]'))button.addEventListener('click',()=>{seek(button.dataset.time);status.textContent=`${Math.round(at)}-second checkpoint.`;},{signal:listeners.signal});
  document.querySelector('#save').addEventListener('click',async()=>{
    try{
      const blob=await artwork.exportPrint();if(!blob)throw new Error('Empty print');
      const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`audbhida-${seed}-${Math.round(at)}s.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='PNG saved at the current canvas resolution.';
    }catch{status.textContent='The print could not be saved. Please try again.';}
  },{signal:listeners.signal});
  canvas.addEventListener('pointerdown',event=>{if(event.button===0)pointerStart={x:event.clientX,y:event.clientY,at:performance.now(),id:event.pointerId};},{signal:listeners.signal});
  canvas.addEventListener('pointercancel',()=>{pointerStart=undefined;},{signal:listeners.signal});
  canvas.addEventListener('pointerup',event=>{
    if(!pointerStart||event.pointerId!==pointerStart.id)return;
    const start=pointerStart;pointerStart=undefined;
    if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>10||performance.now()-start.at>650)return;
    const rect=canvas.getBoundingClientRect();constrain((event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height);
    if(event.pointerType==='mouse')canvas.focus({preventScroll:true});
  },{signal:listeners.signal});
  canvas.addEventListener('focus',showAim,{signal:listeners.signal});canvas.addEventListener('blur',()=>{aim.hidden=true;},{signal:listeners.signal});
  canvas.addEventListener('keydown',event=>{
    if(event.key==='Enter'){event.preventDefault();constrain();return;}
    const step=event.shiftKey ? .08 : .035;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();if(event.key==='ArrowLeft')target.x=clamp(target.x-step);if(event.key==='ArrowRight')target.x=clamp(target.x+step);if(event.key==='ArrowUp')target.y=clamp(target.y-step);if(event.key==='ArrowDown')target.y=clamp(target.y+step);showAim();
  },{signal:listeners.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},{signal:listeners.signal});
  document.addEventListener('keydown',event=>{if(event.code!=='Space'||/INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName)||event.target.isContentEditable)return;event.preventDefault();playing?pause():play();},{signal:listeners.signal});
  media.addEventListener('change',()=>{const wasPlaying=playing;seek(at);if(wasPlaying)play();},{signal:listeners.signal});
  window.addEventListener('pagehide',dispose,{signal:listeners.signal});
  var resize=new ResizeObserver(sizeCanvas);resize.observe(canvas);
  var visibility=new IntersectionObserver(entries=>{isVisible=entries[0].isIntersecting;if(!isVisible)pause();});visibility.observe(canvas);
  window.livingInkStudy={seek,play,pause,reset,constrain,statistics,dispose,get artwork(){return artwork;},get fixture(){return fixture;},get constraints(){return structuredClone(constraints);}};
}
