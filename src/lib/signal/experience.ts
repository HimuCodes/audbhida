import {disableSound} from './session.ts';
import {bindSoundControl} from './sound-control.ts';
import {seededURL} from './public-seed.ts';
import type {InstrumentController} from './runtime.ts';
import type {Portal} from './preview.ts';
import type {SignalEvent} from './generator.ts';
import {playExpansion,restoreVisitor} from '../transition.ts';
let shell=document.querySelector<HTMLElement>('[data-audbhida]');
let template:HTMLElement|undefined,standalone:{root:HTMLElement;controller:InstrumentController}|undefined;
let instrument:InstrumentController|undefined,disposeGestures:(()=>void)|undefined;
let opening:AbortController|undefined,entered=false,direct=false,installed=false,returning=false;
let context:{source:HTMLElement;scroll:number;title:string;url:string;portal?:Portal}|undefined;
let marker:Comment|undefined;
let inert:{element:HTMLElement;previous:boolean}[]=[],animations:Animation[]=[],timers:ReturnType<typeof setTimeout>[]=[];
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function restoreContext(){
  opening?.abort();opening=undefined;timers.forEach(clearTimeout);timers=[];
  animations.forEach(animation=>animation.cancel());animations=[];disposeGestures?.();disposeGestures=undefined;
  instrument?.suspend();instrument?.freezeDrawing(false);
  if(context?.portal&&marker){marker.replaceWith(context.portal.root);marker=undefined;context.portal.restorePreview();}
  instrument=undefined;
  if(shell){shell.hidden=true;shell.dataset.stage='closed';}
  inert.forEach(({element,previous})=>element.inert=previous);inert=[];delete document.body.dataset.audbhidaOpen;
  document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:false}));entered=false;
  if(context){document.title=context.title;restoreVisitor(context.source,context.scroll);}
}
function requestExit(){if(direct){location.assign('/');return;}const hadEntry=entered;restoreContext();if(hadEntry&&history.state?.audbhida){returning=true;history.back();}}
function pause(ms:number,signal:AbortSignal){return new Promise<void>((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(new DOMException('Interrupted','AbortError'));};const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);signal.addEventListener('abort',abort,{once:true});});}
async function prepareShell(url:URL,signal:AbortSignal){
  if(!shell){
    const response=await fetch(url,{signal});if(!response.ok)throw Error('Audbhida could not open');
    const page=new DOMParser().parseFromString(await response.text(),'text/html');shell=page.querySelector<HTMLElement>('[data-audbhida]');if(!shell)throw Error('Audbhida is missing');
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
  const explanation=document.createElement('p');explanation.className='control-explanation';explanation.textContent='Density: how much of the rhythm plays. Mutation: how often related variations appear. Memory: how strongly familiar patterns return. Entropy: future visual growth only.';controls.append(explanation);
  panel.append(controls);root.append(panel);
}
async function open(source?:HTMLElement,input=new URL(location.href),fromHistory=false,portal?:Portal,pulse?:SignalEvent){
  if(opening||entered||returning)return;
  disableSound();
  if(!source&&!shell)shell=document.querySelector<HTMLElement>('[data-audbhida][data-direct]');
  // A restored authored specimen is not the mutated organism encoded in Forward.
  if(fromHistory&&portal?.container.dataset.fixedSeed){portal=undefined;standalone?.controller.dispose();standalone?.root.remove();standalone=undefined;}
  const began=performance.now(),url=seededURL(input),token=new AbortController();opening=token;direct=!source;
  if(direct&&url.href!==location.href)history.replaceState(history.state,'',url);
  if(source)context={source,scroll:scrollY,title:document.title,url:fromHistory&&context?context.url:location.href,portal};
  const box=portal?.container.getBoundingClientRect();
  try{
    await Promise.all([prepareShell(url,token.signal),pause(portal&&!reduced()?110:0,token.signal)]);token.signal.throwIfAborted();
    let root:HTMLElement;
    if(portal){instrument=portal.controller;root=portal.root;marker=document.createComment('Audbhida portal');root.before(marker);instrument.freezeDrawing(true);}
    else{
      if(standalone&&(standalone.controller.state.seed!==url.searchParams.get('seed')||(standalone.root.dataset.workbench==='true')!==(url.searchParams.get('view')==='workbench'))){standalone.controller.dispose();standalone.root.remove();standalone=undefined;}
      if(!standalone){const{mountInstrument}=await import('./runtime.ts'),workbench=url.searchParams.get('view')==='workbench',factory=workbench?(await import('./audbhida-visual.ts')).createAudbhidaArtwork:(await import('./ink/artwork.ts')).createInkArtwork;token.signal.throwIfAborted();root=template!.cloneNode(true) as HTMLElement;if(workbench)root.dataset.workbench='true';standalone={root,controller:mountInstrument(root,{managed:true,search:url.search,artwork:factory(url.searchParams.get('seed')!,root)})};}
      root=standalone.root;instrument=standalone.controller;
    }
    tune(root);
    let slot=shell!.querySelector<HTMLElement>('[data-instrument-slot]');if(!slot){slot=document.createElement('div');slot.dataset.instrumentSlot='';shell!.querySelector('[data-instrument]')!.replaceWith(slot);}slot.replaceChildren(root);
    if(source&&!fromHistory)history.pushState({...history.state,audbhida:true},'',url);
    entered=true;shell!.hidden=false;shell!.dataset.stage='entering';shell!.dataset.identity='visible';shell!.dataset.hint='visible';delete shell!.dataset.touched;
    document.title='Audbhida / औद्भिद / a signal garden / himu';
    for(const element of [...document.body.children])if(element instanceof HTMLElement&&element!==shell&&!['SCRIPT','STYLE'].includes(element.tagName)){inert.push({element,previous:element.inert});element.inert=true;}
    document.body.dataset.audbhidaOpen='entering';document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:true}));
    // Entry remains silent; the backing bitmap stays frozen during FLIP.
    instrument.setPreview(false);instrument.activate();

    // The shared transition grows the root out of the visitor's own element.
    if(box){
      const expansion=playExpansion(root,portal!.container,reduced());
      animations=expansion.animations;await expansion.finished;
    }else if(!reduced()){const reveal=shell!.animate([{opacity:0},{opacity:1}],{duration:240,fill:'forwards'});animations=[reveal];await reveal.finished;}
    token.signal.throwIfAborted();
    instrument.setPreview(false);instrument.freezeDrawing(false);instrument.activate();
    const{bindGestures}=await import('./gestures.ts');token.signal.throwIfAborted();disposeGestures=bindGestures(root,instrument);
    shell!.dataset.stage='open';document.body.dataset.audbhidaOpen='true';animations.forEach(animation=>animation.cancel());animations=[];
    shell!.querySelector<HTMLElement>('[data-info-seed]')?.replaceChildren(document.createTextNode(instrument.state.seed));
    // Deadlines include the handoff, so its duration cannot leave a ghost title.
    timers.push(setTimeout(()=>shell!.dataset.identity='hidden',Math.max(150,1450-(performance.now()-began))));
    root.querySelector<HTMLCanvasElement>('canvas')!.focus({preventScroll:true});opening=undefined;
  }catch(error){if(opening!==token)return;const aborted=token.signal.aborted;restoreContext();if(!aborted){if(!(error instanceof DOMException&&error.name==='NotSupportedError'))console.error(error);if(source)location.assign(url);else if(shell){shell.hidden=false;shell.querySelector<HTMLElement>('.static-print')!.hidden=false;}}}
}
export function enterAudbhida(source?:HTMLElement,url=new URL(location.href),portal?:Portal,pulse?:SignalEvent){
  if(!installed){
    installed=true;
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&(entered||opening)&&!document.querySelector('dialog[open]')){event.preventDefault();requestExit();}},{capture:true});
    document.addEventListener('himu:history',event=>{
      if(!context?.source.isConnected||(!history.state?.audbhida&&(!(entered||opening||returning)||location.href!==context.url)))return;
      event.preventDefault();
      returning=false;
      if(history.state?.audbhida){if(!entered)void open(context.source,new URL(location.href),true,context.portal);}
      else if(entered||opening)restoreContext();
    });
    document.addEventListener('astro:before-swap',()=>{
      returning=false;restoreContext();context=undefined;standalone?.controller.dispose();standalone=undefined;
      if(shell){const button=shell.querySelector<HTMLElement>('[data-sound-toggle]');if(button)bindSoundControl(button)();shell.remove();}
      shell=null;template=undefined;direct=false;
    },{capture:true});
  }
  return open(source,url,false,portal,pulse);
}
