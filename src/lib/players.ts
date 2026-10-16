import {enableSound,claimSound,releaseSound,subscribeSound,soundState} from './signal/session.ts';
const mounted=new WeakSet<HTMLElement>();
const time=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export function mountPlayers(){
  for(const root of document.querySelectorAll<HTMLElement>('[data-player]')){
    if(mounted.has(root))continue;mounted.add(root);
    const audio=root.querySelector<HTMLAudioElement>('audio')!,play=root.querySelector<HTMLButtonElement>('[data-player-play]')!,seek=root.querySelector<HTMLInputElement>('[data-player-seek]')!,label=root.querySelector('[data-player-time]')!,status=root.querySelector('[data-player-status]')!,bars=[...root.querySelectorAll<SVGRectElement>('[data-peak]')];
    const duration=Number(root.dataset.duration);let pendingSeek:number|undefined;
    const stop=()=>audio.pause();
    const update=()=>{
      const position=audio.currentTime,playing=!audio.paused&&!audio.ended,total=Number.isFinite(audio.duration)?audio.duration:duration;
      root.dataset.playing=String(playing);play.setAttribute('aria-label',`${playing?'Pause':'Play'} ${root.dataset.title}`);
      seek.value=String(position);seek.setAttribute('aria-valuetext',`${time(position)} of ${time(total)}`);label.textContent=position>0?`${time(position)} / ${time(total)}`:time(total);
      const index=Math.floor(position/total*bars.length);bars.forEach((bar,i)=>{bar.toggleAttribute('data-played',i<index);bar.toggleAttribute('data-head',playing&&i===index);});
    };
    play.addEventListener('click',()=>{
      status.textContent='';if(!audio.paused){audio.pause();return;}
      // Both unlocks begin within the trusted gesture; media playback need not wait for engine modules.
      void enableSound();claimSound(stop);void audio.play().catch(error=>{if(error.name==='AbortError'&&audio.paused)return;status.textContent='Playback could not start. Try Play again.';update();});
    });
    seek.addEventListener('input',()=>{const at=Number(seek.value);if(audio.readyState>=1){audio.currentTime=at;update();}else{pendingSeek=at;if(audio.networkState===audio.NETWORK_EMPTY)audio.load();}});
    audio.addEventListener('loadedmetadata',()=>{seek.max=String(audio.duration||duration);if(pendingSeek!==undefined){audio.currentTime=pendingSeek;pendingSeek=undefined;}update();});
    audio.addEventListener('play',()=>{claimSound(stop);if(!soundState().wanted)void enableSound();update();});
    for(const event of ['pause','ended'])audio.addEventListener(event,()=>{releaseSound(stop);update();});
    audio.addEventListener('timeupdate',update);audio.addEventListener('error',()=>{status.textContent='This recording could not load.';update();});
    subscribeSound(({wanted})=>{if(!wanted)stop();});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    audio.controls=false;root.classList.add('player-ready');root.querySelector<HTMLElement>('.player-interface')!.hidden=false;update();
  }
}
