import { onPageLoad } from './page-lifecycle';

let installed = false;

/** Native scrolling stays untouched; only the optical boundaries have inertia. */
export function installViewportLens(): void {
  if (installed) return;
  installed = true;
  onPageLoad(() => {
    const root = document.querySelector<HTMLElement>('[data-viewport-focus]');
    if (!root) return;
    const lifetime = new AbortController(), { signal } = lifetime;
    const mobile = matchMedia('(max-width: 650px)');
    const preferences = [matchMedia('(prefers-reduced-motion: reduce)'), matchMedia('(prefers-contrast: more)'), matchMedia('(prefers-reduced-transparency: reduce)'), matchMedia('(forced-colors: active)')];
    const supported = CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)');
    let frame = 0, previousY = scrollY, previousTime = performance.now();
    let lastFrame = previousTime, lastScroll = previousTime, ignoreUntil = previousTime + 120;
    let target = 0, displacement = 0;

    const write = () => {
      // Positive means the focus field trails downward, not that both bands grow.
      const top = displacement > 0 ? displacement / 3 : displacement;
      const bottom = displacement > 0 ? displacement : displacement / 3;
      root.style.setProperty('--lens-top-shift', top.toFixed(3) + 'px');
      root.style.setProperty('--lens-bottom-shift', bottom.toFixed(3) + 'px');
      root.dataset.lensActive = String(Boolean(frame));
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      target = displacement = 0;
      previousY = scrollY;
      previousTime = lastFrame = lastScroll = performance.now();
      ignoreUntil = previousTime + 120;
      write();
    };
    const paused = () => !supported || document.hidden || preferences.some(query => query.matches)
      || document.documentElement.hasAttribute('data-page-transition')
      || document.body.hasAttribute('data-audbhida-open') || document.body.hasAttribute('data-memory-open')
      || Boolean(document.querySelector(':focus-visible, .utility[open]'));

    const tick = (now: number) => {
      frame = 0;
      if (paused()) { reset(); return; }
      const dt = Math.min(64, Math.max(0, now - lastFrame));
      lastFrame = now;
      const age = now - lastScroll;
      const desired = target * Math.exp(-Math.max(0, age - 40) / 120);
      displacement += (desired - displacement) * (1 - Math.exp(-dt / 70));
      if (age > 80 && Math.abs(displacement) < .1) { reset(); return; }
      frame = requestAnimationFrame(tick);
      write();
    };
    const onScroll = () => {
      const now = performance.now(), delta = scrollY - previousY;
      const dt = Math.max(8, now - previousTime);
      previousY = scrollY; previousTime = now;
      if (now < ignoreUntil || paused()) return;
      const limit = mobile.matches ? 3 : 6;
      target = Math.max(-limit, Math.min(limit, delta / dt * 1000 / 1800 * limit));
      lastScroll = now;
      if (!frame) { lastFrame = now - 16; frame = requestAnimationFrame(tick); }
    };
    const input = () => { ignoreUntil = 0; };
    for (const name of ['wheel', 'touchmove', 'keydown']) window.addEventListener(name, input, { passive: true, signal });
    window.addEventListener('scroll', onScroll, { passive: true, signal });
    for (const name of ['resize', 'hashchange', 'popstate', 'pageshow', 'pagehide']) window.addEventListener(name, reset, { signal });
    for (const name of ['visibilitychange', 'astro:before-preparation', 'audbhida:visibility', 'memory:visibility']) document.addEventListener(name, reset, { signal });
    document.addEventListener('focusin', reset, { signal });
    document.addEventListener('toggle', reset, { capture: true, signal });
    for (const query of [...preferences, mobile]) query.addEventListener('change', reset, { signal });
    const observer = new MutationObserver(reset);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-page-transition'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-audbhida-open', 'data-memory-open'] });
    reset();
    return () => { lifetime.abort(); observer.disconnect(); reset(); };
  });
}
