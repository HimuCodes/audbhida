import { stream, normalizeSeed } from './prng.js';
import { paintMark } from './pigment.js';
import { blueSpring } from './palettes.js';
import { paintGlyph } from './glyphs.js';

const DESIGN_W = 1000, DESIGN_H = 750;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const angleBetween = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/** First checkpoint: an isolated, silent one-minute material and emergence study. */
export function createLivingInk(canvas, { seed = '73F2', reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const history = document.createElement('canvas');
  const dry = history.getContext('2d', { alpha: false });
  if (!ctx || !dry) throw new Error('Canvas2D is unavailable.');
  const colors = {
    paper: blueSpring.paper ?? '#f8f7f3',
    graphite: blueSpring.graphite ?? '#60635d',
    blue: blueSpring.blue ?? blueSpring.primary ?? '#42678a',
    moss: blueSpring.moss ?? blueSpring.secondary ?? '#6a8769',
    lemon: blueSpring.lemon ?? blueSpring.light ?? '#c6b668',
    blush: blueSpring.blush ?? blueSpring.accent ?? '#bb8d92',
  };
  let currentSeed, regions, baseMarks, paperDots;
  let pending = [], committed = [], seen = new Set();
  let events = 0, leafPairs = 0, flowerCount = 0, frames = 0, lastAt = 0;
  let disposed = false, sealed = false, serial = 0, support = 0, budPoint;
  let wetUntil = -Infinity, lastWash;
  const completed = { A: new Set(), B: new Set() };
  const cpu = [];

  function designTransform(context) {
    context.setTransform(history.width / DESIGN_W, 0, 0, history.height / DESIGN_H, 0, 0);
  }
  function drawOne(context, mark, progress = 1) {
    if (mark.kind === 'glyph') {
      // The wet notation settles into a faint but persistent registration mark.
      const alpha = mark.opacity * (.22 + .78 * (1 - clamp(progress)) ** 1.5);
      paintGlyph(context, mark.glyphKind, mark.x, mark.y, mark.length, alpha, mark.color);
    } else paintMark(context, mark, clamp(progress), blueSpring);
  }
  function fillPaper() {
    dry.setTransform(1, 0, 0, 1, 0, 0);
    dry.fillStyle = colors.paper;
    dry.fillRect(0, 0, history.width, history.height);
    designTransform(dry);
    dry.fillStyle = colors.graphite;
    dry.globalAlpha = .035;
    for (const dot of paperDots) dry.fillRect(dot.x, dot.y, dot.size, dot.size);
    dry.globalAlpha = 1;
    for (const mark of baseMarks) drawOne(dry, mark);
    for (const mark of committed) drawOne(dry, mark);
  }
  function sizeHistory() {
    if (history.width === canvas.width && history.height === canvas.height) return;
    history.width = Math.max(1, canvas.width);
    history.height = Math.max(1, canvas.height);
    fillPaper();
  }
  function settle(at, immediate = false) {
    // Strict birth/insertion order prevents cadence-dependent overlap darkening.
    while (pending.length && (immediate || at >= pending[0].born + pending[0].duration)) {
      const mark = pending.shift();
      designTransform(dry);
      drawOne(dry, mark);
      committed.push(mark);
    }
  }
  function add(kind, at, fields) {
    pending.push({
      id: `${currentSeed}:mark:${serial++}`, kind, born: at,
      duration: kind === 'flower' ? 2 : kind === 'wash' ? 1.5 : kind === 'glyph' ? 2.4 : kind === 'grain' ? .45 : 1,
      x: 0, y: 0, angle: 0, length: 30, width: 2,
      color: colors.graphite, opacity: .35, ...fields,
    });
    if (kind === 'wash') lastWash = pending.at(-1);
  }
  function curvedStroke(a, b, at, address, opacity = .4, color = colors.moss, width = 2.2) {
    const r = stream(currentSeed, 'brush', address);
    const angle = angleBetween(a, b), length = distance(a, b);
    const normal = { x: -Math.sin(angle), y: Math.cos(angle) };
    const bow = (r() - .5) * 24;
    const p1 = mix(a, b, .33), p2 = mix(a, b, .72);
    add('stroke', at, {
      x: a.x, y: a.y, angle, length, width, opacity, color,
      path: [a.x, a.y, p1.x + normal.x * bow, p1.y + normal.y * bow, p2.x + normal.x * bow, p2.y + normal.y * bow, b.x, b.y],
    });
  }
  function notation(kind, point, at, address, color = colors.graphite) {
    const r = stream(currentSeed, 'glyph', address);
    add('glyph', at, {
      glyphKind: kind, x: point.x + 12 + r() * 7, y: point.y - 14 - r() * 7,
      length: 32 + r() * 6, width: 1, opacity: .68, color,
    });
  }
  function leafPair(point, angle, at, address, scale = 1) {
    const r = stream(currentSeed, 'botany', address);
    leafPairs++;
    for (const side of [-1, 1]) {
      const length = (35 + r() * 12) * scale;
      add('leaf', at, {
        x: point.x + side * 2, y: point.y + side,
        angle: angle + side * (.76 + r() * .24),
        length, width: length * (.38 + r() * .13),
        color: side < 0 ? colors.moss : (leafPairs % 2 ? colors.blue : colors.moss),
        opacity: .60 + r() * .12,
        morphology: r() < .5 ? 'pointed' : 'round',
      });
    }
  }

  function reset(nextSeed = currentSeed ?? seed) {
    currentSeed = normalizeSeed(nextSeed);
    pending = []; committed = []; seen = new Set();
    events = leafPairs = flowerCount = frames = serial = support = 0;
    lastAt = 0; wetUntil = -Infinity; lastWash = undefined; budPoint = undefined; disposed = false; sealed = false; cpu.length = 0;
    completed.A.clear(); completed.B.clear();
    const r = stream(currentSeed, 'composition', 'layout');
    const dx = (r() - .5) * 42, dy = (r() - .5) * 32;
    const skew = (r() - .5) * .13;
    const point = (x, y) => ({ x: x + dx + (y - 375) * skew, y: y + dy });
    regions = {
      A: [point(245, 545), point(344, 494), point(409, 424), point(448, 345), point(552, 281)],
      B: [point(552, 500), point(630, 470), point(688, 402), point(715, 360)],
      echo: point(715, 532),
    };
    const a = regions.A[0], b = regions.A[1], angle = angleBetween(a, b);
    baseMarks = [
      { id: `${currentSeed}:initial-sweep`, kind: 'stroke', x: a.x - 28, y: a.y + 14, angle, length: 111, width: 1.8, color: colors.graphite, opacity: .36,
        path: [a.x - 28, a.y + 14, a.x + 5, a.y + 5, b.x - 35, b.y + 8, b.x - 4, b.y + 2] },
      { id: `${currentSeed}:initial-stain`, kind: 'wash', x: b.x - 30, y: b.y + 11, angle: -.3, length: 112, width: 44, color: colors.blue, opacity: .50 },
      { id: `${currentSeed}:initial-glyph`, kind: 'glyph', glyphKind: 'pulse', x: a.x - 8, y: a.y - 33, length: 36, color: colors.blue, opacity: 1.1 },
      { id: `${currentSeed}:initial-grain`, kind: 'grain', x: b.x - 45, y: b.y + 26, angle: -.6, length: 26, width: 8, color: colors.graphite, opacity: .14 },
    ];
    const paper = stream(currentSeed, 'pigment', 'paper');
    paperDots = Array.from({ length: 1700 }, () => ({ x: paper() * DESIGN_W, y: paper() * DESIGN_H, size: .35 + paper() * .35 }));
    history.width = Math.max(1, canvas.width); history.height = Math.max(1, canvas.height);
    fillPaper();
  }

  function feed(event, at, state = {}) {
    if (disposed || !Number.isFinite(at) || event.id?.startsWith('join:') || event.gesture === 'end') return;
    const occurrence = state.occurrenceId ?? `${event.id}:${at}`;
    if (seen.has(occurrence)) return;
    seen.add(occurrence); sizeHistory(); settle(at);
    events++;
    const family = state.motifFamily === 'B' ? 'B' : 'A';
    const statement = Math.max(1, state.statement ?? 1);
    const note = state.noteIndex ?? 0;
    const points = regions[family];
    const segment = Math.min(points.length - 2, statement - 1);
    const a = points[segment], b = points[segment + 1];
    const point = mix(a, b, note === 0 ? .25 : note === 1 ? .62 : .88);
    const angle = angleBetween(a, b);
    const r = stream(currentSeed, 'pigment', occurrence);

    if (event.layer === 'pulse') {
      if (note === 0) {
        curvedStroke(a, b, at, occurrence, statement === 5 ? .26 : family === 'A' ? .55 : .42,
          statement % 3 === 0 ? colors.blue : colors.moss, family === 'A' ? 3.3 : 2.4);
        if (statement <= 2) notation('pulse', a, at, occurrence, statement === 1 ? colors.blue : colors.graphite);
      } else {
        add('wash', at, { x: point.x, y: point.y, angle,
          length: 30 + event.velocity * 27, width: 12 + r() * 11,
          color: note === 1 ? colors.moss : colors.blue, opacity: family === 'A' ? .35 : .30 });
      }

      if (state.closesStatement && !completed[family].has(statement)) {
        completed[family].add(statement);
        const count = completed[family].size;
        if (family === 'B' && count === 1) {
          // A remembered curve returns once, in a small distant notation region.
          const echo = regions.echo;
          curvedStroke(echo, { x: echo.x + 43, y: echo.y - 14 }, at, 'remembered-curve', .28, colors.graphite, 1.1);
          notation('echo', echo, at, occurrence);
        }
        if (family === 'A' && count === 3) {
          leafPair(regions.A[2], angleBetween(regions.A[2], regions.A[3]), at, 'first-leaf-pair');
        }
        if (family === 'A' && count === 4) {
          leafPair(regions.A[3], angleBetween(regions.A[3], regions.A[4]), at, 'upper-leaf-pair', .92);
          leafPair(mix(regions.A[3], regions.A[4], .57), angle, at, 'tip-leaf-pair', .75);
          budPoint = { ...regions.A[4] };
          add('bud', at, { ...budPoint, angle: angle - .12, length: 12, width: 8, color: colors.blush, opacity: .64 });
        }
        if (family === 'B' && count === 3) {
          leafPair(regions.B[2], angleBetween(regions.B[2], regions.B[3]), at, 'secondary-leaf-pair', .83);
        }
        if (family === 'A' && count === 5 && budPoint && support >= 3 && flowerCount === 0) {
          flowerCount++;
          add('flower', at, { ...budPoint, angle: -.3 + r() * .6, length: 47, width: 43,
            color: colors.blush, opacity: .70 });
          notation('bloom', { x: budPoint.x + 14, y: budPoint.y - 11 }, at, occurrence, colors.blue);
        }
      }
    } else if (event.layer === 'body') {
      support++;
      const index = Math.min(3, Math.max(0, completed.A.size - 1));
      const position = mix(regions.A[index], regions.A[index + 1], .58);
      add('wash', at, { ...position, angle: angleBetween(regions.A[index], regions.A[index + 1]),
        length: 54 + r() * 29, width: 22 + r() * 15,
        color: support % 3 === 0 ? colors.lemon : support % 2 === 0 ? colors.blue : colors.moss, opacity: .30 + r() * .06 });
      if (support === 4) {
        // A single pale connection ties the smaller region into the score.
        curvedStroke(regions.A[2], regions.B[1], at, 'cross-region-connection', .20, colors.moss, 1.2);
      }
    } else if (event.layer === 'grain') {
      add('grain', at, { ...point, angle, length: 19 + r() * 15, width: 5 + r() * 8,
        color: statement % 2 ? colors.graphite : colors.blue, opacity: .38 });
    } else if (event.layer === 'air') {
      // Air only affects recent wet pigment: no particle, old-mark drift or new organism.
      const fresh = lastWash && at - lastWash.born >= 0 && at - lastWash.born < 1.5 ? lastWash : undefined;
      if (fresh) {
        add('wash', at, { x: fresh.x, y: fresh.y, angle: fresh.angle - .03,
          length: fresh.length * 1.08, width: fresh.width * 1.04,
          color: fresh.color, opacity: .065, duration: .9 });
        wetUntil = Math.max(wetUntil, at + .9);
      }
    }
  }

  function draw(at = lastAt, reduced = reducedMotion) {
    if (disposed) return false;
    const started = performance.now();
    lastAt = Math.max(0, Number.isFinite(at) ? at : lastAt);
    sizeHistory(); settle(lastAt, reduced);
    if (!sealed && lastAt >= 60 && pending.length === 0) {
      // This fixed-duration study consolidates its final print exactly once.
      // A fresh canonical batch removes backend rounding from earlier live flushes.
      // This is not per-frame history replay or a long-session aging policy.
      history.width = Math.max(1, canvas.width);
      history.height = Math.max(1, canvas.height);
      fillPaper();
      sealed = true;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(history, 0, 0);
    ctx.setTransform(canvas.width / DESIGN_W, 0, 0, canvas.height / DESIGN_H, 0, 0);
    for (const mark of pending) {
      const progress = reduced ? 1 : clamp((lastAt - mark.born) / mark.duration);
      if (progress > 0) drawOne(ctx, mark, progress);
    }
    frames++;
    cpu.push(performance.now() - started);
    if (cpu.length > 180) cpu.shift();
    return !reduced && (pending.length > 0 || lastAt < wetUntil);
  }

  function statistics() {
    const sorted = cpu.slice().sort((a, b) => a - b);
    return {
      seed: currentSeed, time: lastAt, eventCount: events, committedMarkCount: committed.length + baseMarks.length,
      activeMarkCount: pending.length, leafPairs, flowerCount, frames,
      rasterBytes: (canvas.width * canvas.height + history.width * history.height) * 4,
      cachedBrushBytes: 0, canvasWidth: canvas.width, canvasHeight: canvas.height,
      drawCpuP50: sorted[Math.floor(sorted.length * .5)] ?? 0,
      drawCpuP95: sorted[Math.floor(sorted.length * .95)] ?? 0,
      statements: { A: completed.A.size, B: completed.B.size },
      fixtureDuration: 60, checkpointOnly: true, sealed, sealCount: sealed ? 1 : 0,
    };
  }
  reset(seed);
  return {
    reset, feed, draw, statistics,
    // Explicit debug inspection only; normal drawing never scans old marks.
    inspect: () => structuredClone({regions, baseMarks, paperDots, marks:[...committed, ...pending]}),
    exportPrint: () => new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed.')), 'image/png')),
    dispose() {
      disposed = true; pending = []; committed = []; seen.clear(); cpu.length = 0;
      baseMarks = []; paperDots = []; lastWash = undefined; history.width = history.height = 0;
    },
  };
}
