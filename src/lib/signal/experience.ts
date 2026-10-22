import {soundState,enableSound} from './session.ts';
import {bindSoundControl} from './sound-control.ts';
import {seededURL} from './public-seed.ts';
import type {InstrumentController} from './runtime.ts';
import type {Portal} from './preview.ts';
import type {SignalEvent} from './generator.ts';
import {captureReturn,claimImmersion,releaseImmersion,playExpansion,playReturn,restoreVisitor} from '../transition.ts';
let shell=document.querySelector<HTMLElement>('[data-audbhida]');
let template:HTMLElement|undefined,standalone:{root:HTMLElement;controller:InstrumentController}|undefined;
type Origin={source:HTMLElement;scroll:number;title:string;portal?:Portal};
type Visit={id:number;token:AbortController;stage:'loading'|'entering'|'open'|'exiting'|'closed';direct:boolean;origin?:Origin;root?:HTMLElement;controller?:InstrumentController;marker?:Comment;inert:{element:HTMLElement;previous:boolean}[];animations:Animation[];timers:ReturnType<typeof setTimeout>[];disposeGestures?:()=>void;pushed:boolean};
let active:Visit|undefined,context:Origin|undefined,installed=false,returning=false,serial=0;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const owns=(visit:Visit)=>active===visit&&!visit.token.signal.aborted;
function restoreContext(visit:Visit){
  if(active!==visit||visit.stage==='closed')return;
  visit.stage='closed';visit.token.abort();visit.timers.forEach(clearTimeout);visit.timers=[];
  visit.animations.forEach(animation=>animation.cancel());visit.animations=[];visit.disposeGestures?.();visit.disposeGestures=undefined;
  visit.controller?.suspend();visit.controller?.freezeDrawing(false);
  if(visit.origin?.portal&&visit.marker){visit.marker.replaceWith(visit.origin.portal.root);visit.marker=undefined;visit.origin.portal.restorePreview();}
  if(shell){shell.inert=false;shell.hidden=true;shell.dataset.stage='closed';}
  visit.inert.forEach(({element,previous})=>element.inert=previous);visit.inert=[];delete document.body.dataset.audbhidaOpen;
  active=undefined;releaseImmersion(visit);document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:false}));
  if(visit.origin){document.title=visit.origin.title;restoreVisitor(visit.origin.source,visit.origin.scroll);}
}
function close(back=false,instant=false){
  const visit=active;if(!visit||visit.stage==='closed')return;
  if(visit.stage==='exiting'){if(instant)restoreContext(visit);return;}
  if(visit.direct){visit.controller?.freezeDrawing(true);visit.controller?.suspend();visit.token.abort();visit.stage='exiting';location.assign('/');return;}
  const origin=visit.root&&captureReturn(visit.root);if(origin&&visit.stage==='open')origin.pageOpacity=0;
  visit.stage='exiting';visit.token.abort();visit.timers.forEach(clearTimeout);visit.timers=[];
  visit.controller?.freezeDrawing(true);visit.controller?.suspend();visit.disposeGestures?.();visit.disposeGestures=undefined;
  visit.animations.forEach(animation=>animation.cancel());visit.animations=[];
  if(shell&&!shell.hidden){shell.inert=true;shell.dataset.stage='exiting';shell.dataset.identity='hidden';document.body.dataset.audbhidaOpen='exiting';}
  const goBack=back&&visit.pushed&&history.state?.audbhida===visit.id;if(goBack)returning=true;
  if(instant||reduced()||document.hidden||!visit.root||!origin||!visit.origin)restoreContext(visit);
  else{
    window.scrollTo(0,visit.origin.scroll);
    try{const motion=playReturn(visit.root,visit.origin.portal?.container,reduced(),origin);visit.animations=motion.animations;void motion.finished.then(()=>restoreContext(visit),()=>{if(active===visit)restoreContext(visit);});}
    catch{restoreContext(visit);}
  }
  if(goBack)history.back();
}
function requestExit(){close(true);}
function pause(ms:number,signal:AbortSignal){return new Promise<void>((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(new DOMException('Interrupted','AbortError'));};const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);signal.addEventListener('abort',abort,{once:true});});}
async function prepareShell(url:URL,signal:AbortSignal){
  if(!shell){
    const response=await fetch(url,{signal});if(!response.ok)throw Error('Audbhida could not open');
    const text=await response.text();signal.throwIfAborted();
    const page=new DOMParser().parseFromString(text,'text/html');shell=page.querySelector<HTMLElement>('[data-audbhida]');if(!shell)throw Error('Audbhida is missing');
    for(const style of page.head.querySelectorAll('style,link[rel="stylesheet"]')){const href=style.getAttribute('href');if(href&&document.querySelector(`link[href="${CSS.escape(href)}"]`))continue;if(style.tagName==='STYLE'&&[...document.head.querySelectorAll('style')].some(existing=>existing.textContent===style.textContent))continue;document.head.append(style.cloneNode(true));}
  }
  signal.throwIfAborted();
  template??=shell.querySelector<HTMLElement>('[data-instrument]')!.cloneNode(true) as HTMLElement;
  shell.removeAttribute('data-direct');shell.hidden=true;document.body.append(shell);
  bindSoundControl(shell.querySelector<HTMLElement>('[data-sound-toggle]')!);
  if(!shell.dataset.bound){shell.dataset.bound='true';shell.querySelector('[data-audbhida-exit]')!.addEventListener('click',event=>{event.preventDefault();requestExit();});shell.querySelector('[data-copy-seeded]')?.addEventListener('click',async event=>{const button=event.currentTarget as HTMLButtonElement;try{await navigator.clipboard.writeText(location.href);button.textContent='copied';}catch{button.textContent='copy unavailable';}});shell.addEventListener('toggle',event=>{const target=event.target;if(target instanceof HTMLDetailsElement&&target.open){if(target.matches('.audbhida-about'))shell!.querySelector<HTMLDetailsElement>('[data-audbhida-tune]')?.removeAttribute('open');else if(target.matches('[data-audbhida-tune]'))shell!.querySelector('.audbhida-about')?.removeAttribute('open');}},{capture:true});}
}
function tune(root:HTMLElement){
  if(root.querySelector('[data-audbhida-tune]'))return;
  const panel=document.createElement('details');panel.className='audbhida-tune';panel.dataset.audbhidaTune='';
  const summary=document.createElement('summary');summary.setAttribute('aria-label','Tune Audbhida');summary.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 7H20M4 17H20M9 3V11M15 13V21"/></svg><span>tune</span>';panel.append(summary);
  const controls=document.createElement('div');for(const child of [...root.children])if(!child.matches('.field,.instrument-status'))controls.append(child);
  const seed=controls.querySelector('.signal-title');if(seed?.firstChild)seed.firstChild.textContent='seed ';
  const old=controls.querySelector<HTMLDetailsElement>('.tune');
  if(root.dataset.workbench==='true'){
    if(old){old.open=true;old.querySelector('summary')!.hidden=true;}
  }else{
    // Move the existing controls, preserving their handlers, IDs and defaults.
    const advanced=document.createElement('details');advanced.className='garden-advanced';
    const more=document.createElement('summary');more.textContent='growth & more';advanced.append(more);
    const body=document.createElement('div');advanced.append(body);
    const transport=controls.querySelector('.transport')!,cluster=transport.querySelector('.cluster')!;
    const growth=document.createElement('div');growth.className='garden-growth';
    growth.append(controls.querySelector('[data-grow]')!,transport.querySelector('.cluster:last-child')!);
    body.append(growth,controls.querySelector('.entropy-control')!);
    controls.querySelector('[data-hold]')!.textContent='hold phrase';
    if(old){
      const music=old.querySelector('.tune-grid')!;music.setAttribute('aria-label','Musical variation');
      controls.insertBefore(music,old);
      old.querySelector('summary')!.remove();
      body.append(...old.children);old.remove();
    }
    const actions=controls.querySelector('.instrument-bottom')!;
    const housekeeping=document.createElement('div');housekeeping.className='garden-housekeeping';
    for(const selector of ['[data-copy]','[data-reset]','[data-clear]'])housekeeping.append(controls.querySelector(selector)!);
    body.append(housekeeping,controls.querySelector('.event-details')!);
    // Transport and music precede optional geometry, files and score inspection.
    controls.insertBefore(transport,controls.querySelector('.layer-controls'));
    controls.insertBefore(advanced,actions);
    cluster.setAttribute('aria-label','Playback');
  }
  panel.append(controls);root.append(panel);
}
async function open(source?:HTMLElement,input=new URL(location.href),fromHistory=false,portal?:Portal,pulse?:SignalEvent){
  if(active||returning)return;
  // A portal whose controller died cannot be shown again; the seed rebuilds it.
  if(portal?.disposed)portal=undefined;
  if(fromHistory&&portal?.container.dataset.fixedSeed){portal=undefined;standalone?.controller.dispose();standalone?.root.remove();standalone=undefined;}
  const began=performance.now(),url=seededURL(input),token=new AbortController();
  const id=fromHistory&&typeof history.state?.audbhida==='number'?history.state.audbhida:++serial;
  const visit:Visit={id,token,stage:'loading',direct:!source,origin:source?{source,scroll:scrollY,title:document.title,portal}:undefined,inert:[],animations:[],timers:[],pushed:fromHistory};
  if(!claimImmersion(visit))return;
  active=visit;if(visit.origin)context=visit.origin;
  try{
  if(visit.direct&&url.href!==location.href)history.replaceState(history.state,'',url);
    await Promise.all([prepareShell(url,token.signal),pause(portal&&!reduced()?110:0,token.signal)]);token.signal.throwIfAborted();
    let root:HTMLElement,controller:InstrumentController;
    if(portal){controller=portal.controller;root=portal.root;visit.marker=document.createComment('Audbhida portal');root.before(visit.marker);controller.freezeDrawing(true);}
    else{
      if(standalone&&(standalone.controller.state.seed!==url.searchParams.get('seed')||(standalone.root.dataset.workbench==='true')!==(url.searchParams.get('view')==='workbench'))){standalone.controller.dispose();standalone.root.remove();standalone=undefined;}
      if(!standalone){const{mountInstrument}=await import('./runtime.ts'),workbench=url.searchParams.get('view')==='workbench',factory=workbench?(await import('./audbhida-visual.ts')).createAudbhidaArtwork:(await import('./ink/artwork.ts')).createInkArtwork;token.signal.throwIfAborted();root=template!.cloneNode(true) as HTMLElement;if(workbench)root.dataset.workbench='true';standalone={root,controller:mountInstrument(root,{managed:true,search:url.search,artwork:factory(url.searchParams.get('seed')!,root)})};}
      root=standalone.root;controller=standalone.controller;
    }
    visit.root=root;visit.controller=controller;tune(root);
    let slot=shell!.querySelector<HTMLElement>('[data-instrument-slot]');if(!slot){slot=document.createElement('div');slot.dataset.instrumentSlot='';shell!.querySelector('[data-instrument]')!.replaceWith(slot);}slot.replaceChildren(root);
    if(source&&!fromHistory){history.pushState({...history.state,audbhida:visit.id},'',url);visit.pushed=true;}
    visit.stage='entering';shell!.inert=false;shell!.hidden=false;shell!.dataset.stage='entering';shell!.dataset.identity='visible';shell!.dataset.hint='visible';delete shell!.dataset.touched;
    document.title='Audbhida / औद्भिद / a signal garden / himu';
    for(const element of [...document.body.children])if(element instanceof HTMLElement&&element!==shell&&!['SCRIPT','STYLE'].includes(element.tagName)){visit.inert.push({element,previous:element.inert});element.inert=true;}
    document.body.dataset.audbhidaOpen='entering';document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:true}));
    controller.setPreview(false);controller.activate();
    if(soundState().wanted){void enableSound().then(()=>{if(pulse&&owns(visit)&&visit.stage!=='exiting')controller.audition(pulse);});}
    if(portal){const expansion=playExpansion(root,portal.container,reduced());visit.animations=expansion.animations;await expansion.finished;}
    else if(!reduced()&&!document.hidden){const reveal=shell!.animate([{opacity:0},{opacity:1}],{duration:240,fill:'forwards'});visit.animations=[reveal];await reveal.finished;}
    token.signal.throwIfAborted();
    controller.setPreview(false);controller.freezeDrawing(false);controller.activate();
    const{bindGestures}=await import('./gestures.ts');token.signal.throwIfAborted();visit.disposeGestures=bindGestures(root,controller);
    visit.stage='open';shell!.dataset.stage='open';document.body.dataset.audbhidaOpen='true';visit.animations.forEach(animation=>animation.cancel());visit.animations=[];
    shell!.querySelector<HTMLElement>('[data-info-seed]')?.replaceChildren(document.createTextNode(controller.state.seed));
    visit.timers.push(setTimeout(()=>{if(active===visit)shell!.dataset.identity='hidden';},Math.max(150,1450-(performance.now()-began))));
    root.querySelector<HTMLCanvasElement>('canvas')!.focus({preventScroll:true});
  }catch(error){
    // A canceled opening no longer owns cleanup; its return or newer visit does.
    // An abort from outside this visit still has to release the page it claimed.
    if(active!==visit||visit.stage==='exiting'||visit.stage==='closed')return;
    const aborted=visit.token.signal.aborted;
    restoreContext(visit);
    // A cancelled opening leaves the visitor exactly where they were.
    if(aborted)return;
    if(!(error instanceof DOMException&&error.name==='NotSupportedError'))console.error(error);
    if(source)location.assign(url);else if(shell){shell.hidden=false;shell.querySelector<HTMLElement>('.static-print')!.hidden=false;}
  }
}
export function enterAudbhida(source?:HTMLElement,url=new URL(location.href),portal?:Portal,pulse?:SignalEvent){
  if(!installed){
    installed=true;
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active&&!document.querySelector('dialog[open]')){event.preventDefault();requestExit();}},{capture:true});
    window.addEventListener('popstate',()=>{
      returning=false;
      if(history.state?.audbhida){
        if(active?.stage==='exiting')restoreContext(active);
        if(!active&&context)void open(context.source,new URL(location.href),true,context.portal);
      }else if(active)close();
    });
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden||!active)return;
      if(active.stage==='exiting')restoreContext(active);
      else if(active.stage==='entering')active.animations.forEach(animation=>{try{animation.finish();}catch{/* Its canceled opening already has an owner. */}});
    });
    window.addEventListener('pagehide',event=>{if(active&&(active.stage==='exiting'||!event.persisted)){returning=false;restoreContext(active);}});
  }
  return open(source,url,false,portal,pulse);
}
