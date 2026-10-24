import { onPageLoad } from './page-lifecycle';

/** UI timing only; musical scheduling retains the Web Audio clock. */
export const motionEasing = 'cubic-bezier(.16,1,.3,1)';
export const motionDuration = { response: 320, artwork: 450, expansion: 650, page: 240 } as const;
export const approach = (elapsed: number, response: number): number => 1 - Math.exp(-elapsed / response);

let installed = false, scrolling = false;
const listeners = new Set<(active: boolean) => void>();
const publish = (active: boolean) => {
  if (scrolling === active) return;
  scrolling = active;
  listeners.forEach(listener => listener(active));
};

/** Let expensive passive water hold its bitmap while the page itself moves. */
export function onScrollActivity(listener: (active: boolean) => void): () => void {
  listeners.add(listener); listener(scrolling);
  return () => { listeners.delete(listener); };
}

export function installScrollActivity(): void {
  if (installed) return;
  installed = true;
  onPageLoad(() => {
    if (!document.body.hasAttribute('data-optics')) return;
    const lifetime = new AbortController(), { signal } = lifetime;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const idle = () => { clearTimeout(timer); timer = undefined; publish(false); };
    const moving = () => { clearTimeout(timer); publish(true); timer = setTimeout(idle, 140); };
    window.addEventListener('scroll', moving, { passive: true, signal });
    window.addEventListener('wheel', event => {
      if (event.deltaY && !event.ctrlKey && !event.metaKey && !event.altKey) moving();
    }, { passive: true, signal });
    window.addEventListener('touchmove', moving, { passive: true, signal });
    for (const name of ['pointerdown', 'keydown', 'pagehide']) window.addEventListener(name, idle, { passive: true, signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) idle(); }, { signal });
    return () => { lifetime.abort(); idle(); };
  });
}
