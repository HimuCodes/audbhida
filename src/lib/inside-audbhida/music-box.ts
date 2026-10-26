import { audio } from '../signal/audio.ts';
import { claimSound, releaseSound, soundState, subscribeSound } from '../signal/session.ts';
import { freshSeed, publicSeed } from '../signal/public-seed.ts';
import { stream } from '../signal/prng.ts';
import { createSpecimenGarden, deriveSpecimen, feedSpecimenEvent, specimenState, WIND_SECONDS, SETTLE_SECONDS, type SpecimenEvent } from './model.ts';
import { buildFigure, bindFigure, type MachineProfile } from './figure.ts';
import { drumScore, reseedPose, RESEED_SECONDS, ScoreClock, clamp, pinLoad } from './score.ts';
import { Kinetics, mechanicalPose, WIND_ANGLE } from './kinetics.ts';
import { smoothBetween } from './donor-motion.ts';
import { followInput } from './reference-motion.ts';
import { activateFigure } from '../figure-activity';

export interface InsideAudbhida { dispose(): void; }
const mounted = new WeakMap<HTMLElement, InsideAudbhida>();
export function mountInsideAudbhida(root: HTMLElement): InsideAudbhida {
  const previous = mounted.get(root); if (previous) return previous;
  const lifetime = new AbortController(), options = { signal: lifetime.signal };
  const narrow = matchMedia('(max-width:650px)'), reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const stage = root.querySelector<HTMLElement>('[data-ia-stage]')!;
  const runButton = root.querySelector<HTMLButtonElement>('[data-ia-run]')!;
  const seedButton = root.querySelector<HTMLButtonElement>('[data-ia-seed]')!;
  const slowButton = root.querySelector<HTMLButtonElement>('[data-ia-speed]')!;
  const readout = root.querySelector<HTMLElement>('[data-ia-readout]')!;
  const status = root.querySelector<HTMLElement>('[data-ia-status]')!;
  let profile: MachineProfile = narrow.matches ? 'compact' : 'wide';
  let specimen = deriveSpecimen(publicSeed(new URLSearchParams(location.search).get('seed') ?? root.dataset.seed ?? '4C2A'));
  let score = drumScore(specimen), garden = createSpecimenGarden(specimen), kinetics = new Kinetics(score);
  let state = specimenState(specimen.seed);
  let figure: ReturnType<typeof bindFigure>;
  let mode: 'idle' | 'running' | 'paused' | 'complete' | 'reseeding' = 'idle';
  let visible = false, immersive = false, memory = false, disposed = false, wantsRun = false, moving = false, ownsSound = false;
  let fed = 0, frameId = 0, timer = 0, reseedFrame = 0, soundOn = soundState().enabled;
  let autoStarted = false, soundArmed = false;
  let installed = false, pendingSeed = '', reseedAt = 0;
  let crankLifetime = new AbortController(), gestureFrame = 0;
  let parkedCrank = 0, windStart = 0, windTarget = WIND_ANGLE;
  let cancelCrankGesture=()=>{};
  let reseedBaseAngle=0,reseedPaper=0,pendingOrigin=0;
  const perf = () => performance.now() / 1000;
  const clock = new ScoreClock(perf);
  const ticks = new Set<AudioBufferSourceNode>();
  let tickBuffer: AudioBuffer | undefined;
  const active = () => visible && !document.hidden && !immersive && !memory && !disposed;
  const endTime = () => WIND_SECONDS + specimen.duration + SETTLE_SECONDS;
  const announce = (text: string) => { status.textContent = text; };

  function updateControls(entry?: SpecimenEvent) {
    root.dataset.iaState = mode; root.dataset.seed = specimen.seed; root.dataset.fed = String(fed);
    root.dataset.growth = String(garden.nodes.length - 1); root.dataset.events = String(specimen.events.length);
    runButton.textContent = mode === 'running' ? 'pause' : mode === 'paused' ? 'resume' : mode === 'complete' ? 'wind again' : 'wind';
    runButton.disabled = seedButton.disabled = mode === 'reseeding';
    slowButton.disabled = mode === 'reseeding';
    slowButton.setAttribute('aria-pressed', String(clock.rate === .2));
    slowButton.textContent = clock.rate === .2 ? 'full speed' : 'slow';
    readout.textContent = `${specimen.seed} · ${mode === 'idle' ? 'ready' : mode === 'reseeding' ? 'changing seed' : `${fed} / ${specimen.events.length}${entry ? ' · ' + entry.event.layer : ''}`} · ${garden.nodes.length - 1} growth`;
  }
  function stopFrames() { cancelAnimationFrame(frameId); frameId = 0; clearTimeout(timer); timer = 0; }
  function stopAudio() {
    // The ownership callback checkpoints before another component takes audio.
    clock.sourceFrom(perf);
    if (ownsSound) audio.cancel();
    for (const src of ticks) { try { src.stop(); } catch { /* ended */ } }
    ticks.clear(); ownsSound = false; root.dataset.iaAudio = 'off';
    releaseSound(stopAudio);
  }
  function scheduleTick(when: number, velocity: number) {
    const ctx = audio.context; if (!ctx) return;
    if (!tickBuffer) {
      tickBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .012), ctx.sampleRate);
      const values = tickBuffer.getChannelData(0), random = stream(specimen.seed, 'reader-tick', ctx.sampleRate);
      for (let i = 0; i < values.length; i++) values[i] = (random() * 2 - 1) * Math.exp(-i / 220);
    }
    const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = tickBuffer;
    src.playbackRate.value = .8 + velocity * .6; gain.gain.value = .05;
    src.connect(gain).connect(ctx.destination); src.start(when); ticks.add(src);
    src.onended = () => { ticks.delete(src); src.disconnect(); gain.disconnect(); };
  }
  function scheduleRemaining() {
    if (!ownsSound || !moving || !active() || !audio.context) return;
    const ctx = audio.context, at = clock.read(), origin = ctx.currentTime;
    for (const entry of specimen.events) {
      const seconds = WIND_SECONDS + entry.at;
      if (seconds < at || entry.index <= fed) continue;
      const when = origin + Math.max(.004, (seconds - at) / clock.rate);
      if (entry.event.layer === 'grain') scheduleTick(when, entry.event.velocity);
      else audio.schedule(entry.event, when);
      if (entry.finale) {
        const chord = specimen.composition.progression[0];
        audio.schedule({ id: 'ia-finale', step: 0, layer: 'body', midi: chord.root, velocity: .4, duration: 2.8, pan: 0,
          entropy: specimen.entropy, bend: 0, offsets: [], notes: chord.intervals.slice(1).map(iv => chord.root + iv + 12) }, when);
      }
    }
  }
  function startAudio() {
    if (!soundArmed || !soundOn || !moving || !active() || !audio.context) return;
    claimSound(stopAudio); ownsSound = true;
    const ctx = audio.context; clock.sourceFrom(() => ctx.currentTime);
    root.dataset.iaAudio = 'on'; scheduleRemaining();
  }
  function consume(time: number) {
    let last: SpecimenEvent | undefined;
    while (fed < specimen.events.length && specimen.events[fed].at + WIND_SECONDS <= time) {
      const entry = specimen.events[fed++]; feedSpecimenEvent(garden, entry, state); last = entry;
    }
    if (last) updateControls(last);
  }
  function draw(time: number, force = false) {
    const pose = kinetics.advanceTo(time, reduced.matches);
    pose.crankAngle = mode === 'idle' ? parkedCrank : reduced.matches ? windTarget : windStart + (windTarget - windStart) * smoothBetween(0,.3,time);
    if(time>=.3&&mode!=='idle')parkedCrank=windTarget;
    figure.draw(pose);
    figure.ink(specimen, garden, Math.max(0, time - WIND_SECONDS), pose.progress, reduced.matches, force);
    root.dataset.runSeconds = String(time);
  }
  function renderStage() {
    cancelCrankGesture();
    crankLifetime.abort();crankLifetime = new AbortController();cancelAnimationFrame(gestureFrame);gestureFrame=0;
    stage.innerHTML = buildFigure(specimen, profile, garden);
    figure = bindFigure(stage.querySelector<SVGSVGElement>('svg')!, profile, score);
    bindCrank();
  }
  function finish() {
    const repeat = wantsRun && !reduced.matches;
    consume(endTime()); clock.pause(); moving = wantsRun = false; mode = 'complete'; stopFrames(); stopAudio();
    draw(endTime(), true); updateControls(); if (repeat) { toggleRun(); return; } announce(`Seed ${specimen.seed} complete. The paper keeps ${garden.nodes.length - 1} segments of growth.`);
  }
  function tick() {
    frameId = 0; timer = 0;
    if (!moving || !active()) return;
    const time = clock.read(); consume(time); draw(time, reduced.matches);
    if (time >= endTime()) { finish(); return; }
    if (reduced.matches) {
      const milestones = [WIND_SECONDS + specimen.duration, endTime()];
      const next = fed < specimen.events.length ? specimen.events[fed].at + WIND_SECONDS : milestones.find(t => t > time + .001) ?? endTime();
      timer = window.setTimeout(tick, Math.max(8, (next - time) / clock.rate * 1000));
    } else frameId = requestAnimationFrame(tick);
  }
  function pause() {
    if (!moving) return;
    consume(clock.read()); clock.pause(); moving = false; mode = 'paused'; stopFrames(); stopAudio(); updateControls();
  }
  function resume() {
    if (!active() || !wantsRun || moving) return;
    clock.resume(); moving = true; mode = 'running'; startAudio(); updateControls(); tick();
  }
  function toggleRun(woundFrom?: number) {
    if (mode === 'reseeding') return;
    autoStarted = true;
    if (moving) { wantsRun = false; pause(); announce('Paused. Wind again to resume.'); return; }
    if (mode !== 'paused') {
      garden = createSpecimenGarden(specimen); state = specimenState(specimen.seed); fed = 0;
      kinetics.reset(score);windStart=woundFrom??parkedCrank;windTarget=parkedCrank+WIND_ANGLE;
      clock.start(0); clock.pause(); renderStage(); mode='paused';draw(0, true);
    }
    activateFigure(root);wantsRun = true; resume(); announce(`Running seed ${specimen.seed}. ${specimen.events.length} events. Sound ${soundOn ? 'enabled' : 'off'}.`);
  }
  function toggleSlow() {
    if (mode === 'reseeding') return;
    if (moving) consume(clock.read());
    const hadSound = ownsSound;
    if (hadSound) stopAudio();
    clock.speed(clock.rate === 1 ? .2 : 1);
    if (hadSound) startAudio();
    updateControls(); announce(clock.rate === .2 ? 'One fifth speed. Pitch is unchanged.' : 'Full speed.');
    if (moving) { stopFrames(); tick(); }
  }
  function installSeed() {
    specimen = deriveSpecimen(pendingSeed); score = drumScore(specimen,pendingOrigin); state = specimenState(specimen.seed);
    kinetics.reset(score);
    garden = createSpecimenGarden(specimen); fed = 0; tickBuffer = undefined; installed = true;
    clock.start(0); clock.pause(); renderStage(); updateControls();
    const url = new URL(location.href); url.searchParams.set('seed', specimen.seed); history.replaceState(history.state, '', url);
  }
  function finishReseed() {
    cancelAnimationFrame(reseedFrame); reseedFrame = 0;
    if (!installed) installSeed();
    mode = 'idle'; draw(0, true); updateControls(); announce(`Seed ${specimen.seed} ready. Wind to play.`);
  }
  function reseedTick() {
    reseedFrame = 0;
    if (!active()) { finishReseed(); return; }
    const t = perf() - reseedAt, p = reseedPose(t);
    if (p.install && !installed) installSeed();
    const pose = mechanicalPose(score, 0); pose.clutch = p.clutch;pose.crankAngle=parkedCrank;
    if(!installed){pose.angle=reseedBaseAngle+p.index;pose.progress=reseedPaper;}
    pose.lanes=pose.lanes.map((lane,i)=>({...lane,ring:0,active:false,signal:false,
      load:Math.max(0,...score.pins.filter(pin=>pin.lane===i).map(pin=>pinLoad(pin,pose.angle,p.extension)))}));
    figure.draw(pose, p.extension);
    if (t >= RESEED_SECONDS) finishReseed(); else reseedFrame = requestAnimationFrame(reseedTick);
  }
  function newSeed() {
    if (mode === 'reseeding') return;
    const current=mechanicalPose(score,mode==='idle'?0:clock.read());
    reseedBaseAngle=current.angle;reseedPaper=current.progress;pendingOrigin=current.angle+Math.PI/2+.12;
    cancelCrankGesture();
    wantsRun = false; pause(); stopAudio(); stopFrames(); mode = 'reseeding';
    cancelAnimationFrame(gestureFrame);gestureFrame=0;
    pendingSeed = freshSeed(); installed = false; reseedAt = perf(); updateControls(); announce('Changing seed.');
    if (reduced.matches || !active()) finishReseed(); else reseedTick();
  }
  function visibility() {
    if(!active())cancelCrankGesture();
    if (mode === 'reseeding' && !active()) finishReseed();
    if (!active()) pause();
    else if (!autoStarted && mode === 'idle' && !reduced.matches) { autoStarted = true; toggleRun(); }
    else resume();
  }
  function bindCrank() {
    const hit = stage.querySelector<SVGGElement>('[data-crank]')!;
    const o={signal:crankLifetime.signal};
    let start: { x:number;y:number;id:number;drag:boolean;base:number;target:number;angle:number;last:number;returning:boolean } | undefined;
    cancelCrankGesture=()=>{
      if(!start)return;
      if(hit.hasPointerCapture(start.id))hit.releasePointerCapture(start.id);
      cancelAnimationFrame(gestureFrame);gestureFrame=0;start=undefined;delete root.dataset.winding;
      if(mode==='idle'||mode==='complete'){
        const pose=mechanicalPose(score,mode==='complete'?endTime():0,reduced.matches);pose.crankAngle=parkedCrank;figure.draw(pose);
      }
    };
    const preview=()=>{
      gestureFrame=0;if(!start||!active())return;
      const now=perf(),dt=Math.min(.05,Math.max(0,now-start.last));start.last=now;
      start.angle=reduced.matches?start.target:followInput(start.angle,start.target,dt,start.returning ? .03 : .04);
      if(Math.abs(start.angle-start.target)<.001)start.angle=start.target;
      const pose=mechanicalPose(score,mode==='complete'?endTime():0,reduced.matches);pose.crankAngle=start.angle;
      figure.draw(pose);root.dataset.winding=String((start.angle-start.base)/WIND_ANGLE);
      if(start.returning&&start.angle===start.target){start=undefined;delete root.dataset.winding;return;}
      if(start.angle!==start.target)gestureFrame=requestAnimationFrame(preview);
    };
    const redraw=()=>{if(!gestureFrame)preview();};
    const cancel=()=>{if(!start)return;if(mode!=='idle'&&mode!=='complete'){start=undefined;return;}start.target=start.base;start.returning=true;redraw();};
    hit.addEventListener('pointerdown',event=>{
      if(event.button!==0||mode==='reseeding')return;
      cancelAnimationFrame(gestureFrame);gestureFrame=0;
      start={x:event.clientX,y:event.clientY,id:event.pointerId,drag:false,base:parkedCrank,target:parkedCrank,angle:parkedCrank,last:perf(),returning:false};
    },o);
    window.addEventListener('pointermove',event=>{
      if(!start||start.id!==event.pointerId||start.returning)return;
      const dx=event.clientX-start.x,dy=event.clientY-start.y;
      if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)*1.5){cancel();return;}
      if(mode!=='idle'&&mode!=='complete')return;
      if(!start.drag&&Math.abs(dx)>=6){start.drag=true;hit.setPointerCapture(event.pointerId);}
      if(!start.drag)return;
      start.target=Math.max(start.target,start.base+clamp(dx/90)*WIND_ANGLE);redraw();
    },o);
    window.addEventListener('pointerup',event=>{
      if(!start||start.id!==event.pointerId)return;
      if(hit.hasPointerCapture(event.pointerId))hit.releasePointerCapture(event.pointerId);
      if(start.returning)return;
      const intent=start.target-start.base,from=start.angle,drag=start.drag;
      if(drag&&intent<WIND_ANGLE/2){cancel();return;}
      cancelAnimationFrame(gestureFrame);gestureFrame=0;start=undefined;delete root.dataset.winding;
      runButton.focus({preventScroll:true});toggleRun(drag?from:undefined);
    },o);
    window.addEventListener('pointercancel',cancel,o);
  }
  runButton.disabled = seedButton.disabled = slowButton.disabled = false;
  runButton.addEventListener('click', () => toggleRun(), options); seedButton.addEventListener('click', newSeed, options); slowButton.addEventListener('click', toggleSlow, options);
  root.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable]'))) return;
    if (event.key.toLowerCase() === 's') { event.preventDefault(); toggleSlow(); }
    else if (event.key === 'Escape') { cancelCrankGesture();if(moving){wantsRun = false; pause(); announce('Paused.');} }
  }, options);
  root.querySelector('[data-sound-toggle]')?.addEventListener('click', () => { soundArmed = true; if (soundOn) startAudio(); }, options);
  const unsubscribe = subscribeSound(sound => {
    const changed = soundOn !== sound.enabled; soundOn = sound.enabled;
    if (!changed) return;
    if (moving) consume(clock.read());
    if (soundOn) startAudio(); else stopAudio();
  });
  const intersection = new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; visibility(); }, { threshold: .05 });
  intersection.observe(stage);
  root.dataset.figureOwner='';
  root.dataset.iaAudio='off';
  root.addEventListener('figure:pause',()=>{wantsRun=false;pause();},options);
  document.addEventListener('visibilitychange', visibility, options);
  document.addEventListener('audbhida:visibility', event => { immersive = Boolean((event as CustomEvent<boolean>).detail); visibility(); }, options);
  document.addEventListener('memory:visibility', event => { memory = Boolean((event as CustomEvent<boolean>).detail); visibility(); }, options);
  reduced.addEventListener('change', () => { if (mode === 'reseeding') finishReseed(); if (moving) { stopFrames(); tick(); } else draw(mode === 'idle' ? 0 : clock.read(), true); }, options);
  narrow.addEventListener('change', () => {
    profile = narrow.matches ? 'compact' : 'wide'; renderStage();
    draw(mode === 'idle' ? 0 : clock.read(), true);
  }, options);
  window.addEventListener('pagehide', event => { if (event.persisted) pause(); else dispose(); }, options);
  window.addEventListener('pageshow', event => { if (event.persisted) visibility(); }, options);
  renderStage(); draw(0, true); updateControls();
  function dispose() {
    if (disposed) return; disposed = true; wantsRun = false;
    delete root.dataset.figureOwner;
    cancelCrankGesture();
    clock.pause(); moving = false; stopFrames(); cancelAnimationFrame(reseedFrame); reseedFrame = 0;
    crankLifetime.abort();cancelAnimationFrame(gestureFrame);gestureFrame=0;
    stopAudio(); intersection.disconnect(); unsubscribe(); lifetime.abort(); mounted.delete(root);
  }
  const instance = { dispose }; mounted.set(root, instance); return instance;
}
