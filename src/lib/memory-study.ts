/**
 * Sun-washed memory study — a passive afternoon scene in layered Canvas 2D.
 *
 * Layer model (paint order, one composed frame at a time):
 *   1. base      static sky-to-grass wash, horizon haze, distant blurred
 *                treeline and calm ground texture; rebuilt only on resize;
 *   2. shadows   two pre-rendered translucent canopy sheets drifting across
 *                the grass, each wrapping seamlessly at a different pace;
 *   3. light     the protagonist: one broad warm patch drifting slowly
 *                across the scene — a soft-light warm pool, then a smaller
 *                screen halation core that brightens what it covers, so
 *                shadows inside it appear to soften;
 *   4. reveal    sharper grass flecks drawn only through a radial mask at
 *                the patch, revealing detail as the light wanders;
 *   5. flora     sparse pre-blurred flower accents that breathe faintly and
 *                warm up slightly inside the patch;
 *   6. motes     a handful of slow bright points drifting through the band;
 *   7. grade     baked vignette, paper wash and two faint cream light leaks;
 *   8. grain     one static noise tile whose offset shifts a few times a
 *                second, barely there.
 *
 * Layout comes from addressed PRNG streams, so every visitor composes the
 * same remembered afternoon; motion is a wall clock capped after tab
 * changes. No input, no audio, no focus: the canvas is decorative imagery
 * over a CSS-gradient postcard that stands on its own without JavaScript,
 * and a single painted still is preferred for reduced motion. Rendering
 * suspends off-screen, in hidden tabs and while Audbhida is immersive.
 */
import {stream} from './signal/prng.ts';

const SEED = 'memory-study';
const WANDER = 150; // seconds the broad patch takes per crossing cycle
const STILL_AT = 66; // patch resting right of centre for reduced motion
const FRAME_MS = 42; // ~24 fps is plenty for this pace
const TAU = Math.PI * 2;

interface Sheet {canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D;}

const sheet = (width: number, height: number): Sheet => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(width));
  canvas.height = Math.max(2, Math.round(height));
  return {canvas, ctx: canvas.getContext('2d')!};
};

const wrap = (value: number, span: number) => ((value % span) + span) % span;

/** A soft irregular ellipse: the only brush this study needs. */
const blob = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
  const reach = Math.max(2, Math.max(rx, ry));
  const grade = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
  grade.addColorStop(0, color);
  grade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(rx / reach, ry / reach);
  ctx.fillStyle = grade;
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
  ctx.restore();
};

/** Layer 1 — sky, haze, treeline and calm ground baked into one sheet. */
function paintBase(base: Sheet, w: number, h: number) {
  const r = stream(SEED, 'layout');
  const ctx = base.ctx;
  const horizon = h * .38;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#b7d2e4');
  sky.addColorStop(.62, '#cfe0e2');
  sky.addColorStop(1, '#f4ecd8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);
  const ground = ctx.createLinearGradient(0, horizon * .94, 0, h);
  ground.addColorStop(0, '#ecefd6');
  ground.addColorStop(.14, '#a2c08e');
  ground.addColorStop(.62, '#68885c');
  ground.addColorStop(1, '#4f7251');
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon * .94, w, h - horizon * .94);
  // Horizon haze: a soft band inside the sky block, no hard edges.
  const haze = ctx.createLinearGradient(0, horizon * .68, 0, horizon);
  haze.addColorStop(0, 'rgba(246,240,220,0)');
  haze.addColorStop(.7, 'rgba(246,240,220,.75)');
  haze.addColorStop(1, 'rgba(248,242,226,.9)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon * .68, w, horizon * .32);
  for (let i = 0; i < 22; i++) {
    const x = ((i + r() * .8) / 22) * w, crown = h * (.05 + r() * .08), tall = r() < .2;
    const cx = x, cy = horizon + crown * (.28 - (tall ? .5 : 0));
    const tones = tall ? ['#42604a', '#3a5844'] : ['#4d6f52', '#577a56', '#456a4d'];
    for (let leaf = 0; leaf < (tall ? 3 : 2); leaf++) {
      blob(ctx, cx + (r() - .5) * crown * 1.4, cy + (r() - .5) * crown * .5, crown * (tall ? .7 : 1.05), crown * .6,
        tones[Math.floor(r() * tones.length)], .2 + r() * .18);
    }
  }
  for (let i = 0; i < 1900; i++) {
    const x = r() * w, y = horizon * .92 + r() * (h - horizon * .92), length = 3 + r() * 9;
    ctx.strokeStyle = `hsla(${82 + r() * 34},20%,54%,${.05 + r() * .09})`;
    ctx.lineWidth = .5 + r() * .9;
    const bend = (r() - .5) * 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + bend, y - length); ctx.stroke();
  }
}

/** Layer 2 — one canopy sheet, stamped thrice per cluster so wraps stay seamless. */
function paintShadows(strip: Sheet, span: number, h: number, salt: string) {
  const r = stream(SEED, 'canopy-shadow', salt);
  const ctx = strip.ctx;
  for (let cluster = 0; cluster < 7; cluster++) {
    const cx = r() * span, y = h * (.48 + r() * .46), spread = span * (.08 + r() * .11);
    for (let copy = -1; copy <= 1; copy++) {
      blob(ctx, cx + copy * span, y, spread * 1.9, spread * .55, '#2d5540', .07);
      for (let leaf = 0; leaf < 12; leaf++) {
        blob(ctx, cx + copy * span + (r() - .5) * spread * 2.4, y + (r() - .5) * spread * .9,
          spread * (.16 + r() * .26), spread * (.06 + r() * .1), '#2a5039', .07 + r() * .08);
      }
    }
  }
}

/** Layer 4 — sharper flecks that exist only where the light rests. */
function paintDetail(detail: Sheet, w: number, h: number) {
  const r = stream(SEED, 'revealed-grass');
  const ctx = detail.ctx, start = h * .42;
  for (let i = 0; i < 2300; i++) {
    const x = r() * w, y = start + r() * (h - start), length = 4 + r() * 14, near = 1 - y / h;
    ctx.strokeStyle = `hsla(${70 + r() * 48},${26 + r() * 26}%,${52 + r() * 30}%,${.14 + r() * .18 + near * .08})`;
    ctx.lineWidth = .5 + r() * 1.2;
    const bend = (r() - .5) * 6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + bend * .4, y - length * .6, x + bend, y - length); ctx.stroke();
    if (r() < .09) {
      ctx.fillStyle = `hsla(${50 + r() * 20},52%,${66 + r() * 14}%,${.3 + r() * .3})`;
      ctx.beginPath(); ctx.arc(x, y, .7 + r() * 1.5, 0, TAU); ctx.fill();
    }
  }
}

interface Flower {canvas: HTMLCanvasElement; x: number; y: number; omega: number; phase: number;}
interface Mote {x: number; y: number; rise: number; drift: number; omega: number; phase: number; scale: number;}

/** Layer 5 — sparse blurred flowers, one small pre-rendered sheet each. */
function paintFlowers(count: number, w: number, h: number): Flower[] {
  const palette = ['236,158,180', '232,124,112', '242,176,205', '199,150,214'];
  const r = stream(SEED, 'flower');
  return Array.from({length: count}, (_, i) => {
    const size = Math.max(w, h) * (.014 + r() * .016), halo = sheet(size * 6, size * 6);
    const color = palette[i % palette.length];
    blob(halo.ctx, size * 3, size * 3, size * 2.3, size * 2.1, `rgb(${color})`, .55);
    blob(halo.ctx, size * 3, size * 3, size * 1.35, size * 1.25, `rgb(${color})`, .6);
    blob(halo.ctx, size * 3 - size * .4, size * 3 - size * .3, size * .55, size * .5, '#ffe3cb', .8);
    return {canvas: halo.canvas, x: .06 + r() * .88, y: .52 + r() * .44, omega: .5 + r() * .7, phase: r() * TAU};
  });
}

/** Layer 6 — a few bright motes living in the lower band. */
function paintMotes(count: number): Mote[] {
  const r = stream(SEED, 'motes');
  return Array.from({length: count}, () => ({
    x: r(), y: .36 + r() * .62, rise: 5 + r() * 7, drift: 2 + r() * 5,
    omega: .35 + r() * .5, phase: r() * TAU, scale: .7 + r() * .9,
  }));
}

/** Layer 7 — paper wash, edge leaks and vignette, all still. */
function paintGrade(grade: Sheet, w: number, h: number) {
  const ctx = grade.ctx;
  blob(ctx, w * .5, h * .52, w * .78, h * .78, '#f9f2e3', .07);
  blob(ctx, -w * .12, -h * .1, w * .5, h * .55, '#fff3c9', .15);
  blob(ctx, w * 1.12, h * .12, w * .28, h * .7, '#fff1ce', .12);
  const vignette = ctx.createRadialGradient(w * .5, h * .5, Math.min(w, h) * .42, w * .5, h * .5, Math.max(w, h) * .85);
  vignette.addColorStop(0, 'rgba(46,62,40,0)');
  vignette.addColorStop(1, 'rgba(46,62,40,.24)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

/** Layer 8 — one calm grain tile. */
function paintGrain(tile: Sheet) {
  const r = stream(SEED, 'grain');
  const pixels = tile.ctx.createImageData(tile.canvas.width, tile.canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = r() < .5 ? 250 : 30;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    pixels.data[i + 3] = 5 + r() * 9;
  }
  tile.ctx.putImageData(pixels, 0, 0);
}

export function mountMemoryStudy(root: HTMLElement) {
  const canvas = root.querySelector('canvas');
  if (!canvas) return;
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return; // without a context the CSS postcard below stays
  const card = root.querySelector<HTMLElement>('[data-memory-still]');
  /** Fresh queries on every consult: emulated media changes must never strand a subscription. */
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mql = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0, raf = 0, last = 0, painted = 0, visible = true, immersive = false, disposed = false;
  let mobile = root.clientWidth < 650, rebuild = 0;
  let size = {w: 0, h: 0};
  let sheets: {
    base: Sheet; shadowA: Sheet; shadowB: Sheet; detail: Sheet; reveal: Sheet; grade: Sheet; grain: Sheet;
    flowers: Flower[]; motes: Mote[];
  } | null = null;

  /** Internal resolution stays modest: the memory is soft, so detail is gentle. */
  const fit = () => {
    const box = canvas.getBoundingClientRect();
    const cap = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    const scale = cap * Math.min(1, 960 / Math.max(box.width, 1));
    return {w: Math.max(2, Math.round(box.width * scale)), h: Math.max(2, Math.round(box.height * scale))};
  };

  const build = () => {
    const next = fit();
    if (next.w === size.w && next.h === size.h && sheets) return;
    size = {w: next.w, h: next.h};
    canvas.width = next.w;
    canvas.height = next.h;
    const {w, h} = size;
    sheets = {
      base: sheet(w, h), shadowA: sheet(Math.round(w * 1.65), h), shadowB: sheet(Math.round(w * 1.65), h),
      detail: sheet(w, h), reveal: sheet(w, h), grade: sheet(w, h), grain: sheet(140, 140),
      flowers: paintFlowers(mobile ? 4 : 6, w, h), motes: paintMotes(mobile ? 8 : 12),
    };
    paintBase(sheets.base, w, h);
    paintShadows(sheets.shadowA, sheets.shadowA.canvas.width, h, 'far');
    paintShadows(sheets.shadowB, sheets.shadowB.canvas.width, h, 'near');
    paintDetail(sheets.detail, w, h);
    paintGrade(sheets.grade, w, h);
    paintGrain(sheets.grain);
  };

  /** Copy a pre-rendered canopy sheet across the frame with a drifting offset. */
  const strip = (target: Sheet, offsetX: number) => {
    if (!sheets) return;
    const span = target.canvas.width;
    const x = -wrap(offsetX, span) - (span - size.w) / 2;
    ctx2d.drawImage(target.canvas, x, 0);
    ctx2d.drawImage(target.canvas, x + span, 0);
  };

  /** Compose the whole afternoon at time `t` seconds; reused as the still. */
  const paint = (t: number) => {
    if (!sheets) return;
    const {w, h} = size;
    ctx2d.clearRect(0, 0, w, h);
    ctx2d.drawImage(sheets.base.canvas, 0, 0);
    strip(sheets.shadowA, size.w * .0072 * t);
    strip(sheets.shadowB, size.w * .0041 * t);
    // The broad patch: gentle wander, slight breathing, felt before noticed.
    const px = w * (.5 + .36 * Math.sin(t * TAU / WANDER - .4));
    const py = h * (.66 + .035 * Math.sin(t * TAU / 97 + 1.7));
    const rx = w * (.3 + .012 * Math.sin(t * TAU / 23));
    const ry = h * (.3 + .02 * Math.sin(t * TAU / 31 + 2));
    const reach = Math.max(rx, ry);
    const wash = (mode: GlobalCompositeOperation, color: string, alpha: number, span: number) => {
      ctx2d.save();
      ctx2d.globalCompositeOperation = mode;
      ctx2d.globalAlpha = alpha;
      const halo = ctx2d.createRadialGradient(px, py, 0, px, py, reach * span);
      halo.addColorStop(0, color);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx2d.fillStyle = halo;
      ctx2d.fillRect(px - reach * span, py - reach * span, reach * span * 2, reach * span * 2);
      ctx2d.restore();
    };
    wash('soft-light', 'rgba(255,236,176,.95)', .8, 1);
    wash('screen', 'rgba(255,244,210,.55)', .34, .55);
    // Reveal: the sharper flecks show through a mask shaped like the patch.
    const open = sheets.reveal.ctx, span = reach * 1.12;
    open.globalCompositeOperation = 'source-over';
    open.clearRect(0, 0, w, h);
    open.drawImage(sheets.detail.canvas, 0, 0);
    open.globalCompositeOperation = 'destination-in';
    const mask = open.createRadialGradient(px, py, 0, px, py, span);
    mask.addColorStop(0, 'rgba(0,0,0,.95)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    open.fillStyle = mask;
    open.fillRect(px - span, py - span, span * 2, span * 2);
    open.globalCompositeOperation = 'source-over';
    ctx2d.drawImage(sheets.reveal.canvas, 0, 0);
    // Flora: faint breathing, a touch stronger inside the light.
    for (const flower of sheets.flowers) {
      const near = Math.hypot((flower.x - px / w) * 1.35, flower.y - py / h) < .42;
      ctx2d.globalAlpha = (.52 + .12 * Math.sin(t * flower.omega + flower.phase)) * (near ? 1.12 : .92);
      ctx2d.drawImage(flower.canvas, flower.x * w - flower.canvas.width / 2, flower.y * h - flower.canvas.height / 2);
    }
    ctx2d.globalAlpha = 1;
    // Motes: bright only near the patch, drifting slowly upward.
    for (const mote of sheets.motes) {
      const x = wrap(mote.x + mote.drift * t / size.w, 1);
      const y = .36 + wrap(mote.y - .36 + mote.rise * t / size.h, .62);
      const distance = Math.hypot((x * w - px) / reach, (y * h - py) / reach);
      const glow = Math.max(0, 1 - distance) * (.4 + .6 * Math.abs(Math.sin(t * mote.omega + mote.phase)));
      if (glow <= .04) continue;
      blob(ctx2d, x * w, y * h, mote.scale * 2.4, mote.scale * 2.4, 'rgba(255,247,217,.5)', glow * .5);
    }
    ctx2d.drawImage(sheets.grade.canvas, 0, 0);
    // Grain: the same tile re-offsets a few times a second.
    const step = Math.floor(t * 7), pattern = ctx2d.createPattern(sheets.grain.canvas, 'repeat');
    if (pattern) {
      ctx2d.save();
      ctx2d.globalAlpha = .5;
      ctx2d.translate(-((step * 53) % 140), -((step * 29) % 140));
      ctx2d.fillStyle = pattern;
      ctx2d.fillRect(0, 0, w + 140, h + 140);
      ctx2d.restore();
    }
  };

  const draw = () => {
    if (!raf && visible && !document.hidden && !immersive && !reduce() && !disposed) {
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };
  const loop = (now: number) => {
    raf = 0;
    if (reduce() || disposed || !visible || document.hidden || immersive) {last = 0; return;}
    if (last) at += Math.min(.12, (now - last) / 1000);
    last = now;
    if (now - painted >= FRAME_MS) {
      painted = now;
      paint(at);
    }
    raf = requestAnimationFrame(loop);
  };

  /** Reduced motion composes one still frame; normal motion keeps drifting. */
  const mode = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduce()) {
      at = 0;
      paint(STILL_AT);
      root.dataset.mode = 'still';
    } else {
      delete root.dataset.mode;
      paint(at);
      draw();
    }
  };

  try {
    canvas.hidden = false;
    build();
    mode();
    root.dataset.ready = '1';
    if (card) card.hidden = true;
  } catch {
    canvas.hidden = true;
    root.dataset.ready = '0';
    return; // the CSS postcard under the canvas quietly carries the page
  }

  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    visible ? draw() : stop();
  }, {rootMargin: '120px'});
  const resize = new ResizeObserver(() => {
    if (disposed) return;
    if (rebuild) clearTimeout(rebuild);
    rebuild = window.setTimeout(() => {
      rebuild = 0;
      mobile = root.clientWidth < 650;
      build(); // a width flip also changes the internal cap through fit()
      mode();
    }, 160);
  });

  observer.observe(root);
  resize.observe(root);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else draw();
  });
  document.addEventListener('audbhida:visibility', (event: Event) => {
    immersive = (event as CustomEvent<boolean>).detail;
    if (immersive) stop();
    else draw();
  });
  mql.addEventListener('change', mode);
  // A slow heartbeat re-consults the media state, so emulated changes
  // that never fire the change event still settle within a second.
  const heartbeat = setInterval(() => {
    if (disposed) return;
    const stillWanted = reduce();
    if (stillWanted !== (root.dataset.mode === 'still')) mode();
  }, 500);
  window.addEventListener('pagehide', () => {
    disposed = true;
    stop();
    clearInterval(heartbeat);
    observer.disconnect();
    resize.disconnect();
    sheets = null;
  }, {once: true});
}
