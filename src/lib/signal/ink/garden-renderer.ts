import { branchCurve } from '../curves.ts';
import { growthProgress, type GardenState } from '../garden.ts';
import type { LivingGlyph } from '../glyph-events.ts';
import { canonicalGlyphs, type GlyphPrimitive } from '../glyph-source.ts';
import { stream } from '../prng.ts';
import { paintMark } from './pigment.js';
import { paintGlyph } from './glyphs.js';
import { blueSpring } from './palettes.js';
import { inkProjection, type InkPoint } from './projection.ts';
import type { createInkGarden, InkOrgan, InkRun } from './model.ts';

type InkGarden = ReturnType<typeof createInkGarden>;
type Projection = ReturnType<typeof inkProjection>;
type PaintRecord = {
  id: string; sourceId: string; kind: InkOrgan['kind'] | 'stroke';
  born: number; duration: number; visibleAt?: number; node?: number; x: number; y: number; angle: number;
  length: number; width: number; color: string; opacity: number;
  exposure?: 'current' | 'recent' | 'ghost'; paths?: number[][];
  reveal?: number; detail?: number; run?: InkRun; lengths?: number[];
  flowerKind?: InkOrgan['flowerKind']; opening?: number; life?: number;
  /** Concentration of a selected head. Unspecified marks keep the reviewed value of 1. */
  focus?: number;
  botanical?: boolean;
};
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Presentation-only decay: the remembered donor and its cached pigment stay immutable. */
export function inkMemoryOpacity(mark: { born: number; life?: number }, at: number): number {
  const age = at - mark.born;
  if (age < 0) return 0;
  if (!mark.life) return 1;
  return Math.min(1, age / .8) * Math.pow(1 - clamp(age / mark.life), 1.8);
}

/** This is the actual curve shown by the painter, including its stored tangent. */
export function inkRunPaths(run: InkRun, garden: GardenState, project: (point: InkPoint) => InkPoint): number[][] {
  return run.nodes.slice(1).flatMap(index => {
    const node = garden.nodes[index];
    if (!node || node.parent === null || !garden.nodes[node.parent]) return [];
    const curve = branchCurve(garden.nodes[node.parent], node);
    const points = [curve.start, curve.c1, curve.c2, curve.end].map(project);
    return [points.flatMap(point => [point.x, point.y])];
  });
}
function projectedLength(path: number[]) {
  let length = 0, px = path[0], py = path[1];
  for (let i = 1; i <= 8; i++) {
    const t = i / 8, u = 1 - t;
    const x = u ** 3 * path[0] + 3 * u * u * t * path[2] + 3 * u * t * t * path[4] + t ** 3 * path[6];
    const y = u ** 3 * path[1] + 3 * u * u * t * path[3] + 3 * u * t * t * path[5] + t ** 3 * path[7];
    length += Math.hypot(x - px, y - py); px = x; py = y;
  }
  return Math.max(.001, length);
}
function curveLength(garden: GardenState, from: number, to: number) {
  const a = garden.nodes[from], b = garden.nodes[to];
  if (!a || !b) return 0;
  let length = 0, previous: InkPoint = a;
  for (let i = 1; i <= 8; i++) {
    const point = branchCurve(a, b, i / 8).end;
    length += Math.hypot(point.x - previous.x, point.y - previous.y); previous = point;
  }
  return length;
}

function visibleInkNode(garden: GardenState, index: number, at: number, reduced: boolean): InkPoint {
  const node = garden.nodes[index] ?? garden.nodes[0];
  if (node.parent === null || !garden.nodes[node.parent]) return node;
  const progress = reduced && !node.eventId.startsWith('seed:') ? 1 : growthProgress(node, at, reduced);
  return branchCurve(garden.nodes[node.parent], node, progress).end;
}

/** Glyphs sample the same cubic routes as pigment. Relay and gate retain their
 * deliberate discontinuity; anchors and sustained holds remain pinned. */
export function inkGlyphPoint(glyph: LivingGlyph, garden: GardenState, at: number, reduced = false, offset = 0): InkPoint {
  if (glyph.anchor) return glyph.anchor;
  const nodes = glyph.path.filter(index => {
    const node = garden.nodes[index];
    return node && (node.born <= at || reduced && !node.eventId.startsWith('seed:'));
  });
  if (!nodes.length) return garden.nodes[0] ?? { x: 65, y: 280 };
  if (nodes.length === 1) return visibleInkNode(garden, nodes[0], at, reduced);
  const age = Math.max(0, at - glyph.born - offset);
  let progress = reduced ? 1 : clamp(age / Math.max(.1, glyph.lifetime * .8));
  if (glyph.held) progress = .45;
  if (glyph.kind === 'gate') progress = .65;
  if (glyph.kind === 'relay') progress = progress < .5 ? 0 : 1;
  const lengths = nodes.slice(1).map((index, i) => curveLength(garden, nodes[i], index));
  const shown = lengths.map((length, i) => {
    const node = garden.nodes[nodes[i + 1]];
    return length * (reduced && !node.eventId.startsWith('seed:') ? 1 : growthProgress(node, at, reduced));
  });
  const total = shown.reduce((sum, length) => sum + length, 0);
  let remaining = progress * total;
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= shown[i] || i === lengths.length - 1) {
      return branchCurve(garden.nodes[nodes[i]], garden.nodes[nodes[i + 1]], clamp(remaining / Math.max(.001, lengths[i]))).end;
    }
    remaining -= shown[i];
  }
  return garden.nodes[nodes.at(-1)!];
}

const glyphPaths = new Map<string, Path2D>();
function drawPrimitive(ctx: CanvasRenderingContext2D, mark: GlyphPrimitive) {
  ctx.beginPath();
  if (mark.shape === 'rect') ctx.rect(mark.x!, mark.y!, mark.width!, mark.height!);
  else if (mark.shape === 'circle') ctx.arc(mark.cx!, mark.cy!, mark.r!, 0, Math.PI * 2);
  else {
    let path = glyphPaths.get(mark.d!);
    if (!path) { path = new Path2D(mark.d!); glyphPaths.set(mark.d!, path); }
    mark.fill ? ctx.fill(path) : ctx.stroke(path); return;
  }
  mark.fill ? ctx.fill() : ctx.stroke();
}
function organRecord(organ: InkOrgan, model: InkGarden, projection: Projection): PaintRecord | undefined {
  const anchor = organ.anchor ?? model.garden.nodes[organ.node];
  if (!anchor) return;
  const point = projection.point(anchor), direction = projection.point({ x: anchor.x + Math.cos(organ.angle), y: anchor.y + Math.sin(organ.angle) });
  return { ...organ, botanical: true, sourceId: organ.sourceId ?? `${model.seed}:${organ.id}`, x: point.x, y: point.y,
    angle: Math.atan2(direction.y - point.y, direction.x - point.x) };
}


/** Conservative pigment bounds in design units. Curves remain inside their
 * control hull; organ margins include dry brush shoulders and pooled pigment. */
function pigmentBounds(mark: PaintRecord) {
  if (mark.paths?.length) {
    const xs = mark.paths.flatMap(path => [path[0], path[2], path[4], path[6]]);
    const ys = mark.paths.flatMap(path => [path[1], path[3], path[5], path[7]]);
    const pad = Math.max(8, mark.width * 2 + 4);
    return { left: Math.min(...xs) - pad, top: Math.min(...ys) - pad,
      right: Math.max(...xs) + pad, bottom: Math.max(...ys) + pad };
  }
  const length = Math.abs(mark.length), width = Math.abs(mark.width);
  let left = -8, right = length + 8, top = -Math.max(width * 1.8, length * .2) - 8, bottom = -top;
  if (mark.kind === 'flower') { const radius = Math.max(length, width) + 8; left = top = -radius; right = bottom = radius; }
  else if (mark.kind === 'wash') { left = -length * .25 - 8; right = length * 1.2 + 8; top = -width - 8; bottom = width + 8; }
  const c = Math.cos(mark.angle), s = Math.sin(mark.angle);
  const corners = [[left, top], [right, top], [right, bottom], [left, bottom]]
    .map(([x, y]) => ({ x: mark.x + x * c - y * s, y: mark.y + x * s + y * c }));
  return { left: Math.min(...corners.map(p => p.x)), top: Math.min(...corners.map(p => p.y)),
    right: Math.max(...corners.map(p => p.x)), bottom: Math.max(...corners.map(p => p.y)) };
}

/** One bounded, reconstructible dry surface plus a wet/glyph overlay. Draw only
 * presents the model: no expiration, topology, random stream or lifecycle is
 * advanced by frames. A cold seek and paced playback therefore share a print. */
export function createInkGardenRenderer(painting: HTMLCanvasElement, model: InkGarden) {
  const sitePaper = (typeof getComputedStyle === 'function' && document.documentElement ? getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() : '') || '#fbfbfb';
  const ctx = painting.getContext('2d', { alpha: false });
  const dry = document.createElement('canvas'), dryCtx = dry.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!ctx || !dryCtx) throw new DOMException('Canvas2D is unavailable.', 'NotSupportedError');
  let disposed = false, geometryKey = '', dryKey = '', records: PaintRecord[] = [];
  let frames = 0, dryRebuilds = 0, activeMarks = 0, visibleGlyphs = 0, settledMarks = 0, visibleMarks = 0;
  const cpu: number[] = [];
  type Raster = { canvas: HTMLCanvasElement; x: number; y: number; bytes: number };
  const rasters = new Map<string, Raster>();
  let rasterBytes = 0, rasterBudget = 16 * 1024 * 1024, rasterScale = '';
  let cacheHits = 0, cacheMisses = 0, cacheEvictions = 0;
  function removeRaster(key: string) {
    const raster = rasters.get(key); if (!raster) return;
    raster.canvas.width = raster.canvas.height = 0; rasterBytes -= raster.bytes; rasters.delete(key);
  }
  function clearRasters() { for (const key of rasters.keys()) removeRaster(key); }
  function rasterKey(mark: PaintRecord) {
    return JSON.stringify([mark.sourceId, mark.kind, mark.x, mark.y, mark.angle,
      mark.length, mark.width, mark.color, mark.opacity, mark.exposure, mark.detail, mark.paths,
      mark.flowerKind, mark.opening, mark.reveal ?? 1]);
  }
  function raster(mark: PaintRecord, sx: number, sy: number): Raster {
    // Frame time and semantic revision never enter this key. A reinforcement
    // invalidates only the runs whose thickness changed; new organ generations
    // retain their own addressed morphology.
    const key = rasterKey(mark);
    const cached = rasters.get(key);
    if (cached) { rasters.delete(key); rasters.set(key, cached); cacheHits++; return cached; }
    cacheMisses++;
    const bounds = pigmentBounds(mark);
    const x = Math.max(0, Math.floor(bounds.left * sx) - 2), y = Math.max(0, Math.floor(bounds.top * sy) - 2);
    const right = Math.min(painting.width, Math.ceil(bounds.right * sx) + 2), bottom = Math.min(painting.height, Math.ceil(bounds.bottom * sy) + 2);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, right - x); canvas.height = Math.max(1, bottom - y);
    const context = canvas.getContext('2d', { alpha: true, willReadFrequently: true });
    if (!context) throw new DOMException('Canvas2D is unavailable.', 'NotSupportedError');
    // Integer backing offsets preserve the original subpixel phase. Software
    // source rasters give cold, paced and reduced prints the same pixel source.
    context.setTransform(sx, 0, 0, sy, -x, -y); paintMark(context, mark, 1, blueSpring);
    const result = { canvas, x, y, bytes: canvas.width * canvas.height * 4 };
    while (rasters.size && rasterBytes + result.bytes > rasterBudget) { removeRaster(rasters.keys().next().value!); cacheEvictions++; }
    if (result.bytes <= rasterBudget) { rasters.set(key, result); rasterBytes += result.bytes; }
    return result;
  }

  const paper = stream(model.seed, 'pigment', 'paper');
  const dots = Array.from({ length: 1700 }, () => ({ x: paper(), y: paper(), size: .35 + paper() * .35 }));
  function geometry(compact: boolean) {
    const key = `${model.revision}:${compact}`;
    if (key === geometryKey) return;
    geometryKey = key;
    const projection = inkProjection(compact ? 750 : 1000, compact ? 1000 : 750, compact);
    const stems: PaintRecord[] = model.runs.flatMap(run => {
      const paths = inkRunPaths(run, model.garden, projection.point);
      if (!paths.length) return [];
      const nodes = run.nodes.slice(1).map(index => model.garden.nodes[index]).filter(Boolean);
      const first = nodes[0], origin = { x: paths[0][0], y: paths[0][1] };
      const lengths = paths.map(projectedLength);
      const last = Math.max(run.born + run.duration, ...nodes.map(node => node.born + node.duration));
      const addressed = stream(model.seed, 'ink-run', run.id);
      return [{ id: run.id, sourceId: `${model.seed}:${run.id}`, kind: 'stroke' as const,
        born: run.born, duration: Math.max(.001, last - run.born + .5),
        x: origin.x, y: origin.y, angle: 0, length: lengths.reduce((sum, length) => sum + length, 0),
        width: Math.max(.85, nodes.reduce((sum, node) => sum + node.thickness, 0) / nodes.length * 1.22),
        color: first.trunk ? blueSpring.moss : addressed() < .22 ? blueSpring.blue : blueSpring.moss,
        opacity: first.trunk ? .76 : .59, paths, run, lengths, detail: 1 }];
    });
    // Underpainting stays under the connected stems; leaves, buds and heads
    // remain attached to graph nodes rather than accumulating at old marks.
    const under = [...model.afterimages, ...model.accents].map(organ => organRecord(organ, model, projection)).filter((mark): mark is PaintRecord => !!mark);
    const organs = model.organs.map(organ => organRecord(organ, model, projection)).filter((mark): mark is PaintRecord => !!mark);
    const echoes: PaintRecord[] = model.echoes.flatMap(echo => {
      const donor = stems.find(mark => mark.id === echo.runId);
      if (!donor?.paths) return [];
      const zero = projection.point({ x: 0, y: 0 });
      const offset = projection.point({ x: echo.dx, y: echo.dy });
      const dx = offset.x - zero.x, dy = offset.y - zero.y;
      return [{ ...donor, id: echo.id, born: echo.born, duration: .8, life: echo.life,
        opacity: echo.opacity, exposure: 'ghost' as const, detail: 0, run: undefined, lengths: undefined,
        x: donor.x + dx, y: donor.y + dy,
        paths: donor.paths.map(path => path.map((value, index) => value + (index % 2 ? dy : dx))) }];
    });
    records = [...under, ...echoes, ...stems, ...organs];
    const runBirths = new Map<number, number>();
    for (const run of model.runs) if (!run.id.startsWith('seed:'))
      for (const index of run.nodes.slice(1)) runBirths.set(index, run.born);
    for (const mark of records) {
      if (mark.node === undefined) continue;
      const node = model.garden.nodes[mark.node], born = runBirths.get(mark.node);
      // An organ created at its new tip's scheduled arrival belongs to the
      // accepted run. Reduced motion settles both in the same discrete frame.
      if (node && born !== undefined && mark.born <= node.born + node.duration + .000001)
        mark.visibleAt = Math.min(mark.born, born);
    }
    // A replaced generation or old reinforcement width is no longer a live
    // resource. Release it now rather than retaining LRU history until full.
    const live = new Set(records.map(rasterKey));
    for (const key of rasters.keys()) if (!live.has(key)) removeRaster(key);
    dryKey = '';
  }
  function reveal(mark: PaintRecord, at: number, reduced: boolean) {
    if (!mark.run || !mark.lengths || reduced && !mark.run.id.startsWith('seed:')) return 1;
    const total = mark.lengths.reduce((sum, length) => sum + length, 0);
    const shown = mark.run.nodes.slice(1).reduce((sum, index, i) => {
      const node = model.garden.nodes[index];
      return sum + (node ? growthProgress(node, at, reduced) * mark.lengths![i] : 0);
    }, 0);
    return clamp(shown / Math.max(.001, total));
  }
  function draw(at: number, reduced: boolean, compact: boolean) {
    if (disposed || !ctx || !dryCtx || !painting.width || !painting.height) return;
    const started = performance.now(); geometry(compact);
    const fieldWidth = compact ? 750 : 1000, fieldHeight = compact ? 1000 : 750;
    const sx = painting.width / fieldWidth, sy = painting.height / fieldHeight;
    const scale = painting.width + ':' + painting.height + ':' + compact;
    if (scale !== rasterScale) { clearRasters(); rasterScale = scale; }
    rasterBudget = (compact ? 8 : 16) * 1024 * 1024;
    const visible = records.filter(mark => (reduced ? mark.visibleAt ?? mark.born : mark.born) <= at);
    for (const mark of visible) if (mark.run) mark.reveal = reveal(mark, at, reduced);
    visibleMarks = visible.length;
    const memories = visible.filter(mark => mark.life);
    const permanent = visible.filter(mark => !mark.life);
    const settled = permanent.filter(mark => (reduced || at >= mark.born + mark.duration) && (!mark.run || reduced || mark.reveal === 1));
    settledMarks = settled.length + memories.length;
    const settledIds = new Set(settled.map(mark => mark.id));
    const wet = permanent.filter(mark => !settledIds.has(mark.id));
    const key = `${geometryKey}:${painting.width}:${painting.height}:${settled.map(mark => mark.id + ':' + (mark.reveal ?? 1)).join('|')}`;
    if (key !== dryKey) {
      dry.width = painting.width; dry.height = painting.height;
      dryCtx.setTransform(1, 0, 0, 1, 0, 0); dryCtx.globalAlpha = 1;
      dryCtx.fillStyle = sitePaper; dryCtx.fillRect(0, 0, dry.width, dry.height);
      dryCtx.setTransform(sx, 0, 0, sy, 0, 0); dryCtx.globalAlpha = .035; dryCtx.fillStyle = blueSpring.graphite;
      for (const dot of dots) dryCtx.fillRect(dot.x * fieldWidth, dot.y * fieldHeight, dot.size, dot.size);
      dryCtx.globalAlpha = 1;
      dryCtx.setTransform(1, 0, 0, 1, 0, 0);
      for (const mark of settled) {
        const image = raster(mark, sx, sy); dryCtx.drawImage(image.canvas, image.x, image.y);
        if (image.bytes > rasterBudget) image.canvas.width = image.canvas.height = 0;
      }
      dryCtx.globalAlpha = 1; dryKey = key; dryRebuilds++;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(dry, 0, 0);
    // Memories are inexpensive cached pigment overlays. Their opacity never
    // invalidates the permanent dry sheet or changes a biological lifecycle.
    for (const mark of memories) {
      const fade = inkMemoryOpacity(mark, at);
      if (fade <= 0) continue;
      const image = raster(mark, sx, sy);
      ctx.globalAlpha = fade; ctx.drawImage(image.canvas, image.x, image.y);
      if (image.bytes > rasterBudget) image.canvas.width = image.canvas.height = 0;
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    for (const mark of wet) {
      const progress = reduced ? 1 : clamp((at - mark.born) / Math.max(.001, mark.duration));
      paintMark(ctx, mark, progress, blueSpring);
    }
    activeMarks = wet.length; visibleGlyphs = 0;
    const projection = inkProjection(fieldWidth, fieldHeight, compact);
    const root = projection.point(model.garden.nodes[0]);
    paintGlyph(ctx, 'anchor', root.x - 8, root.y - 18, compact ? 24 : 26, .52, blueSpring.blue);
    for (const glyph of model.ecology.glyphs) {
      const age = at - glyph.born;
      if (age < 0 || age >= glyph.lifetime) continue;
      visibleGlyphs++;
      const fade = Math.min(1, (1 - age / glyph.lifetime) * 4);
      const colour = glyph.colour === 'rose' ? blueSpring.blush : glyph.colour === 'mint' ? blueSpring.moss : glyph.colour === 'signal' ? blueSpring.blue : blueSpring.graphite;
      // Accented pulse travellers carry the readable musical cue. The majority
      // retain their quieter size; no new glyph or event is introduced.
      const accented=glyph.kind==='pulse'&&glyph.energy>=.45;
      const opacity = fade * (glyph.kind === 'body' ? .40 : accented ? .96 : .88);
      const size = glyph.kind === 'body' ? 29 : glyph.kind === 'anchor' ? 34 : accented ? compact?40:34 : compact ? 36 : 29;
      if (glyph.kind === 'packet' || glyph.kind === 'echo') {
        for (const [index, primitive] of canonicalGlyphs[glyph.kind].entries()) {
          const point = projection.point(inkGlyphPoint(glyph, model.garden, at, reduced, index * (glyph.kind === 'packet' ? .09 : .25)));
          ctx.save(); ctx.translate(point.x - size / 2, point.y - size / 2); ctx.scale(size / 144, size / 144);
          ctx.globalAlpha = opacity * (primitive.opacity ?? 1); ctx.fillStyle = ctx.strokeStyle = colour;
          ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; drawPrimitive(ctx, primitive); ctx.restore();
        }
      } else {
        const point = projection.point(inkGlyphPoint(glyph, model.garden, at, reduced));
        let angle = glyph.kind === 'error' ? Math.PI : 0;
        if (glyph.kind === 'vector') {
          const route = glyph.path.filter(index => model.garden.nodes[index]?.born <= at || reduced && !model.garden.nodes[index]?.eventId.startsWith('seed:'));
          const from = projection.point(model.garden.nodes[route[0]] ?? model.garden.nodes[0]);
          const to = projection.point(visibleInkNode(model.garden, route.at(-1) ?? 0, at, reduced));
          angle = Math.atan2(to.y - from.y, to.x - from.x);
        }
        ctx.save(); ctx.translate(point.x, point.y); ctx.rotate(angle); ctx.globalAlpha = 1;
        paintGlyph(ctx, glyph.kind, 0, 0, size, opacity, colour); ctx.restore();
      }
    }
    ctx.globalAlpha = 1; frames++;
    cpu.push(performance.now() - started); if (cpu.length > 180) cpu.shift();
  }
  return {
    draw,
    statistics() {
      const sorted = cpu.slice().sort((a, b) => a - b);
      return { rasterBytes: disposed ? 0 : (painting.width * painting.height + dry.width * dry.height) * 4 + rasterBytes,
        cachedPigmentBytes: rasterBytes, cacheBudgetBytes: rasterBudget, cachedMarks: rasters.size, cacheHits, cacheMisses, cacheEvictions,
        marks: records.length, visibleMarks, settledMarks, activeMarks, glyphs: visibleGlyphs, frames, dryRebuilds,
        drawCpuP50: sorted[Math.floor(sorted.length * .5)] ?? 0,
        drawCpuP95: sorted[Math.floor(sorted.length * .95)] ?? 0 };
    },
    dispose() {
      disposed = true; clearRasters(); dry.width = dry.height = 0; records = []; cpu.length = 0;
      geometryKey = dryKey = ''; activeMarks = visibleGlyphs = 0;
    },
  };
}
