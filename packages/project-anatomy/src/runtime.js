// Inlined into each HTML; runtime has no imports or network dependencies.
(() => {
  const root=document.querySelector('[data-anatomy]'),svg=root.querySelector('svg');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search),id=root.dataset.anatomy;
  const duration=DURATION[id];
  const lifetime=new AbortController(),{signal}=lifetime;
  let state={load:0,distance:.65,mode:'direct',omit:false},time=duration,playing=false,visible=true,raf=0,last=0;
  const output=root.querySelector('[data-status]'),play=root.querySelector('[data-play]'),loop=root.querySelector('[data-loop]');
  if(params.get('theme')==='dark')document.body.dataset.theme='dark';
  if(params.get('embed')==='1')document.body.classList.add('embedded');
  const attr=(el,key,value)=>el?.setAttribute(key,String(value));
  const paint=()=>{
    const frame=frameFor(id,time,state);
    if(frame.trace)attr(svg.querySelector('[data-trace]'),'d',frame.trace);
    svg.querySelectorAll('[data-path]').forEach(path=>{
      const active=!frame.paths||frame.paths.includes(path.dataset.path);
      attr(path,'opacity',active ? .22 : 0);
    });
    svg.querySelectorAll('[data-dot]').forEach(dot=>{
      const fraction=frame.dots[dot.dataset.dot],path=svg.querySelector(`[data-path="${dot.dataset.dot}"]`);
      if(fraction===undefined||!path){attr(dot,'opacity',0);return;}
      const point=path.getPointAtLength(path.getTotalLength()*fraction);
      attr(dot,'cx',point.x);attr(dot,'cy',point.y);attr(dot,'opacity',1);
      dot.classList.toggle('negative',!!frame.negative);
    });
    svg.querySelectorAll('[data-led]').forEach(led=>led.classList.toggle('on',frame.leds.includes(led.dataset.led)));
    svg.querySelectorAll('[data-paper-row]').forEach(row=>attr(row,'opacity',frame.rows?.[Number(row.dataset.paperRow)]?1:.1));
    svg.querySelectorAll('[data-ready]').forEach(mark=>attr(mark,'opacity',frame.ready?1:.1));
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
    if(reduced.matches){time=duration;playing=false;last=0;paint();return;}
    time+=last?Math.min(.1,(now-last)/1000):0;last=now;
    if(time>=duration){if(loop.checked&&!reduced.matches)time=0;else{time=duration;playing=false;}}
    paint();if(playing&&visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(tick);
  };
  const schedule=()=>{if(reduced.matches){time=duration;playing=false;cancel();paint();return;}if(!raf&&playing&&visible&&!document.hidden)raf=requestAnimationFrame(tick);};
  const replay=()=>{
    cancel();time=reduced.matches?duration:0;playing=!reduced.matches;paint();schedule();
  };
  play.addEventListener('click',()=>{if(playing){playing=false;cancel();paint();}else{if(time>=duration)time=0;playing=!reduced.matches;if(reduced.matches)time=duration;paint();schedule();}},{signal});
  root.querySelector('[data-replay]').addEventListener('click',replay,{signal});
  root.querySelectorAll('[data-setting]').forEach(control=>control.addEventListener('change',()=>{
    const key=control.dataset.setting;
    state[key]=control.type==='checkbox'?control.checked:key==='mode'?control.value:Number(control.value);
    root.querySelectorAll('[data-setting="distance"]').forEach(el=>el.disabled=state.load===3);
    replay();
  },{signal}));
  const observer=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;if(!visible)cancel();else schedule();});observer.observe(root);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();else schedule();},{signal});
  window.addEventListener('pagehide',cancel,{signal});window.addEventListener('pageshow',schedule,{signal});
  reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;time=duration;cancel();paint();}},{signal});
  const height=()=>{if(parent!==window)parent.postMessage({type:'anatomy:height',height:Math.ceil(document.documentElement.scrollHeight)},'*');};
  const resize=new ResizeObserver(height);resize.observe(document.body);
  paint();root.classList.add('enhanced');
  root.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);
  if(params.get('autoplay')==='1')replay();
  window.anatomyFigure={replay,pause(){playing=false;cancel();paint();},get state(){return {...state,time,playing};},destroy(){cancel();observer.disconnect();resize.disconnect();lifetime.abort();}};
})();
