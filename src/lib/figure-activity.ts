/** A project page may contain a primary figure and an optional technical study. */
export function activateFigure(root: HTMLElement) {
  root.dataset.figureOwner = '';
  document.querySelectorAll<HTMLElement>('[data-figure-owner]').forEach(other => {
    if (other !== root) other.dispatchEvent(new Event('figure:pause'));
  });
}
