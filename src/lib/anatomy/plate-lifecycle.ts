import {activateFigure} from '../figure-activity';
/** One finite, interruptible timeline owned by a mounted SVG figure. */
export function createPlateAnimation(root: HTMLElement, render: (progress: number) => void) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  root.dataset.figureOwner = '';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let visible = true;
  let disposed = false;

  const cancel = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const settle = () => {
    cancel();
    if (disposed) return;
    render(1);
    root.dataset.animation = 'settled';
  };
  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (!visible) settle();
  });
  root.addEventListener('figure:pause', settle, {signal});
  root.addEventListener('figure:activate', () => activateFigure(root), {signal});
  observer.observe(root);
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); }, { signal });
  reduced.addEventListener('change', () => { if (reduced.matches) settle(); }, { signal });
  window.addEventListener('pagehide', settle, { signal });
  for(const name of ['audbhida:visibility','memory:visibility'])document.addEventListener(name,event=>{if((event as CustomEvent<boolean>).detail)settle();},{signal});

  return {
    signal,
    settle,
    run(duration: number) {
      activateFigure(root);
      cancel();
      if (disposed) return;
      if (reduced.matches || document.hidden || !visible) return settle();
      const started = performance.now();
      root.dataset.animation = 'running';
      render(0);
      const tick = (now: number) => {
        frame = 0;
        if (disposed) return;
        const progress = Math.min(1, (now - started) / duration);
        render(progress);
        if (progress < 1) frame = requestAnimationFrame(tick);
        else root.dataset.animation = 'settled';
      };
      frame = requestAnimationFrame(tick);
    },
    dispose() {
      cancel();
      disposed = true;
      observer.disconnect();
      lifetime.abort();
    },
  };
}
