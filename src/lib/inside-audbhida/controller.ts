import { freshSeed, publicSeed } from '../signal/public-seed.ts';
import { discPoint } from './machine.ts';
import { stream } from '../signal/prng.ts';
import { transportStep, capstanAngle, readerPressure, stringPose, writerPlan, writerPose } from './mechanics.ts';
import { partSvg } from './parts.ts';
import { audio } from '../signal/audio.ts';
import { claimSound, releaseSound, soundState, subscribeSound } from '../signal/session.ts';
import {
  chamberInk, createSpecimenGarden, deriveSpecimen, feedSpecimenEvent, specimenState,
  REVEAL_SECONDS, SETTLE_SECONDS, WIND_SECONDS, type Specimen, type SpecimenEvent,
} from './model.ts';
import { buildMachine, machineAnchors, machineLandmarks, renderInk, stringPath, strikerParts, writerHardware, writerTranslation, type MachineProfile } from './machine.ts';

/**
 * Inside Audbhida — the instrument controller.
 *
 * One timeline drives every consequence: the tape advance, the reader pulse,
 * the hot patch cable, the clock hand, the struck voice and the ink commit
 * all read the same run clock, and the garden is fed by the same untouched
 * SignalEvents the audio renderer schedules. When the visitor has consented
 * to sound (the shared tab consent), the whole run is scheduled on the Web
 * Audio clock up front — what you hear and what you see come from one list.
 * Grain drives a seeded mechanical reader tick; real samples belong to the
 * sound workbench and are never fetched here.
 *
 * Nothing runs while the specimen is offscreen, hidden, covered by immersive
 * Audbhida, or when the visitor prefers reduced motion — then each event
 * simply lands as a discrete state change.
 */

const REGION_NOTES: Record<string, string> = {
  display: 'display — seed, current event and growth, read from the run',
  seed: 'seed register — one of 65,536 seeds; tap to re-derive',
  clock: 'clock dial — the transport\'s sixteen sixteenths',
  motif: 'motif selector — the seed\'s family of related melodies',
  tape: 'composition tape — the seed read as two phrases of events',
  voice: 'voice rank — pulse, body, grain, air resonators',
  form: 'form plates — the progression and its chord intervals',
  fx: 'effect strip — room, feedback and limiter on the shared path',
  bed: 'ink bay — the stamper visits accented pulse origins; the garden grows from the shared events',
};

interface Travel { route: SVGPathElement; total: number; strike: number; departAt: number; voice: string; }

const smooth = (t: number) => t * t * (3 - 2 * t);
/** Hands wrap forward like real clockwork: the eased angle never sweeps back a full turn. */
const wrapForward = (current: number, next: number, turn = Math.PI * 2) => {
  while (next < current - turn / 2) next += turn;
  while (next > current + turn / 2) next -= turn;
  return next;
};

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
  let commits = writerPlan(specimen), lastWriterLift = 4;
  const ns = () => (profile === 'wide' ? 'iaw' : 'iac');

  const stage = root.querySelector<HTMLElement>('[data-ia-stage]')!;
  const note = root.querySelector<HTMLElement>('[data-ia-note]')!;
  const status = root.querySelector<HTMLElement>('[data-ia-status]')!;
  const runButton = root.querySelector<HTMLButtonElement>('[data-ia-run]')!;
  const seedButton = root.querySelector<HTMLButtonElement>('[data-ia-seed]')!;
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
  let shift: [number, number] = [0, 0];
  let readerAt = -Infinity, readerVelocity = 0;
  let pulse: SpecimenEvent | undefined, pulseAt = 0, lastLift = 6;
  // Hands ease toward clock-derived targets every frame — parts never snap.
  const vuRest = () => machineLandmarks(profile).vu?.rest ?? -150 * Math.PI / 180;
  const handState = { clock: 0, sub: 0, vu: vuRest(), reel: 0 };
  const handTarget = { clock: 0, sub: 0, vu: vuRest(), reel: 0 };
  let vuHoldUntil = 0;
  let travel: Travel | null = null;
  let settleAt = 0, bloomDone = false;
  let ghostInk = '';
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const svgOf = () => stage.querySelector<SVGSVGElement>(`svg[data-profile="${profile}"]`)!;
  const el = (id: string) => svgOf().querySelector<SVGElement>('#' + id);
  const pad = (n: number, w: number) => String(Math.max(0, n)).padStart(w, '0');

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
  /** Schedule the remaining run on the Web Audio clock, anchored to run-elapsed time. */
  function scheduleFrom(elapsedMs: number) {
    if (!soundOn || !soundOwner || !active() || pausedAt || !audio.context) return;
    const now = audio.context.currentTime;
    for (let i = fedUntil; i < specimen.events.length; i++) {
      const entry = specimen.events[i];
      const fires = eventFiresAt(entry);
      if (fires < elapsedMs) continue;
      const at = now + Math.max(.02, (fires - elapsedMs) / 1000);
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
        }, now + Math.max(.02, (fires - elapsedMs) / 1000));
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
      if (active() && !pausedAt) startSound(performance.now() - runStart - pausedTotal);
      else deferredSound = true;
    }
    if (!soundOn && was) { deferredSound = false; releaseOurs(); }
  });

  /* ---------- presentation ---------- */

  function bindMachine() {
    const svg = svgOf();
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
    svg.querySelector<SVGGElement>('[data-ia-region="seed"]')?.addEventListener('click', event => { event.stopPropagation(); newSeed(); }, { signal });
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
      newSeed();
    }, { signal });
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

  function setHand(id: string, cx: number, cy: number, angle: number, radius: number) {
    const line = svgOf().querySelector<SVGLineElement>(`#${ns()}-${id}`);
    if (!line) return;
    const [dx, dy] = discPoint(angle, radius);
    line.setAttribute('x2', (cx + dx).toFixed(1));
    line.setAttribute('y2', (cy + dy).toFixed(1));
  }

  /* ---------- the run ---------- */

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
    if (entry.event.layer === 'pulse') { pulse = entry; pulseAt = atMs; }
    updateReadout(entry);
    const svg = svgOf(), n = ns();
    // Hands receive their clock-derived targets here; updateHands eases them.
    handTarget.clock = wrapForward(handState.clock, (entry.event.step % 16) / 16 * Math.PI * 2);
    handTarget.sub = wrapForward(handState.sub, ((entry.phrase * 4 + Math.floor(entry.event.step / 16)) % 8) / 8 * Math.PI * 2);
    handTarget.vu = vuRest() + entry.event.velocity * 2.1;
    vuHoldUntil = atMs + 420;
    // The struck voice reacts; its cable goes hot.
    const resonator = el(`${n}-res-${entry.event.layer}`);
    if (resonator) {
      resonator.classList.add('ia-struck');
      const timer = setTimeout(() => { resonator.classList.remove('ia-struck'); timers.delete(timer); }, 520);
      timers.add(timer);
    }
    if (entry.event.layer === 'grain') handTarget.reel += Math.PI / 5;
    if (entry.event.layer === 'body') {
      const bar = Math.floor(entry.event.step / 16);
      const section = Math.floor(((entry.phrase * 4 + bar) % specimen.bars) / (specimen.bars / 4)) % 4;
      svg.querySelectorAll<SVGElement>('[id$="-chord-0"],[id$="-chord-1"],[id$="-chord-2"],[id$="-chord-3"]')
        .forEach(plate => plate.classList.toggle('ia-active', plate.getAttribute('data-chord') === String(section)));
    }
    if (entry.signal && !reduced.matches) {
      const route = el(`${n}-route-${entry.event.layer}`) as unknown as SVGPathElement | null;
      if (route) {
        for (const cable of svg.querySelectorAll<SVGElement>(`[data-cable="${entry.event.layer}"],[data-cable="commit"]`)) cable.classList.add('ia-hot');
        travel = { route, total: route.getTotalLength(), strike: route.getTotalLength() * .42, departAt: atMs, voice: entry.event.layer };
      }
    }
    if (entry.finale) settleAt = atMs + (entry.signal ? machineAnchors(profile).travelMs : 0);
    // The event's own tape mark flashes as it passes the reader.
    const mark = svg.querySelector<SVGElement>(`[data-event="${entry.index}"]`);
    if (mark) {
      mark.classList.add('ia-now');
      const timer = setTimeout(() => { mark.classList.remove('ia-now'); timers.delete(timer); }, 620);
      timers.add(timer);
    }
  }

  function frame(now: number) {
    raf = 0;
    if (!running) return;
    const elapsed = now - runStart - pausedTotal;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 1 / 30) : 1 / 60;
    lastFrame = now;

    while (fedUntil < specimen.events.length && eventFiresAt(specimen.events[fedUntil]) <= elapsed) {
      applyEvent(specimen.events[fedUntil], eventFiresAt(specimen.events[fedUntil]));
    }

    updateTransport(elapsed);
    updateString(elapsed);
    updateWriter(elapsed);
    updateHands(elapsed, dt);

    // One dot, two legs: reader to resonator socket (strike), socket to bay (commit).
    const dot = el(`${ns()}-dot`);
    if (travel && dot) {
      const arrive = travel.departAt + machineAnchors(profile).travelMs;
      const strike = travel.departAt + machineAnchors(profile).travelMs * .42;
      if (elapsed >= arrive) {
        dot.setAttribute('opacity', '0');
        for (const cable of svgOf().querySelectorAll<SVGElement>('.ia-hot')) cable.classList.remove('ia-hot');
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
      inkNow(Math.max(0, (elapsed - WIND_SECONDS * 1000) / 1000),
        settleAt && elapsed > settleAt ? smooth(Math.min(1, (elapsed - settleAt) / 1600)) : 0);
    }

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
      updateTransport(now);
      updateString(now);
      updateWriter(now);
      updateHands(now, 1 / 60);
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
    lastTouch = performance.now();
    clearRake();
    captureGhost();
    fedUntil = 0;
    if (garden.nodes.length > 1) garden = createSpecimenGarden(specimen);
    travel = null; settleAt = 0; bloomDone = false; deferredSound = false;
    readerAt = -Infinity; readerVelocity = 0;
    pulse = undefined; lastLift = -1;
    lastWriterLift = -1;
    handState.clock = handTarget.clock = 0;
    handState.sub = handTarget.sub = 0;
    handState.vu = handTarget.vu = vuRest();
    handState.reel = handTarget.reel = 0;
    vuHoldUntil = 0;
    totalMs = WIND_SECONDS * 1000 + specimen.duration * 1000 + SETTLE_SECONDS * 1000;
    runStart = performance.now(); pausedAt = 0; pausedTotal = 0; lastInk = 0; lastFrame = 0;
    inkNow(0);
    if (readout.state) readout.state.textContent = 'running';
    announce(`Running seed ${specimen.seed} — ${specimen.events.length} events.`);
    root.dataset.iaState = 'running';
    const svg = svgOf();
    svg.setAttribute('aria-label', `Inside Audbhida — modular instrument, seed ${specimen.seed}, running`);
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

  function updateString(elapsed: number) {
    const pose = reduced.matches ? { amplitude: 0, phase: 0, lift: 6 } : stringPose(pulse?.event, (elapsed - pulseAt) / 1000);
    el(`${ns()}-string`)?.setAttribute('d', stringPath(profile, pose.amplitude, pose.phase));
    if (Math.abs(lastLift - pose.lift) > .04 || pose.lift === 6 && lastLift !== 6) {
      for (const part of strikerParts(profile, pose.lift)) {
        const host = el(`${ns()}-${part.name}`);
        if (host) host.innerHTML = partSvg(part);
      }
      lastLift = pose.lift;
    }
  }

  function updateWriter(elapsed: number) {
    const pose = writerPose(commits, elapsed / 1000 - WIND_SECONDS, reduced.matches);
    const delta = writerTranslation(profile, pose);
    for (const group of svgOf().querySelectorAll<SVGGElement>('[data-writer-motion]')) {
      const [x, y] = group.dataset.writerMotion === 'writer-v' ? delta.bridge : delta.carriage;
      group.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    }
    if (Math.abs(lastWriterLift - pose.lift) > .04 || pose.lift === 4 && lastWriterLift !== 4) {
      for (const part of writerHardware(profile, pose.lift).filter(p => p.motion === 'writer-tip')) {
        const host = el(`${ns()}-${part.name}`);
        if (host) host.innerHTML = partSvg(part);
      }
      lastWriterLift = pose.lift;
    }
    const writer = svgOf().querySelector<SVGGElement>('[data-ia-writer]');
    if (writer) writer.dataset.commit = String(pose.commit);
    el(`${ns()}-writer-eye`)?.setAttribute('opacity', String(.25 + .75 * pose.pressure));
  }

  /**
   * Every hand eases toward its clock-derived target: exponential follow for
   * the dials, asymmetric ballistics for the VU (quick attack, slow release).
   * Reduced motion jumps straight to the target, as the skill requires.
   */
  function updateHands(elapsed: number, dt: number) {
    const landmarks = machineLandmarks(profile);
    const calm = reduced.matches;
    // Exponential settle for small steps, motor-limited sweep for big ones:
    // a hand covering several sixteenths moves at dial-motor speed, never a
    // distance-proportional lurch.
    const follow = (angle: number, target: number, tau: number, maxRate: number) => {
      if (calm) return target;
      const eased = angle + (target - angle) * (1 - Math.exp(-dt / tau));
      const cap = maxRate * dt;
      const step = eased - angle;
      return Math.abs(step) > cap ? angle + Math.sign(step) * cap : eased;
    };
    handState.clock = follow(handState.clock, handTarget.clock, .1, 5);
    handState.sub = follow(handState.sub, handTarget.sub, .16, 3);
    if (landmarks.vu) {
      if (elapsed > vuHoldUntil) handTarget.vu = landmarks.vu.rest;
      const rising = handTarget.vu > handState.vu;
      handState.vu = follow(handState.vu, handTarget.vu, rising ? .08 : .5, rising ? 6 : 3);
      setHand('vu-needle', landmarks.vu.x, landmarks.vu.y, handState.vu, 11);
    }
    handState.reel = follow(handState.reel, handTarget.reel, .12, 6);
    if (landmarks.clock) setHand('clock-hand', landmarks.clock.x, landmarks.clock.y, handState.clock, 12);
    if (landmarks.sub) setHand('sub-hand', landmarks.sub.x, landmarks.sub.y, handState.sub, 6);
    const l = landmarks.reel;
    if (l) {
      const spokes = svgOf().querySelectorAll<SVGLineElement>('.ia-reel-spoke');
      spokes.forEach((spoke, s) => {
        const [dx, dy] = discPoint((s === 0 ? 0 : Math.PI / 2) + handState.reel, 10);
        spoke.setAttribute('x2', (l.x + dx).toFixed(1));
        spoke.setAttribute('y2', (l.y + dy).toFixed(1));
        spoke.setAttribute('x1', (l.x - dx).toFixed(1));
        spoke.setAttribute('y1', (l.y - dy).toFixed(1));
      });
    }
  }

  function finishRun() {
    running = false;
    cancelAnimationFrame(raf); raf = 0;
    releaseOurs();
    el(`${ns()}-dot`)?.setAttribute('opacity', '0');
    for (const cable of svgOf().querySelectorAll<SVGElement>('.ia-hot')) cable.classList.remove('ia-hot');
    el(`${ns()}-led`)?.setAttribute('opacity', '0');
    if (!bloomDone) { inkNow(specimen.duration + SETTLE_SECONDS, 1); bloomDone = true; }
    if (readout.state) readout.state.textContent = 'idle';
    if (readout.event) readout.event.textContent = String(specimen.events.length).padStart(2, '0');
    if (readout.growth) readout.growth.textContent = pad(garden.nodes.length - 1, 3);
    announce(`Sequence complete — ${garden.nodes.length - 1} segments of ink from seed ${specimen.seed}.`);
    root.dataset.iaState = 'idle';
    svgOf().setAttribute('aria-label', `Inside Audbhida — modular instrument, seed ${specimen.seed}, idle`);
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
    el(`${ns()}-led`)?.setAttribute('opacity', '0');
  }

  function newSeed() {
    cancelRun();
    specimen = deriveSpecimen(freshSeed());
    commits = writerPlan(specimen); lastWriterLift = 4;
    fedUntil = 0; bloomDone = false;
    tickBuffer = null;
    ghostInk = ''; // a new seed starts a clean sheet
    rebuildStage();
    primeChamber();
    updateReadout();
    if (readout.state) readout.state.textContent = 'idle';
    announce(`New seed ${specimen.seed} — the specimen is re-derived.`);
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

  /* ---------- idle tour ---------- */

  // A paused machine must not move its mechanism (only scheduled events may
  // feed the garden), so the idle tour is raking light: one module at a time
  // lifts, the way a museum lamp passes over a specimen. It pauses on
  // interaction and resumes a few seconds after the last touch.
  const RAKE_ORDER = ['seed', 'clock', 'motif', 'tape', 'voice', 'form', 'fx', 'bed', 'display'];
  let rakeIndex = 0, lastTouch = 0;
  const clearRake = () => {
    for (const region of svgOf().querySelectorAll<SVGElement>('[data-ia-region].ia-rake')) region.classList.remove('ia-rake');
  };
  const rake = () => {
    clearRake();
    if (!active() || running || reduced.matches || performance.now() - lastTouch < 3600) return;
    const name = RAKE_ORDER[rakeIndex++ % RAKE_ORDER.length];
    svgOf().querySelector(`[data-ia-region="${name}"]`)?.classList.add('ia-rake');
  };
  const rakeTimer = setInterval(rake, 8000);
  const touch = () => { lastTouch = performance.now(); clearRake(); };
  for (const name of ['pointermove', 'pointerdown', 'focusin', 'keydown', 'wheel']) {
    root.addEventListener(name, touch, { signal, passive: true });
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
      const elapsed = performance.now() - runStart - pausedTotal;
      scheduleFrom(elapsed);
    } else if (deferredSound) startSound(performance.now() - runStart - pausedTotal);
    if (reduced.matches) stepReduced();
    else raf = requestAnimationFrame(frame);
  }

  runButton.addEventListener('click', () => run(), { signal });
  seedButton.addEventListener('click', () => newSeed(), { signal });
  runButton.disabled = false;
  seedButton.disabled = false;
  // The sound button follows the shared tab consent; Base binds its toggle.
  root.querySelector<HTMLButtonElement>('[data-sound-toggle]')?.removeAttribute('disabled');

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
    clearInterval(rakeTimer);
    intersection.disconnect();
    unsubscribeSound();
    lifetime.abort();
    mounted.delete(root);
  }

  const handle = { dispose };
  mounted.set(root, handle);
  return handle;
}
