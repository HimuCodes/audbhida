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

/** Keep authored prints visible during travel; commit cold geometry at rest. */
export function createScrollIdleQueue() {
  const pending=new Set<()=>void>();let active=false,disposed=false;
  const flush=()=>{if(disposed||active)return;for(const task of pending){pending.delete(task);task();}};
  const release=onScrollActivity(value=>{active=value;flush();});
  return {
    add(task:()=>void){if(!disposed){pending.add(task);flush();}},
    dispose(){disposed=true;pending.clear();release();},
  };
}

export function installScrollActivity(): void {
  if (installed) return;
  installed = true;
  onPageLoad(() => {
    if (!document.body.hasAttribute('data-optics')) return;
    const lifetime = new AbortController(), { signal } = lifetime;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let previous = scrollY, travel = 0;
    const resetDirection = () => { previous = scrollY; travel = 0; delete root.dataset.scrollDirection; };
    const updateDirection = () => {
      const current = scrollY, delta = current - previous; previous = current;
      if (reduced.matches || !delta) return;
      travel = delta * travel < 0 ? delta : travel + delta;
      // Actual document movement, with a small deadband for rounding and bounce.
      // Only direction changes write style state; nested wheels never steer it.
      if (Math.abs(travel) >= 6) {
        const direction = travel > 0 ? 'down' : 'up';
        if (root.dataset.scrollDirection !== direction) root.dataset.scrollDirection = direction;
        travel = 0;
      }
    };
    reduced.addEventListener('change', resetDirection, { signal });
    const idle = () => { clearTimeout(timer); timer = undefined; publish(false); };
    const moving = () => { clearTimeout(timer); publish(true); timer = setTimeout(idle, 140); };
    window.addEventListener('scroll', () => { updateDirection(); moving(); }, { passive: true, signal });
    window.addEventListener('wheel', event => {
      if (event.deltaY && !event.ctrlKey && !event.metaKey && !event.altKey) moving();
    }, { passive: true, signal });
    window.addEventListener('touchmove', moving, { passive: true, signal });
    for (const name of ['pointerdown', 'keydown', 'pagehide']) window.addEventListener(name, idle, { passive: true, signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) idle(); }, { signal });
    return () => { lifetime.abort(); idle(); resetDirection(); };
  });
}
