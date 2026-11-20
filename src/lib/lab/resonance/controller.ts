import { Sand, MODES } from './model.ts';
import { PlateRenderer } from './renderer.ts';
import { PlateAudio } from './audio.ts';
import { sequenceAt } from './sequence.ts';

function mount() {
  const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const canvas = el<HTMLCanvasElement>('plate');
  let renderer: PlateRenderer; try { renderer = new PlateRenderer(canvas); } catch { return; }
  const sand = new Sand(matchMedia('(max-width:700px)').matches ? 8500 : 14000);
  const audio = new PlateAudio();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const frequency = el<HTMLInputElement>('frequency'), strengthInput = el<HTMLInputElement>('strength');
  const abort = new AbortController();
  const on = (target: EventTarget, event: string, fn: EventListener) => target.addEventListener(event, fn, { signal: abort.signal });
  let hz = 320, targetHz = 320, strength = .65, running = false, frame = 0, last = 0, accumulator = 0;
  let touch: { x: number; y: number } | null = null, pointerId: number | null = null;
  let disposed = false;
  let sequencing = false, sequenceTime = 0, sequenceIndex = -1, envelope = 1;
  const announce = (message: string) => { el('status').textContent = message; };
  const draw = () => renderer.draw(sand, touch);
  function ui() {
    el('state').textContent = touch ? 'DAMPED BY TOUCH' : running ? 'VIBRATING' : 'AT REST';
    el('state-light').classList.toggle('active', running);
    el('sequence').setAttribute('aria-pressed', String(sequencing));
    el('sequence').innerHTML = sequencing ? '<span>Hold this frequency</span><span>Ⅱ</span>' : '<span>Play a frequency sequence</span><span>↝</span>';
    el<HTMLButtonElement>('sequence').disabled = reduced.matches;
    el('sequence-note').textContent = reduced.matches ? 'Reduced motion: choose a tone to settle the sand.' : sequencing ? `PLAYING ${sequenceIndex + 1} / 6 · changes every 4.8 seconds` : 'Six tones. New shapes. The same grains.';
    el('play-label').textContent = reduced.matches ? 'Settle the sand' : running ? 'Let it rest' : 'Vibrate the plate';
    el('play-icon').textContent = running ? 'Ⅱ' : '▷';
    el('hz').textContent = String(targetHz);
    el('strength-value').textContent = `${Math.round(strength * 100)}%`;
    el('sound').textContent = audio.enabled ? 'Sound on' : 'Sound off'; el('sound').setAttribute('aria-pressed', String(audio.enabled));
    const idx = MODES.findIndex(mode => mode.hz === targetHz);
    el('mode-name').textContent = idx >= 0 ? MODES[idx].name : 'Between resonances';
    el('figure').textContent = idx >= 0 ? String(idx + 1).padStart(2, '0') : '—';
    document.querySelectorAll<HTMLButtonElement>('[data-frequency]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.frequency) === targetHz)));
    canvas.dataset.running = String(running); canvas.dataset.frequency = String(targetHz);
    audio.update(hz, running, strength, !!touch);
  }
  function stop() { running = false; sequencing = false; envelope = 1; cancelAnimationFrame(frame); frame = 0; last = 0; accumulator = 0; touch = null; pointerId = null; ui(); draw(); }
  function settle() {
    hz = targetHz;
    for (let i = 0; i < 110; i++) sand.step(hz, strength, touch);
    draw(); ui(); announce(`Sand settled at ${targetHz} hertz.`);
  }
  function tick(now: number) {
    frame = 0; if (!running || disposed) return;
    accumulator += last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    let changed = false;
    while (accumulator >= 1 / 30) {
      if (sequencing) {
        sequenceTime += 1 / 30; const note = sequenceAt(sequenceTime); envelope = note.envelope;
        if (note.index !== sequenceIndex) { sequenceIndex = note.index; targetHz = note.hz; frequency.value = String(targetHz); ui(); }
      }
      hz += (targetHz - hz) * .075; sand.step(hz, strength * envelope, touch); accumulator -= 1 / 30; changed = true;
    }
    if (changed) { draw(); audio.update(hz, true, strength * envelope, !!touch); }
    frame = requestAnimationFrame(tick);
  }
  function play() {
    if (reduced.matches) { settle(); return; }
    if (running) return; running = true; last = 0; accumulator = 0; ui(); frame = requestAnimationFrame(tick);
  }
  function tune(value: number) { sequencing = false; envelope = 1; targetHz = value; frequency.value = String(value); ui(); play(); }
  // A deterministic settled first frame invites interaction without autoplay.
  for (let i = 0; i < 100; i++) sand.step(hz, .85);
  canvas.hidden = false; el('plate-fallback').hidden = true; el('controls').hidden = false; el('no-canvas').hidden = true;
  el('grain-count').textContent = `${sand.count.toLocaleString('en-US')} GRAINS · ONE PLATE`;
  renderer.resize(); draw(); ui();
  on(el('play'), 'click', () => { if (running) { stop(); announce('Plate at rest.'); } else { play(); if (!reduced.matches) announce('Plate vibrating. Change the frequency to reshape the sand.'); } });
  on(frequency, 'input', () => tune(Number(frequency.value)));
  on(el('sequence'), 'click', () => {
    if (reduced.matches) return;
    sequencing = !sequencing; envelope = 1;
    if (sequencing) { sequenceTime = 0; sequenceIndex = 0; targetHz = sequenceAt(0).hz; frequency.value = String(targetHz); play(); }
    ui(); announce(sequencing ? 'Frequency sequence playing. Sound remains optional.' : 'Holding this frequency.');
  });
  on(strengthInput, 'input', () => { strength = Number(strengthInput.value) / 100; ui(); if (reduced.matches) settle(); });
  document.querySelectorAll<HTMLButtonElement>('[data-frequency]').forEach(button => on(button, 'click', () => { tune(Number(button.dataset.frequency)); announce(`${targetHz} hertz. ${el('mode-name').textContent}.`); }));
  on(el('scatter'), 'click', () => { sand.scatter(); draw(); announce('Sand scattered.'); });
  on(el('sound'), 'click', async () => {
    try { if (audio.enabled) audio.mute(); else await audio.enable(); ui(); announce(audio.enabled ? 'Sound enabled. The tone plays while the plate vibrates.' : 'Sound muted.'); }
    catch { audio.mute(); ui(); announce('Audio is unavailable. You can still explore the plate silently.'); }
  });
  on(el('save'), 'click', async () => {
    const button = el<HTMLButtonElement>('save'); button.disabled = true;
    try { await renderer.save(sand); announce('Pattern saved.'); } catch (e) { announce(e instanceof Error ? e.message : 'Save failed.'); } finally { button.disabled = false; }
  });
  function pointer(event: PointerEvent) { const rect = canvas.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) }; }
  on(canvas, 'pointerdown', ((event: PointerEvent) => {
    if (pointerId !== null || event.button !== 0) return; pointerId = event.pointerId; canvas.setPointerCapture(pointerId); touch = pointer(event); canvas.focus({ preventScroll: true }); event.preventDefault(); ui(); draw();
  }) as EventListener);
  on(canvas, 'pointermove', ((event: PointerEvent) => { if (pointerId !== event.pointerId) return; touch = pointer(event); draw(); }) as EventListener);
  const release = () => { touch = null; pointerId = null; ui(); draw(); };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) on(canvas, event, release);
  on(canvas, 'keydown', ((event: KeyboardEvent) => { if (event.code === 'Space') { event.preventDefault(); touch = { x: .5, y: .5 }; ui(); draw(); } }) as EventListener);
  on(canvas, 'keyup', ((event: KeyboardEvent) => { if (event.code === 'Space') { event.preventDefault(); release(); } }) as EventListener);
  on(document, 'visibilitychange', () => { if (document.hidden) { stop(); audio.mute(); ui(); } });
  on(reduced, 'change', () => { stop(); if (reduced.matches) settle(); });
  const resize = new ResizeObserver(() => { renderer.resize(); draw(); }); resize.observe(canvas);
  // Keep the experiment active while its controls are visible on narrow screens.
  const visibility = new IntersectionObserver(entries => { if (!entries[0].isIntersecting && running) stop(); }, { threshold: 0 }); visibility.observe(canvas.closest('.instrument')!);
  on(window, 'pagehide', ((event: PageTransitionEvent) => { stop(); audio.mute(); if (!event.persisted) { disposed = true; abort.abort(); resize.disconnect(); visibility.disconnect(); audio.dispose(); } }) as EventListener);
  on(window, 'pageshow', () => { last = 0; ui(); draw(); });
}
mount();
