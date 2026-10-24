import type Lenis from 'lenis';
import { onPageLoad } from './page-lifecycle';

let installed = false;

/** Oyin's glide for clear mouse detents; trackpad and touch remain native. */
export function installWheelEasing(): void {
  if (installed) return;
  installed = true;
  onPageLoad(() => {
    if (!document.body.hasAttribute('data-optics')) return;
    const lifetime = new AbortController(), { signal } = lifetime;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(any-pointer: fine)');
    let engine: Lenis | undefined, frame = 0, written = scrollY, direction = 0, generation = 0, nativeUntil = 0;
    const blocked = () => document.hidden || reduced.matches || !fine.matches
      || document.documentElement.hasAttribute('data-page-transition')
      || document.body.hasAttribute('data-audbhida-open')
      || document.body.hasAttribute('data-memory-open')
      || Boolean(document.querySelector('.utility[open]'));
    const cancel = () => {
      const running = Boolean(frame) || engine?.isScrolling === 'smooth';
      const displaced = engine && Math.abs(engine.animatedScroll - scrollY) > 1;
      cancelAnimationFrame(frame); frame = 0; direction = 0;
      // Reset momentum at the actual browser position without writing scroll.
      // A native scroll may already be visible before its scroll event arrives;
      // leaving the idle engine at its old position makes the next notch backstep.
      // Public stop/start reset both animation and target without stale-height clamping.
      if (engine && (running || displaced)) { engine.stop(); engine.start(); }
      written = scrollY;
    };
    const tick = (now: number) => {
      frame = 0;
      if (!engine || blocked() || Math.abs(scrollY - written) > 2) { cancel(); return; }
      // A newly requested frame can carry an earlier timestamp than the
      // performance.now() used to prime it. Negative easing time backsteps.
      engine.raf(Math.max(now, engine.time));
      written = scrollY;
      if (engine.isScrolling === 'smooth') frame = requestAnimationFrame(tick);
    };
    const configure = () => {
      const visit = ++generation;
      cancel(); engine?.destroy(); engine = undefined;
      if (reduced.matches || !fine.matches) return;
      void import('lenis').then(({ default: Scroll }) => {
        if (signal.aborted || visit !== generation) return;
        engine = new Scroll({
          lerp: .09,
          wheelMultiplier: .95,
          smoothWheel: true,
          syncTouch: false,
          autoRaf: false,
          anchors: false,
          allowNestedScroll: true,
          stopInertiaOnNavigate: true,
          respectReducedMotion: true,
          virtualScroll: ({ event, deltaX, deltaY }) => {
            const native = () => { cancel(); return false; };
            if (event instanceof WheelEvent) {
              const amount = Math.abs(event.deltaY);
              // Chromium exposes physical wheel ticks separately from CSS pixels.
              // System scroll distance and display scale can make one notch 40,
              // 53.3 or 80 CSS px; those are not evidence of a trackpad by themselves.
              const wheel = event as WheelEvent & { wheelDeltaY?: number; wheelDelta?: number };
              const legacy = Math.abs(wheel.wheelDeltaY || wheel.wheelDelta || 0);
              const ratio = devicePixelRatio || 1;
              const ticks = (value: number, tolerance: number) => {
                const count = Math.round(value / 120);
                return count >= 1 && Math.abs(value - count * 120) <= tolerance;
              };
              const physicalNotch = ticks(legacy, 1) || ticks(legacy * ratio, Math.max(1, ratio));
              const detent = event.deltaMode === 1 ? Number.isInteger(amount) && amount >= 1
                : event.deltaMode === 0 && (physicalNotch || (amount >= 100 && (amount % 100 === 0 || amount % 120 === 0)));
              if (!detent || event.deltaX) nativeUntil = performance.now() + 300;
              if (performance.now() < nativeUntil) return native();
            }
            if (!(event instanceof WheelEvent) || event.defaultPrevented || !event.cancelable
              || !deltaY || Math.abs(deltaX) > Math.abs(deltaY) || event.deltaZ || event.deltaMode === 2
              || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || blocked()) { cancel(); return false; }
            for (const node of event.composedPath()) {
              if (!(node instanceof HTMLElement) || node === document.body || node === document.documentElement) continue;
              if (node.matches('input,textarea,select,[contenteditable]:not([contenteditable="false"]),canvas,video,audio,dialog,[role="dialog"],[data-native-scroll]')
                || (node.scrollHeight > node.clientHeight && /auto|scroll|overlay/.test(getComputedStyle(node).overflowY))) { cancel(); return false; }
            }
            // Reversal follows the new gesture immediately, without coasting the old way.
            const nextDirection = Math.sign(deltaY);
            if (Math.abs(scrollY - written) > 2 || (direction && direction !== nextDirection)) cancel();
            direction = nextDirection;
            if (!frame) {
              // Prime the clock before Lenis starts this gesture: idle wall time
              // must never collapse the first frame into an instant jump.
              engine?.raf(performance.now()); written = scrollY;
              frame = requestAnimationFrame(tick);
            }
            return true;
          },
        });
        written = scrollY;
      }).catch(() => { /* Native scrolling is the complete fallback. */ });
    };
    for (const query of [fine, reduced]) query.addEventListener('change', configure, { signal });
    for (const name of ['keydown', 'pointerdown', 'touchstart', 'resize', 'hashchange', 'popstate', 'pageshow', 'pagehide']) window.addEventListener(name, cancel, { passive: true, signal });
    for (const name of ['visibilitychange', 'astro:before-preparation', 'astro:before-swap', 'audbhida:visibility', 'memory:visibility', 'focusin']) document.addEventListener(name, cancel, { signal });
    document.addEventListener('toggle', cancel, { capture: true, signal });
    const observer = new MutationObserver(cancel);
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-audbhida-open', 'data-memory-open'] });
    configure();
    return () => { generation++; cancel(); engine?.destroy(); lifetime.abort(); observer.disconnect(); };
  });
}
