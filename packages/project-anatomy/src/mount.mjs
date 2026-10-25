// Generated from runtime.js and *-controls.js by compile-runtime.mjs.
import {DURATION,LOADS,MODES,PACKETS,packetWindow,frameFor} from './model.mjs';
// Inlined into each HTML; runtime has no imports or network dependencies.
export function mountProjectFigure(root, {onActivate = () => {}} = {}) {
  const svg=root.querySelector('svg');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search),id=root.dataset.anatomy;
  const duration=DURATION[id];
  const lifetime=new AbortController(),{signal}=lifetime;
  const resources=[];
  try {
  let state={load:0,distance:.65,mode:'direct',query:0,omit:false,selected:null},time=duration,stopAt=duration,playing=false,visible=true,raf=0,last=0;
  const output=root.querySelector('[data-status]'),play=root.querySelector('[data-play]'),loop=root.querySelector('[data-loop]');
  if(params.get('theme')==='dark')root.dataset.theme='dark';
  if(params.get('embed')==='1')root.classList.add('embedded');
  const attr=(el,key,value)=>el?.setAttribute(key,String(value));
  const paint=()=>{
    const frame=frameFor(id,time,state);
    if(frame.trace)attr(svg.querySelector('[data-trace]'),'d',frame.trace);
    paintCable(frame);
    svg.querySelectorAll('[data-path]').forEach(path=>{
      const active=!frame.paths||frame.paths.includes(path.dataset.path);
      attr(path,'opacity',active ? .22 : 0);
    });
    svg.querySelectorAll('[data-dot]').forEach(dot=>{
      const fraction=frame.dots[dot.dataset.dot],path=svg.querySelector(`[data-path="${dot.dataset.dot}"]`);
      const trail=svg.querySelector(`[data-trail="${dot.dataset.dot}"]`);
      const tag=svg.querySelector(`[data-flight="${dot.dataset.dot}"]`);
      if(fraction===undefined||!path){attr(dot,'opacity',0);attr(trail,'opacity',0);attr(tag,'opacity',0);return;}
      const point=path.getPointAtLength(path.getTotalLength()*fraction);
      attr(dot,'cx',point.x);attr(dot,'cy',point.y);attr(dot,'opacity',1);
      attr(tag,'x',point.x+9);attr(tag,'y',point.y-7);attr(tag,'opacity',1);
      tag.textContent=id==='slipper-zero'?(frame.packet>=0?PACKETS[frame.packet].type:'PAIR'):frame.labels[dot.dataset.dot];
      if(id==='privacy-pi'){attr(tag,'x',Math.max(8,Math.min(point.x+9,790-tag.getComputedTextLength())));attr(tag,'y',Math.max(18,Math.min(480,point.y-7)));}
      const length=path.getTotalLength(),direction=dot.dataset.dot==='outgoing'&&frame.status.startsWith('reflected')?-1:1;
      const points=Array.from({length:8},(_,i)=>path.getPointAtLength(Math.max(0,Math.min(length,length*fraction-direction*(7-i)*3))));
      attr(trail,'d',points.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join(''));attr(trail,'opacity',.75);
      dot.classList.toggle('negative',dot.dataset.dot==='outgoing'&&!!frame.negative);
    });
    svg.querySelectorAll('[data-led]').forEach(led=>led.classList.toggle('on',frame.leds.includes(led.dataset.led)));
    svg.querySelectorAll('[data-paper-row]').forEach(row=>attr(row,'opacity',frame.rows?.[Number(row.dataset.paperRow)]?1:.1));
    svg.querySelectorAll('[data-ready]').forEach(mark=>attr(mark,'opacity',frame.ready?1:.1));
    const beacon=svg.querySelector('[data-beacon]');
    attr(beacon,'opacity',frame.beacon===null||frame.beacon===undefined?0:1-frame.beacon);
    if(frame.beacon!==null&&frame.beacon!==undefined)beacon?.querySelectorAll('ellipse').forEach((el,i)=>{attr(el,'rx',12+frame.beacon*48+i*12);attr(el,'ry',6+frame.beacon*24+i*6);});
    root.querySelectorAll('[data-packet-row]').forEach(row=>{
      const i=Number(row.dataset.packetRow),label=frame.rows?.[i]?'captured':state.omit&&i===3?'not received':frame.packet===i?'in transit':'pending';
      row.dataset.state=label.replace(' ','-');row.querySelector('[data-capture-state]').textContent=label;
    });
    paintSlipper(frame);
    paintPrivacy(frame);
    if(id==='cablescope'){
      const rho=LOADS[state.load].rho,number=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(2);
      root.querySelector('[data-rho]').textContent=number(rho);root.querySelector('[data-voltage]').textContent=number(1+rho);
      root.querySelector('[data-arrival]').textContent=rho?state.distance.toFixed(2)+'×':'no return';
    }
    const fault=svg.querySelector('[data-fault]');
    if(fault){
      const delta=228*(state.distance-.65),x=Number(fault.dataset.unitX)*delta,y=Number(fault.dataset.unitY)*delta;
      for(const node of [fault,svg.querySelector('[data-part="fault-carriage"]')])attr(node,'transform',`translate(${x} ${y})`);
      attr(fault,'opacity',state.load===3?0:1);
    }
    for(const [name,angle] of [['load',state.load*75],['distance',state.distance*240-120],['route',MODES.indexOf(state.mode)*90]])attr(svg.querySelector(`[data-knob="${name}"]`),'transform',`rotate(${angle})`);
    if(output.textContent!==frame.status)output.textContent=frame.status;
    root.dataset.phase=playing?'playing':'paused';
    play.textContent=playing?'Pause':'Play sequence';play.setAttribute('aria-pressed',String(playing));
    root.querySelector('[data-progress]').value=time/duration;
  };
  const cancel=()=>{cancelAnimationFrame(raf);raf=0;last=0;};
  const tick=now=>{
    raf=0;
    if(reduced.matches){time=stopAt;playing=false;last=0;paint();return;}
    time+=last?Math.min(.1,(now-last)/1000):0;last=now;
    if(time>=stopAt){if(stopAt===duration&&loop.checked&&!reduced.matches)time=0;else{time=stopAt;playing=false;}}
    paint();if(playing&&visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(tick);
  };
  const schedule=()=>{if(reduced.matches){time=stopAt;playing=false;cancel();paint();return;}if(!raf&&playing&&visible&&!document.hidden)raf=requestAnimationFrame(tick);};
  const replay=()=>{
    onActivate();cancel();clearPacketSelection();stopAt=duration;time=reduced.matches?duration:0;playing=!reduced.matches;paint();schedule();
  };
  // Inlined inside the figure controller: all resources share its lifetime.
const packetRows=[...root.querySelectorAll('[data-packet-row]')];
const clearPacketSelection=()=>{state.selected=null;for(const row of packetRows)row.open=false;};
const paintSlipper=frame=>{
  if(id!=='slipper-zero')return;
  for(const role of svg.querySelectorAll('[data-part^="role-"]'))role.classList.toggle('is-selected',frame.selectedRoles.includes(role.dataset.part.slice(5)));
  for(const path of svg.querySelectorAll('[data-path]'))path.classList.toggle('is-selected',frame.selectedPaths.includes(path.dataset.path));
  for(const row of svg.querySelectorAll('[data-paper-row]'))row.classList.toggle('is-selected',Number(row.dataset.paperRow)===state.selected);
  if(state.selected!==null&&!playing)for(const el of svg.querySelectorAll('[data-dot],[data-trail],[data-flight],[data-radio-ring]'))attr(el,'opacity',0);
  attr(svg.querySelector('[data-paper-feed]'),'transform',`translate(0 ${frame.paperOffset})`);
  const ghost=svg.querySelector('[data-paper-ghost]'),pending=state.selected!==null&&!frame.rows[state.selected];
  attr(ghost,'opacity',pending ? .65 : 0);
  if(pending)ghost.textContent=`PREVIEW / ${PACKETS[state.selected].type} / ${state.omit&&state.selected===3?'NOT RECEIVED':'PENDING'}`;
  for(const ring of svg.querySelectorAll('[data-radio-ring]')){
    const radio=frame.radio,show=radio&&radio.sender===ring.dataset.radioRing&&radio.phase<1;
    attr(ring,'opacity',show?1-radio.phase:0);
    if(show)ring.querySelectorAll('ellipse').forEach((el,i)=>{attr(el,'rx',12+radio.phase*48+i*12);attr(el,'ry',6+radio.phase*24+i*6);});
    if(state.selected!==null&&!playing)attr(ring,'opacity',0);
  }
  for(const [index,row]of packetRows.entries()){
    row.classList.toggle('is-selected',index===state.selected);
    row.querySelector('[data-replay-packet]').disabled=state.omit&&index===3;
  }
  const chosen=PACKETS[state.selected],status=state.selected===null?'Select a packet to highlight its sender, destination and observed copy.':`${chosen.type} selected / ${state.omit&&state.selected===3?'not received':frame.rows[state.selected]?'captured':'pending'} / highlighted paths do not change capture state.`;
  root.querySelector('[data-selection]').textContent=status;
};
for(const [index,row]of packetRows.entries()){
  row.addEventListener('toggle',()=>{
    if(row.open){
      if(state.selected===index)return;
      playing=false;stopAt=duration;cancel();state.selected=index;
      for(const other of packetRows)if(other!==row)other.open=false;
    }else if(state.selected===index)state.selected=null;
    paint();
  },{signal});
  row.querySelector('[data-replay-packet]').addEventListener('click',()=>{
    const interval=packetWindow(index,state.omit);if(!interval)return;
    onActivate();cancel();state.selected=index;stopAt=interval.end;time=reduced.matches?stopAt:interval.start;playing=!reduced.matches;paint();schedule();
  },{signal});
}

const dialog=root.querySelector('[data-inspect-dialog]');
let closeInspection=()=>{};
if(dialog){
  const opener=root.querySelector('[data-inspect]'),slot=root.querySelector('.drawing'),surface=dialog.querySelector('[data-pan-surface]'),stage=dialog.querySelector('[data-pan-stage]');
  const originalViewBox=svg.getAttribute('viewBox');
  let zoom=1,x=0,y=0,drag=null;
  const updateView=()=>{
    const box=stage.getBoundingClientRect(),scale=Math.min(box.width/800,box.height/500),limitX=Math.max(0,(800*scale*zoom-box.width)/2),limitY=Math.max(0,(500*scale*zoom-box.height)/2);
    x=Math.max(-limitX,Math.min(limitX,x));y=Math.max(-limitY,Math.min(limitY,y));
    attr(svg,'viewBox',`${(800-800/zoom)/2-x/(scale*zoom)} ${(500-500/zoom)/2-y/(scale*zoom)} ${800/zoom} ${500/zoom}`);
    dialog.querySelector('[data-zoom-readout]').textContent=Math.round(zoom*100)+'%';
    dialog.querySelector('[data-zoom-out]').disabled=zoom<=1;dialog.querySelector('[data-zoom-in]').disabled=zoom>=4;
  };
  const reset=()=>{zoom=1;x=0;y=0;updateView();};
  closeInspection=()=>{
    if(dialog.open)dialog.close();
    if(drag&&stage.hasPointerCapture(drag.id))stage.releasePointerCapture(drag.id);
    attr(svg,'viewBox',originalViewBox);slot.append(svg);drag=null;opener.focus({preventScroll:true});
  };
  opener.addEventListener('click',()=>{playing=false;cancel();paint();surface.append(svg);dialog.showModal();reset();dialog.querySelector('[data-inspect-close]').focus();},{signal});
  dialog.querySelector('[data-inspect-close]').addEventListener('click',closeInspection,{signal});
  dialog.addEventListener('close',()=>{if(svg.parentElement===surface)closeInspection();},{signal});
  dialog.querySelector('[data-zoom-in]').addEventListener('click',()=>{zoom=Math.min(4,zoom+.5);updateView();},{signal});
  dialog.querySelector('[data-zoom-out]').addEventListener('click',()=>{zoom=Math.max(1,zoom-.5);updateView();},{signal});
  dialog.querySelector('[data-zoom-reset]').addEventListener('click',reset,{signal});
  stage.addEventListener('pointerdown',event=>{if(zoom<=1||!event.isPrimary||event.button!==0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:x,startY:y};stage.setPointerCapture(event.pointerId);},{signal});
  stage.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;x=drag.startX+event.clientX-drag.x;y=drag.startY+event.clientY-drag.y;updateView();},{signal});
  const finishDrag=event=>{if(drag?.id===event.pointerId)drag=null;};
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,finishDrag,{signal});
  stage.addEventListener('keydown',event=>{const move={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[event.key];if(!move)return;event.preventDefault();x+=move[0];y+=move[1];updateView();},{signal});
  window.addEventListener('resize',()=>{if(dialog.open)updateView();},{signal});
}

  const cableBasis=svg.querySelector('[data-cable-basis]'),cablePath=svg.querySelector('[data-path=outgoing]');
const cableStart=cableBasis?cablePath.getPointAtLength(0):null;
const paintCable=frame=>{
  if(id!=='cablescope')return;
  const distance=state.load===3?1:state.distance,dx=Number(cableBasis.dataset.unitX),dy=Number(cableBasis.dataset.unitY),delta=228*(distance-.65);
  root.querySelector('[data-setting=distance]').value=String(distance);
  svg.querySelectorAll('[data-part=moving-load]').forEach(node=>{attr(node,'transform',`translate(${delta*dx} ${delta*dy})`);node.classList.toggle('load-response',!!frame.faultPulse);});
  svg.querySelectorAll('[data-cable-variant]').forEach(node=>attr(node,'opacity',Number(node.dataset.cableVariant)===distance?1:0));
  attr(cablePath,'d',`M${cableStart.x} ${cableStart.y}L${cableStart.x+228*distance*dx} ${cableStart.y+228*distance*dy}`);
  attr(svg.querySelector('[data-dot=outgoing]'),'r',frame.returning?2+3*frame.amplitude:4);
  svg.querySelector('[data-load-name]').textContent=['OPEN','SHORT','3× Z₀','Z₀'][state.load];
  for(const [component,path]of Object.entries(frame.traces))attr(root.querySelector(`[data-wave="${component}"]`),'d',path);
  for(const step of root.querySelectorAll('[data-cable-stage]')){const n=Number(step.dataset.cableStage);step.classList.toggle('active',frame.stage===n);step.classList.toggle('complete',frame.stage>n);if(frame.stage===n)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');}
  root.querySelector('[data-cable-result]').textContent=frame.result;
  root.querySelector('[data-cable-location]').textContent=frame.stage<5?'pending':state.load===3?'no fault location':`${state.distance.toFixed(2)} × reference length`;
};

  const paintPrivacy=frame=>{
  if(id!=='privacy-pi')return;
  attr(svg.querySelector('[data-block-stop]'),'opacity',frame.blocked&&time>=1.2?1:0);
  for(const [key,value]of [['dns-outcome',frame.dnsOutcome],['app-outcome',frame.appOutcome],['dns-record',frame.dnsRecord],['route-record',frame.appRecord]]){const node=root.querySelector(`[data-${key}]`);if(node.textContent!==value)node.textContent=value;}
  for(const item of root.querySelectorAll('[data-privacy-step]')){const phase=item.dataset.privacyStep;item.classList.toggle('active',frame.phase===phase);if(frame.phase===phase)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');}
};

  play.addEventListener('click',()=>{onActivate();if(playing){playing=false;cancel();paint();}else if(state.selected!==null){replay();}else{if(time>=duration)time=0;playing=!reduced.matches;if(reduced.matches)time=duration;paint();schedule();}},{signal});
  root.querySelector('[data-replay]').addEventListener('click',replay,{signal});
  root.querySelectorAll('[data-setting]').forEach(control=>control.addEventListener('change',()=>{
    const key=control.dataset.setting;
    state[key]=control.type==='checkbox'?control.checked:key==='mode'?control.value:Number(control.value);
    root.querySelectorAll('[data-setting="distance"]').forEach(el=>el.disabled=state.load===3);
    replay();
  },{signal}));
  const settle=()=>{playing=false;time=stopAt;cancel();paint();};
  const observer=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;if(!visible)settle();else schedule();});observer.observe(root);resources.push(()=>observer.disconnect());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)settle();else schedule();},{signal});
  window.addEventListener('pagehide',cancel,{signal});window.addEventListener('pageshow',schedule,{signal});
  reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;time=stopAt;cancel();paint();}},{signal});
  const height=()=>{if(parent!==window)parent.postMessage({type:'anatomy:height',height:Math.ceil(root.getBoundingClientRect().height)},'*');};
  const resize=new ResizeObserver(height);resize.observe(root);resources.push(()=>resize.disconnect());
  root.querySelectorAll('[data-setting]').forEach(el=>{const value=state[el.dataset.setting];if(el.type==='checkbox')el.checked=!!value;else el.value=String(value);});root.querySelectorAll('[data-packet-row]').forEach(el=>el.open=false);loop.checked=false;
  paint();root.classList.add('enhanced');
  root.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);
  if(!root.hasAttribute('data-native-project')&&params.get('autoplay')==='1')replay();
  return {replay,pause(){playing=false;cancel();paint();},get state(){return {...state,time,playing};},destroy(){playing=false;cancel();closeInspection();observer.disconnect();resize.disconnect();lifetime.abort();}};
  } catch(error) {lifetime.abort();resources.forEach(dispose=>dispose());root.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);throw error;}
}