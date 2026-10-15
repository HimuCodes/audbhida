/** Only this small entry listener is loaded on ordinary pages. */
export function installAudbhida() {
  let pending: AbortController | undefined;
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const source = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!source || source.target || source.hasAttribute('download') || source.closest('[data-audbhida]')) return;
    const url = new URL(source.href);
    if (url.origin !== location.origin || url.pathname !== '/signal/') return;
    event.preventDefault(); if (pending) return;
    const token = new AbortController(); pending = token;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) source.animate([{opacity:1},{opacity:.68},{opacity:1}],{duration:150});
    void import('./experience.ts').then(module => { if (!token.signal.aborted) return module.enterAudbhida(source, url); }).finally(() => pending = undefined);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { pending?.abort(); pending = undefined; } }, { capture: true });
  if (document.querySelector('[data-audbhida]')) void import('./experience.ts').then(module => module.enterAudbhida());
}
