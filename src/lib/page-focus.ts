import '../styles/page-focus.css';
import { onPageLoad } from './page-lifecycle';

let installed = false;

/** Installs the small page focus effects after each Astro page load. */
export function installPageFocus(): void {
  if (installed) return;
  installed = true;

  onPageLoad(() => {
    const regions = [...document.querySelectorAll<HTMLElement>('[data-focus-region]')];
    const menus = [...document.querySelectorAll<HTMLDetailsElement>('.utility')];
    const ambient = [...document.querySelectorAll<HTMLElement>('[data-focus-ambient]')];
    const visible = new Set<HTMLElement>();
    const focalCandidates = new Set<HTMLElement>();
    let focal: HTMLElement | null = null;

    const updateRegionFocus = () => {
      if (document.body.hasAttribute('data-utility-open')) {
        regions.forEach(region => {
          region.removeAttribute('data-focus-current');
          region.removeAttribute('data-focus-adjacent');
        });
        return;
      }

      if (!focal) {
        const y = window.innerHeight * 0.45;
        focal = [...visible].sort((a, b) => {
          const centerA = (a.getBoundingClientRect().top + a.getBoundingClientRect().bottom) / 2;
          const centerB = (b.getBoundingClientRect().top + b.getBoundingClientRect().bottom) / 2;
          return Math.abs(centerA - y) - Math.abs(centerB - y);
        })[0] ?? null;
      }

      const focalIndex = focal ? regions.indexOf(focal) : -1;
      regions.forEach((region, index) => {
        if (region === focal) region.setAttribute('data-focus-current', '');
        else region.removeAttribute('data-focus-current');

        const adjacent = focalIndex >= 0 && Math.abs(index - focalIndex) === 1 && visible.has(region);
        if (adjacent) region.setAttribute('data-focus-adjacent', '');
        else region.removeAttribute('data-focus-adjacent');
      });
    };

    let focalObserver: IntersectionObserver | null = null;
    let ambientObserver: IntersectionObserver | null = null;
    const observeFocalSections = () => {
      focalObserver?.disconnect();
      ambientObserver?.disconnect();
      ambient.forEach(wrapper => wrapper.removeAttribute('data-focus-safe'));
      focalCandidates.clear();
      focal = null;
      if (!('IntersectionObserver' in window)) return;
      const top = Math.round(window.innerHeight * 0.45);
      const bottom = Math.round(window.innerHeight * 0.54);
      focalObserver = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            const region = entry.target as HTMLElement;
            if (entry.isIntersecting) focalCandidates.add(region);
            else focalCandidates.delete(region);
          });
          const y = window.innerHeight * 0.45;
          focal = [...focalCandidates].sort((a, b) => {
            const centerA = (a.getBoundingClientRect().top + a.getBoundingClientRect().bottom) / 2;
            const centerB = (b.getBoundingClientRect().top + b.getBoundingClientRect().bottom) / 2;
            return Math.abs(centerA - y) - Math.abs(centerB - y);
          })[0] ?? null;
          updateRegionFocus();
        }, { rootMargin: `-${top}px 0px -${bottom}px 0px`, threshold: 0 });
      regions.forEach(region => focalObserver?.observe(region));

      const viewportFocus = document.querySelector<HTMLElement>('[data-viewport-focus]');
      const edgeHeight = viewportFocus
        ? Number.parseFloat(getComputedStyle(viewportFocus, '::before').height) || 0
        : 0;
      ambientObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const wrapper = entry.target as HTMLElement;
          if (entry.isIntersecting && entry.intersectionRatio >= .999) {
            wrapper.setAttribute('data-focus-safe', '');
          } else {
            wrapper.removeAttribute('data-focus-safe');
          }
        });
      }, { rootMargin: `-${edgeHeight}px 0px -${edgeHeight}px 0px`, threshold: [1] });
      ambient.forEach(wrapper => ambientObserver?.observe(wrapper));
    };
    observeFocalSections();

    const visibilityObserver = 'IntersectionObserver' in window
      ? new IntersectionObserver(entries => {
          entries.forEach(entry => {
            const region = entry.target as HTMLElement;
            if (entry.isIntersecting) visible.add(region);
            else visible.delete(region);
          });
          updateRegionFocus();
        }, { threshold: 0 })
      : null;

    regions.forEach(region => {
      visibilityObserver?.observe(region);
    });
    window.addEventListener('resize', observeFocalSections, { passive: true });

    const updateMenuFocus = () => {
      const open = menus.some(menu => menu.open);
      if (open) document.body.setAttribute('data-utility-open', '');
      else document.body.removeAttribute('data-utility-open');
      updateRegionFocus();
    };
    menus.forEach(menu => menu.addEventListener('toggle', updateMenuFocus));
    updateMenuFocus();

    return () => {
      focalObserver?.disconnect();
      ambientObserver?.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener('resize', observeFocalSections);
      menus.forEach(menu => menu.removeEventListener('toggle', updateMenuFocus));
      document.body.removeAttribute('data-utility-open');
      regions.forEach(region => {
        region.removeAttribute('data-focus-current');
        region.removeAttribute('data-focus-adjacent');
      });
      ambient.forEach(wrapper => wrapper.removeAttribute('data-focus-safe'));
    };
  });
}
