import {mountInstrument,type InstrumentController} from './runtime.ts';
import {createAudbhidaArtwork} from './audbhida-visual.ts';
import {publicSeed} from './public-seed.ts';
import {unprojectPoint} from './glyph-motion.ts';
import {compose} from './composition.ts';
import {stream} from './prng.ts';
export interface Portal {container:HTMLElement;root:HTMLElement;controller:InstrumentController;tap(x?:number,y?:number):void;}
const portals=new WeakMap<HTMLElement,Portal>();
export function mountPortal(container:HTMLElement):Portal{
  const old=portals.get(container);if(old)return old;
  const seed=publicSeed(container.dataset.seed??container.dataset.fixedSeed??null),root=container.querySelector<HTMLElement>('[data-instrument]')!;
  root.dataset.preview='true';root.dataset.seed=seed;
  const controller=mountInstrument(root,{managed:true,preview:true,search:`?seed=${seed}`,artwork:createAudbhidaArtwork(seed,root)});
  controller.setPreview(true);container.dataset.seed=seed;container.dataset.portalReady='true';container.setAttribute('role','button');container.tabIndex=0;container.querySelector<HTMLElement>('[data-portal-fallback]')!.hidden=true;
  let sequence=0,visible=true;
  const portal:Portal={container,root,controller,tap(x,y){const seed=controller.state.seed,box=container.getBoundingClientRect(),world=unprojectPoint({x:x===undefined?innerWidth*.5:(x-box.left)/box.width*innerWidth,y:y===undefined?innerHeight*.55:(y-box.top)/box.height*innerHeight},innerWidth,innerHeight),composition=compose(seed),id=`portal:${sequence++}`,r=stream(seed,'portal-input',id);controller.dispatch({id,step:Math.max(0,Math.min(63,Math.round((world.x-65)/850*63))),layer:'pulse',midi:composition.tonic+60,duration:.55,velocity:.35,pan:0,entropy:controller.state.entropy,bend:r()-.5,offsets:Array.from({length:18},()=>r()-.5),plant:true,anchor:world,intent:'anchor',gesture:'start'},true);}};
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(root.closest('[data-audbhida]'))return;if(visible)controller.activate();else controller.suspend();});observer.observe(container);
  document.addEventListener('audbhida:visibility',event=>{if(root.closest('[data-audbhida]'))return;if((event as CustomEvent<boolean>).detail)controller.suspend();else if(visible)controller.activate();});
  window.addEventListener('pagehide',()=>{observer.disconnect();controller.dispose();},{once:true});
  portals.set(container,portal);controller.activate();return portal;
}
