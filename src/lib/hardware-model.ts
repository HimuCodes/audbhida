import {activateFigure} from './figure-activity';

type ModelState='object'|'structure'|'principle';
interface Motion {pieces:Record<string,number>;scale:number;elevation:number;flow:'reflection'|'network'|'radio'}
const states:ModelState[]=['object','structure','principle'];
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{n=clamp(n);return n*n*(3-2*n);};

/** Donor geometry and signal timing, with one root-owned, demand-driven clock. */
export function mountHardwareModel(root:HTMLElement){
  const config:Motion=JSON.parse(root.dataset.config!);
  const descriptions:string[]=JSON.parse(root.dataset.descriptions!);
  const q=<T extends Element>(selector:string)=>{
    const element=root.querySelector<T>(selector);
    if(!element)throw new Error(`Missing hardware element ${selector}`);
    return element;
  };
  const path=q<SVGPathElement>('.signal-path'),out=root.querySelector<SVGPathElement>('.signal-out');
  const length=path.getTotalLength(),outLength=out?.getTotalLength()??0;
  const pulse=q<SVGCircleElement>('.pulse'),echo=q<SVGCircleElement>('.echo'),halo=q<SVGCircleElement>('.pulse-halo');
  const fx=q<SVGGElement>('.cable-fx'),shadow=q<SVGEllipseElement>('.floor-shadow');
  const pieces=Object.entries(config.pieces).map(([name,lift])=>({lift,elements:Array.from(root.querySelectorAll<SVGGElement>(`[data-assembly="${name}"]`))}));
  const controls=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-model-state]'));
  const play=q<HTMLButtonElement>('[data-model-play]'),replay=q<HTMLButtonElement>('[data-model-replay]');
  const description=q<HTMLElement>('[data-hardware-description]'),readout=q<HTMLElement>('[data-hardware-readout]');
  const status=q<HTMLElement>('[data-model-status]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),phone=matchMedia('(max-width:700px)');
  const lifetime=new AbortController(),options={signal:lifetime.signal};
  let state:ModelState='object',playing=false,visible=false,immersive=false,memory=false,disposed=false;
  let frame=0,last=0,clock=0,lift=0,from=0,target=0,fxOpacity=0,fxFrom=0,fxTarget=0,transitionStart:number|undefined;
  const allowed=()=>visible&&!document.hidden&&!immersive&&!memory&&!disposed;
  const at=(element:SVGCircleElement,point:DOMPoint)=>{element.setAttribute('cx',String(point.x));element.setAttribute('cy',String(point.y));};
  const cancel=()=>{cancelAnimationFrame(frame);frame=0;last=0;};
  function paint(){
    const factor=config.scale*Math.sqrt(1.6)*Math.cos(config.elevation*Math.PI/180)*(phone.matches?.64:1);
    for(const piece of pieces)for(const element of piece.elements)element.setAttribute('transform',`translate(0 ${(-lift*piece.lift*factor).toFixed(2)})`);
    fx.setAttribute('opacity',fxOpacity.toFixed(3));
    shadow.setAttribute('opacity',(.1-lift*.04).toFixed(3));
    const phase=reduced.matches?.45:(clock%3.6)/3.6;
    if(config.flow==='reflection'){
      const returning=phase>.46;
      const t=reduced.matches?.58:returning?1-clamp((phase-.46)/.42):clamp(phase/.42);
      const point=path.getPointAtLength(length*t);
      for(const el of [pulse,echo,halo])at(el,point);
      pulse.setAttribute('opacity',returning?'0':'1');echo.setAttribute('opacity',returning?'1':'0');halo.setAttribute('opacity','.13');
      if(reduced.matches){at(pulse,path.getPointAtLength(length*.25));pulse.setAttribute('opacity','1');echo.setAttribute('opacity','1');}
    }else if(out){
      at(pulse,path.getPointAtLength(length*phase));const point=out.getPointAtLength(outLength*((phase+.4)%1));at(echo,point);at(halo,point);halo.setAttribute('opacity','.1');
    }
    play.textContent=playing?'pause':'play';play.setAttribute('aria-pressed',String(playing));
    root.dataset.modelPlaying=String(playing&&!reduced.matches);
    root.dataset.modelAnimating=String(Boolean(frame));
    root.dataset.modelClock=clock.toFixed(3);
  }
  function schedule(){if(!frame&&allowed()&&!reduced.matches&&(transitionStart!==undefined||playing))frame=requestAnimationFrame(tick);}
  function tick(now:number){
    frame=0;if(!allowed())return;
    const dt=last?Math.min((now-last)/1000,.05):0;last=now;
    if(transitionStart!==undefined){
      const p=clamp((now-transitionStart)/450),amount=smooth(p);
      lift=from+(target-from)*amount;fxOpacity=fxFrom+(fxTarget-fxFrom)*amount;
      if(p===1)transitionStart=undefined;
    }
    if(playing&&state==='principle')clock+=dt;
    paint();schedule();if(!frame)last=0;
    root.dataset.modelAnimating=String(Boolean(frame));
  }
  function settle(){lift=target;fxOpacity=fxTarget;transitionStart=undefined;paint();}
  function select(next:ModelState,reset=false){
    if(disposed)return;
    activateFigure(root);state=next;if(reset)clock=0;
    root.dataset.hardwareState=state;
    playing=state==='principle'&&!reduced.matches;
    from=lift;target=state==='structure'?1:0;fxFrom=fxOpacity;fxTarget=state==='principle'?1:0;
    transitionStart=performance.now();
    controls.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.modelState===state)));
    play.hidden=replay.hidden=readout.hidden=state!=='principle';
    description.textContent=descriptions[states.indexOf(state)];status.textContent=description.textContent;
    if(reduced.matches||!allowed())settle();else{paint();schedule();}
  }
  function suspend(){cancel();if(transitionStart!==undefined)settle();else paint();root.dataset.modelAnimating='false';}
  function sync(){if(allowed()){paint();schedule();}else suspend();}
  // Construct observers before installing listeners, so unavailable enhancement
  // leaves no partially mounted resources behind.
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:0});observer.observe(root);
  for(const [index,button]of controls.entries()){
    button.addEventListener('click',()=>select(button.dataset.modelState as ModelState),options);
    button.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;
      controls[next].focus();select(states[next]);
    },options);
  }
  play.addEventListener('click',()=>{if(playing){playing=false;cancel();settle();}else{activateFigure(root);playing=!reduced.matches;paint();schedule();}},options);
  replay.addEventListener('click',()=>select('principle',true),options);
  root.addEventListener('figure:pause',()=>{playing=false;suspend();},options);
  document.addEventListener('visibilitychange',sync,options);
  document.addEventListener('audbhida:visibility',event=>{immersive=(event as CustomEvent<boolean>).detail;sync();},options);
  document.addEventListener('memory:visibility',event=>{memory=(event as CustomEvent<boolean>).detail;sync();},options);
  addEventListener('resize',sync,options);
  reduced.addEventListener('change',()=>{cancel();if(reduced.matches)playing=false;settle();sync();},options);
  root.dataset.figureOwner='';root.dataset.hardwareReady='';
  root.querySelectorAll<HTMLButtonElement>('button').forEach(button=>button.disabled=false);
  paint();
  return {select,pause(){playing=false;suspend();},dispose(){disposed=true;cancel();observer.disconnect();lifetime.abort();delete root.dataset.figureOwner;}};
}
