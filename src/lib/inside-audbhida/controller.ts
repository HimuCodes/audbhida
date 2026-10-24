import { freshSeed, publicSeed } from '../signal/public-seed.ts';
import {
  chamberInk, createSpecimenGarden, deriveSpecimen, feedSpecimenEvent, specimenState,
  REVEAL_SECONDS, SETTLE_SECONDS, WIND_SECONDS, type Specimen, type SpecimenEvent,
} from './model.ts';
import { buildMachine, machineAnchors, renderInk, type MachineProfile } from './machine.ts';

/**
 * Inside Audbhida — the instrument controller.
 *
 * One timeline drives every consequence: the tape advance, the reader
 * cursor, the traveling pulse, the resonator strike and the ink commit all
 * read the same run clock, and the garden is fed by the same untouched
 * SignalEvents a future audio renderer would schedule (still silent in v1).
 * Nothing runs while the specimen is offscreen, hidden, covered by immersive
 * Audbhida, or when the visitor prefers reduced motion — then each event
 * simply lands as a discrete state change.
 */

const REGION_NOTES: Record<string, string> = {
  seed: 'seed register — one of 65,536 seeds; tap to re-derive',
  tape: 'composition tape — the seed read as two phrases of events',
  voice: 'voice rank — pulse, body, grain, air resonators',
  bed: 'ink bed — every event leaves a segment of growth',
};

interface Travel { route: SVGPathElement; total: number; strike: number; departAt: number; }

const smooth = (t: number) => t * t * (3 - 2 * t);

export interface InsideAudbhida { dispose(): void; }

const mounted = new WeakMap<HTMLElement, InsideAudbhida>();

export function mountInsideAudbhida(root: HTMLElement): InsideAudbhida {
  const existing = mounted.get(root);
  if (existing) return existing;

  const lifetime = new AbortController(), { signal } = lifetime;
  const narrow = matchMedia('(max-width:650px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let profile: MachineProfile = narrow.matches ? 'compact' : 'wide';
  let specimen: Specimen = deriveSpecimen(publicSeed(new URLSearchParams(location.search).get('seed') ?? root.dataset.seed ?? ''));
  let garden = createSpecimenGarden(specimen);
  const ns = () => (profile === 'wide' ? 'iaw' : 'iac');

  const stage = root.querySelector<HTMLElement>('[data-ia-stage]')!;
  const note = root.querySelector<HTMLElement>('[data-ia-note]')!;
  const status = root.querySelector<HTMLElement>('[data-ia-status]')!;
  const runButton = root.querySelector<HTMLButtonElement>('[data-ia-run]')!;
  const seedButton = root.querySelector<HTMLButtonElement>('[data-ia-seed]')!;
  const readout = {
    seed: root.querySelector<HTMLElement>('[data-ia-r-seed]')!,
    event: root.querySelector<HTMLElement>('[data-ia-r-event]')!,
    voice: root.querySelector<HTMLElement>('[data-ia-r-voice]')!,
    growth: root.querySelector<HTMLElement>('[data-ia-r-growth]')!,
    state: root.querySelector<HTMLElement>('[data-ia-r-state]')!,
  };

  let disposed = false, visible = false, immersive = false, running = false;
  let raf = 0, lastFrame = 0, fedUntil = 0;
  let runStart = 0, pausedAt = 0, pausedTotal = 0, totalMs = 0;
  let tapeDx = 0, tapeTarget = 0, spoolAngle = 0;
  let travel: Travel | null = null;
  let settleAt = 0, bloomDone = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const svgOf = () => stage.querySelector<SVGSVGElement>(`svg[data-profile="${profile}"]`)!;
  const el = (id: string) => svgOf().querySelector<SVGElement>('#' + id);

  /* ---------- presentation ---------- */

  function bindMachine() {
    const svg = svgOf();
    svg.setAttribute('aria-label', `Inside Audbhida — mechanical specimen, seed ${specimen.seed}, idle`);
    for (const region of svg.querySelectorAll<SVGGElement>('[data-ia-region]')) {
      region.setAttribute('tabindex', '0');
      region.setAttribute('role', 'img');
      const name = region.dataset.iaRegion!;
      region.setAttribute('aria-label', REGION_NOTES[name] ?? name);
      region.addEventListener('pointerenter', () => { note.textContent = REGION_NOTES[name] ?? ''; }, { signal });
      region.addEventListener('pointerleave', () => { note.textContent = ''; }, { signal });
      region.addEventListener('focus', () => { note.textContent = REGION_NOTES[name] ?? ''; }, { signal });
      region.addEventListener('blur', () => { note.textContent = ''; }, { signal });
    }
    svg.querySelector<SVGGElement>('[data-ia-region="seed"]')
      ?.addEventListener('click', event => { event.stopPropagation(); newSeed(); }, { signal });
    svg.addEventListener('click', () => run(), { signal });
    const a = machineAnchors(profile);
    tapeTarget = tapeDx = a.bridgeX - a.markXAt(0);
    el(`${ns()}-tape`)?.setAttribute('transform', `translate(${tapeDx.toFixed(1)} 0)`);
    const spool = svgOf().querySelector<SVGElement>('.ia-spool-rot');
    if (spool) spool.dataset.base = spool.getAttribute('transform') ?? '';
  }

  function rebuildStage() {
    stage.innerHTML = buildMachine(specimen, profile);
    bindMachine();
  }

  function updateReadout(entry?: SpecimenEvent) {
    readout.seed.textContent = specimen.seed;
    readout.event.textContent = String(entry?.index ?? fedUntil).padStart(2, '0');
    readout.voice.textContent = entry?.event.layer ?? '—';
    readout.growth.textContent = String(Math.max(0, garden.nodes.length - 1)).padStart(3, '0');
  }

  function announce(text: string) { status.textContent = text; }

  /** Redraw the chamber ink (and bloom) from the current garden at musical time `at`. */
  function inkNow(at: number, bloomOpen = 0) {
    const host = svgOf().querySelector<SVGGElement>('[data-ia-inkhost]');
    if (host) host.innerHTML = renderInk(specimen, profile, chamberInk(garden, at, REVEAL_SECONDS, reduced.matches), bloomOpen);
  }

  /* ---------- the run ---------- */

  const eventFiresAt = (entry: SpecimenEvent) => WIND_SECONDS * 1000 + entry.at * 1000;

  function applyEvent(entry: SpecimenEvent, atMs: number) {
    feedSpecimenEvent(garden, entry, specimenState(specimen.seed));
    fedUntil = entry.index;
    const a = machineAnchors(profile);
    tapeTarget = a.bridgeX - a.markXAt(entry.phrase * 64 + entry.event.step);
    readout.event.textContent = String(entry.index).padStart(2, '0');
    readout.voice.textContent = entry.event.layer;
    readout.growth.textContent = String(Math.max(0, garden.nodes.length - 1)).padStart(3, '0');
    const resonator = el(`${ns()}-res-${entry.event.layer}`);
    if (resonator) {
      resonator.classList.add('ia-struck');
      const timer = setTimeout(() => { resonator.classList.remove('ia-struck'); timers.delete(timer); }, 520);
      timers.add(timer);
    }
    if (entry.signal && !reduced.matches) {
      const route = el(`${ns()}-route-${entry.event.layer}`) as unknown as SVGPathElement | null;
      if (route) travel = { route, total: route.getTotalLength(), strike: route.getTotalLength() * .42, departAt: atMs };
    }
    if (entry.finale) settleAt = atMs + (entry.signal ? machineAnchors(profile).travelMs : 0);
  }

  function frame(now: number) {
    raf = 0;
    if (!running) return;
    const elapsed = now - runStart - pausedTotal;
    const dt = lastFrame ? Math.min(64, now - lastFrame) : 16;
    lastFrame = now;

    while (fedUntil < specimen.events.length && eventFiresAt(specimen.events[fedUntil]) <= elapsed) {
      applyEvent(specimen.events[fedUntil], eventFiresAt(specimen.events[fedUntil]));
    }

    // Tape settles toward the current mark; the take-up spool turns with it.
    const before = tapeDx;
    tapeDx += (tapeTarget - tapeDx) * (1 - Math.exp(-dt / 120));
    spoolAngle += (tapeDx - before) * .9;
    el(`${ns()}-tape`)?.setAttribute('transform', `translate(${tapeDx.toFixed(1)} 0)`);
    const spool = svgOf().querySelector<SVGElement>('.ia-spool-rot');
    if (spool && spool.dataset.base) spool.setAttribute('transform', `${spool.dataset.base} rotate(${spoolAngle.toFixed(1)})`);

    // One dot, two legs: bridge to resonator cap (strike), cap to bed (commit).
    const dot = el(`${ns()}-dot`);
    if (travel && dot) {
      const arrive = travel.departAt + machineAnchors(profile).travelMs;
      const strike = travel.departAt + machineAnchors(profile).travelMs * .42;
      if (elapsed >= arrive) {
        dot.setAttribute('opacity', '0');
        travel = null;
      } else {
        const leg = elapsed < strike
          ? smooth(Math.min(1, Math.max(0, (elapsed - travel.departAt) / (strike - travel.departAt)))) * travel.strike
          : travel.strike + smooth(Math.min(1, (elapsed - strike) / (arrive - strike))) * (travel.total - travel.strike);
        const point = travel.route.getPointAtLength(leg);
        const capDot = Math.abs(elapsed - strike) < 90;
        dot.setAttribute('opacity', '1');
        dot.setAttribute('transform', `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)}) scale(${capDot ? 1.5 : 1})`);
      }
    }

    // Ink reveal follows the same musical clock the events were fed on.
    inkNow(Math.max(0, (elapsed - WIND_SECONDS * 1000) / 1000),
      settleAt && elapsed > settleAt ? smooth(Math.min(1, (elapsed - settleAt) / 1600)) : 0);

    if (elapsed >= totalMs) { finishRun(); return; }
    raf = requestAnimationFrame(frame);
  }

  function stepReduced() {
    // Discrete landings: no loop, no travel — each event is one state change.
    if (!running) return;
    const now = performance.now() - runStart - pausedTotal;
    while (fedUntil < specimen.events.length && eventFiresAt(specimen.events[fedUntil]) <= now) {
      const entry = specimen.events[fedUntil];
      applyEvent(entry, now);
      const a = machineAnchors(profile);
      tapeDx = tapeTarget = a.bridgeX - a.markXAt(entry.phrase * 64 + entry.event.step);
      el(`${ns()}-tape`)?.setAttribute('transform', `translate(${tapeDx.toFixed(1)} 0)`);
      inkNow(entry.at, entry.finale ? 1 : 0);
      updateReadout(entry);
    }
    if (now >= totalMs) { finishRun(); return; }
    const next = fedUntil < specimen.events.length ? eventFiresAt(specimen.events[fedUntil]) : totalMs;
    const timer = setTimeout(stepReduced, Math.max(16, next - (performance.now() - runStart - pausedTotal)));
    timers.add(timer);
  }

  function run() {
    if (running || disposed || !active()) return;
    running = true;
    fedUntil = 0;
    if (garden.nodes.length > 1) garden = createSpecimenGarden(specimen);
    travel = null; settleAt = 0; bloomDone = false;
    totalMs = WIND_SECONDS * 1000 + specimen.duration * 1000 + SETTLE_SECONDS * 1000;
    runStart = performance.now(); pausedAt = 0; pausedTotal = 0; lastFrame = 0;
    inkNow(0);
    readout.state.textContent = 'running';
    announce(`Running seed ${specimen.seed} — ${specimen.events.length} events.`);
    root.dataset.iaState = 'running';
    svgOf().setAttribute('aria-label', `Inside Audbhida — mechanical specimen, seed ${specimen.seed}, running`);
    const lever = svgOf().querySelector<SVGElement>('.ia-lever-arm');
    lever?.classList.add('ia-thrown');
    const timer = setTimeout(() => { lever?.classList.remove('ia-thrown'); timers.delete(timer); }, WIND_SECONDS * 1000 + 400);
    timers.add(timer);
    if (reduced.matches) stepReduced();
    else raf = requestAnimationFrame(frame);
  }

  function finishRun() {
    running = false;
    cancelAnimationFrame(raf); raf = 0;
    el(`${ns()}-dot`)?.setAttribute('opacity', '0');
    if (!bloomDone) { inkNow(specimen.duration + SETTLE_SECONDS, 1); bloomDone = true; }
    readout.state.textContent = 'idle';
    readout.event.textContent = String(specimen.events.length).padStart(2, '0');
    readout.growth.textContent = String(Math.max(0, garden.nodes.length - 1)).padStart(3, '0');
    announce(`Sequence complete — ${garden.nodes.length - 1} segments of ink from seed ${specimen.seed}.`);
    root.dataset.iaState = 'idle';
    svgOf().setAttribute('aria-label', `Inside Audbhida — mechanical specimen, seed ${specimen.seed}, idle`);
  }

  function cancelRun() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf); raf = 0; lastFrame = 0;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    pausedAt = 0;
    readout.state.textContent = 'idle';
    root.dataset.iaState = 'idle';
  }

  function newSeed() {
    cancelRun();
    specimen = deriveSpecimen(freshSeed());
    garden = createSpecimenGarden(specimen);
    fedUntil = 0; bloomDone = false;
    rebuildStage();
    updateReadout();
    readout.state.textContent = 'idle';
    announce(`New seed ${specimen.seed} — the specimen is re-derived.`);
    // The counter wheels settle onto the new digits.
    for (let i = 0; i < 4; i++) {
      const rot = svgOf().querySelector<SVGElement>(`#${ns()}-wheel-${i} .ia-wheel-rot`);
      const digit = parseInt(specimen.seed[i], 16);
      if (!rot) continue;
      rot.style.transition = 'none';
      rot.style.transform = `rotate(${digit * 45 - 60}deg)`;
      requestAnimationFrame(() => {
        rot.style.transition = '';
        rot.style.transform = `rotate(${360 + digit * 45}deg)`;
      });
    }
  }

  /* ---------- lifecycle ---------- */

  const active = () => visible && !document.hidden && !immersive && !disposed;

  function pauseRun() {
    if (!running || pausedAt) return;
    pausedAt = performance.now();
    cancelAnimationFrame(raf); raf = 0; lastFrame = 0;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  }

  function resumeRun() {
    if (!running || !pausedAt || !active()) return;
    pausedTotal += performance.now() - pausedAt;
    pausedAt = 0;
    if (reduced.matches) stepReduced();
    else raf = requestAnimationFrame(frame);
  }

  runButton.addEventListener('click', () => run(), { signal });
  seedButton.addEventListener('click', () => newSeed(), { signal });
  runButton.disabled = false;
  seedButton.disabled = false;

  new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (!visible) pauseRun(); else resumeRun();
  }, { rootMargin: '120px' }).observe(root);

  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseRun(); else resumeRun(); }, { signal });
  document.addEventListener('audbhida:visibility', (event: Event) => {
    immersive = Boolean((event as CustomEvent<boolean>).detail);
    if (immersive) pauseRun(); else resumeRun();
  }, { signal });
  reduced.addEventListener('change', () => {
    if (reduced.matches && running) { cancelRun(); inkNow(specimen.duration, 1); bloomDone = true; }
  }, { signal });
  narrow.addEventListener('change', () => {
    const next: MachineProfile = narrow.matches ? 'compact' : 'wide';
    if (next === profile) return;
    profile = next;
    cancelRun();
    rebuildStage();
    updateReadout();
  }, { signal });
  window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); else pauseRun(); }, { signal });
  window.addEventListener('pageshow', event => { if (event.persisted) resumeRun(); }, { signal });

  rebuildStage();
  updateReadout();
  announce(`Specimen ready — seed ${specimen.seed}.`);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelRun();
    lifetime.abort();
    mounted.delete(root);
  }

  const handle = { dispose };
  mounted.set(root, handle);
  return handle;
}
