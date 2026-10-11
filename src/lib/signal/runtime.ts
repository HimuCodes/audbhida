import { audio } from './audio.ts';
import { SignalClock } from './clock.ts';
import { initialState, layers } from './store.ts';
import { normalizeSeed, hash } from './prng.ts';
import { drawScore, position, scoreSVG, spineY, spinePoint } from './visual.ts';
import type { SignalEvent } from './generator.ts';
let owner:(()=>void)|undefined;
export function muteTrace(){ audio.mute(); }
export async function playTrace(seed:string) {
  owner?.();await audio.enable();
  const state=initialState(seed),clock=new SignalClock(state,()=>audio.context!.currentTime,()=>{});
  const event=clock.events.find(e=>e.layer==='pulse')!;audio.schedule(event,audio.context!.currentTime+.02);
}
export function mountInstrument(root:HTMLElement) {
  const compact=root.dataset.compact==='true';
  const state=initialState(normalizeSeed(compact?root.dataset.seed??null:new URLSearchParams(location.search).get('seed')));
  if(!compact){const g=Number(new URLSearchParams(location.search).get('growth'));if(Number.isFinite(g)&&g>=0&&g<=4)state.growth=Math.round(g);}
  const canvas=root.querySelector('canvas')!, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  const status=(text:string)=>{get('[data-status]').textContent=text;};
  let selected=-1,clock:SignalClock, frame=0,visible=true,lastBar=-1,lastEventSignature='';
  const stopAudio=()=>{state.audioEnabled=false;audio.mute();restart();updateButtons();};
  const now=()=>state.audioEnabled&&audio.context?audio.context.currentTime:performance.now()/1000;
  clock=new SignalClock(state,now,(event,at)=>{if(state.audioEnabled)audio.schedule(event,at);});
  const updateButtons=()=>{
    get<HTMLButtonElement>('[data-listen]').textContent=state.audioEnabled?'mute ●':'listen ↗';
    get('[data-listen]').setAttribute('aria-pressed',String(state.audioEnabled));
    if(!compact){get('[data-hold]').setAttribute('aria-pressed',String(state.held));get('[data-pause]').textContent=state.playing?'pause':'play';}
    status(`${state.audioEnabled?'listening':'sound off'} · ${state.playing?(reduced.matches?'static print':'visuals running'):'paused'}${state.held?' · mutation held':''}`);
  };
  const eventList=()=>{
    if(compact)return;
    const signature=clock.events.map(event=>event.id).join('|');
    if(signature===lastEventSignature)return;
    lastEventSignature=signature;
    const list=get('[data-events]');list.replaceChildren();
    clock.events.forEach((event,index)=>{const button=document.createElement('button');button.textContent=`${event.layer}${event.flower?`:`+event.flower:''} / ${Math.floor(event.step/16)+1}.${event.step%16+1}`;button.addEventListener('click',()=>select(index));list.append(button);});
  };
  const render=()=>drawScore(canvas,clock.events,state,clock.step,selected,reduced.matches);
  const select=(index:number)=>{
    selected=index;const event=clock.events[index];if(!event)return;
    if(!compact){get('[data-selection]').textContent=`${event.layer}${event.flower?`:`+event.flower:''} / step ${event.step+1} · MIDI ${event.midi} · velocity ${event.velocity.toFixed(2)}`;get<HTMLButtonElement>('[data-retrigger]').disabled=false;}
    render();
  };
  const refresh=()=>{audio.cancel();clock.refresh();selected=-1;eventList();render();};
  const loop=()=>{
    if(!visible||document.hidden||reduced.matches||!state.playing){frame=0;return;}
    render();const bar=Math.floor(clock.step/16);
    if(bar!==lastBar){lastBar=bar;if(!compact)get('[data-bar]').textContent=`bar ${String(bar+1).padStart(2,'0')}`;eventList();}
    frame=requestAnimationFrame(loop);
  };
  const startVisual=()=>{if(frame)cancelAnimationFrame(frame);frame=0;render();if(visible&&!document.hidden&&state.playing&&!reduced.matches)frame=requestAnimationFrame(loop);};
  const restart=()=>{audio.cancel();clock.reset();if(!state.playing)clock.stop();selected=-1;eventList();startVisual();};
  const growthNames=['seed','first bloom','seed-heads','grasses','wild'];
  const updateGrowth=()=>{if(compact)return;get('[data-growth]').textContent=`growth ${String(state.growth).padStart(2,'0')} / ${growthNames[state.growth]}`;};
  const seedLabel=()=>{get('[data-seed-label]').textContent=state.seed;get('[data-bpm]').textContent=`${state.bpm} bpm`;updateGrowth();};  const toggleAudio=async()=>{
    if(state.audioEnabled){stopAudio();return;}
    try{owner?.();await audio.enable();owner=stopAudio;state.audioEnabled=true;state.playing=true;restart();updateButtons();}
    catch{state.audioEnabled=false;updateButtons();status('Sound could not start. Try listen again.');}
  };
  root.classList.add('js-ready');
  root.querySelectorAll<HTMLButtonElement|HTMLInputElement>('button,input').forEach(control=>control.disabled=false);
  get('.static-print').hidden=true;canvas.hidden=false;seedLabel();
  get('[data-listen]').addEventListener('click',toggleAudio);
  if(!compact){
    const entropy=get<HTMLInputElement>('[data-entropy]');
    entropy.addEventListener('input',()=>{state.entropy=Number(entropy.value)/100;get('[data-entropy-value]').textContent=state.entropy.toFixed(2);refresh();});
    get('[data-new]').addEventListener('click',()=>{const bytes=crypto.getRandomValues(new Uint16Array(1));state.seed=bytes[0].toString(16).toUpperCase().padStart(4,'0');state.bpm=initialState(state.seed).bpm;state.growth=0;const url=new URL(location.href);url.searchParams.set('seed',state.seed);history.replaceState(null,'',url);seedLabel();restart();});
    get('[data-grow]').addEventListener('click',()=>{
      if(state.growth>=4){status('Fully grown — wild. New seed to start over.');return;}
      state.growth++;refresh();updateGrowth();const u=new URL(location.href);u.searchParams.set('growth',String(state.growth));history.replaceState(null,'',u);status(`Grew to ${growthNames[state.growth]}. Melody held, harmony moved.`);
    });
    get('[data-hold]').addEventListener('click',()=>{state.held=!state.held;updateButtons();});
    get('[data-pause]').addEventListener('click',()=>{state.playing=!state.playing;if(state.playing){clock.resume();startVisual();}else{clock.stop();audio.cancel();startVisual();}updateButtons();});
    root.querySelectorAll<HTMLInputElement>('[data-setting]').forEach(input=>input.addEventListener('input',()=>{const setting=input.dataset.setting as 'density'|'mutation'|'memory';state[setting]=Number(input.value);get(`[data-value=${setting}]`).textContent=input.value;refresh();}));
    root.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach(button=>button.addEventListener('click',()=>{
      const layer=button.dataset.layer as typeof layers[number];if(layer==='grain'&&!audio.hasGrain){status('Add your recording under tune to use grain.');return;}
      state.activeLayers[layer]=!state.activeLayers[layer];button.setAttribute('aria-pressed',String(state.activeLayers[layer]));button.querySelector('span')!.textContent=state.activeLayers[layer]?' ●':' ○';refresh();
    }));
    get('[data-copy]').addEventListener('click',async()=>{const url=new URL('/signal/',location.origin);url.searchParams.set('seed',state.seed);if(state.growth)url.searchParams.set('growth',String(state.growth));try{await navigator.clipboard.writeText(url.href);status('Seed link copied.');}catch{status(`Copy this link: ${url.href}`);}});
    get('[data-reset]').addEventListener('click',()=>{state.growth=0;restart();updateGrowth();});
    get('[data-export]').addEventListener('click',()=>{const blob=new Blob([scoreSVG(clock.events,state)],{type:'image/svg+xml'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`signal-${state.seed}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    const dialog=get<HTMLDialogElement>('[data-help-dialog]');get('[data-help]').addEventListener('click',()=>dialog.showModal());
    get<HTMLInputElement>('[data-grain]').addEventListener('change',async event=>{
      const file=(event.currentTarget as HTMLInputElement).files?.[0];if(!file)return;
      if(file.size>15*1024*1024){status('Choose a recording under 15 MB.');return;}
      try{const consent=state.audioEnabled;await audio.loadGrain(file);if(!consent)audio.mute();status(`Recording ready: ${file.name}. Enable the grain layer to use it.`);}catch{status('This recording could not be decoded. Try WAV or MP3.');}
    });
    get('[data-retrigger]').addEventListener('click',()=>{const event=clock.events[selected];if(event&&state.audioEnabled)audio.schedule(event,audio.context!.currentTime+.02);render();});
    canvas.tabIndex=0;
    canvas.setAttribute('role','application');
    canvas.setAttribute('aria-label','Signal garden. Click to plant a note, or focus this field and use the arrow keys to aim and Enter to plant.');
    // Keyboard planting: arrows aim along the vine, Enter plants. Same mapping as the pointer.
    const aim={step:0,midi:72};
    canvas.addEventListener('keydown',ev=>{
      const box=canvas.getBoundingClientRect(),bars=box.width<600?2:4,page=bars===2?Math.floor(clock.step/32):0;
      const moved=(()=>{
        if(ev.key==='ArrowLeft'){aim.step=Math.max(0,aim.step-1);return true;}
        if(ev.key==='ArrowRight'){aim.step=Math.min(63,aim.step+1);return true;}
        if(ev.key==='ArrowUp'){aim.midi=Math.min(88,aim.midi+1);return true;}
        if(ev.key==='ArrowDown'){aim.midi=Math.max(50,aim.midi-1);return true;}
        return false;
      })();
      if(moved){
        ev.preventDefault();
        const a=spinePoint(aim.step,box.width,box.height,state.entropy,state.seed,bars,page);
        const g=canvas.getContext('2d');
        if(g){g.save();g.strokeStyle='#315bd6';g.lineWidth=1.4;g.globalAlpha=.9;g.beginPath();g.arc(a.x,a.y,13,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(a.x-19,a.y);g.lineTo(a.x-15,a.y);g.moveTo(a.x+15,a.y);g.lineTo(a.x+19,a.y);g.stroke();g.restore();}
        status(`aim: bar ${Math.floor(aim.step/16)+1} · MIDI ${aim.midi} — Enter to plant`);
        return;
      }
      if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();plantAt(aim.step,aim.midi,0);}
    });
    canvas.addEventListener('blur',()=>render());
    function plantAt(step:number,midi:number,bend:number){
      const index=clock.plants.length;
      const jitter=(k:number)=>hash(`${state.seed}:plant:${index}:${k}`)/4294967296-.5;
      const plant:SignalEvent={id:`plant:${index}`,step,layer:'pulse',midi,duration:.55,velocity:.48,pan:0,entropy:state.entropy,bend:Math.max(-1,Math.min(1,bend/30)),offsets:Array.from({length:18},(_,k)=>jitter(k)),plant:true};
      if(clock.addPlant(plant)){selected=-1;eventList();render();status(`Planted at bar ${Math.floor(step/16)+1} · MIDI ${midi}. Sound stays ${state.audioEnabled?'on':'off'}.`);if(state.audioEnabled)audio.schedule(plant,audio.context!.currentTime+.02);}
      else status('The garden is full — clear plants or reset to start again.');
    }
    canvas.addEventListener('click',event=>{const box=canvas.getBoundingClientRect(),bars=box.width<600?2:4,page=bars===2?Math.floor(clock.step/32):0;let closest=-1,distance=25;clock.events.forEach((item,index)=>{if(item.step<page*bars*16||item.step>=(page+1)*bars*16)return;const p=position(item,box.width,box.height,state.entropy,bars,page,state.seed);const d=Math.hypot(event.clientX-box.left-p.x,event.clientY-box.top-p.y);if(d<distance){distance=d;closest=index;}});
      if(closest>=0){select(closest);if(state.audioEnabled)audio.schedule(clock.events[closest],audio.context!.currentTime+.02);return;}
      const step=Math.max(0,Math.min(63,Math.round((event.clientX-box.left-24)/(box.width-56)*64)));
      const vine=spineY(step,box.height,state.entropy,state.seed);
      const midi=Math.max(50,Math.min(88,72+Math.round((vine-(event.clientY-box.top))/22)));
      plantAt(step,midi,event.clientY-box.top-vine);
    });
    get('[data-clear]')?.addEventListener('click',()=>{clock.clearPlants();selected=-1;eventList();render();status('Plants cleared. The score is untouched.');});
    document.addEventListener('keydown',event=>{
      if(event.ctrlKey||event.metaKey||event.altKey||dialog.open||(event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,button,a,summary,[contenteditable]')))return;
      const map:Record<string,string>={m:'[data-listen]',n:'[data-new]',g:'[data-grow]',h:'[data-hold]',r:'[data-reset]',' ':'[data-pause]','?':'[data-help]'};
      if(map[event.key.toLowerCase()]){event.preventDefault();get(map[event.key.toLowerCase()]).click();}
      if('1234'.includes(event.key)&&event.key.length===1)get(`[data-layer=${layers[Number(event.key)-1]}]`).click();
      if(event.key==='['||event.key===']'){event.preventDefault();entropy.value=String(Math.max(0,Math.min(100,Number(entropy.value)+(event.key===']'?5:-5))));entropy.dispatchEvent(new Event('input'));}
    });
  }
  new ResizeObserver(startVisual).observe(canvas);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible&&!state.audioEnabled)clock.stop();else if(visible&&state.playing&&!state.audioEnabled)clock.start();startVisual();}).observe(root);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clock.stop();audio.cancel();startVisual();}else{if(state.playing)restart();updateButtons();}});
  reduced.addEventListener('change',startVisual);
  window.addEventListener('pagehide',()=>{clock.stop();if(frame)cancelAnimationFrame(frame);if(state.audioEnabled)audio.mute();});
  clock.start();eventList();updateButtons();startVisual();
}
