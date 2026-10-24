import {mountInstrument,type InstrumentController,type InstrumentArtwork} from './runtime.ts';
import {createInkArtwork} from './ink/artwork.ts';
import {publicSeed} from './public-seed.ts';
import {unprojectPoint} from './glyph-motion.ts';
import {compose} from './composition.ts';
import {stream} from './prng.ts';
import type {SignalEvent} from './generator.ts';
export interface Portal {container:HTMLElement;readonly root:HTMLElement;readonly controller:InstrumentController;tap(x?:number,y?:number):SignalEvent;restorePreview():void;dispose():void;}
const portals=new WeakMap<HTMLElement,Portal>();
export function mountPortal(container:HTMLElement,factory:(seed:string,root:HTMLElement)=>InstrumentArtwork=createInkArtwork):Portal{
  const old=portals.get(container);if(old)return old;
  const seed=publicSeed(container.dataset.seed??container.dataset.fixedSeed??null);
  let root=container.querySelector<HTMLElement>('[data-instrument]')!;
  const template=root.cloneNode(true) as HTMLElement;
  const mount=(seed:string)=>{root.dataset.preview='true';root.dataset.seed=seed;if(container.dataset.workbench==='true')root.dataset.workbench='true';return mountInstrument(root,{managed:true,preview:true,search:`?seed=${seed}`,artwork:factory(seed,root)});};
  let controller=mount(seed);
  const settings=()=>{const{audioEnabled,...state}=controller.state;return JSON.stringify(state);},canonical=settings();
  controller.setPreview(true);container.dataset.seed=seed;container.dataset.portalReady='true';container.setAttribute('role','button');container.tabIndex=0;container.querySelector<HTMLElement>('[data-portal-fallback]')!.hidden=true;
  let sequence=0,visible=true,memoryOpen=document.body.hasAttribute('data-memory-open');
  const lifetime=new AbortController();
  const portal:Portal={container,get root(){return root;},get controller(){return controller;},tap(x,y){const seed=controller.state.seed,box=container.getBoundingClientRect(),world=controller.projectPoint?.(x===undefined?box.width*.5:x-box.left,y===undefined?box.height*.55:y-box.top,box.width,box.height)??unprojectPoint({x:x===undefined?innerWidth*.5:(x-box.left)/box.width*innerWidth,y:y===undefined?innerHeight*.55:(y-box.top)/box.height*innerHeight},innerWidth,innerHeight),composition=compose(seed),id=`portal:${sequence++}`,r=stream(seed,'portal-input',id),event:SignalEvent={id,step:Math.max(0,Math.min(63,Math.round((world.x-65)/850*63))),layer:'pulse',midi:composition.tonic+60,duration:.55,velocity:.35,pan:0,entropy:controller.state.entropy,bend:r()-.5,offsets:Array.from({length:18},()=>r()-.5),plant:true,anchor:world,intent:'anchor',gesture:'start'};controller.dispatch(event,true);return event;},restorePreview(){
    if(container.dataset.fixedSeed&&settings()!==canonical){controller.dispose();const fresh=template.cloneNode(true) as HTMLElement;root.replaceWith(fresh);root=fresh;controller=mount(container.dataset.fixedSeed);sequence=0;}
    container.dataset.seed=controller.state.seed;controller.setPreview(true);
  },dispose(){observer.disconnect();lifetime.abort();controller.dispose();portals.delete(container);
  }};
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(root.closest('[data-audbhida]'))return;if(visible)controller.activate();else controller.suspend();});observer.observe(container);
  document.addEventListener('audbhida:visibility',event=>{if(root.closest('[data-audbhida]'))return;if((event as CustomEvent<boolean>).detail)controller.suspend();else if(visible)controller.activate();},{signal:lifetime.signal});
  // The opaque Memory study owns the visible pixels. Keep the musical clock
  // and event-fed state with their existing owner, but skip covered painting.
  document.addEventListener('memory:visibility',event=>{
    memoryOpen=(event as CustomEvent<boolean>).detail;
    if(!root.closest('[data-audbhida]'))controller.freezeDrawing(memoryOpen);
  },{signal:lifetime.signal});
  window.addEventListener('pagehide',event=>{if(!event.persisted)portal.dispose();},{signal:lifetime.signal});
  portals.set(container,portal);controller.activate();if(memoryOpen)controller.freezeDrawing(true);return portal;
}
