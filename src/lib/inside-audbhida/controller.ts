import { freshSeed, publicSeed } from '../signal/public-seed.ts';
import { discPoint } from './machine.ts';
import { stream } from '../signal/prng.ts';
import { transportStep, capstanAngle, readerPressure, spring, springTo, tineTipRise, pickDipFor, PICK_HOVER, TINE_BEND_MAX, diaphragmLift, type Spring } from './mechanics.ts';
import { partSvg } from './parts.ts';
import { audio } from '../signal/audio.ts';
import { claimSound, releaseSound, soundState, subscribeSound } from '../signal/session.ts';
import {
  chamberInk, createSpecimenGarden, deriveSpecimen, feedSpecimenEvent, specimenState,
  REVEAL_SECONDS, SETTLE_SECONDS, WIND_SECONDS, type Specimen, type SpecimenEvent,
} from './model.ts';
import { buildMachine, machineAnchors, machineLandmarks, renderInk, tineBladePath, type TineLayer, type MachineProfile } from './machine.ts';

/**
 * Inside Audbhida — the instrument controller.
 *
 * One timeline drives every consequence: the tape advance, the reader pulse,
 * the follower dip, the plucked tine, the diaphragm and the ink commit all
 * read the same run clock, and the garden is fed by the same untouched
 * SignalEvents the audio renderer schedules. When the visitor has consented
 * to sound (the shared tab consent), the whole run is scheduled on the Web
 * Audio clock up front — what you hear and what you see come from one list.
 * Grain drives a seeded mechanical reader tick; real samples belong to the
 * sound workbench and are never fetched here.
 *
 * The S key is a viewer speed, not a run control: one timeScale sits at the
 * clock boundary, so tape speed, capstan angular velocity, event cadence and
 * audio onset times all slow by the same factor while nothing musical changes
 * pitch. Musical time is checkpointed at the toggle, so a mid-run change
 * never jumps the tape.
 *
 * Nothing runs while the specimen is offscreen, hidden, covered by immersive
 * Audbhida, or when the visitor prefers reduced motion — then each event
 * simply lands as a discrete state change.
 */

const REGION_NOTES: Record<string, string> = {
  display: 'display — seed, current event and growth, read from the run',
  seed: 'seed register — one of 65,536 seeds; tap a wheel or the plate to re-derive',
  tape: 'tape transport — the seed read as two phrases of events',
  voice: 'resonant comb — one soundboard, a tine per voice, struck by the follower chain',
  bed: 'ink bay — every event leaves a segment of growth',
};

interface Travel { route: SVGPathElement; total: number; strike: number; span: number; departAt: number; voice: string; }

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The gated pipeline, in musical milliseconds after each scheduled onset:
 * the pick dips onto the bent tip at the onset itself, the tine's ring
 * presses the soundboard HANDOFF_MS later, and the ink reveal trails the
 * press by the same span again.
 */
const HANDOFF_MS = 120, INK_TRAIL_MS = 240;
/** The pick's travel is an exponential ease toward the next onset's tine. */
const PICK_TAU_S = .12;
/** The tine's ring-back stops short of its root block and soundboard. */
const TINE_RECOIL_MAX = -.6;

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
  // Live values live on the machine's own display; these DOM mirrors are optional.
  const readout = {
    seed: root.querySelector<HTMLElement>('[data-ia-r-seed]'),
    event: root.querySelector<HTMLElement>('[data-ia-r-event]'),
    voice: root.querySelector<HTMLElement>('[data-ia-r-voice]'),
    growth: root.querySelector<HTMLElement>('[data-ia-r-growth]'),
    state: root.querySelector<HTMLElement>('[data-ia-r-state]'),
  };

  let disposed = false, visible = false, immersive = false, running = false;
  let soundOwner = false, soundOn = soundState().enabled, deferredSound = false;
  let raf = 0, fedUntil = 0, lastInk = 0, lastFrame = 0;
  let reseedRaf = 0;
  let runStart = 0, pausedAt = 0, pausedTotal = 0, totalMs = 0;
  // The run clock reads musical time — wall time divided by the viewer's
  // speed. `musicalBase`/`wallBase` checkpoint the last S toggle so musical
  // time stays continuous when the speed changes mid-run; springs keep wall
  // dt so the mechanism's feel is independent of the viewer's speed.
  let timeScale = 1, musicalBase = 0, wallBase = 0;
  const speedButton = root.querySelector<HTMLButtonElement>('[data-ia-speed]');
  try { if (sessionStorage.getItem('himu:ia-slow') === '1') timeScale = .5; } catch { /* private mode */ }
  function syncSpeedButton() {
    if (!speedButton) return;
    speedButton.setAttribute('aria-pressed', String(timeScale !== 1));
    speedButton.querySelector<HTMLElement>('[data-ia-speed-label]')!.textContent = timeScale === 1 ? 'slow' : 'full speed';
  }
  const rawElapsed = (now: number) => now - runStart - pausedTotal;
  // Musical time advances SLOWER than wall time at half speed: one wall
  // second is `timeScale` musical seconds.
  const musicalNow = (now: number) => musicalBase + (rawElapsed(now) - wallBase) * timeScale;
  let shift: [number, number] = [0, 0];
  let readerAt = -Infinity, readerVelocity = 0;
  // Springs ease toward their targets every frame — parts never snap.
  // The causal chain: follower and diaphragm are springs; each tine is a
  // plucked spring kicked by its event; the pick travels toward the next
  // scheduled onset and dips onto the bent tip from a second spring.
  const follower = spring(0), diaphragmS = spring(0);
  const tineSprings: Record<TineLayer, Spring> = { pulse: spring(0), body: spring(0), grain: spring(0), air: spring(0) };
  const pickDip = spring(0);
  let pickTravel: [number, number] = [0, 0], pickTarget: [number, number] | null = null;
  let struckLayer: TineLayer | null = null, lastLandingWall = 0;
  let travel: Travel | null = null;
  let settleAt = 0, bloomDone = false;
  let ghostInk = '';
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const svgOf = () => stage.querySelector<SVGSVGElement>(`svg[data-profile="${profile}"]`)!;
  const el = (id: string) => svgOf().querySelector<SVGElement>('#' + id);
  const pad = (n: number, w: number) => String(Math.max(0, n)).padStart(w, '0');
  /** Schedule a pipeline step `musicalMs` after now, at the viewer's speed. */
  const afterMs = (musicalMs: number, fn: () => void) => {
    const timer = setTimeout(() => { timers.delete(timer); fn(); }, musicalMs / timeScale);
    timers.add(timer);
  };

  /* ---------- sound (shared consent, single owner) ---------- */

  const stopOurs = () => {
    // claimSound invokes this before handing the engine to the next owner.
    if (soundOwner) audio.cancel();
    soundOwner = false;
    deferredSound = false;
    cancelTicks();
    root.dataset.iaAudio = 'off';
  };
  const releaseOurs = () => {
    if (!soundOwner) return;
    releaseSound(stopOurs);
    stopOurs();
  };

  // Grain stays out of the sample library, but the reader head still clicks:
  // a tiny mechanical tick per grain mark, the machine's own voice.
  let tickBuffer: AudioBuffer | null = null;
  const liveTicks = new Set<AudioBufferSourceNode>();
  function ensureTick(ctx: BaseAudioContext) {
    if (tickBuffer) return tickBuffer;
    const length = Math.ceil(ctx.sampleRate * .012);
    tickBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = tickBuffer.getChannelData(0);
    const random = stream(specimen.seed, 'reader-tick', ctx.sampleRate);
    for (let i = 0; i < length; i++) data[i] = (random() * 2 - 1) * Math.exp(-i / 220);
    return tickBuffer;
  }
  function scheduleTick(when: number, velocity: number) {
    if (!audio.context) return;
    const src = audio.context.createBufferSource();
    src.buffer = ensureTick(audio.context);
    src.playbackRate.value = .8 + velocity * .6;
    const gain = audio.context.createGain();
    gain.gain.value = .05;
    src.connect(gain).connect(audio.context.destination);
    src.start(when);
    src.onended = () => { liveTicks.delete(src); src.disconnect(); gain.disconnect(); };
    liveTicks.add(src);
  }
  function cancelTicks() {
    for (const src of liveTicks) { try { src.stop(); } catch { /* already ended */ } }
    liveTicks.clear();
  }
  /**
   * Schedule the remaining run on the Web Audio clock, anchored to musical
   * run time. The gap between a musical fire time and musical now is wall
   * time on the audio clock only after dividing by the viewer's speed — one
   * conversion, at this boundary, so onsets slow with the picture and pitch
   * never changes.
   */
  function scheduleFrom(elapsedMs: number) {
    if (!soundOn || !soundOwner || !active() || pausedAt || !audio.context) return;
    const now = audio.context.currentTime;
    for (let i = fedUntil; i < specimen.events.length; i++) {
      const entry = specimen.events[i];
      const fires = eventFiresAt(entry);
      if (fires < elapsedMs) continue;
      const at = now + Math.max(.02, (fires - elapsedMs) / 1000 / timeScale);
      if (entry.event.layer === 'grain') { scheduleTick(at, entry.event.velocity); continue; } // samples stay in the workbench
      audio.schedule(entry.event, at);
    }
    // Schedule the closing gesture on the audio clock too, independent of
    // whether visuals use rAF or reduced-motion discrete landings.
    const finale = specimen.events.find(entry => entry.finale);
    if (finale) {
      const fires = eventFiresAt(finale) + (finale.signal ? machineAnchors(profile).travelMs : 0);
      if (fires >= elapsedMs) {
        const chord = specimen.composition.progression[0];
        audio.schedule({
          id: 'ia-finale', step: 0, layer: 'body', midi: chord.root,
          velocity: .4, duration: 2.8, pan: 0, entropy: specimen.entropy, bend: 0, offsets: [],
          notes: chord.intervals.slice(1).map(iv => chord.root + iv + 12),
        }, now + Math.max(.02, (fires - elapsedMs) / 1000 / timeScale));
      }
    }
  }

  function startSound(elapsedMs: number) {
    if (!soundOn || !running || !active() || pausedAt) return;
    claimSound(stopOurs);
    soundOwner = true;
    deferredSound = false;
    root.dataset.iaAudio = 'on';
    scheduleFrom(elapsedMs);
  }

  const unsubscribeSound = subscribeSound(state => {
    const was = soundOn;
    soundOn = state.enabled;
    if (soundOn && !was && running) {
      if (active() && !pausedAt) startSound(musicalNow(performance.now()));
      else deferredSound = true;
    }
    if (!soundOn && was) { deferredSound = false; releaseOurs(); }
  });

  /* ---------- presentation ---------- */

  function bindMachine() {
    const svg = svgOf(), n = ns();
    svg.setAttribute('aria-label', `Inside Audbhida — modular instrument, seed ${specimen.seed}, idle`);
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
    const seedRegion = svg.querySelector<SVGGElement>('[data-ia-region="seed"]');
    if (seedRegion) bindSeedKeyboard(seedRegion);
    svg.querySelector<SVGGElement>('[data-ia-region="seed"]')?.addEventListener('click', event => { event.stopPropagation(); reseed(freshSeed()); }, { signal });
    bindLever(svg);
    bindWheels(svg);
    svg.addEventListener('click', () => run(), { signal });
    const a = machineAnchors(profile);
    shift = a.shiftAt(0);
    el(`${ns()}-tape`)?.setAttribute('transform', `translate(${shift[0]} ${shift[1]})`);
    updateDisplay();
  }

  function bindSeedKeyboard(region: SVGGElement) {
    // The register is a real control: Enter and Space re-derive, like the bench button.
    region.setAttribute('role', 'button');
    region.setAttribute('aria-label', `${REGION_NOTES.seed} (Enter)`);
    region.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      reseed(freshSeed());
    }, { signal });
  }

  /** The transport lever is a real control: click or Enter/Space throws it. */
  function bindLever(svg: SVGSVGElement) {
    const lever = svg.querySelector<SVGGElement>('[data-ia-lever]');
    if (!lever) return;
    lever.addEventListener('click', event => { event.stopPropagation(); run(); }, { signal });
    lever.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      run();
    }, { signal });
  }

  /** Each thumbwheel advances its own hex digit; only the register plate reseeds fresh. */
  function bindWheels(svg: SVGSVGElement) {
    for (let i = 0; i < 4; i++) {
      const wheel = svg.querySelector<SVGGElement>(`#${ns()}-wheel-${i}`);
      if (!wheel) continue;
      wheel.addEventListener('click', event => { event.stopPropagation(); advanceDigit(i); }, { signal });
      wheel.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();
        advanceDigit(i);
      }, { signal });
    }
  }

  function rebuildStage() {
    cancelAnimationFrame(reseedRaf); reseedRaf = 0;
    stage.innerHTML = buildMachine(specimen, profile);
    bindMachine();
  }

  function updateDisplay() {
    const svg = svgOf();
    const seedLine = svg.querySelector<SVGTextElement>(`#${ns()}-disp-seed`);
    const eventLine = svg.querySelector<SVGTextElement>(`#${ns()}-disp-event`);
    const growthLine = svg.querySelector<SVGTextElement>(`#${ns()}-disp-growth`);
    const last = fedUntil ? specimen.events[fedUntil - 1] : undefined;
    if (seedLine) seedLine.textContent = `SEED ${specimen.seed}`;
    if (eventLine) eventLine.textContent = running || last
      ? `E${pad(last?.index ?? 0, 2)} ${(last?.event.layer ?? '-----').toUpperCase()}`
      : 'E-- ·-----';
    if (growthLine) growthLine.textContent = `G${pad(garden.nodes.length - 1, 3)} · ${profile === 'compact' ? '' : 'ENT '}${specimen.entropy.toFixed(2).replace(/^0/, '')}`;
  }

  function updateReadout(entry?: SpecimenEvent) {
    if (readout.seed) readout.seed.textContent = specimen.seed;
    if (readout.event) readout.event.textContent = String(entry?.index ?? fedUntil).padStart(2, '0');
    if (readout.voice) readout.voice.textContent = entry?.event.layer ?? '—';
    if (readout.growth) readout.growth.textContent = pad(garden.nodes.length - 1, 3);
    updateDisplay();
  }

  function announce(text: string) { status.textContent = text; }

  /** A new specimen arrives paused most of the way through its record — the museum truth. */
  function primeChamber() {
    garden = createSpecimenGarden(specimen);
    const fed = Math.max(1, Math.floor(specimen.events.length * .7));
    for (let i = 0; i < fed; i++) feedSpecimenEvent(garden, specimen.events[i], specimenState(specimen.seed));
    inkNow(specimen.events[fed - 1].at + 1);
  }

  /** Redraw the chamber ink (and bloom) from the current garden at musical time `at`. */
  function inkNow(at: number, bloomOpen = 0) {
    const host = svgOf().querySelector<SVGGElement>('[data-ia-inkhost]');
    if (!host) return;
    // The previous run keeps a faint impression under the new record — the
    // bay is a palimpsest. A new seed starts a clean sheet.
    const ghost = ghostInk ? `<g class="ia-ghost" opacity=".22">${ghostInk}</g>` : '';
    host.innerHTML = ghost + renderInk(specimen, profile, chamberInk(garden, at, REVEAL_SECONDS, reduced.matches), bloomOpen);
  }

  /* ---------- the run ---------- */

  /** Musical fire time of an event — the whole run reads this clock, S included. */
  const eventFiresAt = (entry: SpecimenEvent) => WIND_SECONDS * 1000 + entry.at * 1000;

  /** Lift the current record as the ghost the next run will draw over. */
  function captureGhost() {
    const ink = svgOf().querySelector<SVGGElement>(`#${ns()}-ink`);
    if (!ink || garden.nodes.length <= 2) { ghostInk = ''; return; }
    const ghost = ink.cloneNode(true) as SVGGElement;
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    ghostInk = ghost.outerHTML; // keep the garden-to-bay transform on the record
  }

  function applyEvent(entry: SpecimenEvent, atMs: number) {
    feedSpecimenEvent(garden, entry, specimenState(specimen.seed));
    fedUntil = entry.index;
    readerAt = atMs; readerVelocity = entry.event.velocity;
    updateReadout(entry);
    const svg = svgOf();
    // The struck tine reacts — the one remaining per-voice feedback.
    const tine = svg.querySelector(`[data-part-id="${ns()}-tine-${entry.event.layer}"]`);
    if (tine) {
      tine.classList.add('ia-struck');
      const timer = setTimeout(() => { tine.classList.remove('ia-struck'); timers.delete(timer); }, 520);
      timers.add(timer);
    }
    // ONSET. The whole chain reads velocity impulses, never position
    // teleports: the tine rings from the strike and the pick dips onto the
    // bent tip, then springs back — contact and release. (With reduced
    // motion the same impulses land as discrete poses; updateChain holds
    // them on screen until the settle timer releases the landing.)
    const pluck = tineSprings[entry.event.layer as TineLayer];
    pluck.velocity += entry.event.velocity * 25;
    pickDip.velocity += entry.event.velocity * 30;
    lastLandingWall = performance.now();
    if (reduced.matches) {
      pluck.position = Math.max(pluck.position, entry.event.velocity * 2.6); // ≈ the spring's peak for this impulse
      pickDip.position = Math.max(pickDip.position, entry.event.velocity * 2.2);
    }
    struckLayer = entry.event.layer as TineLayer;
    // +120ms: the tine's ring presses the soundboard — the hand-off. The
    // diaphragm answers it, and the ink clock trails the press in turn.
    afterMs(HANDOFF_MS, () => {
      diaphragmS.velocity += entry.event.velocity * 9;
      if (reduced.matches) {
        diaphragmS.position = Math.max(diaphragmS.position, entry.event.velocity * .63);
        updateChain(musicalNow(performance.now()), 1 / 60, true);
      }
    });
    if (reduced.matches) {
      afterMs(INK_TRAIL_MS, () => inkNow(entry.at, entry.finale ? 1 : 0));
      afterMs(520, settleLanding);
    }
    if (entry.signal && !reduced.matches) {
      const route = el(`${ns()}-route-${entry.event.layer}`) as unknown as SVGPathElement | null;
      if (route) travel = { route, total: route.getTotalLength(), strike: route.getTotalLength() * .42, span: machineAnchors(profile).travelMs, departAt: atMs, voice: entry.event.layer };
    }
    if (entry.finale) settleAt = atMs + (entry.signal ? machineAnchors(profile).travelMs : 0);
  }

  /** Release a reduced-motion landing: calm springs snap the pose home. */
  function settleLanding() {
    if (performance.now() - lastLandingWall < 480) return; // a newer landing owns the chain
    updateChain(musicalNow(performance.now()), 1 / 60);
  }

  function frame(now: number) {
    raf = 0;
    if (!running) return;
    // Musical time drives every consequence; only the springs' dt stays wall
    // clock, and the ink throttle below stays at the wall's 30 fps cap.
    const elapsed = musicalNow(now);
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 1 / 30) : 1 / 60;
    lastFrame = now;

    while (fedUntil < specimen.events.length && eventFiresAt(specimen.events[fedUntil]) <= elapsed) {
      applyEvent(specimen.events[fedUntil], eventFiresAt(specimen.events[fedUntil]));
    }

    updateTransport(elapsed);
    updateChain(elapsed, dt);

    // One dot, two legs: reader to resonator socket (strike), socket to bay (commit).
    const dot = el(`${ns()}-dot`);
    if (travel && dot) {
      const arrive = travel.departAt + travel.span;
      const strike = travel.departAt + travel.span * .42;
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

    // Ink reveal follows the same musical clock the events were fed on —
    // redrawn at the artwork's 30 fps cap, like the seasonal painter.
    if (!lastInk || now - lastInk >= 33) {
      lastInk = now;
      inkNow(inkClock(elapsed),
        settleAt && elapsed > settleAt ? smooth(Math.min(1, (elapsed - settleAt) / 1600)) : 0);
    }

    if (elapsed >= totalMs) { finishRun(); return; }
    raf = requestAnimationFrame(frame);
  }

  function stepReduced() {
    // Discrete landings: no loop, no travel — each event is one state change.
    // The pipeline still sequences: the landing kicks (rendered held), the
    // hand-off press lands +120ms later, the ink reveal +240ms after the
    // onset, and the settle timer releases the pose — all via timers.
    if (!running) return;
    const now = musicalNow(performance.now());
    while (fedUntil < specimen.events.length && eventFiresAt(specimen.events[fedUntil]) <= now) {
      const entry = specimen.events[fedUntil];
      applyEvent(entry, now);
      updateChain(now, 1 / 60, true); // draw the landing's kicked pose
      updateTransport(now);
      updateReadout(entry);
    }
    if (now >= totalMs) { finishRun(); return; }
    const next = fedUntil < specimen.events.length ? eventFiresAt(specimen.events[fedUntil]) : totalMs;
    // The wait is wall time: the remaining musical gap at the viewer's speed.
    const timer = setTimeout(stepReduced, Math.max(16, (next - musicalNow(performance.now())) / timeScale));
    timers.add(timer);
  }

  function run() {
    if (running || disposed || !active()) return;
    running = true;
    captureGhost();
    fedUntil = 0;
    if (garden.nodes.length > 1) garden = createSpecimenGarden(specimen);
    travel = null; settleAt = 0; bloomDone = false; deferredSound = false;
    readerAt = -Infinity; readerVelocity = 0;
    follower.position = 0; follower.velocity = 0;
    diaphragmS.position = 0; diaphragmS.velocity = 0;
    pickDip.position = 0; pickDip.velocity = 0;
    pickTravel = [0, 0]; pickTarget = null; struckLayer = null; lastLandingWall = 0;
    for (const layer of Object.keys(tineSprings) as TineLayer[]) tineSprings[layer] = spring(0);
    totalMs = WIND_SECONDS * 1000 + specimen.duration * 1000 + SETTLE_SECONDS * 1000;
    // timeScale is a viewer speed, not per-run state — it survives reseeds.
    runStart = performance.now(); pausedAt = 0; pausedTotal = 0; lastInk = 0; lastFrame = 0;
    musicalBase = 0; wallBase = 0;
    inkNow(0);
    if (readout.state) readout.state.textContent = 'running';
    announce(`Running seed ${specimen.seed} — ${specimen.events.length} events.`);
    root.dataset.iaState = 'running';
    const svg = svgOf();
    svg.setAttribute('aria-label', `Inside Audbhida — modular instrument, seed ${specimen.seed}, running`);
    svg.querySelector('[data-ia-lever]')?.classList.add('ia-thrown');
    el(`${ns()}-led`)?.setAttribute('opacity', '.9');
    updateDisplay();
    // One list drives both renderers: the run is scheduled on the Web Audio
    // clock up front, and the visuals fire from the same times.
    if (soundOn) startSound(0);
    if (reduced.matches) stepReduced();
    else raf = requestAnimationFrame(frame);
  }

  function updateTransport(elapsed: number) {
    const a = machineAnchors(profile), step = transportStep(specimen, elapsed);
    shift = a.shiftAt(step);
    el(`${ns()}-tape`)?.setAttribute('transform', `translate(${shift[0].toFixed(2)} ${shift[1].toFixed(2)})`);
    for (const rotor of svgOf().querySelectorAll<SVGGElement>('[data-ia-capstan]')) {
      const angle = capstanAngle(a.distanceAt(step)) * Number(rotor.dataset.direction);
      const [dx, dy] = discPoint(angle, 3.2);
      const line = rotor.querySelector('line')!, x = Number(rotor.dataset.cx), y = Number(rotor.dataset.cy);
      line.setAttribute('x2', String(x + dx)); line.setAttribute('y2', String(y + dy));
      rotor.dataset.angle = String(angle);
    }
    el(`${ns()}-reader-eye`)?.setAttribute('opacity', String(.35 + .65 * readerPressure(elapsed - readerAt, readerVelocity)));
  }

  /**
   * The causal chain, animated. The musical clock owns onsets; the visuals
   * anticipate them: the pick eases toward the next scheduled event's tine
   * and arrives before the note, each struck tine rings from its velocity
   * impulse on the shared cantilever profile, and the diaphragm — kicked by
   * the hand-off timer — gates the ink reveal. Between onsets only the tape
   * crawls, the pick travels and the springs settle. `hold` renders the
   * springs where they stand: the reduced-motion path draws a landing's
   * kicked pose without advancing the springs.
   */
  function updateChain(elapsed: number, dt: number, hold = false) {
    const landmarks = machineLandmarks(profile);
    const calm = reduced.matches;
    const svg = svgOf();
    // Follower: dips with the reader pressure, springs back.
    const pressure = readerPressure(elapsed - readerAt, readerVelocity);
    if (!hold) springTo(follower, pressure, dt, 260, 16, calm);
    const dip = (follower.position * 2.4).toFixed(2);
    for (const group of svg.querySelectorAll<SVGGElement>('[data-motion="follower"], [data-motion="follower-rod"]')) {
      group.setAttribute('transform', `translate(0 ${dip})`);
    }
    // Pick travel: an exponential follow (tau ~120ms) toward the next
    // scheduled onset's tine — the pick waits over the tip it is about to
    // strike, PICK_HOVER above the blade line.
    const next = specimen.events[fedUntil];
    if (next) {
      const target = landmarks.tines.find(t => t.layer === next.event.layer);
      if (target) pickTarget = [target.tip[0] - landmarks.pick.restTip[0], target.tip[1] - PICK_HOVER - landmarks.pick.restTip[1]];
    }
    if (pickTarget) {
      const ease = 1 - Math.exp(-dt / PICK_TAU_S);
      pickTravel[0] += (pickTarget[0] - pickTravel[0]) * ease;
      pickTravel[1] += (pickTarget[1] - pickTravel[1]) * ease;
    }
    if (!hold) springTo(pickDip, 0, dt, 60, 10, calm);
    // The dip is clamped by the shared contact model: press onto the bent
    // tip, never through it.
    const struckBend = struckLayer ? Math.max(0, tineSprings[struckLayer].position) : 0;
    const dipNow = Math.min(pickDip.position, pickDipFor(struckBend));
    svg.querySelector('[data-motion="pick"]')
      ?.setAttribute('transform', `translate(${pickTravel[0].toFixed(2)} ${(pickTravel[1] + dipNow).toFixed(2)})`);
    // Tines: each rings on its own spring, drawn as the bending blade — the
    // root and its pin never move.
    for (const tine of landmarks.tines) {
      const pluck = tineSprings[tine.layer];
      if (!hold) springTo(pluck, 0, dt, 42, 4.2, calm);
      const bend = Math.max(TINE_RECOIL_MAX, Math.min(TINE_BEND_MAX, pluck.position));
      const group = svg.querySelector(`[data-part-id="${ns()}-tine-${tine.layer}"]`);
      if (!group) continue;
      const d = tineBladePath(profile, tine.layer, bend);
      for (const blade of group.querySelectorAll('[data-tine-blade]')) blade.setAttribute('d', d);
      group.querySelector('[data-tine-tip]')?.setAttribute('transform', `translate(0 ${(-tineTipRise(bend)).toFixed(2)})`);
    }
    // Diaphragm: kicked by the hand-off timer, springs back; the ink clock trails it.
    if (!hold) springTo(diaphragmS, 0, dt, 70, 9, calm);
    const plate = svg.querySelector(`[data-motion="diaphragm"]`);
    plate?.setAttribute('transform', `translate(0 ${diaphragmLift(diaphragmS.position).toFixed(2)})`);
    plate?.setAttribute('opacity', String(1 - diaphragmS.position * .35));
  }

  /** Ink reveal trails the diaphragm's press by the chain's remaining span. */
  function inkClock(elapsed: number): number {
    return Math.max(0, (elapsed - WIND_SECONDS * 1000 - INK_TRAIL_MS) / 1000);
  }

    function finishRun() {
    running = false;
    cancelAnimationFrame(raf); raf = 0;
    releaseOurs();
    el(`${ns()}-dot`)?.setAttribute('opacity', '0');
    el(`${ns()}-led`)?.setAttribute('opacity', '0');
    if (!bloomDone) { inkNow(specimen.duration + SETTLE_SECONDS, 1); bloomDone = true; }
    if (readout.state) readout.state.textContent = 'idle';
    if (readout.event) readout.event.textContent = String(specimen.events.length).padStart(2, '0');
    if (readout.growth) readout.growth.textContent = pad(garden.nodes.length - 1, 3);
    announce(`Sequence complete — ${garden.nodes.length - 1} segments of ink from seed ${specimen.seed}.`);
    root.dataset.iaState = 'idle';
    svgOf().setAttribute('aria-label', `Inside Audbhida — modular instrument, seed ${specimen.seed}, idle`);
    svgOf().querySelector('[data-ia-lever]')?.classList.remove('ia-thrown');
    updateDisplay();
  }

  function cancelRun() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf); raf = 0;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    pausedAt = 0;
    releaseOurs();
    if (readout.state) readout.state.textContent = 'idle';
    root.dataset.iaState = 'idle';
    svgOf().querySelector('[data-ia-lever]')?.classList.remove('ia-thrown');
    el(`${ns()}-led`)?.setAttribute('opacity', '0');
  }

  /**
   * S toggles the viewer's speed. The checkpoint keeps musical time
   * continuous — musicalNow() at the toggle becomes the anchor the new scale
   * advances from — so a mid-run change never jumps the tape, the capstans or
   * the ink. While paused, the frozen position is read at pausedAt, where the
   * raw clock correctly stops. The remaining audio is cancelled and
   * rescheduled at the new scale; onsets move, pitch does not.
   */
  function toggleSlow() {
    const next = timeScale === 1 ? .5 : 1;
    try { sessionStorage.setItem('himu:ia-slow', next === 1 ? '' : '1'); } catch { /* private mode */ }
    const reference = pausedAt || performance.now();
    musicalBase = musicalNow(reference);
    wallBase = reference - runStart - pausedTotal;
    timeScale = next;
    if (running && !pausedAt) {
      if (soundOwner) { audio.cancel(); cancelTicks(); } // reschedule what remains
      if (reduced.matches) { // re-anchor the pending discrete landing
        for (const timer of timers) clearTimeout(timer);
        timers.clear();
        stepReduced();
      }
      scheduleFrom(musicalBase);
    }
    announce(next === 1 ? 'Full speed' : 'Slow speed');
    syncSpeedButton();
  }

  /** One thumbwheel click: the same seed with digit i advanced, re-derived in place. */
  function advanceDigit(i: number) {
    const digits = [...specimen.seed];
    digits[i] = ((parseInt(digits[i]!, 16) + 1) % 16).toString(16).toUpperCase();
    reseed(digits.join(''), `Seed digit ${i + 1} is now ${digits[i]} — seed ${digits.join('')} is re-derived.`);
    // The rebuild replaced the DOM node; return focus and refresh its label.
    const wheel = svgOf().querySelector<SVGGElement>(`#${ns()}-wheel-${i}`);
    if (wheel) {
      wheel.setAttribute('aria-label', `hex digit ${i + 1} of the seed — now ${digits[i]}; tap or press Enter to advance`);
      wheel.focus({ preventScroll: true });
    }
  }

  function reseed(seed: string, note?: string) {
    cancelRun();
    specimen = deriveSpecimen(seed);
    fedUntil = 0; bloomDone = false;
    tickBuffer = null;
    ghostInk = ''; // a new seed starts a clean sheet
    rebuildStage();
    primeChamber();
    updateReadout();
    if (readout.state) readout.state.textContent = 'idle';
    announce(note ?? `New seed ${specimen.seed} — the specimen is re-derived.`);
    // Explicit SVG pivots avoid Gecko's CSS fill-box rotation shift when the
    // hovered register has a filter. The digits live at their own local origin.
    if (reduced.matches) return;
    const turns: { element: SVGGElement; from: number; to: number; x: number; y: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const rot = svgOf().querySelector<SVGGElement>(`#${ns()}-wheel-${i} .ia-wheel-rot`);
      const digit = parseInt(specimen.seed[i], 16);
      if (!rot) continue;
      turns.push({ element: rot, from: digit * 22.5 - 60, to: 360 + digit * 22.5, x: 0, y: 0 });
    }
    for (let i = 0; i < 3; i++) {
      const gear = svgOf().querySelector<SVGGElement>(`#${ns()}-gear-${i}`);
      if (!gear) continue;
      turns.push({ element: gear, from: -50 - i * 20, to: 40 + i * 30,
        x: Number(gear.dataset.pivotX), y: Number(gear.dataset.pivotY) });
    }
    const started = performance.now();
    const turn = (now: number) => {
      reseedRaf = 0;
      if (disposed) return;
      const progress = reduced.matches || !active() ? 1 : Math.min(1, Math.max(0, (now - started) / 900));
      const eased = 1 - (1 - progress) ** 3;
      for (const { element, from, to, x, y } of turns) {
        element.setAttribute('transform', `rotate(${from + (to - from) * eased} ${x} ${y})`);
      }
      if (progress < 1) reseedRaf = requestAnimationFrame(turn);
    };
    reseedRaf = requestAnimationFrame(turn);
  }

  /* ---------- lifecycle ---------- */

  const active = () => visible && !document.hidden && !immersive && !disposed;

  function pauseRun() {
    if (!running || pausedAt) return;
    pausedAt = performance.now();
    cancelAnimationFrame(raf); raf = 0;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    if (soundOwner) audio.cancel(); // resumed runs reschedule what remains
    cancelTicks();
  }

  function resumeRun() {
    if (!running || !pausedAt || !active()) return;
    pausedTotal += performance.now() - pausedAt;
    pausedAt = 0;
    if (soundOwner) {
      scheduleFrom(musicalNow(performance.now()));
    } else if (deferredSound) startSound(musicalNow(performance.now()));
    if (reduced.matches) stepReduced();
    else raf = requestAnimationFrame(frame);
  }

  // The sound button follows the shared tab consent; Base binds its toggle.
  root.querySelector<HTMLButtonElement>('[data-sound-toggle]')?.removeAttribute('disabled');
  if (speedButton) {
    speedButton.removeAttribute('disabled');
    speedButton.addEventListener('click', toggleSlow, { signal });
    syncSpeedButton();
  }

  const intersection = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (!visible) pauseRun(); else resumeRun();
  }, { rootMargin: '120px' });
  intersection.observe(root);

  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseRun(); else resumeRun(); }, { signal });
  document.addEventListener('audbhida:visibility', (event: Event) => {
    immersive = Boolean((event as CustomEvent<boolean>).detail);
    if (immersive) pauseRun(); else resumeRun();
  }, { signal });
  // S is the viewer's speed, not a run control. The guard mirrors the signal
  // runtime's global shortcuts: never inside form controls, links, summary
  // elements, or while a dialog or modifier key is involved.
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,button,a,summary,[contenteditable]')) return;
    if (event.key !== 's' && event.key !== 'S') return;
    event.preventDefault();
    toggleSlow();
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
  primeChamber();
  updateReadout();
  announce(`Specimen ready — seed ${specimen.seed}, paused mid-record.`);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(reseedRaf); reseedRaf = 0;
    cancelRun();
    releaseOurs();
    cancelTicks();
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    intersection.disconnect();
    unsubscribeSound();
    lifetime.abort();
    mounted.delete(root);
  }

  const handle = { dispose };
  mounted.set(root, handle);
  return handle;
}
