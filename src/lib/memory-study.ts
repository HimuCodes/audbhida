/**
 * Memory Study. Pencil grass and three depths of passing canopy shade.
 * Visual reference: Farayan's Garden (https://farayan.me/garden) and Dappled
 * light (https://farayan.me/dappled). The hand-drawn grass texture is Farayan's;
 * the Canvas2D canopy and renderer are implemented locally. See the source note.
 *
 * Canvas2D only: foliage and grass are drawn once, then cached. A small light
 * map moves under the fixed grass strokes. No audio, input, or Signal runtime.
 */
import {stream} from './signal/prng.ts';

const WIDTH = 1000;
const HEIGHT = 746;
const FRAME_MS = 1000 / 20;
const SEED = 'memory-study';

function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The printed memory remains available.');
  return {canvas, ctx};
}

/** Compound leaves grow from connected stems; no detached fern stamps. */
function canopy(salt: string, blur: number, scale: number, branches: number[][]) {
  const raw = sheet(WIDTH, HEIGHT), r = stream(SEED, 'canopy', salt);
  const c = raw.ctx;
  c.fillStyle = c.strokeStyle = '#07531b';
  const leaf = (x: number, y: number, angle: number, length: number, breadth: number) => {
    c.save(); c.translate(x, y); c.rotate(angle);
    c.beginPath(); c.moveTo(-2, 0);
    c.bezierCurveTo(length * .25, -breadth, length * .75, -breadth * .8, length, 0);
    c.bezierCurveTo(length * .66, breadth * .65, length * .28, breadth * .7, -2, 0);
    c.fill(); c.restore();
  };
  const frond = (x: number, y: number, angle: number, length: number) => {
    c.save(); c.translate(x, y); c.rotate(angle);
    c.lineWidth = 3.6;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(length * .5, -length * .08, length, 0); c.stroke();
    const pairs = 4 + Math.floor(r() * 3);
    for (let i = 0; i < pairs; i++) {
      const t = (i + .5) / (pairs + .4), xx = length * t, yy = -length * .13 * t * (1 - t);
      const size = length * (.13 + Math.sin(t * Math.PI) * .24);
      leaf(xx, yy, -1 + r() * .15, size, size * .35);
      leaf(xx + 4, yy, .95 + r() * .2, size * (.9 + r() * .2), size * .36);
    }
    leaf(length * .89, 0, .03, length * .22, length * .032);
    c.restore();
  };
  for (const [x, y, angle, length, count] of branches) {
    c.save(); c.translate(x, y); c.rotate(angle);
    c.lineWidth = 12;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(length * .3, 15, length * .7, -24, length, -10); c.stroke();
    for (let i = 0; i < count; i++) {
      const t = (i + .65) / (count + .5);
      const size = (100 + r() * 100) * (1 - t * .3) * scale;
      const side = i % 2 ? 1 : -1;
      frond(length * t, -10 * t, side * (.65 + r() * .55), size);
    }
    c.restore();
  }
  const softened = sheet(WIDTH, HEIGHT);
  softened.ctx.filter = `blur(${blur}px)`;
  softened.ctx.drawImage(raw.canvas, 0, 0);
  return softened.canvas;
}

async function createDrawing() {
  const pencil = new Image();
  pencil.src = '/images/memory-grass.webp';
  await pencil.decode();
  const near = canopy('near', 3.5, 1.5, [
    [1030, 28, 2.72, 670, 7],
    [380, -70, 1.12, 400, 5],
    [-50, 52, .44, 330, 4],
    [1060, 260, 2.9, 300, 3],
  ]);
  const middle = canopy('middle', 18, 2, [
    [-80, -20, 1.12, 640, 10],
    [1080, 140, 2.13, 540, 9],
    [40, 790, -.37, 720, 9],
    [920, 810, -2.05, 490, 7],
  ]);
  const far = canopy('far', 25, 1.9, [
    [-20, 800, -1.25, 700, 12],
    [1100, 650, -2.68, 650, 12],
    [-80, 380, .4, 620, 9],
  ]);
  const light = sheet(500, 373), drawing = sheet(WIDTH, HEIGHT);
  return (canvas: HTMLCanvasElement, time: number) => {
    const c = light.ctx;
    c.globalAlpha = 1;
    c.fillStyle = '#bbd25f';
    c.fillRect(0, 0, 500, 373);
    // Each depth sways around its own branch. There is no moving glow or wash.
    for (const [layer, alpha, speed, phase, span] of [
      [far, .65, .08, 2.1, 16],
      [middle, .72, .12, .8, 11],
      [near, .99, .16, 0, 7],
    ] as const) {
      c.globalAlpha = alpha;
      const x = Math.sin(time * speed + phase) * span;
      const y = Math.sin(time * speed * .73 + phase) * span * .6;
      c.drawImage(layer, x - 10, y - 8, 520, 389);
    }
    c.globalAlpha = 1;
    const d = drawing.ctx;
    d.globalCompositeOperation = 'source-over';
    d.drawImage(light.canvas, 0, 0, WIDTH, HEIGHT);
    d.globalCompositeOperation = 'screen';
    d.drawImage(pencil, 0, 0, WIDTH, HEIGHT);
    // The reference's white paper edge settles into this site's paper surface.
    d.globalCompositeOperation = 'darken';
    d.fillStyle = '#f8f7f5';
    d.fillRect(0, 0, WIDTH, HEIGHT);
    d.globalCompositeOperation = 'source-over';
    const output = canvas.getContext('2d');
    if (!output) return;
    output.clearRect(0, 0, canvas.width, canvas.height);
    output.drawImage(drawing.canvas, 0, 0, canvas.width, canvas.height);
  };
}

export async function mountMemoryStudy(root: HTMLElement) {
  if (root.dataset.ready) return;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-memory-scene]');
  const still = root.querySelector<HTMLElement>('[data-memory-still]');
  if (!canvas) return;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let paint: Awaited<ReturnType<typeof createDrawing>>;
  let raf = 0, last = 0, painted = 0, time = 0, visible = false, immersive = false;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };
  const active = () => visible && !document.hidden && !immersive && !media.matches;
  const loop = (now: number) => {
    raf = 0;
    if (!active()) { last = 0; return; }
    if (last) time += Math.min(.1, (now - last) / 1000);
    last = now;
    if (now - painted >= FRAME_MS) { paint(canvas, time); painted = now; }
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && active()) raf = requestAnimationFrame(loop); };
  const mode = () => {
    stop();
    if (media.matches) root.dataset.mode = 'still';
    else delete root.dataset.mode;
    paint(canvas, media.matches ? 0 : time);
    start();
  };
  const fit = () => {
    const width = Math.max(1, root.clientWidth);
    const ratio = Math.min(devicePixelRatio || 1, width < 650 ? 1.5 : 2);
    canvas.width = Math.min(WIDTH, Math.round(width * ratio));
    canvas.height = Math.round(canvas.width * HEIGHT / WIDTH);
    mode();
  };
  try {
    paint = await createDrawing();
    canvas.hidden = false;
    fit();
    root.dataset.ready = '1';
    if (still) still.hidden = true;
  } catch {
    canvas.hidden = true;
    root.dataset.ready = '0';
    return;
  }
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) start(); else stop();
  });
  const resize = new ResizeObserver(fit);
  observer.observe(root);
  resize.observe(root);
  const syncMotion = () => {
    if (!document.hidden && media.matches !== (root.dataset.mode === 'still')) mode();
  };
  // Some Chromium media overrides update matches without emitting change.
  // This checks only preference state; a held frame has no rendering loop.
  let mediaCheck = window.setInterval(syncMotion, 500);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { syncMotion(); start(); } });
  document.addEventListener('audbhida:visibility', (event: Event) => {
    immersive = (event as CustomEvent<boolean>).detail;
    if (immersive) stop(); else start();
  });
  media.addEventListener('change', mode);
  // A restored bfcache document keeps its drawing and resumes only if visible.
  window.addEventListener('pagehide', () => { stop(); clearInterval(mediaCheck); mediaCheck = 0; });
  window.addEventListener('pageshow', () => {
    if (!mediaCheck) mediaCheck = window.setInterval(syncMotion, 500);
    syncMotion();
    start();
  });
}
