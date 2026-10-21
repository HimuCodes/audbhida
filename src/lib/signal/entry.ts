import {enableSound} from './session.ts';
export function installAudbhida(){
  let pending:AbortController|undefined;
  const activate=(source:HTMLElement,url:URL,event?:MouseEvent)=>{
    if(pending)return;const token=new AbortController();pending=token;
    void enableSound();
    void(async()=>{
      const portalElement=source.closest<HTMLElement>('[data-audbhida-portal]');
      const workbench=portalElement?.dataset.workbench==='true';
      if(workbench)url.searchParams.set('view','workbench');
      const factory=workbench?(await import('./audbhida-visual.ts')).createAudbhidaArtwork:undefined;
      const portal=portalElement?(await import('./preview.ts')).mountPortal(portalElement,factory):undefined;
      if(token.signal.aborted)return;
      const pulse=portal?.tap(event?.clientX,event?.clientY);if(portal)url.searchParams.set('seed',portal.controller.state.seed);
      const{enterAudbhida}=await import('./experience.ts');if(!token.signal.aborted)await enterAudbhida(portalElement??source,url,portal,pulse);
    })().catch(()=>{if(!token.signal.aborted)location.assign(url);}).finally(()=>pending=undefined);
  };
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||!(event.target instanceof Element)||event.target.closest('[data-audbhida]'))return;
    const portal=event.target.closest<HTMLElement>('[data-audbhida-portal]');
    const link=event.target.closest<HTMLAnchorElement>('a[href]');if(!portal&&(!link||link.target||link.hasAttribute('download')))return;
    const url=portal?new URL('/signal/',location.origin):new URL(link!.href);if(url.origin!==location.origin||url.pathname!=='/signal/')return;
    event.preventDefault();activate(portal??link!,url,event);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){pending?.abort();pending=undefined;}
    if((event.key==='Enter'||event.key===' ')&&event.target instanceof HTMLElement&&event.target.matches('[data-audbhida-portal]')){event.preventDefault();activate(event.target,new URL('/signal/',location.origin));}
  },{capture:true});
  if(document.querySelector('[data-audbhida]'))void import('./experience.ts').then(module=>module.enterAudbhida());
}
