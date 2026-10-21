/** The Memory Study's immersive entry.
 *
 * It reuses the shared expansion choreography that Audbhida already plays, so
 * both specimens leave the page the same way, restore the same scroll and
 * focus, and answer Back and Escape the same way. The study itself arrives
 * from its own page, so the overlay shows the real thing rather than a copy. */
import {playExpansion, restoreVisitor} from '../transition.ts';

const destination = '/lab/memory-study/';
let markup: string | undefined;
let opening = false, entered = false;
let overlay: HTMLElement | undefined, animations: Animation[] = [];
let trigger: HTMLElement | undefined, scroll = 0, title = '';
let inert: { element: HTMLElement; previous: boolean }[] = [];

/** Warm the destination markup so an activation does not wait for the network. */
export function prefetchMemoryStudy(): void {
  if (markup) return;
  void fetch(destination, { headers: { Accept: 'text/html' } })
    .then(response => response.text())
    .then(html => { markup = html; })
    .catch(() => { markup = undefined; });
}

function reduced(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function close(): void {
  if (!entered) return;
  entered = false;
  animations.forEach(animation => animation.cancel());
  animations = [];
  overlay?.remove();
  overlay = undefined;
  inert.forEach(({ element, previous }) => { element.inert = previous; });
  inert = [];
  delete document.body.dataset.memoryOpen;
  if (title) document.title = title;
  if (trigger) restoreVisitor(trigger, scroll);
}

async function open(source: HTMLElement): Promise<void> {
  if (opening || entered) return;
  opening = true;
  try {
    const html = markup ?? await (await fetch(destination, { headers: { Accept: 'text/html' } })).text();
    markup = html;
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const study = parsed.querySelector<HTMLElement>('[data-memory-study]');
    if (!study) throw new Error('Memory Study is missing');
    study.removeAttribute('data-preview');
    const still = study.querySelector<HTMLImageElement>('[data-memory-still]');
    if (still) still.sizes = '100vw';
    study.style.maxWidth = '100%';
    study.style.margin = '0';
    const caption = parsed.querySelector<HTMLElement>('.memory-caption');

    overlay = document.createElement('div');
    overlay.className = 'memory-overlay';
    overlay.dataset.memoryOverlay = '';
    overlay.tabIndex = -1;
    const frame = document.createElement('div');
    frame.className = 'memory-overlay-frame';
    frame.append(study);
    overlay.append(frame);
    if (caption) overlay.append(caption);
    document.body.append(overlay);

    scroll = scrollY;
    title = document.title;
    trigger = source;
    document.title = 'Memory Study / himu';
    for (const element of [...document.body.children]) {
      if (element instanceof HTMLElement && element !== overlay && !['SCRIPT', 'STYLE'].includes(element.tagName)) {
        inert.push({ element, previous: element.inert });
        element.inert = true;
      }
    }
    document.body.dataset.memoryOpen = 'true';
    history.pushState({ memory: true }, '', destination);

    const expansion = playExpansion(frame, source, reduced());
    animations = expansion.animations;
    await expansion.finished;
    animations.forEach(animation => animation.cancel());
    animations = [];
    const { mountMemoryStudy } = await import('../memory-study.ts');
    mountMemoryStudy(study);
    overlay.focus({ preventScroll: true });
    entered = true;
  } catch {
    close();
  } finally {
    opening = false;
  }
}

export function installMemoryStudyExpansion(): void {
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!(event.target instanceof Element)) return;
    const source = event.target.closest<HTMLElement>('[data-memory-preview]');
    if (!source) return;
    event.preventDefault();
    void open(source);
  });
  document.addEventListener('keydown', event => {
    if (!entered && !opening) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); history.back(); return; }
    if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLElement && event.target.matches('[data-memory-preview]')) {
      event.preventDefault();
      void open(event.target);
    }
  }, { capture: true });
  window.addEventListener('popstate', () => { if (!history.state?.memory) close(); });
  window.addEventListener('pagehide', () => { inert.forEach(({ element, previous }) => { element.inert = previous; }); inert = []; });
}
