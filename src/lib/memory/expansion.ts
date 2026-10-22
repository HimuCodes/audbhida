/** Memory's passive study shares Audbhida's entry and return choreography. */
import {captureReturn,claimImmersion,releaseImmersion,playExpansion,playReturn,restoreVisitor} from '../transition.ts';

const destination = '/lab/memory-study/';
type Origin = { source: HTMLElement; scroll: number; title: string };
type Visit = Origin & {
  id: number;
  lifetime: AbortController;
  stage: 'loading' | 'entering' | 'open' | 'exiting' | 'closed';
  overlay?: HTMLElement;
  frame?: HTMLElement;
  animations: Animation[];
  inert: { element: HTMLElement; previous: boolean }[];
  dispose?: () => void;
  pushed: boolean;
  bodyState?: string;
};
let markup: string | undefined, warming: Promise<void> | undefined;
let active: Visit | undefined, returning = false, installed = false, serial = 0;
const origins = new Map<number, Origin>();
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

async function fetchMarkup(signal?: AbortSignal): Promise<string> {
  const response = await fetch(destination, { headers: { Accept: 'text/html' }, signal });
  if (!response.ok) throw new Error('Memory Study could not be loaded');
  const html = await response.text();
  if (!new DOMParser().parseFromString(html, 'text/html').querySelector('[data-memory-study]')) throw new Error('Memory Study is missing');
  return html;
}

/** Prefetch never owns a visit or shares an activation's cancellation. */
export function prefetchMemoryStudy(): void {
  if (markup || warming) return;
  warming = fetchMarkup().then(html => { markup = html; }).catch(() => {}).finally(() => { warming = undefined; });
}
const owns = (visit: Visit) => active === visit && !visit.lifetime.signal.aborted;
const currentEntry = (visit: Visit) => history.state?.memory === visit.id;

function finish(visit: Visit): void {
  if (active !== visit || visit.stage === 'closed') return;
  visit.stage = 'closed';
  visit.lifetime.abort();
  visit.animations.forEach(animation => animation.cancel());
  visit.animations = [];
  // Keep the actual WebGL picture alive until it has reached its specimen.
  visit.dispose?.();
  visit.overlay?.remove();
  visit.inert.forEach(({ element, previous }) => { element.inert = previous; });
  if (visit.bodyState === undefined) delete document.body.dataset.memoryOpen;
  else document.body.dataset.memoryOpen = visit.bodyState;
  document.title = visit.title;
  active = undefined;
  releaseImmersion(visit);
  restoreVisitor(visit.source, visit.scroll);
}

function close(back = false, instant = false): void {
  const visit = active;
  if (!visit || visit.stage === 'closed') return;
  if (visit.stage === 'exiting') { if (instant) finish(visit); return; }
  const origin = visit.frame && captureReturn(visit.frame);
  if (origin && visit.stage === 'open') origin.pageOpacity = 0;
  visit.stage = 'exiting';
  visit.lifetime.abort();
  visit.animations.forEach(animation => animation.cancel());
  visit.animations = [];
  if (visit.overlay) { visit.overlay.dataset.stage = 'exiting'; document.body.dataset.memoryOpen = 'exiting'; }
  const goBack = back && visit.pushed && currentEntry(visit);
  if (goBack) returning = true;
  if (instant || reduced() || document.hidden || !visit.frame || !origin) finish(visit);
  else {
    window.scrollTo(0, visit.scroll);
    try {
      const motion = playReturn(visit.frame, visit.source, false, origin);
      visit.animations = motion.animations;
      void motion.finished.then(() => finish(visit), () => { if (active === visit) finish(visit); });
    } catch { finish(visit); }
  }
  if (goBack) history.back();
}

async function open(source: HTMLElement, replay?: number): Promise<void> {
  if (active || returning) return;
  const origin = replay === undefined ? { source, scroll: scrollY, title: document.title } : origins.get(replay);
  if (!origin) return;
  const visit: Visit = {
    ...origin, id: replay ?? ++serial, lifetime: new AbortController(), stage: 'loading', animations: [], inert: [],
    pushed: replay !== undefined, bodyState: document.body.dataset.memoryOpen,
  };
  if (!claimImmersion(visit)) return;
  active = visit;
  try {
    if (replay === undefined) {
      history.pushState({ ...history.state, memory: visit.id }, '', destination);
      visit.pushed = true;
      origins.set(visit.id, origin);
    }
    const html = markup ?? await fetchMarkup(visit.lifetime.signal);
    if (!owns(visit)) return;
    markup = html;
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const study = parsed.querySelector<HTMLElement>('[data-memory-study]');
    if (!study) throw new Error('Memory Study is missing');
    study.removeAttribute('data-preview');
    const still = study.querySelector<HTMLImageElement>('[data-memory-still]');
    if (still) { still.sizes = '100vw'; still.loading = 'eager'; }
    study.style.maxWidth = '100%'; study.style.margin = '0';
    const overlay = document.createElement('div');
    visit.overlay = overlay;
    visit.stage = 'entering';
    overlay.className = 'memory-overlay'; overlay.dataset.memoryOverlay = ''; overlay.dataset.stage = 'entering';
    overlay.tabIndex = -1;
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Memory Study');
    const exit = document.createElement('button');
    exit.type = 'button'; exit.className = 'memory-close'; exit.dataset.memoryClose = ''; exit.setAttribute('aria-label', 'Close Memory Study'); exit.textContent = '×';
    exit.addEventListener('click', () => close(true), { signal: visit.lifetime.signal });
    const frame = document.createElement('div');
    visit.frame = frame; frame.className = 'memory-overlay-frame'; frame.append(study); overlay.append(exit, frame);
    for (const selector of ['.memory-caption', '[data-memory-about]']) {
      const detail = parsed.querySelector<HTMLElement>(selector); if (detail) overlay.append(detail);
    }
    document.body.append(overlay); document.title = 'Memory Study / himu';
    for (const element of [...document.body.children]) {
      if (element instanceof HTMLElement && element !== overlay && !['SCRIPT', 'STYLE'].includes(element.tagName)) {
        visit.inert.push({ element, previous: element.inert }); element.inert = true;
      }
    }
    document.body.dataset.memoryOpen = 'entering'; overlay.focus({ preventScroll: true });
    const expansion = playExpansion(frame, source, reduced());
    visit.animations = expansion.animations;
    await expansion.finished;
    if (!owns(visit)) return;
    visit.animations.forEach(animation => animation.cancel()); visit.animations = [];
    const { mountMemoryStudy } = await import('../memory-study.ts');
    if (!owns(visit)) return;
    visit.dispose = mountMemoryStudy(study);
    visit.stage = 'open'; overlay.dataset.stage = 'open'; document.body.dataset.memoryOpen = 'true';
  } catch { if (active===visit&&visit.stage!=='exiting'&&visit.stage!=='closed') close(true, true); }
}

export function installMemoryStudyExpansion(): void {
  if (installed) return;
  installed = true;
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
    const source = event.target.closest<HTMLElement>('[data-memory-preview]');
    if (!source) return;
    event.preventDefault(); void open(source);
  });
  document.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
    if (event.key !== 'Tab' || !active.overlay) return;
    const overlay = active.overlay;
    const controls = [...overlay.querySelectorAll<HTMLElement>('button, summary, a[href]')].filter(element => element.getClientRects().length > 0);
    const first = controls[0], last = controls.at(-1);
    if (!first || !last) { event.preventDefault(); overlay.focus(); return; }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === overlay)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || document.activeElement === overlay)) { event.preventDefault(); first.focus(); }
  }, { capture: true });
  window.addEventListener('popstate', () => {
    returning = false;
    const id = history.state?.memory;
    // A rapid Forward wins over the unfinished return; its old visit cannot
    // remove the new overlay when its canceled animation promise settles.
    if (active?.stage === 'exiting' && typeof id === 'number') finish(active);
    if (active && active.id !== id) close();
    if (!active && typeof id === 'number') {
      const origin = origins.get(id); if (origin?.source.isConnected) void open(origin.source, id);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !active) return;
    if (active.stage === 'exiting') finish(active);
    else if (active.stage === 'entering') active.animations.forEach(animation => { try { animation.finish(); } catch { /* A canceled entry is already unwinding. */ } });
  });
  window.addEventListener('pagehide', event => {
    if (active?.stage === 'exiting' || !event.persisted) { returning = false; if (active) finish(active); }
  });
}
