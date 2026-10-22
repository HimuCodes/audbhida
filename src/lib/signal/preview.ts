import {mountInstrument,type InstrumentController,type InstrumentArtwork} from './runtime.ts';
import {createInkArtwork} from './ink/artwork.ts';
import {publicSeed} from './public-seed.ts';
import {unprojectPoint} from './glyph-motion.ts';
import {compose} from './composition.ts';
import {stream} from './prng.ts';
import type {SignalEvent} from './generator.ts';
export interface Portal {container:HTMLElement;readonly root:HTMLElement;readonly controller:InstrumentController;tap(x?:number,y?:number):SignalEvent;restorePreview():void;readonly disposed:boolean;}
const portals=new WeakMap<HTMLElement,Portal>();
export function mountPortal(container:HTMLElement,factory:(seed:string,root:HTMLElement)=>InstrumentArtwork=createInkArtwork):Portal{
  const old=portals.get(container);if(old&&!old.disposed)return old;
  const seed=publicSeed(container.dataset.seed??container.dataset.fixedSeed??null);
  const current=container.querySelector<HTMLElement>('[data-instrument]')??old?.root;
  if(!current)throw Error('Audbhida portal is missing');
  const template=current.cloneNode(true) as HTMLElement;
  // A portal whose controller died is rebuilt from its own template, so the
  // organism returns from the same seed instead of a frozen canvas.
  let root=current;
  if(old){const fresh=template.cloneNode(true) as HTMLElement;fresh.dataset.mounts='0';current.replaceWith(fresh);root=fresh;}
  const mount=(seed:string)=>{root.dataset.preview='true';root.dataset.seed=seed;if(container.dataset.workbench==='true')root.dataset.workbench='true';return mountInstrument(root,{managed:true,preview:true,search:`?seed=${seed}`,artwork:factory(seed,root)});};
  let controller=mount(seed);
  const settings=()=>{const{audioEnabled,...state}=controller.state;return JSON.stringify(state);},canonical=settings();
  controller.setPreview(true);container.dataset.seed=seed;container.dataset.portalReady='true';container.setAttribute('role','button');container.tabIndex=0;container.querySelector<HTMLElement>('[data-portal-fallback]')!.hidden=true;
  let sequence=0,visible=true;
  const portal:Portal={container,get root(){return root;},get controller(){return controller;},get disposed(){return controller.disposed;},tap(x,y){const seed=controller.state.seed,box=container.getBoundingClientRect(),world=controller.projectPoint?.(x===undefined?box.width*.5:x-box.left,y===undefined?box.height*.55:y-box.top,box.width,box.height)??unprojectPoint({x:x===undefined?innerWidth*.5:(x-box.left)/box.width*innerWidth,y:y===undefined?innerHeight*.55:(y-box.top)/box.height*innerHeight},innerWidth,innerHeight),composition=compose(seed),id=`portal:${sequence++}`,r=stream(seed,'portal-input',id),event:SignalEvent={id,step:Math.max(0,Math.min(63,Math.round((world.x-65)/850*63))),layer:'pulse',midi:composition.tonic+60,duration:.55,velocity:.35,pan:0,entropy:controller.state.entropy,bend:r()-.5,offsets:Array.from({length:18},()=>r()-.5),plant:true,anchor:world,intent:'anchor',gesture:'start'};controller.dispatch(event,true);return event;},restorePreview(){
    if(container.dataset.fixedSeed&&settings()!==canonical){controller.dispose();const fresh=template.cloneNode(true) as HTMLElement;root.replaceWith(fresh);root=fresh;controller=mount(container.dataset.fixedSeed);sequence=0;}
    container.dataset.seed=controller.state.seed;controller.setPreview(true);
  }};
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(root.closest('[data-audbhida]'))return;if(visible)controller.activate();else controller.suspend();});observer.observe(container);
  document.addEventListener('audbhida:visibility',event=>{if(root.closest('[data-audbhida]'))return;if((event as CustomEvent<boolean>).detail)controller.suspend();else if(visible)controller.activate();});
  // A cached page returns with its portal alive; only a real unload disposes it.
  window.addEventListener('pagehide',event=>{if(event.persisted)return;observer.disconnect();controller.dispose();},{once:true});
  // Returning to a hidden tab or a restored cache resumes the same organism.
  document.addEventListener('visibilitychange',()=>{if(document.hidden||!visible||root.closest('[data-audbhida]'))return;controller.activate();});
  window.addEventListener('pageshow',event=>{if(!event.persisted||document.hidden||!visible||root.closest('[data-audbhida]'))return;controller.activate();});
  portals.set(container,portal);controller.activate();return portal;
}
