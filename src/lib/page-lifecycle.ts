/** Bundled Astro scripts run once; each mounted page owns its resources. */
export function onPageLoad(setup: () => void | (() => void)): void {
  let cleanup: void | (() => void);
  const clear = () => { cleanup?.(); cleanup = undefined; };
  document.addEventListener('astro:page-load', () => { clear(); cleanup = setup(); });
  document.addEventListener('astro:before-swap', clear);
}
