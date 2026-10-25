// Inlined into each HTML; runtime has no imports or network dependencies.
(() => {
  const root=document.querySelector('[data-anatomy]'),svg=root.querySelector('svg');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search),id=root.dataset.anatomy;
  const duration=DURATION[id];
  const lifetime=new AbortController(),{signal}=lifetime;
  let state={load:0,distance:.65,mode:'direct',omit:false,selected:null},time=duration,stopAt=duration,playing=false,visible=true,raf=0,last=0;
  const output=root.querySelector('[data-status]'),play=root.querySelector('[data-play]'),loop=root.querySelector('[data-loop]');
  if(params.get('theme')==='dark')document.body.dataset.theme='dark';
  if(params.get('embed')==='1')document.body.classList.add('embedded');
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
      tag.textContent=id==='slipper-zero'?(frame.packet>=0?PACKETS[frame.packet].type:'PAIR'):id==='cablescope'?frame.labels[dot.dataset.dot]:dot.dataset.dot==='dns'?'DNS':state.mode==='direct'?'TLS':'CONNECT';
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
    if(id==='cablescope'){
      const rho=LOADS[state.load].rho,number=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(2);
      root.querySelector('[data-rho]').textContent=number(rho);root.querySelector('[data-voltage]').textContent=number(1+rho);
      root.querySelector('[data-arrival]').textContent=rho?state.distance.toFixed(2)+'×':'no return';
    }
    if(id==='privacy-pi'){
      const route=state.mode==='direct'?'APPLICATION / TLS\n192.0.2.10 → 203.0.113.42:443\nDirect connection · encrypted application payload':state.mode==='proxy'?'APPLICATION / HTTP CONNECT\nclient → Privoxy :8118 → garden.example:443\nCONNECT garden.example:443 HTTP/1.1\nTLS tunnel · encrypted application payload':'APPLICATION / HTTP CONNECT + SOCKS\nclient → Privoxy :8118 → Tor SOCKS :9050\nCONNECT garden.example:443 HTTP/1.1\nTor circuit → destination :443 · encrypted payload';
      root.querySelector('[data-route-record]').textContent='DNS / UDP\n192.0.2.10:53000 → 192.0.2.53:53\nid=0x4a21 · RD=1 · QTYPE=A · QNAME=garden.example\n\n'+route;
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
    cancel();clearPacketSelection();stopAt=duration;time=reduced.matches?duration:0;playing=!reduced.matches;paint();schedule();
  };
  // Slipper extensions
  // Cable extensions
  play.addEventListener('click',()=>{if(playing){playing=false;cancel();paint();}else if(state.selected!==null){replay();}else{if(time>=duration)time=0;playing=!reduced.matches;if(reduced.matches)time=duration;paint();schedule();}},{signal});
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
  reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;time=stopAt;cancel();paint();}},{signal});
  const height=()=>{if(parent!==window)parent.postMessage({type:'anatomy:height',height:Math.ceil(root.getBoundingClientRect().height)},'*');};
  const resize=new ResizeObserver(height);resize.observe(root);
  paint();root.classList.add('enhanced');
  root.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);
  if(params.get('autoplay')==='1')replay();
  window.anatomyFigure={replay,pause(){playing=false;cancel();paint();},get state(){return {...state,time,playing};},destroy(){playing=false;cancel();closeInspection();observer.disconnect();resize.disconnect();lifetime.abort();}};
})();
