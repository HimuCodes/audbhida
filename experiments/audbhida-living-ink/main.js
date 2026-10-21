import {createLivingInk} from './renderer.js';
import {makeFixture} from './score-fixture.js';
import {normalizeSeed} from './prng.js';

const canvas = document.querySelector('#artwork');
const poster = document.querySelector('#poster');
const controls = document.querySelector('#controls');
const playButton = document.querySelector('#play');
const seedInput = document.querySelector('#seed');
const status = document.querySelector('#status');
const elapsed = document.querySelector('#elapsed');
const debug = document.querySelector('#debug');
const params = new URLSearchParams(location.search);
const media = matchMedia('(prefers-reduced-motion: reduce)');
const listeners = new AbortController();
let seed = normalizeSeed(params.get('seed') || '73F2');
let fixture = makeFixture(seed);
let artwork;
let at = 0, cursor = 0, playing = false, animating = false;
let origin = 0, timer = 0, disposed = false, isVisible = true;
const duration = 60;
const format = seconds => `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`;

function updateUI() {
  playButton.textContent = playing ? 'Pause' : at >= duration ? 'Play again' : 'Play study';
  playButton.setAttribute('aria-pressed',String(playing));
  elapsed.textContent = format(at);
  document.querySelector('#art-seed').textContent = seed;
  seedInput.value = seed;
  for (const button of document.querySelectorAll('[data-time]')) button.setAttribute('aria-pressed',String(!playing && Math.abs(Number(button.dataset.time)-at) < .01));
  if (params.has('inspect')) {debug.hidden=false;debug.textContent=JSON.stringify(statistics(),null,2);}
}
function updateURL() {
  const url = new URL(location.href);
  url.searchParams.set('seed',seed);
  url.searchParams.set('time',String(Math.round(at * 1000) / 1000));
  history.replaceState(null,'',url);
}
function feedThrough(time) {
  while (cursor < fixture.length && fixture[cursor].at <= time) {
    const row = fixture[cursor++];
    artwork.feed(row.event,row.at,row.state);
  }
}
function pause() {
  if (playing) {at=Math.min(duration,(performance.now()-origin)/1000);feedThrough(at);artwork.draw(at,media.matches);}
  clearTimeout(timer);timer=0;playing=false;animating=false;
  updateUI();updateURL();
}
function tick() {
  timer=0;
  if (!playing || disposed) return;
  at=Math.min(duration,(performance.now()-origin)/1000);
  feedThrough(at);
  animating=Boolean(artwork.draw(at,media.matches));
  updateUI();
  if (at >= duration) {playing=false;animating=false;updateUI();updateURL();status.textContent='Sixty seconds. The first flower is here.';return;}
  const next = fixture[cursor]?.at ?? duration;
  // No render loop when the pigment is settled: wake only for the next event.
  const delay = animating && !media.matches ? 1000/30 : Math.max(1,(next-at)*1000);
  timer=setTimeout(tick,delay);
}
function play() {
  if (disposed || playing || document.hidden || !isVisible) return;
  if (at >= duration) seek(0);
  playing=true;origin=performance.now()-at*1000;
  status.textContent='Silent playback.';
  updateUI();tick();
}
function seek(seconds) {
  clearTimeout(timer);timer=0;playing=false;animating=false;
  at=Math.max(0,Math.min(duration,Number(seconds)||0));
  cursor=0;artwork.reset(seed);feedThrough(at);artwork.draw(at,media.matches);
  updateUI();updateURL();
  return statistics();
}
function reset(nextSeed=seed) {
  seed=normalizeSeed(nextSeed);fixture=makeFixture(seed);seek(0);
  status.textContent=`Seed ${seed}.`;
}
function statistics() {
  return {...artwork?.statistics(),at,playing,animating,audioEnabled:false,seed,duration,projection:'desktop-material-checkpoint'};
}
function sizeCanvas() {
  if(disposed)return;
  const width=Math.min(1200,Math.round(canvas.getBoundingClientRect().width*Math.min(devicePixelRatio||1,1.5)));
  const height=Math.round(width*.75);
  if (canvas.width===width && canvas.height===height && artwork) return;
  const wasPlaying=playing,position=at;
  if(artwork) {pause();artwork.dispose();}
  canvas.width=Math.max(1,width);canvas.height=Math.max(1,height);
  artwork=createLivingInk(canvas,{seed,reducedMotion:media.matches});
  seek(position);
  if(wasPlaying) play();
}
function dispose() {
  if(disposed)return;
  pause();disposed=true;listeners.abort();resize.disconnect();visibility.disconnect();artwork.dispose();
}

if (!canvas.getContext('2d', {alpha:false})) {
  status.textContent='Canvas is unavailable. The canonical sixty-second print remains visible.';
} else {
  canvas.hidden=false;poster.hidden=true;controls.hidden=false;
  sizeCanvas();
  seek(params.get('time') || 0);
  playButton.addEventListener('click',()=>playing?pause():play(),{signal:listeners.signal});
  document.querySelector('#replay').addEventListener('click',()=>{seek(0);play();},{signal:listeners.signal});
  document.querySelector('#seed-form').addEventListener('submit',event=>{event.preventDefault();reset(seedInput.value);},{signal:listeners.signal});
  for(const button of document.querySelectorAll('[data-time]')) button.addEventListener('click',()=>{seek(button.dataset.time);status.textContent=`${Math.round(at)}-second checkpoint.`;},{signal:listeners.signal});
  document.querySelector('#save').addEventListener('click',async()=>{
    const blob=await artwork.exportPrint();
    if(!blob) {status.textContent='The print could not be saved.';return;}
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=`audbhida-${seed}-${Math.round(at)}s.png`;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='PNG saved at the current canvas resolution.';
  },{signal:listeners.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},{signal:listeners.signal});
  document.addEventListener('keydown',event=>{
    if(event.code!=='Space' || /INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName) || event.target.isContentEditable)return;
    event.preventDefault();playing?pause():play();
  },{signal:listeners.signal});
  media.addEventListener('change',()=>{const wasPlaying=playing;seek(at);if(wasPlaying)play();},{signal:listeners.signal});
  window.addEventListener('pagehide',dispose,{signal:listeners.signal});
  var resize=new ResizeObserver(()=>sizeCanvas());resize.observe(canvas);
  var visibility=new IntersectionObserver(entries=>{isVisible=entries[0].isIntersecting;if(!isVisible)pause();});visibility.observe(canvas);
  window.livingInkStudy={seek,play,pause,reset,statistics,dispose,get artwork(){return artwork;},get fixture(){return fixture;}};
}
