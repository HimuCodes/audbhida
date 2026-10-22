/** Shared, cancellable movement between a specimen and its immersive study. */
export const expansionDuration = 650;
export const returnDuration = 360;
export const expansionEasing = 'cubic-bezier(.2,.75,.25,1)';

// The two lazy experiences share this document. Claim before loading or
// pushing history, when their source page has not become inert yet.
let immersiveOwner: object | undefined;
export function claimImmersion(owner: object): boolean {
  if (immersiveOwner && immersiveOwner !== owner) return false;
  immersiveOwner = owner;
  return true;
}
export function releaseImmersion(owner: object): void {
  if (immersiveOwner === owner) immersiveOwner = undefined;
}
export interface Expansion {
  animations: Animation[];
  finished: Promise<void>;
}
export interface ReturnOrigin {
  box: DOMRectReadOnly;
  pageOpacity: number;
}

/** Capture before canceling an unfinished entry, so returning never jumps. */
export function captureReturn(root: HTMLElement): ReturnOrigin {
  const page = document.querySelector<HTMLElement>('.page');
  const style = page && getComputedStyle(page);
  return { box: root.getBoundingClientRect(), pageOpacity: style?.visibility === 'hidden' ? 0 : Number(style?.opacity ?? 0) };
}

const still = (reduced: boolean) => reduced || document.hidden;
const frame = (box: DOMRectReadOnly, natural: DOMRectReadOnly) =>
  `translate(${box.left - natural.left}px,${box.top - natural.top}px) scale(${box.width / natural.width},${box.height / natural.height})`;

/** The optical layer is viewport-sized; a long page never becomes a blur buffer. */
function veil(): HTMLElement | undefined {
  if (!CSS.supports('backdrop-filter', 'blur(1.5px)')) return;
  const element = document.createElement('div');
  element.dataset.immersiveVeil = '';
  element.setAttribute('aria-hidden', 'true');
  element.style.cssText = 'position:fixed;inset:0;z-index:85;pointer-events:none;backdrop-filter:blur(1.5px);-webkit-backdrop-filter:blur(1.5px);';
  document.body.append(element);
  return element;
}

function play(root: HTMLElement, frames: Keyframe[], duration: number, pageFrames?: Keyframe[], returning = false): Expansion {
  const animations: Animation[] = [];
  let optical: HTMLElement | undefined;
  try {
    const motion = root.animate(frames, { duration, easing: expansionEasing, fill: 'forwards' });
    animations.push(motion);
    const page = document.querySelector<HTMLElement>('.page');
    if (page && pageFrames) {
      optical = veil();
      animations.push(page.animate(pageFrames, { duration, easing: expansionEasing, fill: 'forwards' }));
      if (optical) animations.push(optical.animate(returning ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration, fill: 'forwards' }));
    }
    return { animations, finished: motion.finished.then(() => undefined).finally(() => optical?.remove()) };
  } catch (error) {
    animations.forEach(animation => animation.cancel());
    optical?.remove();
    throw error;
  }
}

/** The mounted root already has its final size; only its optical handoff moves. */
export function playExpansion(root: HTMLElement, source: HTMLElement, reduced: boolean): Expansion {
  if (still(reduced)) return { animations: [], finished: Promise.resolve() };
  const box = source.getBoundingClientRect(), natural = root.getBoundingClientRect();
  if (!box.width || !box.height || !natural.width || !natural.height) return play(root, [{ opacity: 0 }, { opacity: 1 }], 240);
  root.style.transformOrigin = '0 0';
  return play(root, [{ transform: frame(box, natural) }, { transform: 'translate(0,0) scale(1,1)' }], expansionDuration,
    [{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }]);
}

/** Read the destination again after resize, while retaining the displayed frame. */
export function playReturn(root: HTMLElement, source: HTMLElement | undefined, reduced: boolean, origin = captureReturn(root)): Expansion {
  if (still(reduced)) return { animations: [], finished: Promise.resolve() };
  const box = source?.isConnected ? source.getBoundingClientRect() : undefined;
  const natural = root.getBoundingClientRect();
  const pageFrames = [{ opacity: origin.pageOpacity }, { opacity: 1 }];
  if (!box?.width || !box.height || !natural.width || !natural.height) return play(root, [{ opacity: 1 }, { opacity: 0 }], 140, pageFrames, true);
  root.style.transformOrigin = '0 0';
  return play(root, [{ transform: frame(origin.box, natural) }, { transform: frame(box, natural) }], returnDuration, pageFrames, true);
}

/** Put the visitor back without an extra scroll caused by focus. */
export function restoreVisitor(source: HTMLElement, scroll: number): void {
  window.scrollTo(0, scroll);
  if (source.isConnected) source.focus({ preventScroll: true });
}
