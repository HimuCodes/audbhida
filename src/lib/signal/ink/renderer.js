import { stream, normalizeSeed } from '../prng.ts';
import { paintMark, flowerPetalCount } from './pigment.js';
import { blueSpring } from './palettes.js';
import { paintGlyph } from './glyphs.js';

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const angleBetween = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const colorMix = (a, b, amount) => {
  const parts = value => [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
  const aa = parts(a), bb = parts(b);
  return '#' + aa.map((n, i) => Math.round(n + (bb[i] - n) * amount).toString(16).padStart(2, '0')).join('');
};

/** Isolated one-minute ink study. Decisions enter through events, never frames. */
export function createLivingInk(canvas, { seed = '73F2', reducedMotion = false, projection = 'desktop' } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  // The live history stays GPU backed so every frame is a cheap blit. The
  // canonical sixty second print is rendered once onto a fresh software
  // surface, so a cold page load and a warm replay rasterise the identical
  // mark list instead of a reused GPU texture.
  let history = document.createElement('canvas');
  let dry = history.getContext('2d', { alpha: false });
  if (!ctx || !dry) throw new Error('Canvas2D is unavailable.');
  const compact = projection === 'mobile', projectWidth = compact ? 750 : 1000, projectHeight = compact ? 1000 : 750;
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
  let disposed = false, sealed = false, serial = 0, support = 0;
  let wetUntil = -Infinity, lastWash, mainBud, companionBud, offshootBud, companionBloom, mainBloom, offshootBloom, eventAddress;
  let afterimageCount = 0, flowerAfterimageCount = 0, branchCount = 1, airOffset = { x: 0, y: 0 };
  let constraintCount = 0, activeConstraint;
  const completed = { A: new Set(), B: new Set(), C: new Set() };
  const reachedNodes = new Set();
  const gestureReferences = new Map(), leafReferences = new Map(), buds = new Map(), inputIds = new Set();
  const cpu = [];

  function designTransform(context) {
    context.setTransform(history.width / projectWidth, 0, 0, history.height / projectHeight, 0, 0);
  }
  function drawOne(context, mark, progress = 1) {
    if (mark.kind === 'glyph') {
      const age = clamp(progress) * mark.duration;
      const pingDuration = Math.min(mark.pingDuration ?? 1, Math.max(.05, mark.duration * .65));
      const wet = age <= pingDuration
        ? .84 + .16 * Math.sin(Math.PI * age / pingDuration)
        : clamp((mark.duration - age) / (mark.duration - pingDuration));
      const alpha = mark.opacity * (.16 + .84 * wet);
      const color = colorMix(mark.color, mark.dryColor ?? colors.graphite, clamp(age / Math.max(.01, pingDuration + .7)));
      paintGlyph(context, mark.glyphKind, mark.x, mark.y, mark.length, alpha, color);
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
  function freshHistory(software = false) {
    const surface = document.createElement('canvas');
    surface.width = Math.max(1, canvas.width);
    surface.height = Math.max(1, canvas.height);
    const context = surface.getContext('2d', { alpha: false, ...(software ? { willReadFrequently: true } : {}) });
    if (!context) throw new Error('Canvas2D is unavailable.');
    history = surface; dry = context;
    return context;
  }
  function sizeHistory() {
    if (history.width === canvas.width && history.height === canvas.height) return;
    freshHistory(); fillPaper();
  }
  function settle(at, immediate = false) {
    while (pending.length && (immediate || at >= pending[0].born + pending[0].duration)) {
      const mark = pending.shift();
      designTransform(dry); drawOne(dry, mark); committed.push(mark);
    }
  }
  function add(kind, at, fields) {
    const id = `${currentSeed}:mark:${serial++}`;
    const mark = {
      id, sourceId: id, sourceEvent: eventAddress, kind, born: at, exposure: 'current',
      duration: kind === 'flower' ? 2 : kind === 'wash' ? 1.5 : kind === 'glyph' ? 2.4 : kind === 'grain' ? .45 : 1,
      x: 0, y: 0, angle: 0, length: 30, width: 2,
      color: colors.graphite, opacity: .35, ...fields,
    };
    if (kind === 'flower') mark.petalCount = flowerPetalCount(mark);
    pending.push(mark);
    if (kind === 'wash') lastWash = mark;
    return mark;
  }
  function curvedStroke(a, b, at, address, opacity = .4, color = colors.moss, width = 2.2, metadata = {}) {
    const r = stream(currentSeed, 'brush', address);
    const angle = angleBetween(a, b), length = distance(a, b);
    const normal = { x: -Math.sin(angle), y: Math.cos(angle) };
    const bow = (r() - .5) * 24;
    const p1 = mix(a, b, .33), p2 = mix(a, b, .72);
    return add('stroke', at, {
      x: a.x, y: a.y, angle, length, width, opacity, color,
      path: [a.x, a.y, p1.x + normal.x * bow, p1.y + normal.y * bow, p2.x + normal.x * bow, p2.y + normal.y * bow, b.x, b.y],
      ...metadata,
    });
  }
  function notation(kind, point, at, address, fields = {}) {
    const r = stream(currentSeed, 'glyph', address);
    return add('glyph', at, {
      glyphKind: kind, x: point.x + 12 + r() * 7, y: point.y - 14 - r() * 7,
      length: compact ? 34 + r() * 5 : 35 + r() * 6, width: 1, opacity: .94,
      color: colors.blue, dryColor: colors.graphite, pingDuration: .6 + r() * .8,
      anchor: { x: point.x, y: point.y },
      ...(['branch', 'bloom'].includes(fields.role) ? { opacity: 1.08 } : {}), ...fields,
    });
  }
  function leafPair(point, angle, at, address, scale = 1, family = 'A') {
    const r = stream(currentSeed, 'botany', address), marks = [];
    leafPairs++;
    for (const side of [-1, 1]) {
      const length = (39 + r() * 12) * scale;
      marks.push(add('leaf', at, {
        x: point.x + side * 2, y: point.y + side,
        angle: angle + side * (.76 + r() * .24), length, width: length * (.38 + r() * .13),
        color: side < 0 ? colors.moss : (leafPairs % 2 ? colors.blue : colors.moss),
        opacity: .62 + r() * .12, branchFamily: family, attachment: { x: point.x, y: point.y },
      }));
    }
    leafReferences.set(address, marks[0]);
    return marks;
  }

  // Only recurrence calls this. The donor remains a real earlier mark with the
  // same addressed brush morphology; offsets are chosen once at the event.
  function afterimage(source, at, address, tier = 'recent', target, scale = 1) {
    if (!source || source.born >= at || afterimageCount >= 10 || source.kind === 'glyph') return;
    const floral = source.kind === 'flower';
    if (floral && flowerAfterimageCount >= 4) return;
    const r = stream(currentSeed, 'memory-exposure', address);
    const offset = floral ? (tier === 'ghost' ? 28 : 17) : (tier === 'ghost' ? 9 : 4);
    const dx = (r() < .5 ? -1 : 1) * (offset + r() * (floral ? 10 : 4)) + airOffset.x;
    const dy = (r() - .5) * offset * 1.6 + airOffset.y;
    const rotation = floral ? (r() < .5 ? -1 : 1) * (.14 + r() * .2) : 0;
    const x = (target?.x ?? source.x) + dx, y = (target?.y ?? source.y) + dy;
    const { id, born, duration, kind, ...shape } = source;
    const fields = {
      ...shape, sourceId: source.sourceId ?? id, memoryOf: id, memoryTier: tier, exposure: tier,
      x, y, angle: (source.angle ?? 0) + rotation, length: source.length * scale, width: source.width * scale,
      duration: 1.6, sourceBorn: born, sourceEvent: eventAddress, sourceEventOf: source.sourceEvent, recurrence: address,
    };
    if (source.path) fields.path = source.path.map((value, i) => i % 2
      ? y + (value - source.y) * scale : x + (value - source.x) * scale);
    afterimageCount++;
    if (kind === 'flower') flowerAfterimageCount++;
    return add(kind, at, fields);
  }

  function nudgeAt(at) {
    if (!activeConstraint || at < activeConstraint.at || at - activeConstraint.at > 5 || activeConstraint.remaining <= 0) return;
    activeConstraint.remaining--;
    return { x: activeConstraint.x, y: activeConstraint.y, strength: .09 };
  }
  function nudgePoint(point, influence, maximum = 17) {
    if (!influence) return point;
    const dx = (influence.x - point.x) * influence.strength, dy = (influence.y - point.y) * influence.strength;
    const scale = Math.min(1, maximum / Math.max(1, Math.hypot(dx, dy)));
    return { x: point.x + dx * scale, y: point.y + dy * scale };
  }

  function reset(nextSeed = currentSeed ?? seed) {
    currentSeed = normalizeSeed(nextSeed);
    pending = []; committed = []; seen = new Set();
    events = leafPairs = flowerCount = frames = serial = support = 0;
    afterimageCount = flowerAfterimageCount = constraintCount = 0; branchCount = 1;
    lastAt = 0; wetUntil = -Infinity; lastWash = mainBud = companionBud = offshootBud = companionBloom = mainBloom = offshootBloom = eventAddress = undefined;
    activeConstraint = undefined; airOffset = { x: 0, y: 0 }; disposed = false; sealed = false; cpu.length = 0;
    completed.A.clear(); completed.B.clear(); completed.C.clear(); reachedNodes.clear(); gestureReferences.clear(); leafReferences.clear(); buds.clear(); inputIds.clear();
    const r = stream(currentSeed, 'composition', 'layout');
    const dx = (r() - .5) * 42, dy = (r() - .5) * 32, skew = (r() - .5) * .13;
    const point = (x, y) => {
      const xx = 440 + (x - 440) * 1.15 + dx + (y - 375) * skew;
      const yy = 420 + (y - 420) * 1.15 + dy;
      return compact
        ? { x: 155 + (xx - 220) * .94, y: 250 + (yy - 260) * 1.75 }
        : { x: xx, y: yy };
    };
    const A = [point(245, 545), point(344, 494), point(409, 424), point(448, 345), point(552, 281)];
    regions = {
      A, B: [A[2], point(541, 427), point(627, 370), point(678, 335)],
      C: [A[3], point(386, 291), point(355, 283)],
      echo: point(695, 540),
    };
    const a = A[0], b = A[1], angle = angleBetween(a, b);
    baseMarks = [
      { id: `${currentSeed}:initial-sweep`, sourceId: `${currentSeed}:initial-sweep`, kind: 'stroke', exposure: 'current',
        x: a.x - 28, y: a.y + 14, angle, length: 122, width: 1.8, color: colors.graphite, opacity: .36,
        path: [a.x - 28, a.y + 14, a.x + 5, a.y + 5, b.x - 35, b.y + 8, b.x - 4, b.y + 2] },
      { id: `${currentSeed}:initial-stain`, sourceId: `${currentSeed}:initial-stain`, kind: 'wash', exposure: 'current',
        x: b.x - 30, y: b.y + 11, angle: -.3, length: 116, width: 46, color: colors.blue, opacity: .50 },
      { id: `${currentSeed}:initial-glyph`, kind: 'glyph', glyphKind: 'pulse', x: a.x - 8, y: a.y - 33,
        length: 38, color: colors.blue, dryColor: colors.graphite, opacity: 1.35, duration: 2.4 },
      { id: `${currentSeed}:initial-grain`, sourceId: `${currentSeed}:initial-grain`, kind: 'grain', exposure: 'current',
        x: b.x - 45, y: b.y + 26, angle: -.6, length: 26, width: 8, color: colors.graphite, opacity: .14 },
    ];
    const paper = stream(currentSeed, 'pigment', 'paper');
    paperDots = Array.from({ length: 1700 }, () => ({ x: paper() * projectWidth, y: paper() * projectHeight, size: .35 + paper() * .35 }));
    freshHistory(); fillPaper();
  }

  function feed(event, at, state = {}) {
    if (disposed || !Number.isFinite(at) || event.id?.startsWith('join:') || event.gesture === 'end') return;
    const occurrence = state.occurrenceId ?? `${event.id}:${at}`;
    if (seen.has(occurrence)) return;
    seen.add(occurrence); sizeHistory(); settle(at); events++;
    eventAddress = occurrence;
    const family = ['B', 'C'].includes(state.motifFamily) ? state.motifFamily : 'A';
    const statement = Math.max(1, state.statement ?? 1), note = state.noteIndex ?? 0;
    const points = regions[family], segment = Math.min(points.length - 2, statement - 1);
    const a = points[segment], b = points[segment + 1];
    const influence = event.layer === 'pulse' || event.layer === 'body' ? nudgeAt(at) : undefined;
    // A reached growth node is also the attachment for its existing organs.
    // Constraints can steer a future node, never pull an old stem away from it.
    if (influence && event.layer === 'pulse' && note === 0 && !reachedNodes.has(b)) Object.assign(b, nudgePoint(b, influence));
    const point = nudgePoint(mix(a, b, note === 0 ? .25 : note === 1 ? .62 : .88), influence, 12);
    const angle = angleBetween(a, b), r = stream(currentSeed, 'pigment', occurrence);

    if (event.layer === 'pulse') {
      if (note === 0) {
        reachedNodes.add(a); reachedNodes.add(b);
        const parentFamily = family !== 'A' && statement === 1 ? 'A' : family;
        const parentNode = family === 'B' && statement === 1 ? 2 : family === 'C' && statement === 1 ? 3 : segment;
        const mark = curvedStroke(a, b, at, occurrence, statement === 5 ? .26 : family === 'A' ? .55 : .42,
          statement % 3 === 0 ? colors.blue : colors.moss, family === 'A' ? 3.3 : 2.4,
          { branchFamily: family, parentFamily, parentNode, nodeIndex: segment + 1 });
        gestureReferences.set(`${family}:${statement}`, mark);
        if (statement <= 2) notation('pulse', a, at, occurrence, { role: 'origin' });
        if (family !== 'A' && statement === 1) {
          branchCount++;
          notation('vector', a, at, occurrence + ':branch', { role: 'branch', branchFamily: family, parentFamily, parentNode });
        }
        if (family === 'B' && statement === 3 && !companionBud) {
          // The terminal bud follows the stroke that first reaches this node.
          companionBud = add('bud', at, { ...regions.B[3], angle, length: 13, width: 9,
            color: colors.blush, opacity: .61, branchFamily: 'B', nodeIndex: 3 });
          buds.set('companion', companionBud);
        }
      } else {
        add('wash', at, { x: point.x, y: point.y, angle,
          length: 30 + event.velocity * 27, width: 12 + r() * 11,
          color: note === 1 ? colors.moss : colors.blue, opacity: family === 'A' ? .35 : .30 });
      }
      if (state.closesStatement && !completed[family].has(statement)) {
        completed[family].add(statement);
        const count = completed[family].size;
        const reference = state.memoryOf && gestureReferences.get(`${state.memoryOf.family}:${state.memoryOf.statement}`);
        if (family === 'A' && count === 2) {
          afterimage(reference, at, 'A-return-2', 'recent');
          notation('echo', point, at, occurrence + ':echo', { role: 'echo' });
        }
        if (family === 'B' && count === 1) {
          afterimage(reference, at, 'B-remembers-A', 'ghost', regions.echo, .48);
          notation('echo', regions.echo, at, occurrence + ':echo', { role: 'echo' });
        }
        if (family === 'A' && count === 3) {
          afterimage(reference, at, 'A-return-3', 'ghost');
          leafPair(regions.A[2], angleBetween(regions.A[2], regions.A[3]), at, 'first-leaf-pair');
          notation('relay', regions.A[2], at, occurrence + ':life', { role: 'branch' });
        }
        if (family === 'B' && count === 2) {
          afterimage(reference, at, 'B-return-2', 'recent');
          const retained = add('bud', at, { ...regions.B[2], angle: angleBetween(regions.B[1], regions.B[2]),
            length: 12, width: 8, color: colors.blush, opacity: .54, branchFamily: 'B', nodeIndex: 2, stage: 'unresolved' });
          buds.set('unresolved', retained);
        }
        if (family === 'A' && count === 4) {
          afterimage(leafReferences.get('first-leaf-pair'), at, 'A-remembers-leaf', 'recent');
          leafPair(regions.A[3], angleBetween(regions.A[3], regions.A[4]), at, 'upper-leaf-pair', .94);
          mainBud = add('bud', at, { ...regions.A[4], angle: angle - .12,
            length: 14, width: 9, color: colors.blush, opacity: .64, branchFamily: 'A', nodeIndex: 4 });
          buds.set('main', mainBud);
          notation('echo', regions.A[3], at, occurrence + ':echo', { role: 'echo' });
        }
        if (family === 'B' && count === 3) {
          afterimage(leafReferences.get('first-leaf-pair'), at, 'B-remembers-leaf', 'ghost',
            { x: regions.B[2].x - 5, y: regions.B[2].y + 13 }, .77);
          leafPair(regions.B[2], angleBetween(regions.B[2], regions.B[3]), at, 'secondary-leaf-pair', .82, 'B');
          if (companionBud && !companionBloom) {
            companionBloom = add('flower', at, { ...regions.B[3], angle: -.24, length: compact ? 50 : 52, width: compact ? 47 : 49,
              color: colors.blush, opacity: .76, branchFamily: 'B', nodeIndex: 3, growsFrom: companionBud.id, flowerRole: 'companion' });
            flowerCount++; buds.delete('companion');
            notation('bloom', regions.B[3], at, occurrence + ':bloom', { role: 'bloom', branchFamily: 'B', nodeIndex: 3 });
          }
        }
        if (family === 'A' && count === 5 && mainBud && support >= 3 && !mainBloom) {
          afterimage(companionBloom, at, 'companion-petal-dissolves', 'ghost', undefined, 1.16);
          afterimage(companionBloom, at, 'companion-petal-return', 'recent', undefined, 1.04);
          mainBloom = add('flower', at, { ...regions.A[4], angle: -.3 + r() * .6,
            length: compact ? 100.5 : 105, width: compact ? 93 : 97.5,
            color: colors.blush, opacity: .86, branchFamily: 'A', nodeIndex: 4, growsFrom: mainBud.id, flowerRole: 'main' });
          flowerCount++; buds.delete('main');
          notation('bloom', regions.A[4], at, occurrence, { role: 'bloom', branchFamily: 'A', nodeIndex: 4 });
        }
        if (family === 'C' && count === 1) {
          leafPair(regions.C[1], angleBetween(regions.C[0], regions.C[1]), at, 'offshoot-leaf-pair', .61, 'C');
          notation('relay', regions.C[1], at, occurrence + ':life', { role: 'branch', branchFamily: 'C', nodeIndex: 1 });
        }
        if (family === 'C' && count === 2) {
          offshootBud = add('bud', at, { ...regions.C[2], angle: angleBetween(regions.C[1], regions.C[2]),
            length: 13, width: 9, color: colors.blush, opacity: .65, branchFamily: 'C', nodeIndex: 2 });
          buds.set('offshoot', offshootBud);
        }
        if (family === 'C' && count === 3 && offshootBud && !offshootBloom) {
          afterimage(mainBloom, at, 'main-petal-return', 'recent', undefined, 1.02);
          afterimage(mainBloom, at, 'main-petal-dissolves', 'ghost', undefined, 1.14);
          offshootBloom = add('flower', at, { ...regions.C[2], angle: -2.5 + r() * .3, length: compact ? 51 : 54, width: compact ? 47 : 50,
            color: colors.blush, opacity: .80, opening: .58, branchFamily: 'C', nodeIndex: 2, growsFrom: offshootBud.id, flowerRole: 'offshoot' });
          flowerCount++; buds.delete('offshoot');
          notation('bloom', regions.C[2], at, occurrence + ':bloom', { role: 'bloom', branchFamily: 'C', nodeIndex: 2 });
        }
      }
    } else if (event.layer === 'body') {
      support++;
      const index = Math.min(3, Math.max(0, completed.A.size - 1));
      const position = nudgePoint(mix(regions.A[index], regions.A[index + 1], .58), influence);
      add('wash', at, { ...position, angle: angleBetween(regions.A[index], regions.A[index + 1]),
        length: 54 + r() * 29, width: 22 + r() * 15,
        color: support % 3 === 0 ? colors.lemon : support % 2 === 0 ? colors.blue : colors.moss, opacity: .30 + r() * .06 });
    } else if (event.layer === 'grain') {
      add('grain', at, { ...point, angle, length: 19 + r() * 15, width: 5 + r() * 8,
        color: statement % 2 ? colors.graphite : colors.blue, opacity: .38 });
    } else if (event.layer === 'air') {
      airOffset = { x: (r() - .5) * 4, y: (r() - .5) * 3 };
      const fresh = lastWash && at - lastWash.born >= 0 && at - lastWash.born < 1.5 ? lastWash : undefined;
      if (fresh) {
        add('wash', at, { x: fresh.x, y: fresh.y, angle: fresh.angle - .03,
          length: fresh.length * 1.08, width: fresh.width * 1.04,
          color: fresh.color, opacity: .065, duration: .9 });
        wetUntil = Math.max(wetUntil, at + .9);
      }
    }
    eventAddress = undefined;
  }

  function constrain(record) {
    if (disposed || !record || !Number.isFinite(record.at) || inputIds.has(record.id)) return;
    inputIds.add(record.id); sizeHistory(); settle(record.at); constraintCount++;
    activeConstraint = { id: record.id, x: clamp(record.x) * projectWidth, y: clamp(record.y) * projectHeight, at: record.at, remaining: 3 };
    notation('anchor', activeConstraint, record.at, record.id,
      { x: activeConstraint.x, y: activeConstraint.y, role: 'constraint', sourceEvent: record.id,
        // Live sessions keep growing past the study's one-minute arc, so the
        // anchor ping keeps a visible floor there; earlier times stay identical.
        duration: Math.max(.5, Math.min(2.4, 60 - record.at)) });
  }

  function draw(at = lastAt, reduced = reducedMotion) {
    if (disposed) return false;
    const started = performance.now();
    lastAt = Math.max(0, Number.isFinite(at) ? at : lastAt);
    sizeHistory(); settle(lastAt, reduced);
    if (!sealed && lastAt >= 60 && pending.length === 0) {
      // One canonical final-print batch for this fixed-duration study only.
      // A fresh software surface keeps the settled print bit identical for a
      // direct seek, a paced replay and a reduced-motion commit.
      freshHistory(true); fillPaper(); sealed = true;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(history, 0, 0);
    ctx.setTransform(canvas.width / projectWidth, 0, 0, canvas.height / projectHeight, 0, 0);
    for (const mark of pending) {
      const progress = reduced ? 1 : clamp((lastAt - mark.born) / mark.duration);
      if (progress > 0 || mark.role === 'constraint') drawOne(ctx, mark, progress);
    }
    frames++; cpu.push(performance.now() - started); if (cpu.length > 180) cpu.shift();
    return !reduced && (pending.length > 0 || lastAt < wetUntil);
  }

  function statistics() {
    const sorted = cpu.slice().sort((a, b) => a - b);
    return {
      seed: currentSeed, time: lastAt, eventCount: events, committedMarkCount: committed.length + baseMarks.length,
      activeMarkCount: pending.length, leafPairs, flowerCount, budCount: buds.size, branchCount,
      afterimageCount, flowerAfterimageCount, constraintCount, frames,
      bloomHierarchy: { main: mainBloom ? 1 : 0, companion: companionBloom ? 1 : 0, offshoot: offshootBloom ? 1 : 0 },
      projection: compact ? 'mobile' : 'desktop', logicalWidth: projectWidth, logicalHeight: projectHeight,
      attachmentError: Math.max(distance(regions.A[2], regions.B[0]), distance(regions.A[3], regions.C[0])),
      rasterBytes: (canvas.width * canvas.height + history.width * history.height) * 4,
      cachedBrushBytes: 0, canvasWidth: canvas.width, canvasHeight: canvas.height,
      drawCpuP50: sorted[Math.floor(sorted.length * .5)] ?? 0, drawCpuP95: sorted[Math.floor(sorted.length * .95)] ?? 0,
      statements: { A: completed.A.size, B: completed.B.size, C: completed.C.size },
      sealed, sealCount: sealed ? 1 : 0,
    };
  }
  reset(seed);
  return {
    reset, feed, draw, constrain, statistics,
    inspect: () => structuredClone({
      regions, baseMarks, paperDots, marks: [...committed, ...pending],
      attachments: {
        B: { parentFamily: 'A', parentNode: 2, point: regions.B[0] },
        C: { parentFamily: 'A', parentNode: 3, point: regions.C[0] },
      },
      constraint: activeConstraint,
    }),
    exportPrint: () => new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed.')), 'image/png')),
    dispose() {
      disposed = true; pending = []; committed = []; seen.clear(); cpu.length = 0;
      baseMarks = []; paperDots = []; lastWash = activeConstraint = undefined;
      reachedNodes.clear(); gestureReferences.clear(); leafReferences.clear(); buds.clear(); inputIds.clear(); history.width = history.height = 0;
    },
  };
}
