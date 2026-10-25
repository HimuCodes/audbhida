/** Bundled Astro scripts run once; each mounted page owns its resources. */
export function onPageLoad(setup: () => void | (() => void)): void {
  let cleanup: void | (() => void);
  const clear = () => { cleanup?.(); cleanup = undefined; };
  document.addEventListener('astro:page-load', () => { clear(); cleanup = setup(); });
  document.addEventListener('astro:before-swap', clear);
}

/** Flat alternatives keep their server rendering, enhancing only on first opening. */
export function onArtifactPageLoad(selector: string, setup: () => void | (() => void)): void {
  onPageLoad(() => {
    const roots = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const lifetime = new AbortController();
    let initialized = false, cleanup: void | (() => void);
    const initialize = () => { if (!initialized) { cleanup = setup(); initialized = true; } };
    for (const root of roots) {
      const details = root.closest('details');
      if (!details || details.open) initialize();
      details?.addEventListener('toggle', () => {
        if (details.open) { initialize(); root.dispatchEvent(new Event('figure:activate', {bubbles:true})); }
        else root.dispatchEvent(new Event('figure:pause'));
      }, {signal:lifetime.signal});
    }
    return () => { lifetime.abort(); cleanup?.(); };
  });
}
