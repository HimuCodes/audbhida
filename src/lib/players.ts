import {enableSound,claimSound,releaseSound,subscribeSound,soundState} from './signal/session.ts';
const mounted=new WeakMap<HTMLElement,()=>void>();
const time=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export function mountPlayers(){
  const cleanups:(()=>void)[]=[];
  for(const root of document.querySelectorAll<HTMLElement>('[data-player]')){
    if(mounted.has(root))continue;
    const audio=root.querySelector<HTMLAudioElement>('audio')!,play=root.querySelector<HTMLButtonElement>('[data-player-play]')!,seek=root.querySelector<HTMLInputElement>('[data-player-seek]')!,label=root.querySelector('[data-player-time]')!,status=root.querySelector<HTMLElement>('[data-player-status]')!,bars=[...root.querySelectorAll<SVGRectElement>('[data-peak]')];
    const head=root.querySelector<SVGLineElement>('[data-playhead]');
    const duration=Number(root.dataset.duration),reduced=matchMedia('(prefers-reduced-motion:reduce)');
    let pendingSeek:number|undefined,disposed=false,requested=false,buffering=false,failed=false,touched=false,visible=false;
    let request=0,frame=0,lastBar=-1,lastLabel='';
    const lifetime=new AbortController(),options={signal:lifetime.signal};
    const total=()=>Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:duration;
    const paintHead=()=>head?.setAttribute('transform',`translate(${Math.max(0,Math.min(384,audio.currentTime/total()*384)).toFixed(2)} 0)`);
    const canAnimate=()=>Boolean(head)&&visible&&!document.hidden&&!reduced.matches&&!disposed&&!audio.paused&&!audio.ended&&!buffering&&!requested;
    const cancelFrame=()=>{cancelAnimationFrame(frame);frame=0;root.dataset.playerAnimating='false';};
    const tick=()=>{frame=0;if(!canAnimate()){cancelFrame();return;}paintHead();frame=requestAnimationFrame(tick);};
    const syncFrame=()=>{if(!canAnimate())cancelFrame();else if(!frame){root.dataset.playerAnimating='true';frame=requestAnimationFrame(tick);}};
    function update(){
      if(disposed)return;
      const position=audio.currentTime,playing=!audio.paused&&!audio.ended;
      const state=failed||audio.error?'error':audio.ended?'ended':requested||(buffering&&playing)?'loading':playing?'playing':touched?'paused':'idle';
      root.dataset.playerState=state;root.dataset.playing=String(playing);
      play.setAttribute('aria-label',`${state==='loading'?'Cancel loading':playing?'Pause':'Play'} ${root.dataset.title}`);
      play.setAttribute('aria-pressed',String(playing||requested));
      seek.value=String(position);seek.setAttribute('aria-valuetext',`${time(position)} of ${time(total())}`);
      const text=position>0?`${time(position)} / ${time(total())}`:time(total());if(text!==lastLabel){label.textContent=text;lastLabel=text;}
      const index=Math.floor(position/total()*bars.length);
      if(index!==lastBar){bars.forEach((bar,i)=>bar.toggleAttribute('data-played',i<index));lastBar=index;}
      paintHead();syncFrame();
    }
    function stop(){
      requested=buffering=false;++request;audio.pause();releaseSound(stop);update();
    }
    play.addEventListener('click',()=>{
      touched=true;status.textContent='';
      if(requested||!audio.paused){stop();return;}
      failed=false;requested=buffering=true;const visit=++request;
      if(audio.error||audio.networkState===audio.NETWORK_NO_SOURCE)audio.load();
      status.textContent='Loading recording…';update();
      // Both unlocks stay inside this trusted gesture, without waiting on engine code.
      void enableSound();claimSound(stop);
      void audio.play().then(()=>{
        if(disposed||visit!==request)return;
        requested=buffering=false;status.textContent='';update();
      },error=>{
        if(disposed||visit!==request)return;
        requested=buffering=false;
        if(error.name!=='AbortError'){failed=true;status.textContent='Playback could not start. Try Play again.';}
        else status.textContent='';
        releaseSound(stop);update();
      });
    },options);
    seek.addEventListener('input',()=>{
      touched=true;const at=Number(seek.value);
      if(audio.readyState>=1){audio.currentTime=at;update();}
      else{pendingSeek=at;if(audio.networkState===audio.NETWORK_EMPTY)audio.load();}
    },options);
    audio.addEventListener('loadedmetadata',()=>{
      seek.max=String(total());if(pendingSeek!==undefined){audio.currentTime=pendingSeek;pendingSeek=undefined;}update();
    },options);
    audio.addEventListener('play',()=>{claimSound(stop);if(!soundState().wanted)void enableSound();update();},options);
    audio.addEventListener('playing',()=>{requested=buffering=false;status.textContent='';update();},options);
    audio.addEventListener('waiting',()=>{if(!audio.paused){buffering=true;status.textContent='Buffering…';update();}},options);
    for(const event of ['pause','ended'])audio.addEventListener(event,()=>{
      requested=buffering=false;++request;releaseSound(stop);if(!failed)status.textContent='';update();
    },options);
    audio.addEventListener('timeupdate',update,options);
    audio.addEventListener('error',()=>{requested=buffering=false;failed=true;++request;releaseSound(stop);status.textContent='This recording could not load. Try Play again.';update();},options);
    const unsubscribe=subscribeSound(({wanted})=>{if(!wanted)stop();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else update();},options);
    reduced.addEventListener('change',()=>{paintHead();syncFrame();},options);
    let observer:IntersectionObserver|undefined;
    try{observer=new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting;paintHead();syncFrame();});observer.observe(root);}catch{/* Native media events still update progress if observation is unavailable. */}
    audio.controls=false;root.classList.add('player-ready');root.querySelector<HTMLElement>('.player-interface')!.hidden=false;update();
    const dispose=()=>{
      if(disposed)return;disposed=true;++request;cancelFrame();observer?.disconnect();unsubscribe();lifetime.abort();releaseSound(stop);audio.pause();
      audio.controls=true;root.classList.remove('player-ready');root.removeAttribute('data-playing');root.removeAttribute('data-player-state');root.removeAttribute('data-player-animating');
      root.querySelector<HTMLElement>('.player-interface')!.hidden=true;mounted.delete(root);
    };
    mounted.set(root,dispose);cleanups.push(dispose);
  }
  return ()=>cleanups.forEach(dispose=>dispose());
}
