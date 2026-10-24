/** Shared immersive transition.
 *
 * Audbhida and the Memory Study both grow out of the element a visitor
 * activates, fade the page behind them, and put the visitor back exactly
 * where they were. One implementation keeps the two experiences identical
 * instead of growing a second animation beside the first. */

import { motionDuration, motionEasing } from './motion';

export const expansionDuration = motionDuration.expansion;
export const expansionEasing = motionEasing;

export interface Expansion {
  animations: Animation[];
  finished: Promise<void>;
}

/** Grow a mounted root out of the box the visitor activated.
 *
 * The root already sits in its final position; this only plays the handover
 * from the source box to that final size. Scaling is measured against the
 * root's own box, so a full-bleed root and a framed one both land exactly.
 * Reduced motion keeps the experience usable and simply fades the root in. */
export function playExpansion(root: HTMLElement, source: HTMLElement, reduced: boolean): Expansion {
  const box = source.getBoundingClientRect();
  const natural = root.getBoundingClientRect();
  const page = document.querySelector<HTMLElement>('.page');
  if (reduced || !box.width || !box.height || !natural.width || !natural.height) {
    const reveal = root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 1 : 240, fill: 'forwards' });
    return { animations: [reveal], finished: reveal.finished.then(() => undefined) };
  }
  const motion = root.animate([
    { transform: `translate(${box.left - natural.left}px, ${box.top - natural.top}px) scale(${box.width / natural.width}, ${box.height / natural.height})` },
    { transform: 'translate(0,0) scale(1,1)' },
  ], { duration: expansionDuration, easing: expansionEasing, fill: 'forwards' });
  root.style.transformOrigin = '0 0';
  const animations: Animation[] = [motion];
  if (page) animations.push(page.animate([{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: expansionDuration, fill: 'forwards' }));
  return { animations, finished: motion.finished.then(() => undefined) };
}

/** Put the visitor back: the page they came from, its scroll and its focus. */
export function restoreVisitor(source: HTMLElement, scroll: number): void {
  window.scrollTo(0, scroll);
  source.focus({ preventScroll: true });
}
