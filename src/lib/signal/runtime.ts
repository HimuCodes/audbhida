import { audio } from './audio.ts';
import { claimSound, releaseSound, subscribeSound, soundState, toggleSound } from './session.ts';
import { SignalClock } from './clock.ts';
import { compose } from './composition.ts';
import { initialState, layers } from './store.ts';
import { normalizeSeed, stream } from './prng.ts';
import { createGarden, feedGarden } from './garden.ts';
import { drawGarden, gardenSVG, nodePosition } from './visual.ts';
import type { SignalEvent } from './generator.ts';
import type { GardenState } from './garden.ts';
import type { SignalState } from './store.ts';

export interface InstrumentArtwork {
  /** This adapter owns the botanical graph; skip the workbench's growth graph. */
  ownsTopology?: boolean;
  fps?: number;
  statistics?(): {segments:number};
  inspect?(): {segments:number;[key:string]:unknown};
  dispose?(): void;
  input?(x:number,y:number,width:number,height:number):{x:number;y:number};
  feed(event: SignalEvent, garden: GardenState, at: number, state: SignalState, occurrenceId?: string): void;
  /** Prepare one historical seed phrase identically in normal and reduced motion. */
  prefeed?(events: SignalEvent[], timeOf: (event: SignalEvent) => number, state: SignalState): void;
  draw(canvas: HTMLCanvasElement, garden: GardenState, at: number, reduced: boolean, aim?: {step:number;midi:number}): void;
  reset(seed: string): void;
  exportSVG?(garden: GardenState, at: number): string;
  exportPrint?(): {dataURL:string;extension:'png'};
}
export interface InstrumentController {
  readonly state: SignalState;
  readonly garden: GardenState;
  readonly time: number;
  readonly aimPoint: {x:number;y:number};
  activate(): void;
  suspend(): void;
  dispose(): void;
  /** True once the controller has been torn down; it can never draw again. */
  readonly disposed: boolean;
  dispatch(event: SignalEvent, remember?: boolean): void;
  /** Play an already-visualized entry event without feeding growth twice. */
  audition(event: SignalEvent): void;
  setPreview(value:boolean):void;
  freezeDrawing(value:boolean):void;
  projectPoint?(x:number,y:number,width:number,height:number):{x:number;y:number};
}
const mounted = new WeakMap<HTMLElement, InstrumentController>();

export async function playTrace(seed: string) {
  if (!soundState().enabled) return;
  claimSound(() => audio.cancel());
  const state = initialState(seed), clock = new SignalClock(state, () => 0, () => {});
  audio.schedule(clock.events.find(event => event.layer === 'pulse')!, audio.context!.currentTime + .02);
}

export function mountInstrument(root: HTMLElement, options: { managed?: boolean; preview?:boolean; artwork?: InstrumentArtwork; search?: string } = {}): InstrumentController {
  const existing = mounted.get(root); if (existing) return existing;
  const lifetime = new AbortController();
  let active = !options.managed, disposed = false;
  let preview=!!options.preview,drawingFrozen=false,lastPaint=0;
  const compact = root.dataset.compact === 'true', params = new URLSearchParams(options.search ?? location.search);
  const state = initialState(normalizeSeed(compact ? root.dataset.seed ?? null : params.get('seed')));
  if (options.managed && !params.has('entropy')) state.entropy = .75;
  for (const [name, min, max] of [['growth', 0, 4], ['density', 1, 5], ['mutation', 0, 4], ['memory', 0, 7]] as const) {
    const value = params.get(name); if (!compact && value !== null && Number.isFinite(Number(value))) state[name] = Math.max(min, Math.min(max, Math.round(Number(value))));
  }
  if (!compact && params.has('entropy') && Number.isFinite(Number(params.get('entropy')))) state.entropy = Math.max(0, Math.min(1, Number(params.get('entropy'))));
  if (!compact && params.has('layers')) for (const layer of layers) state.activeLayers[layer] = params.get('layers')!.split(',').includes(layer);
  const canvas = root.querySelector('canvas')!, reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (options.artwork?.ownsTopology && !canvas.getContext('2d', { alpha: false }))
    throw new DOMException('Canvas2D is unavailable.', 'NotSupportedError');
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const status = (text: string) => { get('[data-status]').textContent = text; };
  let garden = createGarden(state.seed, preview?220:innerWidth < 600 ? 420 : 1000);
  options.artwork?.reset(state.seed);
  let selected = -1, frame = 0, visible = true, lastBar = -1, signature = '', aiming = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const aim = { step: 0, midi: 72 };
  let pending: { event: SignalEvent; at: number; occurrenceId?: string }[] = [];
  let inputSequence = 0;
  const now = () => state.audioEnabled && audio.context ? audio.context.currentTime : performance.now() / 1000;
  const clock = new SignalClock(state, now, (event, at, absoluteStep) => {
    if (state.audioEnabled) audio.schedule(event, at);
    pending.push({ event, at, occurrenceId: absoluteStep === undefined ? undefined : `score:${absoluteStep}:${event.id}` }); pending.sort((a, b) => a.at - b.at); armEvents();
  });
  const age = () => clock.absoluteStep * clock.stepDuration;
  const feed = (event: SignalEvent, at: number, occurrenceId?: string) => {
    if(options.artwork?.ownsTopology){options.artwork.feed(event,garden,at,state,occurrenceId);return;}
    if(event.plant && event.anchor && !garden.attractors.some(point=>Math.hypot(point.x-event.anchor!.x,point.y-event.anchor!.y)<1)){
      garden.attractors.unshift({...event.anchor,reached:false});garden.attractors.length=Math.min(72,garden.attractors.length);
    }
    feedGarden(garden,event,at,state);options.artwork?.feed(event,garden,at,state);
  };
  if (options.managed && !options.artwork?.ownsTopology) {
    garden.nodes[0].born = -64 * clock.stepDuration;
    for (const event of clock.events) feedGarden(garden, event, (event.step - 64) * clock.stepDuration, state);
  }
  const clearPending = () => { pending = []; if (timer) clearTimeout(timer); timer = undefined; };
  const render = () => {
    if (!active || !visible || document.hidden || disposed || drawingFrozen) return;
    if (options.artwork) options.artwork.draw(canvas, garden, age(), reduced.matches, aiming?aim:undefined);
    else drawGarden(canvas, garden, reduced.matches ? Infinity : age(), reduced.matches, clock.events[selected]?.id, aiming ? aim : undefined);
    const count=options.artwork?.statistics?.().segments??garden.nodes.length-1;
    root.dataset.segments = String(count);
    if (!compact) get('[data-growth]').textContent = `${count} segments / growth ${state.growth + 1}`;
  };
  function armEvents() {
    if (timer || !pending.length || document.hidden) return;
    timer = setTimeout(() => {
      timer = undefined;
      while (pending.length && pending[0].at <= now() + .003) {
        const {event, at, occurrenceId} = pending.shift()!;
        feed(event, clock.timeAt(at), occurrenceId);
      }
      eventList(); if (visible && (!frame || reduced.matches)) render(); armEvents();
    }, Math.max(1, (pending[0].at - now()) * 1000));
  }
  function eventList() {
    if (compact) return;
    const next = clock.events.map(event => `${event.id}:${event.midi}`).join('|'); if (signature === next) return;
    signature = next; const list = get('[data-events]'); list.replaceChildren();
    clock.events.forEach((event, index) => {
      const button = document.createElement('button'); button.textContent = `${event.layer} / ${Math.floor(event.step / 16) + 1}.${event.step % 16 + 1}`;
      button.addEventListener('click', () => select(index)); list.append(button);
    });
  }
  const updateButtons = () => {
    get('[data-sound-state]').textContent = state.audioEnabled ? 'sound on ●' : 'sound off';
    if (!compact) {
      get('[data-hold]').setAttribute('aria-pressed', String(state.held));
      get('[data-pause]').textContent = state.playing ? 'pause' : 'play';
    }
    status(`${state.audioEnabled ? 'listening' : 'sound off'} · ${state.playing ? (reduced.matches ? 'static growth updates' : 'growing') : 'paused'}${state.held ? ' · motif held' : ''}`);
  };
  function select(index: number) {
    selected = index; const event = clock.events[index]; if (!event) return;
    if (!compact) {
      get('[data-selection]').textContent = `${event.layer} / step ${event.step + 1} · MIDI ${event.notes?.join(', ') ?? event.midi} · velocity ${event.velocity.toFixed(2)}`;
      get<HTMLButtonElement>('[data-retrigger]').disabled = false;
    }
    render();
  }
  const loop = () => {
    frame = 0; if (!active || !visible || document.hidden || reduced.matches || !state.playing) return;
    const now=performance.now(),interval=1000/(options.artwork?.fps??(preview?20:60));
    if(now-lastPaint>=interval){lastPaint=now-(now-lastPaint)%interval;render();} const bar = Math.floor(clock.step / 16);
    if (bar !== lastBar) {
      lastBar = bar;
      if (!compact) get('[data-bar]').textContent = `bar ${String((clock.phraseIndex * 4 + bar) % compose(state.seed).bars + 1).padStart(2, '0')}`;
    }
    frame = requestAnimationFrame(loop);
  };
  const startVisual = () => {
    if (frame) cancelAnimationFrame(frame); frame = 0; render();
    if (active && visible && !document.hidden && state.playing && !reduced.matches && !drawingFrozen) frame = requestAnimationFrame(loop);
  };
  const suspend = () => { clock.stop(); if (state.audioEnabled) audio.cancel(); clearPending(); startVisual(); };
  const joinSamples = () => {
    if (state.audioEnabled && state.playing && visible && !document.hidden)
      clock.joinSamples(id => audio.sampleReady(id) && !audio.samplePlaying(id));
  };
  let unsubscribeSamples:(()=>void)|undefined;
  const selectSamples = () => { if (state.audioEnabled) audio.selectSamples(clock.events.flatMap(event => event.sampleId ? [event.sampleId] : [])); };
  const resume = () => { if (active && state.playing && !document.hidden && (state.audioEnabled || visible && (!reduced.matches || options.managed))) { selectSamples(); clock.resume(); joinSamples(); } startVisual(); };
  const stopAudio = () => { unsubscribeSamples?.();unsubscribeSamples=undefined;if (!state.audioEnabled) return; suspend(); state.audioEnabled = false; releaseSound(stopAudio); resume(); updateButtons(); };
  const seedLabel = () => { root.dataset.seed=state.seed;get('[data-seed-label]').textContent = state.seed; get('[data-bpm]').textContent = `${state.bpm} bpm`;root.closest('[data-audbhida]')?.querySelector('[data-info-seed]')?.replaceChildren(document.createTextNode(state.seed)); };
  const reset = () => {
    clearPending(); if (state.audioEnabled) audio.cancel(); garden = createGarden(state.seed, innerWidth < 600 ? 420 : 1000);
    options.artwork?.reset(state.seed);
    clock.reset();
    if (options.artwork?.ownsTopology) options.artwork.prefeed?.(clock.events, event => (event.step - 64) * clock.stepDuration, state);
    if (!state.playing || !active || !visible || document.hidden || !options.managed && reduced.matches && !state.audioEnabled) {clock.stop();clearPending();if(state.audioEnabled)audio.cancel();}
    selectSamples();
    selected = -1; signature = ''; eventList(); seedLabel(); startVisual();
  };
  const shareURL = () => {
    const url = new URL('/signal/', location.origin); url.searchParams.set('seed', state.seed);
    if(root.dataset.workbench==='true')url.searchParams.set('view','workbench');
    for (const name of ['growth', 'density', 'mutation', 'memory', 'entropy'] as const) url.searchParams.set(name, String(state[name]));
    url.searchParams.set('layers', layers.filter(layer => state.activeLayers[layer]).join(',')); return url;
  };
  const saveURL = () => { if (!compact && !preview) history.replaceState(history.state, '', shareURL()); };
  const refresh = () => { clock.refresh(); selectSamples(); selected = -1; signature = ''; eventList(); render(); saveURL(); };
  const followSound = () => {
    if(preview){stopAudio();return;}
    if (active && soundState().enabled && visible && !document.hidden) {
      unsubscribeSamples??=audio.onSampleReady(joinSamples);
      if (!state.audioEnabled) { claimSound(stopAudio); suspend(); state.audioEnabled = true; audio.setTempo(state.bpm); resume(); updateButtons(); }
    } else stopAudio();
  };
  root.classList.add('js-ready');
  root.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button,input').forEach(control => control.disabled = false);
  if (!compact) get<HTMLButtonElement>('[data-retrigger]').disabled = true;
  get('.static-print').hidden = true; canvas.hidden = false; canvas.removeAttribute('aria-hidden'); seedLabel();
  if (!compact) {
    const entropy = get<HTMLInputElement>('[data-entropy]'); entropy.value = String(state.entropy * 100);
    get('[data-entropy-value]').textContent = state.entropy.toFixed(2);
    entropy.addEventListener('input', () => {
      state.entropy = Number(entropy.value) / 100; get('[data-entropy-value]').textContent = state.entropy.toFixed(2);
      clock.refresh(); render(); saveURL();
    });
    get('[data-new]').addEventListener('click', () => {
      state.seed = crypto.getRandomValues(new Uint16Array(1))[0].toString(16).toUpperCase().padStart(4, '0');
      state.bpm = initialState(state.seed).bpm; state.growth = 0; audio.setTempo(state.bpm); reset(); saveURL();
    });
    get('[data-grow]').addEventListener('click', () => {
      state.growth = (state.growth + 1) % 5; render(); saveURL(); status(`Growth rate ${state.growth + 1} / 5. Existing branches stay put.`);
    });
    get('[data-hold]').addEventListener('click', () => { state.held = !state.held; updateButtons(); });
    get('[data-pause]').addEventListener('click', () => {
      state.playing = !state.playing; if (state.playing) resume(); else suspend(); updateButtons();
    });
    root.querySelectorAll<HTMLInputElement>('[data-setting]').forEach(input => {
      const setting = input.dataset.setting as 'density' | 'mutation' | 'memory'; input.value = String(state[setting]); get(`[data-value=${setting}]`).textContent = input.value;
      input.addEventListener('input', () => { state[setting] = Number(input.value); get(`[data-value=${setting}]`).textContent = input.value; refresh(); });
    });
    root.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach(button => {
      const layer = button.dataset.layer as typeof layers[number];
      const update = () => { button.setAttribute('aria-pressed', String(state.activeLayers[layer])); button.querySelector('span')!.textContent = state.activeLayers[layer] ? ' ●' : ' ○'; };
      update(); button.addEventListener('click', () => { state.activeLayers[layer] = !state.activeLayers[layer]; if (!state.activeLayers[layer]) { if (state.audioEnabled) audio.cancel(layer); pending = pending.filter(item => item.event.layer !== layer); } update(); refresh(); joinSamples(); });
    });
    get('[data-copy]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(shareURL().href); status('Seed and settings link copied.'); }
      catch { status(`Copy this link: ${shareURL().href}`); }
    });
    get('[data-reset]').addEventListener('click', () => { state.growth = 0; reset(); saveURL(); updateButtons(); });
    get('[data-export]').addEventListener('click', () => {
      const print=options.artwork?.exportPrint?.();
      if(print){const a=document.createElement('a');a.href=print.dataURL;a.download=`audbhida-${state.seed}.${print.extension}`;a.click();return;}
      const drawing = options.artwork?.exportSVG?.(garden, age()) ?? gardenSVG(garden, reduced.matches ? Infinity : age());
      const url = URL.createObjectURL(new Blob([drawing], { type: 'image/svg+xml' })), a = document.createElement('a');
      a.href = url; a.download = `signal-${state.seed}.svg`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    const dialog = get<HTMLDialogElement>('[data-help-dialog]'); get('[data-help]').addEventListener('click', () => dialog.showModal());
    get<HTMLInputElement>('[data-grain]').addEventListener('change', async event => {
      const file = (event.currentTarget as HTMLInputElement).files?.[0]; if (!file) return;
      if (file.size > 15 * 1024 * 1024) { status('Choose a recording under 15 MB.'); return; }
      try { await audio.loadGrain(file); status(`Recording ready: ${file.name}. ${state.audioEnabled ? 'Grain will use it.' : 'Listen to hear it.'}`); }
      catch { status('Choose a WAV or MP3 recording of 30 seconds or less.'); }
    });
    const retrigger = () => { const event = clock.events[selected]; if (event && state.audioEnabled) audio.schedule(event, audio.context!.currentTime + .02); render(); };
    get('[data-retrigger]').addEventListener('click', retrigger);
    canvas.tabIndex = 0; canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'Growing signal. Arrow keys aim, Enter plants a note. The inspect list also exposes musical events.');
    function plantAt(step: number, midi: number) {
      const index = clock.plants.length, r = stream(state.seed, 'visitor-plant', index);
      const plant: SignalEvent = { id: `plant:${index}`, step, layer: 'pulse', midi, duration: .55, velocity: .48,
        pan: 0, entropy: state.entropy, bend: r() - .5, offsets: Array.from({ length: 18 }, () => r() - .5),
        plant: true, anchor: { x: 65 + step / 63 * 850, y: Math.max(35, Math.min(445, 280 - (midi - 72) * 8)) } };
      if (!clock.addPlant(plant)) { status('48 planted notes. Clear plants or reset to make room.'); return; }
      feed(plant, age(), `input:${inputSequence++}:${plant.id}`); selected = -1; eventList(); startVisual();
      root.dispatchEvent(new CustomEvent('signal:event',{detail:plant}));
      status(`Planted at bar ${Math.floor(step / 16) + 1} · MIDI ${midi}. Sound ${state.audioEnabled ? 'on' : 'off'}.`);
      if (state.audioEnabled) audio.schedule(plant, audio.context!.currentTime + .02);
    }
    canvas.addEventListener('focus', () => { aiming = !options.managed; render(); });
    canvas.addEventListener('blur', () => { aiming = false; render(); });
    canvas.addEventListener('keydown', event => {
      if (event.key.startsWith('Arrow')) {
        aiming = true;
        event.preventDefault(); if (event.key === 'ArrowLeft') aim.step = Math.max(0, aim.step - 1);
        if (event.key === 'ArrowRight') aim.step = Math.min(63, aim.step + 1);
        if (event.key === 'ArrowUp') aim.midi = Math.min(88, aim.midi + 1);
        if (event.key === 'ArrowDown') aim.midi = Math.max(50, aim.midi - 1);
        render(); status(`Aim: bar ${Math.floor(aim.step / 16) + 1} · MIDI ${aim.midi}. Enter to plant.`);
      }
      if (event.key === 'Enter' && !options.managed) { event.preventDefault(); plantAt(aim.step, aim.midi); }
    });
    canvas.addEventListener('click', event => {
      if (options.managed) return;
      const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
      let closest = -1, distance = 12;
      garden.nodes.forEach((node, index) => {
        if (node.born > age()) return;
        const p = nodePosition(garden, index, box.width, box.height)!;
        const d = Math.hypot(x - p.x, y - p.y); if (d < distance) { distance = d; closest = index; }
      });
      if (closest >= 0) {
        const index = clock.events.findIndex(item => item.id === garden.nodes[closest].eventId);
        if (index >= 0) { select(index); retrigger(); return; }
      }
      const worldX = (x - 16) / (box.width - 32) * 1000, worldY = (y - 12) / (box.height - 40) * 500;
      plantAt(Math.max(0, Math.min(63, Math.round((worldX - 65) / 850 * 63))), Math.max(50, Math.min(88, Math.round(72 + (280 - worldY) / 8))));
    });
    get('[data-clear]').addEventListener('click', () => { clock.clearPlants(); eventList(); status('Planted notes cleared from future phrases. Grown branches remain.'); });
    document.addEventListener('keydown', event => {
      if (!active || disposed || preview) return;
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || dialog.open || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,button,a,summary,[contenteditable]'))) return;
      if (options.managed && event.key === 'Enter') return;
      if (event.key.toLowerCase() === 'm') { event.preventDefault(); toggleSound(); return; }
      const map: Record<string, string> = { n: '[data-new]', g: '[data-grow]', h: '[data-hold]', r: '[data-reset]', ' ': '[data-pause]', '?': '[data-help]'};
      if (map[event.key.toLowerCase()]) { event.preventDefault(); get(map[event.key.toLowerCase()]).click(); }
      if (/^[1-4]$/.test(event.key)) get(`[data-layer=${layers[Number(event.key) - 1]}]`).click();
      if (event.key === '[' || event.key === ']') { event.preventDefault(); entropy.value = String(Math.max(0, Math.min(100, Number(entropy.value) + (event.key === ']' ? 5 : -5)))); entropy.dispatchEvent(new Event('input')); }
    }, { signal: lifetime.signal });
  }
  const resize = new ResizeObserver(startVisual); resize.observe(canvas);
  const intersection = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting; followSound(); if (!visible && !state.audioEnabled) suspend(); else resume();
  });
  if (!options.managed) intersection.observe(root);
  document.addEventListener('audbhida:visibility', event => {
    if (options.managed) return;
    active = !(event as CustomEvent<boolean>).detail;
    if (!active) { suspend(); state.audioEnabled = false; releaseSound(stopAudio); }
    else { followSound(); resume(); }
  }, { signal: lifetime.signal });
  // A hidden tab pauses the instrument; returning resumes the same organism.
  let resumeActive=false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resumeActive=active; suspend(); }
    else { if (resumeActive) { active=true; visible=true; } followSound(); resume(); updateButtons(); }
  }, { signal: lifetime.signal });
  reduced.addEventListener('change', () => { if (reduced.matches && !state.audioEnabled) suspend(); else resume(); startVisual(); }, { signal: lifetime.signal });
  window.addEventListener('pagehide', event => { if (!event.persisted) controller.dispose(); }, { signal: lifetime.signal });
  if (options.artwork?.ownsTopology) options.artwork.prefeed?.(clock.events, event => (event.step - 64) * clock.stepDuration, state);
  if (active) clock.start();
  if (reduced.matches) {
    clearPending(); clock.stop();
    if (!options.artwork?.ownsTopology) for (const event of clock.events) feedGarden(garden, event, 0, state);
  }
  eventList(); updateButtons(); startVisual();
  const unsubscribeSound = subscribeSound(followSound);
  const controller: InstrumentController = {
    get state() { return state; }, get garden() { return garden; }, get time() { return age(); },
    get aimPoint() { return {x:65+aim.step/63*850,y:Math.max(35,Math.min(445,280-(aim.midi-72)*8))}; },
    activate() { if (disposed) return; active = visible = true; root.dataset.active = 'true'; followSound(); resume(); updateButtons(); },
    get disposed() { return disposed; },
    suspend() { root.dispatchEvent(new Event('signal:suspend')); active = visible = false; root.dataset.active = 'false'; suspend(); if (options.managed && state.audioEnabled) audio.selectSamples([]); state.audioEnabled = false;unsubscribeSamples?.();unsubscribeSamples=undefined; releaseSound(stopAudio); updateButtons(); },
    dispose() { if (disposed) return; controller.suspend(); disposed = true; lifetime.abort(); resize.disconnect(); intersection.disconnect(); unsubscribeSound(); options.artwork?.dispose?.(); mounted.delete(root); },
    dispatch(event, remember = false) {
      if (!active || disposed) return;
      const remembered = !remember || clock.addPlant(event);
      if (remember && !remembered) status('48 planted notes. Clear plants or reset to make room.');
      else if (remember && event.intent === 'anchor') status(`Planted at bar ${Math.floor(event.step / 16) + 1} · MIDI ${event.midi}. Sound ${state.audioEnabled ? 'on' : 'off'}.`);
      const occurrenceId = `input:${inputSequence++}:${event.id}`;
      if(event.gesture!=='end')feed(event, age(), occurrenceId);
      else options.artwork?.feed(event, garden, age(), state, occurrenceId);
      root.dispatchEvent(new CustomEvent('signal:event', { detail: event }));
      if (state.audioEnabled && event.gesture!=='end') audio.schedule(event, audio.context!.currentTime + .02);
      eventList(); startVisual();
    },
    audition(event){if(active&&!disposed&&!preview&&!document.hidden&&state.audioEnabled)audio.schedule(event,audio.context!.currentTime+.02);},
    setPreview(value){preview=value;root.dataset.preview=String(value);garden.cap=value?Math.max(220,garden.nodes.length):innerWidth<600?420:1000;canvas.tabIndex=value?-1:0;canvas.toggleAttribute('aria-hidden',value);followSound();resume();},
    freezeDrawing(value){drawingFrozen=value;if(value){cancelAnimationFrame(frame);frame=0;}else startVisual();},
    projectPoint:options.artwork?.input,
  };
  root.dataset.mounts = String(Number(root.dataset.mounts ?? 0) + 1); mounted.set(root, controller);
  if(params.has('inspect'))Object.defineProperty(root,'signalInspection',{configurable:true,value:{controller,artwork:options.artwork}});
  return controller;
}
