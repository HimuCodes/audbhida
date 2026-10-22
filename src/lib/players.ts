import {enableSound,claimSound,releaseSound,subscribeSound,soundState} from './signal/session.ts';
const mounted=new WeakMap<HTMLElement,()=>void>();
const time=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export function mountPlayers(){
  const cleanups:(()=>void)[]=[];
  for(const root of document.querySelectorAll<HTMLElement>('[data-player]')){
    if(mounted.has(root))continue;
    const audio=root.querySelector<HTMLAudioElement>('audio')!,play=root.querySelector<HTMLButtonElement>('[data-player-play]')!,seek=root.querySelector<HTMLInputElement>('[data-player-seek]')!,label=root.querySelector('[data-player-time]')!,status=root.querySelector('[data-player-status]')!,bars=[...root.querySelectorAll<SVGRectElement>('[data-peak]')];
    const duration=Number(root.dataset.duration);let pendingSeek:number|undefined,disposed=false;
    const lifetime=new AbortController(),options={signal:lifetime.signal};
    const stop=()=>audio.pause();
    const update=()=>{
      if(disposed)return;
      const position=audio.currentTime,playing=!audio.paused&&!audio.ended,total=Number.isFinite(audio.duration)?audio.duration:duration;
      root.dataset.playing=String(playing);play.setAttribute('aria-label',`${playing?'Pause':'Play'} ${root.dataset.title}`);
      seek.value=String(position);seek.setAttribute('aria-valuetext',`${time(position)} of ${time(total)}`);label.textContent=position>0?`${time(position)} / ${time(total)}`:time(total);
      const index=Math.floor(position/total*bars.length);bars.forEach((bar,i)=>{bar.toggleAttribute('data-played',i<index);bar.toggleAttribute('data-head',playing&&i===index);});
    };
    play.addEventListener('click',()=>{
      status.textContent='';if(!audio.paused){audio.pause();return;}
      // A parser-created element may have rejected its URL before Astro adopted it.
      // Retry selection in this live document, only after the visitor presses Play.
      if(audio.error||audio.networkState===audio.NETWORK_NO_SOURCE)audio.load();
      // Both unlocks begin within the trusted gesture; media playback need not wait for engine modules.
      void enableSound();claimSound(stop);void audio.play().catch(error=>{if(disposed||error.name==='AbortError'&&audio.paused)return;status.textContent='Playback could not start. Try Play again.';update();});
    },options);
    seek.addEventListener('input',()=>{const at=Number(seek.value);if(audio.readyState>=1){audio.currentTime=at;update();}else{pendingSeek=at;if(audio.networkState===audio.NETWORK_EMPTY)audio.load();}},options);
    audio.addEventListener('loadedmetadata',()=>{seek.max=String(audio.duration||duration);if(pendingSeek!==undefined){audio.currentTime=pendingSeek;pendingSeek=undefined;}update();},options);
    audio.addEventListener('play',()=>{claimSound(stop);if(!soundState().wanted)void enableSound();update();},options);
    for(const event of ['pause','ended'])audio.addEventListener(event,()=>{releaseSound(stop);update();},options);
    audio.addEventListener('timeupdate',update,options);audio.addEventListener('error',()=>{status.textContent='This recording could not load.';update();},options);
    const unsubscribe=subscribeSound(({wanted})=>{if(!wanted)stop();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},options);
    audio.controls=false;root.classList.add('player-ready');root.querySelector<HTMLElement>('.player-interface')!.hidden=false;update();
    const dispose=()=>{
      if(disposed)return;
      disposed=true;unsubscribe();lifetime.abort();releaseSound(stop);stop();
      audio.controls=true;root.classList.remove('player-ready');root.removeAttribute('data-playing');
      root.querySelector<HTMLElement>('.player-interface')!.hidden=true;
      mounted.delete(root);
    };
    mounted.set(root,dispose);cleanups.push(dispose);
  }
  return ()=>cleanups.forEach(dispose=>dispose());
}
