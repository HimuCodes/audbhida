import { onPageLoad } from './page-lifecycle';

let installed = false;
const selector = '.files details[id]';
const restore = (doc: Document, saved: unknown): boolean => {
  if (!Array.isArray(saved) || !saved.every(id => typeof id === 'string')) return false;
  doc.querySelectorAll<HTMLDetailsElement>(selector).forEach(item => { item.open = saved.includes(item.id); });
  return true;
};

/** Store disclosure state in its own history entry, alongside Astro's scroll state. */
export function installDrawerHistory(): void {
  if (installed) return;
  installed = true;
  document.addEventListener('astro:before-swap', event => {
    if (event.to.pathname === '/drawer/' && event.navigationType === 'traverse') {
      restore(event.newDocument, history.state?.himuDrawer);
    }
  });
  onPageLoad(() => {
    if (location.pathname !== '/drawer/') return;
    const lifetime = new AbortController(), { signal } = lifetime;
    const restored = restore(document, history.state?.himuDrawer);
    let frame = 0;
    const save = () => {
      const open = [...document.querySelectorAll<HTMLDetailsElement>(selector)].filter(item => item.open).map(item => item.id);
      history.replaceState({ ...history.state, himuDrawer: open }, '');
    };
    const reveal = () => {
      let id: string;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
      const item = id ? document.getElementById(id) : null;
      if (!(item instanceof HTMLDetailsElement)) return;
      item.open = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { item.scrollIntoView({ block: 'start' }); save(); });
    };
    if (!restored) reveal();
    document.querySelector('.files')?.addEventListener('toggle', save, { capture: true, signal });
    window.addEventListener('hashchange', reveal, { signal });
    window.addEventListener('pagehide', save, { signal });
    document.addEventListener('astro:before-preparation', event => {
      // On traversal history.state already refers to the destination entry.
      if (event.navigationType !== 'traverse') save();
    }, { signal });
    return () => { lifetime.abort(); cancelAnimationFrame(frame); };
  });
}
