/** Small document-local enhancements. Navigation and disclosure remain native. */
const boundDetails = new WeakSet<HTMLDetailsElement>();
const boundMeanings = new WeakSet<HTMLButtonElement>();
const flowDetails = '.utility, .files details, .about-more, .garden-advanced, .audbhida-about, .audbhida-tune, [data-memory-about]';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let installed = false;

function enhanceDetails(details: HTMLDetailsElement): void {
  if (boundDetails.has(details)) return;
  const summary = details.querySelector<HTMLElement>(':scope > summary');
  if (!summary) return;
  boundDetails.add(details);
  // A closed native disclosure already hides its own content from pointer
  // and keyboard alike; only the focus needs a home when it closes.
  const sync = () => {
    const active = document.activeElement;
    if (!details.open && active instanceof HTMLElement && active !== summary && details.contains(active)) summary.focus({ preventScroll: true });
  };
  sync();
  details.addEventListener('toggle', sync);
}

function enhanceArrows(scope: ParentNode): void {
  const links = [...scope.querySelectorAll<HTMLAnchorElement>('.text-link')];
  if (scope instanceof HTMLAnchorElement && scope.matches('.text-link')) links.push(scope);
  for (const link of links) {
    if (link.querySelector('.link-arrow')) continue;
    const tail = link.lastChild;
    if (!(tail instanceof Text)) continue;
    const match = tail.data.match(/([→↗↓])\s*$/u);
    if (!match) continue;
    const arrow = document.createElement('span');
    arrow.className = 'link-arrow';
    // Keep the original accessible text and whitespace; only its visual box moves.
    arrow.textContent = match[0];
    tail.data = tail.data.slice(0, match.index);
    link.append(arrow);
  }
}

/** The native button remains the only activation path, including Enter/Space. */
export function bindMeaningReveal(button: HTMLButtonElement): void {
  if (boundMeanings.has(button)) return;
  const panel = document.getElementById(button.getAttribute('aria-controls') || '');
  if (!panel) return;
  boundMeanings.add(button);
  let open = button.getAttribute('aria-expanded') === 'true';
  let motion: Animation | undefined;
  button.addEventListener('click', () => {
    open = !open;
    const previous = motion;
    const style = getComputedStyle(panel);
    const height = panel.hidden ? 0 : panel.getBoundingClientRect().height;
    const opacity = panel.hidden ? '0' : style.opacity;
    const filter = panel.hidden ? 'blur(1px)' : style.filter;
    previous?.cancel();
    motion = undefined;
    button.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
    if (reduced()) { panel.hidden = !open; return; }
    panel.hidden = false;
    const fullHeight = panel.scrollHeight;
    const next = panel.animate([
      { height: `${height}px`, opacity, filter, transform: open ? 'translateY(4px)' : 'none', overflow: 'clip' },
      { height: `${open ? fullHeight : 0}px`, opacity: open ? '1' : '0', filter: open ? 'blur(0px)' : 'blur(1px)', transform: open ? 'none' : 'translateY(4px)', overflow: 'clip' },
    ], { duration: open ? 180 : 140, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'both' });
    motion = next;
    void next.finished.then(() => {
      if (motion !== next) return;
      panel.hidden = !open;
      next.cancel();
      motion = undefined;
    }).catch(() => {});
  });
}

export function initPresentation(): void {
  if (installed) return;
  installed = true;
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  const enhance = (scope: ParentNode) => {
    const details = [...scope.querySelectorAll<HTMLDetailsElement>(flowDetails)];
    if (scope instanceof HTMLDetailsElement && scope.matches(flowDetails)) details.push(scope);
    details.forEach(enhanceDetails);
    enhanceArrows(scope);
  };
  enhance(document);
  const changes = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node instanceof HTMLElement) enhance(node);
    }
  });
  changes.observe(document.body, { childList: true, subtree: true });

  const top = document.querySelector<HTMLElement>('[data-viewport-edge="top"]');
  const bottom = document.querySelector<HTMLElement>('[data-viewport-edge="bottom"]');
  if (!top || !bottom) return;
  let frame = 0, topVisible = false, bottomVisible = false;
  const media = matchMedia('(max-width: 760px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = matchMedia('(forced-colors: active)');
  const update = () => {
    frame = 0;
    const height = media.matches ? 32 : 56;
    const remaining = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY);
    const focused = document.activeElement;
    const editing = focused instanceof HTMLElement && focused.matches('input, textarea, select, [contenteditable="true"]');
    const keyboard = focused instanceof HTMLElement && focused.matches(':focus-visible');
    const allowed = !document.hidden && !motion.matches && !contrast.matches && !editing && !keyboard
      && !document.body.hasAttribute('data-audbhida-open') && !document.body.hasAttribute('data-memory-open')
      && document.documentElement.scrollHeight > innerHeight + 1;
    if (!allowed) { topVisible = false; bottomVisible = false; }
    else {
      if (topVisible ? scrollY <= height - 16 : scrollY > height) topVisible = !topVisible;
      if (bottomVisible ? remaining <= height : remaining > height + 16) bottomVisible = !bottomVisible;
    }
    top.dataset.edgeVisible = String(topVisible);
    bottom.dataset.edgeVisible = String(bottomVisible);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { ...options, passive: true });
  window.addEventListener('resize', schedule, options);
  window.addEventListener('pageshow', schedule, options);
  document.addEventListener('focusin', schedule, options);
  document.addEventListener('focusout', schedule, options);
  document.addEventListener('visibilitychange', schedule, options);
  media.addEventListener('change', schedule, options);
  motion.addEventListener('change', schedule, options);
  contrast.addEventListener('change', schedule, options);
  const bodyState = new MutationObserver(schedule);
  bodyState.observe(document.body, { attributes: true, attributeFilter: ['data-audbhida-open', 'data-memory-open'] });
  const size = new ResizeObserver(schedule);
  size.observe(document.body);
  window.addEventListener('pagehide', event => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!event.persisted) { lifetime.abort(); changes.disconnect(); bodyState.disconnect(); size.disconnect(); }
  }, options);
  update();
}
