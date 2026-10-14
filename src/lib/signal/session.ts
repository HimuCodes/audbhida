type SoundState = { enabled: boolean; wanted: boolean; starting: boolean };
const listeners = new Set<(state: SoundState) => void>();
let wanted = false, enabled = false, starting = false;
try { wanted = sessionStorage.getItem('himu:sound') === 'on'; } catch { /* private browsing still works in memory */ }
let context: AudioContext | undefined;
let engine: typeof import('./audio.ts')['audio'] | undefined;
let pending: Promise<void> | undefined;
let owner: (() => void) | undefined;
export const soundState = (): SoundState => ({ enabled, wanted, starting });
const publish = () => { for (const listener of listeners) listener(soundState()); };
const remember = () => { try { sessionStorage.setItem('himu:sound', wanted ? 'on' : 'off'); } catch { /* memory only */ } };
export function subscribeSound(listener: (state: SoundState) => void) { listeners.add(listener); listener(soundState()); return () => listeners.delete(listener); }
export function claimSound(stop: () => void) { if (owner !== stop) { owner?.(); owner = stop; } }
export function releaseSound(stop: () => void) { if (owner === stop) owner = undefined; }

/** The first explicit sound tap creates/resumes the context synchronously. */
export function enableSound(): Promise<void> {
  wanted = true; remember();
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => { starting = false; publish(); });
  } catch { wanted = false; remember(); publish(); return Promise.resolve(); }
  if (pending) return pending;
  starting = true; publish();
  pending = import('./audio.ts').then(async ({ audio }) => {
    engine = audio; await audio.enable(context);
    if (wanted && !document.hidden) enabled = true;
    else audio.mute();
  }).catch(() => { enabled = false; starting = false; publish(); }).finally(() => {
    pending = undefined; starting = false; publish();
  });
  // A blocked restore leaves a clear global resume action, never a stuck spinner.
  setTimeout(() => { if (context?.state !== 'running') { starting = false; publish(); } }, 600);
  return pending;
}
export function disableSound() { wanted = false; enabled = false; remember(); engine?.mute(); owner?.(); owner = undefined; publish(); }
export function toggleSound() { if (enabled) disableSound(); else void enableSound(); }
export function restoreSound() {
  if (wanted) void enableSound();
  const unlock = () => { if (wanted && !enabled) void enableSound(); };
  document.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wanted && !enabled) void enableSound(); });
}
