import { Sand, MODES } from './model.ts';
import { PlateRenderer } from './renderer.ts';
import { PlateAudio } from './audio.ts';
import { SongResponse, BAND_NAMES } from './features.ts';
import { SongField } from './field.ts';
import { sequenceAt } from './sequence.ts';

function mount() {
  const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const canvas = el<HTMLCanvasElement>('plate');
  let renderer: PlateRenderer; try { renderer = new PlateRenderer(canvas); } catch { return; }
  const sand = new Sand(matchMedia('(max-width:700px)').matches ? 4000 : 7000);
  const audio = new PlateAudio(el<HTMLAudioElement>('song-audio')), response = new SongResponse(), field = new SongField();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const frequency = el<HTMLInputElement>('frequency'), strengthInput = el<HTMLInputElement>('strength');
  const fileInput = el<HTMLInputElement>('song-file'), seek = el<HTMLInputElement>('song-seek');
  const abort = new AbortController();
  const on = (target: EventTarget, event: string, fn: EventListener) => target.addEventListener(event, fn, { signal: abort.signal });
  let source: 'song' | 'tone' = 'song';
  let hz = 320, targetHz = 320, strength = .65, sensitivity = 1, running = false, frame = 0, last = 0, accumulator = 0;
  let touch: { x: number; y: number } | null = null, pointerId: number | null = null;
  let disposed = false, visible = true, ready = false, loading = false, ended = false, ticket = 0, renderCount = 0;
  let starting = false;
  let sequencing = false, sequenceTime = 0, sequenceIndex = -1, envelope = 1;
  const announce = (message: string) => { el('status').textContent = message; };
  const error = (message: string) => { el('song-error').textContent = message; el('song-error').hidden = !message; if (message) announce(message); };
  const draw = () => { renderer.draw(sand, touch); canvas.dataset.renders = String(++renderCount); };
  const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  function progress() {
    const duration = Number.isFinite(audio.media.duration) ? audio.media.duration : 0;
    seek.max = String(duration || 1); seek.value = String(Math.min(duration, audio.media.currentTime));
    seek.disabled = !ready;
    el('song-time').textContent = `${clock(audio.media.currentTime)} / ${clock(duration)}`;
    seek.setAttribute('aria-valuetext', `${clock(audio.media.currentTime)} of ${clock(duration)}`);
  }
  function ui() {
    const music = source === 'song';
    el('song-controls').hidden = !music; el('tone-controls').hidden = music;
    el('source-song').setAttribute('aria-pressed', String(music)); el('source-tone').setAttribute('aria-pressed', String(!music));
    el('state').textContent = touch ? 'DAMPED BY TOUCH' : running ? music ? reduced.matches ? 'LISTENING · STILL' : 'LISTENING' : 'VIBRATING' : music ? loading ? 'READING YOUR FILE' : ended ? 'SONG FINISHED' : ready ? 'READY TO LISTEN' : 'CHOOSE A SONG' : 'AT REST';
    el('state-light').classList.toggle('active', running);
    el('song-name').textContent = audio.fileName || 'A song of your own.';
    el('choose-song').textContent = audio.fileName ? 'Replace song' : 'Choose a song';
    el('song-transport').hidden = !audio.fileName;
    el<HTMLButtonElement>('song-play').disabled = !ready || loading || starting;
    el('song-play').textContent = starting ? 'Starting…' : running && music ? 'Pause' : ended ? 'Play again' : 'Play';
    el('song-mute').textContent = audio.muted ? 'Unmute' : 'Mute';
    el('song-mute').setAttribute('aria-pressed', String(audio.muted));
    el('response-value').textContent = `${Math.round(sensitivity * 100)}%`;
    el('update-pattern').hidden = !reduced.matches; el<HTMLButtonElement>('update-pattern').disabled = !ready || !running;
    el('reduced-note').hidden = !reduced.matches;
    el('sequence').setAttribute('aria-pressed', String(sequencing));
    el('sequence').innerHTML = sequencing ? '<span>Hold this frequency</span><span>Ⅱ</span>' : '<span>Play a frequency sequence</span><span>↝</span>';
    el<HTMLButtonElement>('sequence').disabled = reduced.matches;
    el('sequence-note').textContent = reduced.matches ? 'Reduced motion: choose a tone to settle the sand.' : sequencing ? `PLAYING ${sequenceIndex + 1} / 6 · changes every 4.8 seconds` : 'Six tones. New shapes. The same grains.';
    el('play-label').textContent = reduced.matches ? 'Settle the sand' : running ? 'Let it rest' : 'Vibrate the plate';
    el('play-icon').textContent = running ? 'Ⅱ' : '▷';
    el('hz').textContent = String(targetHz); el('strength-value').textContent = `${Math.round(strength * 100)}%`;
    el('sound').textContent = audio.enabled ? 'Sound on' : 'Sound off'; el('sound').setAttribute('aria-pressed', String(audio.enabled));
    const idx = MODES.findIndex(mode => mode.hz === targetHz);
    el('mode-name').textContent = idx >= 0 ? MODES[idx].name : 'Between resonances';
    el('figure').textContent = music ? 'SONG' : idx >= 0 ? String(idx + 1).padStart(2, '0') : '—';
    document.querySelectorAll<HTMLButtonElement>('[data-frequency]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.frequency) === targetHz)));
    canvas.dataset.running = String(running); canvas.dataset.source = source; canvas.dataset.frequency = String(targetHz);
    audio.update(hz, !music && running, strength, !!touch); progress();
  }
  function cancelFrame() { cancelAnimationFrame(frame); frame = 0; last = 0; accumulator = 0; }
  function stop(message?: string) {
    ticket++; starting = false; running = false; sequencing = false; envelope = 1; cancelFrame();
    audio.pauseSong(); audio.mute(); touch = null; pointerId = null; ui();
    if (message) announce(message);
  }
  function settleTone() {
    hz = targetHz; for (let i = 0; i < 110; i++) sand.step(hz, strength, touch);
    draw(); ui(); announce(`Sand settled at ${targetHz} hertz.`);
  }
  function musicStep(dt: number, settled = false) {
    const sample = audio.sample(); if (!sample) return;
    const drive = response.update(sample.spectrum, sample.waveform, sample.sampleRate, dt, sensitivity);
    if (settled) response.settle();
    let form = 0; for (let i = 1; i < 6; i++) if (drive.weights[i] > drive.weights[form]) form = i;
    canvas.dataset.form = String(form);
    field.blend(drive.weights); sand.stepDriven(field, drive.strength, drive.agitation, touch, drive.vibration);
    const dominant = drive.dominantBand;
    el('song-band').textContent = drive.rms < .002 ? 'a quiet passage' : `${BAND_NAMES[dominant]} in the sand`;
  }
  function schedule() { if (!frame && running && !reduced.matches && visible && !document.hidden) frame = requestAnimationFrame(tick); }
  function tick(now: number) {
    frame = 0; if (!running || disposed || !visible || document.hidden) return;
    accumulator += last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    let changed = false;
    while (accumulator >= 1 / 30) {
      if (source === 'song') {
        if (!audio.media.paused && !audio.media.seeking && audio.media.readyState >= 2) { musicStep(1 / 30); changed = true; }
      } else {
        if (sequencing) {
          sequenceTime += 1 / 30; const note = sequenceAt(sequenceTime); envelope = note.envelope;
          if (note.index !== sequenceIndex) { sequenceIndex = note.index; targetHz = note.hz; frequency.value = String(targetHz); ui(); }
        }
        hz += (targetHz - hz) * .075; sand.step(hz, strength * envelope, touch); changed = true;
      }
      accumulator -= 1 / 30;
    }
    if (changed) draw();
    if (source === 'tone') audio.update(hz, true, strength * envelope, !!touch);
    schedule();
  }
  function playTone() { if (reduced.matches) { settleTone(); return; } running = true; ui(); schedule(); }
  function tune(value: number) { sequencing = false; envelope = 1; targetHz = value; frequency.value = String(value); ui(); playTone(); }
  function selectSource(next: typeof source) { stop(); source = next; ui(); announce(next === 'song' ? 'Choose a local song, then press Play.' : 'Tone study. Sound is optional.'); }

  for (let i = 0; i < 100; i++) sand.step(hz, .85);
  canvas.hidden = false; el('plate-fallback').hidden = true; el('controls').hidden = false; el('no-canvas').hidden = true;
  el('grain-count').textContent = `${sand.count.toLocaleString('en-US')} GRAINS · ONE PLATE`;
  renderer.resize(); draw(); ui();
  on(el('source-song'), 'click', () => selectSource('song'));
  on(el('source-tone'), 'click', () => selectSource('tone'));
  on(el('choose-song'), 'click', () => fileInput.click());
  on(fileInput, 'change', () => {
    const file = fileInput.files?.[0]; if (!file) return;
    stop(); ready = false; loading = true; ended = false; response.reset(); error('');
    audio.loadSong(file); fileInput.value = ''; ui();
  });
  on(audio.media, 'loadedmetadata', () => {
    if (!audio.fileName) return;
    loading = false; ready = Number.isFinite(audio.media.duration) && audio.media.duration > 0;
    if (!ready) error('This file has no playable duration. Choose another audio file.');
    ui(); if (ready) announce('Song ready. Press Play when you are ready to listen.');
  });
  on(audio.media, 'error', () => {
    if (!audio.fileName) return;
    stop(); loading = false; ready = false; error('This audio file could not be played. Try an MP3 or WAV supported by your browser.'); ui();
  });
  on(el('song-play'), 'click', async () => {
    if (running) { stop('Song paused.'); return; }
    if (!ready || disposed || !visible || document.hidden) return;
    const attempt = ++ticket; starting = true; ui();
    error(''); if (ended) audio.media.currentTime = 0;
    try {
      const started = await audio.playSong(() => attempt === ticket && !disposed && source === 'song' && visible && !document.hidden);
      if (!started || attempt !== ticket || disposed || source !== 'song' || !visible || document.hidden) return;
      starting = false; ended = false; running = true; response.resetTransient(); ui(); schedule(); announce('Playing your song.');
    } catch {
      if (attempt === ticket) { stop(); error('Playback could not start. Press Play again or choose another audio file.'); }
    }
  });
  on(el('remove-song'), 'click', () => { stop(); audio.clearSong(); ready = loading = ended = false; response.reset(); error(''); el('song-band').textContent = 'your frequencies, their shapes'; ui(); el('choose-song').focus(); announce('Song removed from this page.'); });
  on(audio.media, 'timeupdate', progress);
  on(audio.media, 'pause', () => { if (source === 'song' && running) { ended = audio.media.ended; stop(); } });
  on(audio.media, 'ended', () => { ended = true; stop('Song finished. Its last pattern remains.'); });
  on(audio.media, 'seeking', () => { response.resetTransient(); last = 0; accumulator = 0; });
  on(seek, 'input', () => { if (ready) { audio.media.currentTime = Number(seek.value); ended = false; response.resetTransient(); progress(); } });
  on(el('song-volume'), 'input', () => { audio.setVolume(Number(el<HTMLInputElement>('song-volume').value) / 100); el('volume-value').textContent = `${Math.round(audio.volume * 100)}%`; });
  on(el('song-mute'), 'click', () => { audio.setMuted(!audio.muted); ui(); });
  on(el('response'), 'input', () => { sensitivity = Number(el<HTMLInputElement>('response').value) / 100; ui(); });
  on(el('update-pattern'), 'click', () => { musicStep(1 / 30, true); for (let i = 0; i < 90; i++) sand.stepDriven(field, .65, 0, touch); draw(); announce('Pattern updated from the current sound.'); });
  on(el('play'), 'click', () => { if (running) stop('Plate at rest.'); else playTone(); });
  on(frequency, 'input', () => tune(Number(frequency.value)));
  on(el('sequence'), 'click', () => {
    if (reduced.matches) return;
    sequencing = !sequencing; envelope = 1;
    if (sequencing) { sequenceTime = 0; sequenceIndex = 0; targetHz = sequenceAt(0).hz; frequency.value = String(targetHz); playTone(); }
    ui();
  });
  on(strengthInput, 'input', () => { strength = Number(strengthInput.value) / 100; ui(); if (reduced.matches) settleTone(); });
  document.querySelectorAll<HTMLButtonElement>('[data-frequency]').forEach(button => on(button, 'click', () => tune(Number(button.dataset.frequency))));
  on(el('scatter'), 'click', () => { sand.scatter(); draw(); announce('Sand scattered.'); });
  on(el('sound'), 'click', async () => {
    const attempt = ticket;
    try { if (audio.enabled) audio.mute(); else await audio.enable(() => attempt === ticket && !disposed && source === 'tone' && !document.hidden && visible); ui(); }
    catch { audio.mute(); ui(); announce('Audio is unavailable. You can still explore the plate silently.'); }
  });
  on(el('save'), 'click', async () => { try { await renderer.save(sand); } catch { announce('Could not save the pattern. Please try again.'); } });
  function point(event: PointerEvent) { const rect = canvas.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) }; }
  on(canvas, 'pointerdown', ((event: PointerEvent) => { if (pointerId !== null || event.button !== 0) return; pointerId = event.pointerId; canvas.setPointerCapture(pointerId); touch = point(event); canvas.focus({ preventScroll: true }); event.preventDefault(); ui(); draw(); }) as EventListener);
  on(canvas, 'pointermove', ((event: PointerEvent) => { if (pointerId === event.pointerId) { touch = point(event); if (!running) draw(); } }) as EventListener);
  const release = () => { touch = null; pointerId = null; ui(); draw(); };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) on(canvas, event, release);
  on(canvas, 'keydown', ((event: KeyboardEvent) => { if (event.code === 'Space') { event.preventDefault(); touch = { x: .5, y: .5 }; ui(); draw(); } }) as EventListener);
  on(canvas, 'keyup', ((event: KeyboardEvent) => { if (event.code === 'Space') { event.preventDefault(); release(); } }) as EventListener);
  on(document, 'visibilitychange', () => { if (document.hidden) stop('Playback paused while you were away. Press Play to resume.'); });
  on(reduced, 'change', () => { stop(); if (source === 'tone' && reduced.matches) settleTone(); ui(); });
  const resize = new ResizeObserver(() => { renderer.resize(); draw(); }); resize.observe(canvas);
  const visibility = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (!visible) stop(); }, { threshold: 0 }); visibility.observe(canvas.closest('.instrument')!);
  on(window, 'pagehide', ((event: PageTransitionEvent) => { stop(); if (!event.persisted) { disposed = true; abort.abort(); resize.disconnect(); visibility.disconnect(); audio.dispose(); } }) as EventListener);
  on(window, 'pageshow', () => { last = 0; ui(); });
}
mount();
