/** One quiet tab-local clock. Pause while hidden; resume after BFCache restore. */
export function installFooterClock(): (() => void) | undefined {
  const root = document.querySelector<HTMLElement>('[data-ist-clock]');
  const time = root?.querySelector<HTMLElement>('[data-ist-time]');
  if (!root || !time) return;
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => { clearTimeout(timer); timer = undefined; };
  const update = () => {
    stop();
    if (document.hidden) return;
    const now = new Date(), value = format.format(now);
    time.textContent = ` · ${value}`;
    root.setAttribute('aria-label', `India Standard Time ${value}`);
    timer = setTimeout(update, 60_000 - now.getTime() % 60_000);
  };
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  document.addEventListener('visibilitychange', update, options);
  window.addEventListener('pagehide', event => {
    stop();
    if (!event.persisted) lifetime.abort();
  }, options);
  window.addEventListener('pageshow', update, options);
  update();
  return () => { stop(); lifetime.abort(); };
}
