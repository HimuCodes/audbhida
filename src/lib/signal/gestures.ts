import { compose } from './composition.ts';
import { stream } from './prng.ts';
import {directScene, unprojectScene} from './scene-director.ts';
import type { InstrumentController } from './runtime.ts';
import type { GlyphKind } from './glyphs.ts';
import type { SignalEvent } from './generator.ts';

export function bindGestures(root:HTMLElement,engine:InstrumentController){
  const canvas=root.querySelector('canvas')!,life=new AbortController(),options={signal:life.signal};
  const shell=root.closest<HTMLElement>('[data-audbhida]')!;
  const hint=shell.querySelector<HTMLElement>('.audbhida-hint')!;
  let learned=false;
  try{learned=sessionStorage.getItem('himu:plant-learned')==='yes';}catch{}
  shell.dataset.hint=learned?'hidden':'visible';
  hint.replaceChildren(document.createTextNode('Tap to plant a note. '));
  const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='quiet-button';dismiss.textContent='dismiss';
  dismiss.addEventListener('click',()=>{shell.dataset.hint='hidden';},{signal:life.signal});hint.append(dismiss);
  const teach=(hold=false)=>{
    if(hold){learned=true;shell.dataset.hint='hidden';try{sessionStorage.setItem('himu:plant-learned','yes');}catch{}return;}
    if(learned)return;
    hint.firstChild!.textContent='Hold to sustain a note. ';shell.dataset.hint='visible';
  };
  canvas.addEventListener('keydown',()=>{if(!learned&&hint.firstChild)hint.firstChild.textContent='Enter plants; hold Enter to sustain. ';},options);
  root.querySelector('[data-help]')?.addEventListener('click',()=>{shell.dataset.hint='visible';hint.firstChild!.textContent='Tap to plant; hold to sustain. Arrow keys aim; Enter plants. ';},options);
  let sequence=0,pointer=-1,held=false,moving=false,lastMove=0,lastTap=-Infinity,keyboardPress=false;
  let start={x:0,y:0},point={x:65,y:280};
  let holdTimer:ReturnType<typeof setTimeout>|undefined,repeatTimer:ReturnType<typeof setInterval>|undefined;
  const position=(event:PointerEvent)=>{const box=canvas.getBoundingClientRect();const p=engine.projectPoint?.(event.clientX-box.left,event.clientY-box.top,box.width,box.height)??unprojectScene(directScene(engine.state.seed),{x:event.clientX-box.left,y:event.clientY-box.top},box.width,box.height);return{x:Math.max(35,Math.min(960,p.x)),y:Math.max(35,Math.min(445,p.y))};};
  const emit=(kind:GlyphKind,phase:SignalEvent['gesture']='start',remember=false)=>{
    if(root.dataset.active!=='true')return;
    const state=engine.state,composition=compose(state.seed),id=`gesture:${sequence++}`,r=stream(state.seed,'visitor-gesture',id);
    const raw=Math.max(50,Math.min(88,72+(280-point.y)/8));
    const pitches=Array.from({length:39},(_,i)=>50+i).filter(midi=>composition.scale.some(interval=>(composition.tonic+interval+120)%12===midi%12));
    const midi=pitches.sort((a,b)=>Math.abs(a-raw)-Math.abs(b-raw))[0];
    const event:SignalEvent={id,step:Math.max(0,Math.min(63,Math.round((point.x-65)/850*63))),layer:kind==='hold'?'body':kind==='noise'?'air':'pulse',midi,
      duration:kind==='hold'?1.6:kind==='noise'?.65:.55,velocity:kind==='hold'?.14:kind==='noise'?.18:.48,pan:Math.max(-.7,Math.min(.7,point.x/1000-.5)),entropy:state.entropy,bend:r()-.5,offsets:Array.from({length:18},()=>r()-.5),anchor:{...point},intent:kind,gesture:phase,plant:remember};
    if(phase!=='end')teach(kind==='hold');
    if(kind==='hold')event.notes=composition.chords[Math.floor(engine.time/(60/state.bpm*4))%composition.bars].notes.slice(0,2);
    root.closest<HTMLElement>('[data-audbhida]')!.dataset.touched='true';engine.dispatch(event,remember);
  };
  const cancelTimers=()=>{
    if(holdTimer)clearTimeout(holdTimer);if(repeatTimer)clearInterval(repeatTimer);holdTimer=undefined;repeatTimer=undefined;
    if(held)emit('hold','end');held=false;moving=false;keyboardPress=false;
  };
  const finish=()=>{
    cancelTimers();
    if(pointer>=0&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);pointer=-1;
  };
  const beginPress=(keyboard=false)=>{
    const repeat=!keyboard&&performance.now()-lastTap<1100;if(!keyboard)lastTap=performance.now();
    emit(repeat?'echo':'anchor','start',true);
    holdTimer=setTimeout(()=>{held=true;emit('hold');let count=0;repeatTimer=setInterval(()=>{if(++count>=7){if(repeatTimer)clearInterval(repeatTimer);repeatTimer=undefined;return;}emit('hold');},1250);},350);
  };
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||root.dataset.active!=='true')return;
    event.preventDefault();canvas.focus({preventScroll:true});finish();pointer=event.pointerId;canvas.setPointerCapture(pointer);point=position(event);start={x:event.clientX,y:event.clientY};
    beginPress();
  },options);
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointer)return;
    if(Math.hypot(event.clientX-start.x,event.clientY-start.y)<7&&!moving)return;
    moving=true;if(holdTimer)clearTimeout(holdTimer);if(repeatTimer)clearInterval(repeatTimer);holdTimer=undefined;repeatTimer=undefined;
    if(held){emit('hold','end');held=false;}
    if(performance.now()-lastMove<120)return;lastMove=performance.now();point=position(event);emit('vector','move');
  },options);
  const endPointer=(event:PointerEvent)=>{if(event.pointerId===pointer)finish();};
  canvas.addEventListener('pointerup',endPointer,options);canvas.addEventListener('pointercancel',endPointer,options);canvas.addEventListener('lostpointercapture',endPointer,options);
  canvas.addEventListener('keydown',event=>{
    if(/^Arrow/.test(event.key)||event.key==='Enter'||event.key===' ')root.closest<HTMLElement>('[data-audbhida]')!.dataset.touched='true';
    if(event.key!=='Enter')return;
    event.preventDefault();
    if(event.shiftKey){if(!event.repeat){point=engine.aimPoint;emit('noise');}return;}
    if(event.repeat||keyboardPress||root.dataset.active!=='true')return;
    if(pointer>=0)finish();
    point=engine.aimPoint;keyboardPress=true;moving=false;beginPress(true);
  },options);
  canvas.addEventListener('keyup',event=>{if(event.key==='Enter'&&keyboardPress)cancelTimers();},options);
  canvas.addEventListener('blur',()=>{if(keyboardPress)cancelTimers();},options);
  root.addEventListener('signal:suspend',finish,options);
  root.addEventListener('signal:event',event=>{const semantic=(event as CustomEvent<SignalEvent>).detail;if(semantic.gesture!=='end'&&(semantic.intent||semantic.plant))root.dataset.gestures=String(Number(root.dataset.gestures??0)+1);},options);
  window.addEventListener('blur',finish,options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();},options);
  canvas.setAttribute('aria-label','Audbhida. Touch to plant, drag to steer, hold to sustain. Arrow keys aim; Enter plants, and holding Enter sustains until release; Shift Enter adds texture. Escape leaves.');
  return()=>{finish();life.abort();};
}
