import { soundState } from './session.ts';
import type { InstrumentController } from './runtime.ts';

let shell = document.querySelector<HTMLElement>('[data-audbhida]');
let instrument: InstrumentController | undefined;
let disposeGestures: (()=>void) | undefined;
let opening: AbortController | undefined;
let entered = false, direct = false;
let context: { source: HTMLElement; scroll: number; title: string } | undefined;
let soundHome: Node | undefined;
let inert: { element: HTMLElement; previous: boolean }[] = [];
let animations: Animation[] = [];
let surface: HTMLElement | undefined;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function restoreContext() {
  opening?.abort(); opening = undefined;
  animations.forEach(animation => animation.cancel()); animations = [];
  surface?.remove(); surface = undefined;
  instrument?.suspend();
  if (shell) { shell.hidden = true; shell.dataset.stage = 'closed'; shell.style.opacity = ''; }
  const button = document.querySelector('[data-sound-toggle]');
  if (soundHome && button) soundHome.parentNode?.replaceChild(button, soundHome);
  if (button) { const sound=soundState(); button.textContent=sound.enabled?'sound on ● / mute':sound.starting?'starting sound…':sound.wanted?'resume sound ↗':'enable sound ↗'; }
  soundHome = undefined;
  inert.forEach(({ element, previous }) => element.inert = previous); inert = [];
  delete document.body.dataset.audbhidaOpen;
  document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: false }));
  entered = false;
  if (context) { document.title = context.title; window.scrollTo(0, context.scroll); context.source.focus({ preventScroll: true }); }
}

function requestExit() {
  if (direct) { location.assign('/'); return; }
  const hadEntry = entered;
  restoreContext();
  if (hadEntry && history.state?.audbhida) history.back();
}

async function prepare(url: URL, signal: AbortSignal) {
  if (instrument && url.searchParams.has('seed') && instrument.state.seed !== url.searchParams.get('seed')) {
    disposeGestures?.(); instrument.dispose(); instrument = undefined; shell?.remove(); shell = null;
  }
  if (!shell) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Audbhida could not be opened');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    shell = page.querySelector<HTMLElement>('[data-audbhida]');
    if (!shell) throw new Error('Audbhida surface is missing');
    for (const style of page.head.querySelectorAll('style,link[rel="stylesheet"]')) {
      const href = style.getAttribute('href');
      if (href && document.querySelector(`link[href="${CSS.escape(href)}"]`)) continue;
      if (style.tagName === 'STYLE' && [...document.head.querySelectorAll('style')].some(existing => existing.textContent === style.textContent)) continue;
      const copy = style.cloneNode(true) as HTMLElement; copy.dataset.audbhidaStyle = '';
      document.head.append(copy);
    }
  }
  signal.throwIfAborted();
  shell.removeAttribute('data-direct'); shell.hidden = true; document.body.append(shell);
  if (!instrument) {
    const root = shell.querySelector<HTMLElement>('[data-instrument]')!;
    if (!root.querySelector('[data-audbhida-tune]')) {
    const panel = document.createElement('details'); panel.className = 'audbhida-tune'; panel.dataset.audbhidaTune = '';
    const summary = document.createElement('summary'); summary.textContent = 'tune'; panel.append(summary);
    const controls = document.createElement('div');
    for (const child of [...root.children]) if (!child.matches('.field,.instrument-status')) controls.append(child);
    const seedLabel = controls.querySelector('.signal-title');
    if (seedLabel?.firstChild) seedLabel.firstChild.textContent = 'seed ';
    const oldTune = controls.querySelector<HTMLDetailsElement>('.tune');
    if (oldTune) { oldTune.open = true; oldTune.querySelector('summary')!.hidden = true; }
    panel.append(controls); root.append(panel);
    }
    const [{ mountInstrument }, { createAudbhidaArtwork }, { bindGestures }] = await Promise.all([import('./runtime.ts'),import('./audbhida-visual.ts'),import('./gestures.ts')]);
    signal.throwIfAborted(); instrument = mountInstrument(root, { managed: true, search: url.search, artwork:createAudbhidaArtwork(url.searchParams.get('seed')??'73F2',root) });
    disposeGestures=bindGestures(root,instrument);
    shell.querySelector('[data-audbhida-exit]')!.addEventListener('click', event => { event.preventDefault(); requestExit(); });
    root.querySelector('canvas')!.addEventListener('pointerdown', () => shell!.dataset.touched = 'true');
  }
}

async function open(source?: HTMLElement, url = new URL('/signal/', location.origin), fromHistory = false) {
  if (opening || entered) return;
  direct = !source;
  const token = new AbortController(); opening = token;
  if (source) {
    context = { source, scroll: scrollY, title: document.title };
    const specimen = source.querySelector('svg') ?? source.closest('[data-trace],.signal-specimen')?.querySelector('svg');
    const box = specimen?.getBoundingClientRect();
    if (specimen && box && box.width > 0 && box.height > 0 && !reduced()) {
      surface = document.createElement('div'); surface.className = 'audbhida-surface'; surface.setAttribute('aria-hidden', 'true');
      Object.assign(surface.style, { position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, zIndex: '110', transformOrigin: '0 0', pointerEvents: 'none', background: 'var(--paper)' });
      const copy=specimen.cloneNode(true) as SVGElement; copy.style.width='100%'; copy.style.height='100%'; surface.append(copy);
      document.body.append(surface);
    }
  }
  try {
    // Resolve the surface before committing a same-document history entry.
    await prepare(url, token.signal); token.signal.throwIfAborted();
    if (source && !fromHistory) history.pushState({ audbhida: true }, '', url);
    entered = true; shell!.hidden = false; shell!.dataset.stage = 'entering';
    document.title = 'Audbhida / औद्भिद — a signal garden / himu';
    const button = document.querySelector<HTMLElement>('[data-sound-toggle]')!;
    soundHome = document.createComment('shared sound control'); button.replaceWith(soundHome); shell!.querySelector('[data-sound-slot]')!.append(button);
    button.textContent = soundState().enabled ? 'sound ●' : 'sound ○';
    for (const element of [...document.body.children]) if (element instanceof HTMLElement && element !== shell && element !== surface && !['SCRIPT','STYLE'].includes(element.tagName)) { inert.push({ element, previous: element.inert }); element.inert = true; }
    document.body.dataset.audbhidaOpen = 'entering';
    document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: true }));
    instrument!.activate();
    if (surface && !reduced()) {
      const box = surface.getBoundingClientRect(), duration = innerWidth < 650 ? 580 : 800;
      const motion = surface.animate([
        { transform: 'translate(0,0) scale(1,1)', opacity: 1 },
        { transform: `translate(${-box.left}px,${-box.top}px) scale(${innerWidth / box.width},${innerHeight / box.height})`, opacity: 1, offset: .8 },
        { transform: `translate(${-box.left}px,${-box.top}px) scale(${innerWidth / box.width},${innerHeight / box.height})`, opacity: 0 },
      ], { duration, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'forwards' });
      const reveal = shell!.animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration, fill: 'forwards' });
      animations = [motion, reveal]; await motion.finished;
    }
    token.signal.throwIfAborted();
    surface?.remove(); surface = undefined; animations.forEach(animation => animation.cancel()); animations = [];
    shell!.style.opacity = ''; shell!.dataset.stage = 'open'; document.body.dataset.audbhidaOpen = 'true';
    shell!.querySelector<HTMLCanvasElement>('canvas')!.focus({ preventScroll: true });
    opening = undefined;
  } catch (error) {
    const aborted = token.signal.aborted; const wasEntered = entered; restoreContext();
    if (!aborted) {
      console.error(error);
      if (source && !wasEntered) location.assign(url);
      else if (shell) { shell.hidden=false; shell.querySelector<HTMLElement>('.static-print')!.hidden=false; shell.querySelector<HTMLCanvasElement>('canvas')!.hidden=true; }
    }
  }
}

let installed = false;
export function enterAudbhida(source?: HTMLElement, url = new URL(location.href)) {
  if (installed) return open(source, url);
  installed = true;
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && (entered || opening) && !document.querySelector('dialog[open]')) { event.preventDefault(); requestExit(); } }, { capture: true });
  window.addEventListener('popstate', () => {
    if (history.state?.audbhida) { if (!entered && context) void open(context.source, new URL(location.href), true); }
    else if (entered || opening) restoreContext();
  });
  return open(source, url);
}
