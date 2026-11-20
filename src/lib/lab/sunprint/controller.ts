import { Study, WIDTH, HEIGHT, type Pose } from './model.ts';
import { initialArrangement, constrainPlant, specimens, type Botanical } from './botanical.ts';
import { Renderer } from './renderer.ts';

async function start() {
  const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const canvas = el<HTMLCanvasElement>('paper');
  let renderer: Renderer;
  try { renderer = new Renderer(canvas); await renderer.load(); } catch { return; }
  const study = new Study();
  let plants = initialArrangement(), selected = 1, nextId = 3;
  study.pose = { ...plants[0] };
  renderer.setPlants(plants);
  function select(id: number) {
    advance(performance.now()); selected = id; renderer.selected = id;
    const p = plants.find(p => p.id === id)!;
    study.pose = { x: p.x, y: p.y, angle: p.angle }; previousPose = { ...study.pose }; update();
  }
  function refreshPlants() {
    renderer.setPlants(plants);
    const picker = el<HTMLSelectElement>('plant-selection');
    picker.replaceChildren(...plants.map(p => new Option(`${specimens[p.kind]} · ${p.id}`, String(p.id))));
    picker.value = String(selected);
  }
  const abort = new AbortController();
  const listen = (target: EventTarget, name: string, callback: EventListener) => target.addEventListener(name, callback, { signal: abort.signal });
  const rotation = el<HTMLInputElement>('rotation');
  const expose = el<HTMLButtonElement>('expose');
  const wash = el<HTMLButtonElement>('wash');
  const download = el<HTMLButtonElement>('download');
  const quickExpose = el<HTMLButtonElement>('quick-expose');
  const quickWash = el<HTMLButtonElement>('quick-wash');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, last = performance.now(), lastPaint = -Infinity, washStart = 0;
  let pointer: { id: number; dx: number; dy: number } | null = null;
  let movedPrompt = false;
  let previousPose = { ...study.pose };
  const announce = (text: string) => { el('announcement').textContent = text; };
  const text = (id: string, value: string) => { el(id).textContent = value; };
  function update() {
    const phase = study.phase;
    const finished = phase === 'finished', washing = phase === 'washing';
    const active = phase === 'exposing';
    refreshPlants();
    const plant = plants.find(p => p.id === selected)!;
    el<HTMLInputElement>('plant-size').value = String(plant.scale);
    el<HTMLInputElement>('plant-lift').value = String(plant.lift);
    for (const control of document.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>('[data-botanical]')) control.disabled = !study.movable;
    for (const control of document.querySelectorAll<HTMLButtonElement>('[data-add]')) control.disabled = !study.movable || plants.length >= 8;
    rotation.disabled = !study.movable;
    rotation.value = String(study.pose.angle);
    text('angle-output', `${Math.round(study.pose.angle)}°`);
    expose.hidden = washing || finished;
    expose.innerHTML = active ? '<span>Ⅱ</span> Pause exposure <span class="button-arrow">↗</span>' : phase === 'paused' ? '<span>☼</span> Resume sunlight <span class="button-arrow">↗</span>' : '<span>☼</span> Expose to sunlight <span class="button-arrow">↗</span>';
    wash.hidden = finished; wash.disabled = washing || study.exposure.elapsed === 0;
    wash.innerHTML = washing ? '<span>≈</span> Washing your print…' : '<span>≈</span> Wash the print';
    download.hidden = !finished;
    text('exposure-status', active ? 'TAKING IN THE SUN' : phase === 'paused' ? 'SUNLIGHT PAUSED' : finished ? 'A MOMENT PRESERVED' : washing ? 'DEVELOPING' : 'READY FOR LIGHT');
    text('paper-state', finished ? 'DEVELOPED PRINT' : washing ? 'WATER WASH' : active ? 'EXPOSING TO LIGHT' : phase === 'paused' ? 'EXPOSURE PAUSED' : 'SENSITIZED PAPER');
    text('step-number', finished || washing ? '03' : phase === 'arranging' ? '01' : '02');
    text('step-label', finished ? 'A MOMENT, KEPT' : washing ? 'WASH & REVEAL' : phase === 'arranging' ? 'ARRANGE & EXPLORE' : 'LIGHT & TIME');
    el('stage-title').innerHTML = finished ? 'A little light, <br />made permanent.' : washing ? 'Let the blue <br />come through.' : phase === 'arranging' ? 'Leave a little <br />room for chance.' : 'Give the light <br />something to remember.';
    text('stage-copy', finished ? 'Every pale shape is a place a specimen protected. Every blue is time in the sun.' : washing ? 'The water clears the sensitizer, revealing the history held in the paper.' : phase === 'arranging' ? 'Place a specimen on the paper. Where it rests, the light cannot reach.' : 'Move a specimen to leave another impression. Wash whenever the moment feels right.');
    text('placement-help', study.movable ? '↗  Drag a specimen to arrange it' : finished ? 'An impression of light and time' : 'Washing away the unexposed sensitizer');
    canvas.classList.toggle('locked', !study.movable);
    canvas.setAttribute('aria-label', study.movable ? 'Botanical specimens on sensitized paper. Drag to move, or use arrow keys. Hold Shift for larger steps.' : 'Your cyanotype print, made from accumulated light exposure.');
    for (const speed of [1, 4]) {
      const button = el<HTMLButtonElement>(speed === 1 ? 'speed-one' : 'speed-four');
      button.setAttribute('aria-pressed', String(study.speed === speed)); button.disabled = !study.movable;
    }
    if (finished) text('field-note', 'No two moments fall quite the same way. Keep this print, or begin again with a different arrangement.');
    else if (phase === 'arranging') text('field-note', 'Try moving a specimen while the paper is exposed. The light will remember where it has been.');
    counters();
    canvas.dataset.phase = phase;
    quickExpose.textContent = finished ? 'Download print' : washing ? 'Developing…' : active ? 'Pause sunlight' : phase === 'paused' ? 'Resume sunlight' : 'Expose to sunlight';
    quickExpose.disabled = washing;
    quickWash.textContent = finished ? 'Start again' : 'Wash';
  }
  function counters() {
    wash.disabled = !study.movable || study.exposure.elapsed === 0;
    quickWash.disabled = study.phase !== 'finished' && wash.disabled;
    text('time', String(Math.floor(study.exposure.elapsed + 1e-6)).padStart(2, '0'));
    el('dose-progress').style.width = `${Math.min(100, study.exposure.elapsed / 40 * 100)}%`;
    if (study.exposure.elapsed >= 10 && !movedPrompt) {
      movedPrompt = true;
      const message = 'Move a specimen now. A second position will leave a second memory in the paper.';
      text('field-note', message); announce(message);
    }
  }
  function advance(now: number, destination = study.pose) {
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000));
    study.advance(dt, previousPose, destination, renderer.maskAt);
    previousPose = { ...destination }; last = now;
  }
  function redraw(now: number, force = false) {
    if (study.phase === 'washing') {
      const elapsed = (now - washStart) / 1000;
      const progress = reduced.matches ? 1 : Math.min(1, elapsed / 3);
      if (force || now - lastPaint > 65) { renderer.paint(study.exposure.dose, progress, Math.min(1, Math.max(0, elapsed - 3))); lastPaint = now; }
      if (reduced.matches || elapsed >= 4) {
        study.finish(); renderer.paint(study.exposure.dose, 1, 1); update(); announce('Your print is ready. Download it or start again.'); download.focus({ preventScroll: true });
      }
    } else if (force || (study.phase === 'exposing' && now - lastPaint >= 100)) {
      renderer.paint(study.exposure.dose, study.phase === 'finished' ? 1 : 0); lastPaint = now;
    }
    renderer.draw(study.movable ? study.pose : null);
  }
  function tick(now: number) {
    frame = 0; advance(now); counters(); redraw(now);
    if (study.phase === 'exposing' || study.phase === 'washing') schedule();
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(tick); }
  function move(pose: Pose) {
    if (!study.movable) return;
    const plant = plants.find(p => p.id === selected)!;
    const next = constrainPlant({ ...plant, ...pose }); advance(performance.now(), next); study.pose = next;
    plants = plants.map(p => p.id === selected ? next : p); renderer.setPlants(plants);
    rotation.value = String(Math.round(next.angle)); text('angle-output', `${Math.round(next.angle)}°`);
    redraw(performance.now());
  }
  listen(expose, 'click', () => {
    advance(performance.now());
    if (study.phase === 'exposing') { study.pause(); announce('Sunlight paused. You can move a specimen or resume exposure.'); }
    else { study.expose(); announce('Exposing to sunlight. Move a specimen to leave another impression.'); }
    last = performance.now(); update(); schedule();
  });
  listen(wash, 'click', () => {
    advance(performance.now()); study.wash();
    if (study.phase !== 'washing') return;
    pointer = null; washStart = performance.now(); update(); announce('Washing your print.'); redraw(washStart, true); schedule();
  });
  listen(el('reset'), 'click', () => {
    cancelAnimationFrame(frame); frame = 0; pointer = null; movedPrompt = false;
    study.reset(); plants = initialArrangement(); selected = 1; nextId = 3; renderer.selected = 1; renderer.setPlants(plants); study.pose = { ...plants[0] }; previousPose = { ...study.pose }; last = performance.now();
    update(); redraw(last, true); announce('Fresh paper. Arrange a specimen to begin again.'); expose.focus({ preventScroll: true });
  });
  listen(download, 'click', async () => {
    download.disabled = true;
    try { await renderer.download(study.exposure.dose); announce('Your print has been downloaded.'); }
    catch (error) { announce(error instanceof Error ? error.message : 'Download failed. Please try again.'); }
    finally { download.disabled = false; }
  });
  listen(quickExpose, 'click', () => study.phase === 'finished' ? download.click() : expose.click());
  listen(quickWash, 'click', () => study.phase === 'finished' ? el('reset').click() : wash.click());
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-add]')) listen(button, 'click', () => {
    if (!study.movable || plants.length >= 8) return;
    advance(performance.now());
    const p: Botanical = { id: nextId++, kind: Number(button.dataset.add), x: 384, y: 512, angle: 0, scale: .85, lift: 0 };
    plants.push(p); renderer.setPlants(plants); select(p.id); redraw(performance.now(), true); announce(`${specimens[p.kind]} added.`);
  });
  listen(el('plant-selection'), 'change', () => select(Number(el<HTMLSelectElement>('plant-selection').value)));
  for (const [id, property] of [['plant-size', 'scale'], ['plant-lift', 'lift']] as const) listen(el(id), 'input', () => {
    if (!study.movable) return;
    advance(performance.now());
    plants = plants.map(p => p.id === selected ? constrainPlant({ ...p, [property]: Number(el<HTMLInputElement>(id).value) }) : p);
    renderer.setPlants(plants); const p = plants.find(p => p.id === selected)!;
    study.pose = { ...p }; previousPose = { ...study.pose }; redraw(performance.now(), true);
  });
  listen(el('remove-plant'), 'click', () => {
    if (!study.movable || plants.length <= 1) { announce('Keep at least one specimen on the paper.'); return; }
    advance(performance.now()); plants = plants.filter(p => p.id !== selected); renderer.setPlants(plants); select(plants[0].id); redraw(performance.now(), true);
  });
  listen(rotation, 'input' , () => move({ ...study.pose, angle: Number(rotation.value) }));
  for (const speed of [1, 4] as const) listen(el(speed === 1 ? 'speed-one' : 'speed-four'), 'click', () => {
    advance(performance.now()); study.speed = speed; update(); announce(`Exposure speed ${speed} times.`);
  });
  function point(event: PointerEvent) {
    // Convert display pixels into fixed paper coordinates.
    const rect = canvas.getBoundingClientRect(), angle = 0;
    const dx = event.clientX - rect.left - rect.width / 2, dy = event.clientY - rect.top - rect.height / 2;
    return { x: (dx * Math.cos(angle) - dy * Math.sin(angle)) / canvas.clientWidth * WIDTH + WIDTH / 2, y: (dx * Math.sin(angle) + dy * Math.cos(angle)) / canvas.clientHeight * HEIGHT + HEIGHT / 2 };
  }
  listen(canvas, 'pointerdown', ((event: PointerEvent) => {
    if (!study.movable || pointer || event.button !== 0) return;
    const p = point(event);
    const hit = renderer.hitPlant(p.x, p.y); if (!hit) return; select(hit.id);
    pointer = { id: event.pointerId, dx: p.x - study.pose.x, dy: p.y - study.pose.y };
    canvas.setPointerCapture(event.pointerId); canvas.focus({ preventScroll: true }); event.preventDefault();
  }) as EventListener);
  listen(canvas, 'pointermove', ((event: PointerEvent) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const p = point(event); move({ ...study.pose, x: p.x - pointer.dx, y: p.y - pointer.dy });
  }) as EventListener);
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(canvas, name, ((event: PointerEvent) => {
    if (pointer?.id === event.pointerId) pointer = null;
  }) as EventListener);
  listen(canvas, 'keydown', ((event: KeyboardEvent) => {
    const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!study.movable || !delta[event.key]) return;
    event.preventDefault(); const step = event.shiftKey ? 24 : 6;
    move({ ...study.pose, x: study.pose.x + delta[event.key][0] * step, y: study.pose.y + delta[event.key][1] * step });
  }) as EventListener);
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      study.pause(); cancelAnimationFrame(frame); frame = 0; pointer = null;
      if (study.phase === 'washing') { study.finish(); renderer.paint(study.exposure.dose, 1); renderer.draw(null); }
      update(); announce('Sunlight paused while you were away. Resume when you are ready.');
    }
    last = performance.now(); previousPose = { ...study.pose };
  });
  const observer = new ResizeObserver(() => { renderer.resize(); redraw(performance.now(), true); });
  const controlsObserver = new IntersectionObserver(entries => {
    el('quick-controls').classList.toggle('main-actions-visible', entries[0].isIntersecting);
  });
  controlsObserver.observe(el('reset'));
  el('quick-controls').hidden = false;
  canvas.hidden = false; el('fallback').hidden = true; el('fallback-note').hidden = true; el('interactive-controls').hidden = false;
  observer.observe(canvas); renderer.resize(); update(); redraw(performance.now(), true);
  listen(window, 'pagehide', ((event: PageTransitionEvent) => {
    study.pause(); cancelAnimationFrame(frame); frame = 0;
    if (!event.persisted) { observer.disconnect(); controlsObserver.disconnect(); abort.abort(); }
  }) as EventListener);
  listen(window, 'pageshow', () => { last = performance.now(); update(); });
}
start();
