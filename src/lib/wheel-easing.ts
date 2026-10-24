import { approach } from './motion';
import { onPageLoad } from './page-lifecycle';

let installed = false;

/** Ease only conservative detented-wheel patterns. Ambiguous input stays native. */
export function installWheelEasing(): void {
  if (installed) return;
  installed = true;
  onPageLoad(() => {
    if (!document.body.hasAttribute('data-optics')) return;
    const lifetime = new AbortController(), { signal } = lifetime;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(any-pointer: fine)');
    let frame = 0, target = scrollY, position = scrollY, written = scrollY;
    let previous = 0, lastInput = 0, listening = false;
    const cancel = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      target = position = written = scrollY;
    };
    const blocked = () => reduced.matches || !fine.matches || document.hidden
      || document.documentElement.hasAttribute('data-page-transition')
      || document.body.hasAttribute('data-audbhida-open')
      || document.body.hasAttribute('data-memory-open')
      || Boolean(document.querySelector('.utility[open]'));
    const tick = (now: number) => {
      frame = 0;
      if (blocked() || Math.abs(scrollY - written) > 2) { cancel(); return; }
      const dt = Math.min(64, Math.max(0, now - previous));
      previous = now;
      // Short response; a larger backlog catches up faster instead of floating.
      const tau = Math.abs(target - position) > 240 ? 24 : 40;
      position += (target - position) * approach(dt, tau);
      const done = Math.abs(target - position) < .5 || now - lastInput > 240;
      if (done) position = target;
      window.scrollTo({ top: position, behavior: 'instant' });
      written = scrollY;
      if (!done) frame = requestAnimationFrame(tick);
    };
    const wheel = (event: WheelEvent) => {
      const delta = Math.abs(event.deltaY);
      // WheelEvent has no device identifier. Recognise common 100/120px mouse
      // detents and integer line-mode steps; never take over fine pixel gestures.
      const detent = event.deltaMode === 1 ? Number.isInteger(delta) && delta >= 1
        : event.deltaMode === 0 && delta >= 100 && (delta % 100 === 0 || delta % 120 === 0);
      if (!detent || event.defaultPrevented || !event.cancelable || event.deltaX || event.deltaZ
        || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || blocked()) { cancel(); return; }
      for (const node of event.composedPath()) {
        if (!(node instanceof HTMLElement) || node === document.body || node === document.documentElement) continue;
        if (node.matches('input,textarea,select,[contenteditable]:not([contenteditable="false"]),canvas,video,audio,dialog,[role="dialog"],[data-native-scroll]')) { cancel(); return; }
        // Nested scroll areas keep their normal wheel behavior, even at an edge.
        if (node.scrollHeight > node.clientHeight && /auto|scroll|overlay/.test(getComputedStyle(node).overflowY)) { cancel(); return; }
      }
      const amount = event.deltaY * (event.deltaMode === 1 ? parseFloat(getComputedStyle(document.body).lineHeight) || 24 : 1);
      const maximum = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      if (!frame || Math.sign(amount) !== Math.sign(target - position)) target = position = written = scrollY;
      const next = Math.max(0, Math.min(maximum, target + amount));
      if (next === position) { cancel(); return; }
      event.preventDefault();
      target = next;
      lastInput = performance.now();
      if (!frame) {
        previous = lastInput - 8;
        tick(lastInput); // A small immediate response, followed by display-timed easing.
      }
    };
    const configure = () => {
      cancel();
      if (listening) window.removeEventListener('wheel', wheel);
      listening = fine.matches && !reduced.matches;
      if (listening) window.addEventListener('wheel', wheel, { passive: false, signal });
    };
    for (const query of [fine, reduced]) query.addEventListener('change', configure, { signal });
    for (const name of ['keydown', 'pointerdown', 'touchstart', 'resize', 'hashchange', 'popstate', 'pageshow', 'pagehide']) window.addEventListener(name, cancel, { passive: true, signal });
    for (const name of ['visibilitychange', 'astro:before-preparation', 'astro:before-swap', 'audbhida:visibility', 'memory:visibility', 'focusin']) document.addEventListener(name, cancel, { signal });
    const observer = new MutationObserver(cancel);
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-audbhida-open', 'data-memory-open'] });
    configure();
    return () => { cancel(); lifetime.abort(); observer.disconnect(); };
  });
}
