/** Memory's passive study shares Audbhida's expansion, with one owned visit.
 * Every asynchronous continuation checks that visit before touching the page. */
import {playExpansion, restoreVisitor} from '../transition.ts';

const destination = '/lab/memory-study/';
type Origin = { source: HTMLElement; scroll: number; title: string; url: string };
type Visit = Origin & {
  id: number;
  lifetime: AbortController;
  overlay?: HTMLElement;
  animations: Animation[];
  inert: { element: HTMLElement; previous: boolean }[];
  dispose?: () => void;
  pushed: boolean;
  bodyState?: string;
};
let markup: string | undefined, warming: Promise<void> | undefined;
let active: Visit | undefined, returning = false, installed = false, serial = 0;
const origins = new Map<number, Origin>();
const notifyVisibility = () => document.dispatchEvent(new CustomEvent('memory:visibility', { detail: document.body.hasAttribute('data-memory-open') }));

async function fetchMarkup(signal?: AbortSignal): Promise<string> {
  const response = await fetch(destination, { headers: { Accept: 'text/html' }, signal });
  if (!response.ok) throw new Error('Memory Study could not be loaded');
  const html = await response.text();
  if (!new DOMParser().parseFromString(html, 'text/html').querySelector('[data-memory-study]')) {
    throw new Error('Memory Study is missing');
  }
  return html;
}

/** Prefetch does not own an entry or share an activation's cancellation. */
export function prefetchMemoryStudy(): void {
  if (markup || warming) return;
  warming = fetchMarkup().then(html => { markup = html; }).catch(() => {}).finally(() => { warming = undefined; });
}

function owns(visit: Visit): boolean {
  return active === visit && !visit.lifetime.signal.aborted;
}

function currentEntry(visit: Visit): boolean {
  return history.state?.memory === visit.id;
}

function close(back = false): void {
  const visit = active;
  if (!visit) return;
  active = undefined;
  visit.lifetime.abort();
  visit.animations.forEach(animation => animation.cancel());
  visit.dispose?.();
  visit.overlay?.remove();
  visit.inert.forEach(({ element, previous }) => { element.inert = previous; });
  if (visit.bodyState === undefined) delete document.body.dataset.memoryOpen;
  else document.body.dataset.memoryOpen = visit.bodyState;
  notifyVisibility();
  document.title = visit.title;
  restoreVisitor(visit.source, visit.scroll);
  // Back owns the pending pop; a second activation cannot race that traversal.
  if (back && visit.pushed && currentEntry(visit)) {
    returning = true;
    history.back();
  }
}

async function open(source: HTMLElement, replay?: number): Promise<void> {
  if (active || returning) return;
  const origin = replay === undefined ? { source, scroll: scrollY, title: document.title, url: location.href } : origins.get(replay);
  if (!origin) return;
  const visit: Visit = {
    ...origin, id: replay ?? ++serial, lifetime: new AbortController(), animations: [], inert: [],
    pushed: replay !== undefined, bodyState: document.body.dataset.memoryOpen,
  };
  active = visit;
  try {
    // Own history from activation, so Back also cancels a cold network load.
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
    study.style.maxWidth = '100%';
    study.style.margin = '0';
    const overlay = document.createElement('div');
    visit.overlay = overlay;
    overlay.className = 'memory-overlay';
    overlay.dataset.memoryOverlay = '';
    overlay.dataset.stage = 'entering';
    overlay.tabIndex = -1;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Memory Study');
    const exit = document.createElement('button');
    exit.type = 'button';
    exit.className = 'memory-close';
    exit.dataset.memoryClose = '';
    exit.setAttribute('aria-label', 'Close Memory Study');
    exit.textContent = '×';
    exit.addEventListener('click', () => close(true), { signal: visit.lifetime.signal });
    const frame = document.createElement('div');
    frame.className = 'memory-overlay-frame';
    frame.append(study);
    overlay.append(exit, frame);
    for (const selector of ['.memory-caption', '[data-memory-about]']) {
      const detail = parsed.querySelector<HTMLElement>(selector);
      if (detail) overlay.append(detail);
    }
    document.body.append(overlay);
    document.title = 'Memory Study / himu';
    for (const element of [...document.body.children]) {
      if (element instanceof HTMLElement && element !== overlay && !['SCRIPT', 'STYLE'].includes(element.tagName)) {
        visit.inert.push({ element, previous: element.inert });
        element.inert = true;
      }
    }
    document.body.dataset.memoryOpen = 'true';
    notifyVisibility();
    overlay.focus({ preventScroll: true });
    const expansion = playExpansion(frame, source, matchMedia('(prefers-reduced-motion: reduce)').matches);
    visit.animations = expansion.animations;
    await expansion.finished;
    if (!owns(visit)) return;
    visit.animations.forEach(animation => animation.cancel());
    visit.animations = [];
    const { mountMemoryStudy } = await import('../memory-study.ts');
    if (!owns(visit)) return;
    visit.dispose = mountMemoryStudy(study);
    overlay.dataset.stage = 'open';
  } catch {
    if (owns(visit)) close(true);
  }
}

export function installMemoryStudyExpansion(): void {
  if (installed) return;
  installed = true;
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!(event.target instanceof Element)) return;
    const source = event.target.closest<HTMLElement>('[data-memory-preview]');
    if (!source) return;
    event.preventDefault();
    void open(source);
  }, { capture: true });
  document.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
    if (event.key !== 'Tab' || !active.overlay) return;
    const overlay = active.overlay;
    const controls = [...overlay.querySelectorAll<HTMLElement>('button, summary, a[href]')]
      .filter(element => element.getClientRects().length > 0);
    const first = controls[0], last = controls.at(-1);
    if (!first || !last) { event.preventDefault(); overlay.focus(); return; }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === overlay)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === overlay)) {
      event.preventDefault(); first.focus();
    }
  }, { capture: true });
  document.addEventListener('himu:history', event => {
    const origin = active ?? (returning ? [...origins.values()].find(origin => origin.source.isConnected && origin.url === location.href) : undefined);
    const replay = origins.get(history.state?.memory);
    // These history entries keep the current page and its existing Canvas.
    // Consume them before Astro's ordinary route traversal listener.
    if (replay?.source.isConnected || (origin?.source.isConnected && origin.url === location.href)) event.preventDefault();
    else return;
    returning = false;
    const id = history.state?.memory;
    if (active && active.id !== id) close();
    if (!active && typeof id === 'number') {
      const origin = origins.get(id);
      if (origin?.source.isConnected) void open(origin.source, id);
    }
  });
  document.addEventListener('astro:before-swap', () => { returning = false; close(); origins.clear(); }, {capture:true});
  // BFCache keeps this document and its history entry together. The renderer
  // pauses on pagehide and resumes on pageshow; keep the owned dialog intact.
  window.addEventListener('pagehide', event => { if (!event.persisted) { returning = false; close(); } });
}
