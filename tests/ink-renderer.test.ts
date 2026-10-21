import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inkProjection } from '../src/lib/signal/ink/projection.ts';
import { inkRunPaths, inkGlyphPoint, inkMemoryOpacity, createInkGardenRenderer } from '../src/lib/signal/ink/garden-renderer.ts';
import { createInkArtwork } from '../src/lib/signal/ink/artwork.ts';
import { paintMark } from '../src/lib/signal/ink/pigment.js';
import { createInkGarden } from '../src/lib/signal/ink/model.ts';
import { branchCurve } from '../src/lib/signal/curves.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import type { LivingGlyph } from '../src/lib/signal/glyph-events.ts';

function recordingContext() {
  const calls: unknown[][] = [];
  const context = new Proxy<Record<PropertyKey, unknown>>({ globalAlpha: 1 }, {
    get(target, key) { return key in target ? target[key] : (...args: unknown[]) => { calls.push([String(key), ...args]); }; },
    set(target, key, value) { target[key] = value; calls.push(['set', String(key), value]); return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { context, calls };
}
function browserFixture(run: (canvas: HTMLCanvasElement) => void) {
  const beforeDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const beforePath = Object.getOwnPropertyDescriptor(globalThis, 'Path2D');
  const canvas = () => {
    const { context } = recordingContext();
    return { width: 1000, height: 750, getContext: () => context } as unknown as HTMLCanvasElement;
  };
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: canvas } });
  Object.defineProperty(globalThis, 'Path2D', { configurable: true, value: class { d: string; constructor(d: string) { this.d = d; } } });
  try { run(canvas()); }
  finally {
    if (beforeDocument) Object.defineProperty(globalThis, 'document', beforeDocument); else Reflect.deleteProperty(globalThis, 'document');
    if (beforePath) Object.defineProperty(globalThis, 'Path2D', beforePath); else Reflect.deleteProperty(globalThis, 'Path2D');
  }
}

test('ink camera round trips world points through desktop, portrait and paper margins', () => {
  for (const [width, height, compact] of [[1440, 900, false], [1000, 750, false], [390, 844, true], [844, 390, false]] as const) {
    const projection = inkProjection(width, height, compact);
    for (const world of [{ x: 65, y: 280 }, { x: 960, y: 35 }, { x: 35, y: 445 }, { x: 503.21, y: 217.87 }]) {
      const actual = projection.inverse(projection.point(world));
      assert.ok(Math.abs(actual.x - world.x) < 1e-9); assert.ok(Math.abs(actual.y - world.y) < 1e-9);
    }
    assert.ok(projection.width <= width + 1e-9); assert.ok(projection.height <= height + 1e-9);
  }
  assert.deepEqual(inkProjection(1000, 750, false).point({ x: 400, y: 200 }), { x: 400, y: 300 });
});

test('ink run cubics keep every real parent attachment and world endpoint', () => {
  const model = createInkGarden('73F2');
  const projection = inkProjection(1000, 750, false);
  for (const run of model.runs) {
    const paths = inkRunPaths(run, model.garden, projection.point);
    assert.equal(paths.length, run.nodes.length - 1);
    paths.forEach((path, i) => {
      const node = model.garden.nodes[run.nodes[i + 1]], parent = model.garden.nodes[node.parent!];
      const a = projection.point(parent), b = projection.point(node);
      assert.deepEqual(path.slice(0, 2), [a.x, a.y]); assert.deepEqual(path.slice(-2), [b.x, b.y]);
    });
  }
});

test('moving glyphs sample curved ink branches rather than straight node chords', () => {
  const model = createInkGarden('73F2'), garden = model.garden;
  garden.nodes[1].born = -10; garden.nodes[1].duration = 0;
  const glyph: LivingGlyph = { id: 'test', eventId: 'test', kind: 'pulse', born: 0, lifetime: 2, path: [0, 1], energy: .5, angle: 0, colour: 'signal' };
  const expected = branchCurve(garden.nodes[0], garden.nodes[1], .5).end;
  assert.deepEqual(inkGlyphPoint(glyph, garden, .8), expected);
  assert.deepEqual(inkGlyphPoint(glyph, garden, .8, true), { x: garden.nodes[1].x, y: garden.nodes[1].y });
  assert.deepEqual(inkGlyphPoint({ ...glyph, kind: 'anchor', anchor: { x: 500, y: 220 } }, garden, 1), { x: 500, y: 220 });
  assert.deepEqual(inkGlyphPoint({ ...glyph, kind: 'relay' }, garden, .2), { x: garden.nodes[0].x, y: garden.nodes[0].y });
  garden.nodes[2].born = 0; garden.nodes[2].duration = 2;
  const partial = .4 * .4 * (3 - 2 * .4);
  assert.deepEqual(inkGlyphPoint({ ...glyph, path: [2] }, garden, .8), branchCurve(garden.nodes[1], garden.nodes[2], partial).end);
});

test('initial buds stay out of the real renderer until their supporting tip arrives', () => {
  for(const reduced of [false,true])browserFixture(canvas=>{
    const model=createInkGarden('73F2'),bud=model.organs.find(mark=>mark.kind==='bud'&&mark.node===9)!;
    const node=model.garden.nodes[bud.node],arrival=node.born+node.duration;
    // Isolate the organ while retaining the real connected stem renderer.
    model.organs.splice(0,model.organs.length,bud);
    const renderer=createInkGardenRenderer(canvas,model),before=JSON.stringify(model);
    renderer.draw(arrival-.001,reduced,false);
    assert.equal(renderer.statistics().visibleMarks,model.runs.length);
    renderer.draw(arrival,reduced,false);
    assert.equal(renderer.statistics().visibleMarks,model.runs.length+1);
    renderer.draw(arrival+.25,reduced,false);
    assert.equal(renderer.statistics().visibleMarks,model.runs.length+1);
    const parent=model.garden.nodes[node.parent!],tip=branchCurve(parent,node).end;
    assert.deepEqual(tip,{x:node.x,y:node.y});
    const settled=renderer.statistics().dryRebuilds;
    renderer.draw(arrival+.25,reduced,false);
    assert.equal(renderer.statistics().dryRebuilds,settled);
    assert.equal(JSON.stringify(model),before);
    renderer.dispose();
  });
});

test('settled renderer reuses dry pixels, invalidates reinforcement, and never mutates its model', () => {
  browserFixture(canvas => {
    const model = createInkGarden('73F2'), state = initialState('73F2');
    const renderer = createInkGardenRenderer(canvas, model);
    const before = JSON.stringify(model);
    renderer.draw(30, false, false);
    const first = renderer.statistics().dryRebuilds;
    const cached = renderer.statistics();
    assert.ok(cached.cachedPigmentBytes > 0);
    assert.ok(cached.cachedPigmentBytes <= cached.cacheBudgetBytes);
    renderer.draw(31, false, false);
    assert.equal(renderer.statistics().dryRebuilds, first);
    assert.equal(JSON.stringify(model), before);
    const body = generatePhrase(state).find(event => event.layer === 'body')!;
    model.feed(body, 40, state, 'renderer:body');
    const afterFeed = JSON.stringify(model);
    renderer.draw(45, false, false);
    assert.ok(renderer.statistics().dryRebuilds > first);
    assert.ok(renderer.statistics().cacheHits > cached.cacheHits);
    assert.ok(renderer.statistics().cachedMarks <= renderer.statistics().marks);
    assert.ok(renderer.statistics().cachedPigmentBytes <= renderer.statistics().cacheBudgetBytes);
    assert.equal(JSON.stringify(model), afterFeed);
    canvas.width = 720; canvas.height = 960;
    renderer.draw(45, true, true);
    assert.equal(JSON.stringify(model), afterFeed);
    assert.ok(renderer.statistics().rasterBytes > 0);
    renderer.dispose(); assert.equal(renderer.statistics().rasterBytes, 0);
    assert.equal(renderer.statistics().cachedPigmentBytes, 0);
    assert.equal(renderer.statistics().cachedMarks, 0);
  });
});

type ReviewedMark = 'stroke' | 'leaf' | 'flower';
const reviewedBase = { id: 'fixture:legacy', sourceId: 'fixture:legacy', x: 100, y: 120, angle: .2, length: 85, width: 10, color: '#668f70', opacity: .65 };
const reviewedProgress = [.25, .7, 1];

/**
 * The recorded command stream of the reviewed painter.
 *
 * Native trigonometric functions can differ by a few ULPs between operating
 * systems, so an exact bit hash of the raw numbers is not portable. The
 * canonical form rounds to six decimal places, which is a 1e-6 canvas unit
 * tolerance - far below one hundredth of a pixel - while still catching any
 * meaningful change to the reviewed brush morphology. The stability of this
 * rounding was measured against a 1e-12 relative perturbation of every
 * transcendental the painter uses.
 */
function reviewedPigmentCalls(kinds: ReviewedMark[]) {
  const { context, calls } = recordingContext();
  for (const kind of kinds) {
    for (const progress of reviewedProgress) {
      paintMark(context, { ...reviewedBase, kind, ...(kind === 'stroke' ? { path: [100, 120, 130, 105, 155, 130, 183, 140] } : {}) }, progress);
    }
  }
  return calls.map(call => call.map(value => typeof value === 'number' ? Number(value.toFixed(6)) : value));
}

function reviewedPigmentHash(kind: ReviewedMark) {
  const { context, calls } = recordingContext();
  for (const progress of reviewedProgress) {
    paintMark(context, { ...reviewedBase, kind, ...(kind === 'stroke' ? { path: [100, 120, 130, 105, 155, 130, 183, 140] } : {}) }, progress);
  }
  const rawHash = createHash('sha256').update(JSON.stringify(calls)).digest('hex');
  const canonicalHash = createHash('sha256').update(JSON.stringify(reviewedPigmentCalls([kind]))).digest('hex');
  return { rawHash, canonicalHash };
}

test('the reviewed single-cubic stroke painter stays unchanged', t => {
  // Independently captured from the original ca1f42a study painter.
  const fixture = reviewedPigmentHash('stroke');
  t.diagnostic('stroke raw=' + fixture.rawHash + ' canonical=' + fixture.canonicalHash);
  assert.equal(fixture.canonicalHash, '2a7cd46b7c9a8e8192961e9ba2e860fa3e49b212d41220ae950bfb1a16ed3956');
});

test('the reviewed leaf painter stays unchanged', t => {
  // Independently captured from the original ca1f42a study painter.
  const fixture = reviewedPigmentHash('leaf');
  t.diagnostic('leaf raw=' + fixture.rawHash + ' canonical=' + fixture.canonicalHash);
  assert.equal(fixture.canonicalHash, 'b74d064c8c9462c56f21b8e2c416bbde9ff19945bc77b0e425a5e9b076cc1e4a');
});

test('the reviewed default open-flower painter stays unchanged', t => {
  // Omitting flowerKind protects the original open form used by the study.
  const fixture = reviewedPigmentHash('flower');
  t.diagnostic('open-flower raw=' + fixture.rawHash + ' canonical=' + fixture.canonicalHash);
  assert.equal(fixture.canonicalHash, '5c5eba44b307c4d2f8043db01de749953a5619611c38a84d5a1745b54c664074');
});

test('the split mark fixtures reproduce the original combined review stream', () => {
  // The original review hashed strokes, leaves and flowers in one stream. The
  // split fixtures must measure exactly that stream, so isolating a mark type
  // cannot quietly change what is being checked.
  const combined = reviewedPigmentCalls(['stroke', 'leaf', 'flower']);
  const kinds: ReviewedMark[] = ['stroke', 'leaf', 'flower'];
  const split = kinds.flatMap(kind => reviewedPigmentCalls([kind]));
  assert.deepEqual(split, combined);
  // Each mark type contributes its own identifiable share of the stream.
  const strokes = reviewedPigmentCalls(['stroke']).length;
  const leaves = reviewedPigmentCalls(['leaf']).length;
  const flowers = reviewedPigmentCalls(['flower']).length;
  assert.ok(strokes > 0 && leaves > 0 && flowers > 0);
  assert.equal(strokes + leaves + flowers, combined.length);
});

test('piecewise pigment paths and independently timed reveal remain finite', () => {
  const { context, calls } = recordingContext();
  paintMark(context, { id: 'connected', kind: 'stroke', x: 0, y: 0, angle: 0, length: 200, width: 3, color: '#668f70', opacity: .7,
    paths: [[0, 0, 30, -15, 70, 0, 100, 0], [100, 0, 130, 0, 180, 45, 200, 80]], reveal: .5 }, .6);
  const numbers = calls.flat().filter(value => typeof value === 'number');
  assert.ok(numbers.length > 100); assert.ok(numbers.every(Number.isFinite));
});


test('a paused reduced-motion plant settles its whole accepted run and terminal organs immediately', () => {
  browserFixture(canvas => {
    const model = createInkGarden('73F2'), state = { ...initialState('73F2'), playing: false };
    const pulse = generatePhrase(state).find(event => event.layer === 'pulse')!;
    const event = { ...pulse, id: 'reduced:plant', plant: true, anchor: { x: 600, y: 200 }, intent: 'anchor' as const, gesture: 'start' as const };
    model.feed(event, 0, state, 'reduced:plant');
    const run = model.runs.at(-1)!;
    assert.ok(run.nodes.length > 2);
    assert.ok(model.garden.nodes[run.nodes.at(-1)!].born > 0);
    const renderer = createInkGardenRenderer(canvas, model), before = JSON.stringify(model);
    renderer.draw(0, true, false);
    const stats = renderer.statistics();
    assert.equal(stats.activeMarks, 0);
    assert.equal(stats.settledMarks, stats.visibleMarks);
    assert.equal(JSON.stringify(model), before);
    renderer.dispose();
  });
});

test('a reduced ink adapter presents accepted score events even when the scheduler delivers milliseconds early', () => browserFixture(canvas => {
  const media = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  const ratio = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'devicePixelRatio', { configurable: true, value: 1 });
  Object.assign(canvas, { getBoundingClientRect: () => ({ width: 1000, height: 750 }) });
  const root = { dataset: {} } as unknown as HTMLElement;
  try {
    const art = createInkArtwork('73F2', root), state = initialState('73F2'), garden = createInkGarden('73F2').garden;
    art.reset('73F2');
    const pulse = generatePhrase(state).find(event => event.layer === 'pulse')!;
    const event = { ...pulse, plant: true, intent: 'anchor' as const, gesture: 'start' as const, anchor: { x: 500, y: 200 } };
    art.feed(event, garden, 10.002, state, 'score:56:early');
    art.draw(canvas, garden, 10, true);
    const info = art.inspect!() as { segments: number; at: number; renderer: { marks: number; settledMarks: number; activeMarks: number; visibleMarks: number; glyphs: number } };
    assert.equal(info.at, 10.002);
    assert.equal(info.renderer.settledMarks, info.renderer.visibleMarks);
    assert.equal(info.renderer.activeMarks, 0);
    assert.ok(info.renderer.glyphs > 0);
    art.dispose!();
  } finally {
    if (media) Object.defineProperty(globalThis, 'matchMedia', media); else Reflect.deleteProperty(globalThis, 'matchMedia');
    if (ratio) Object.defineProperty(globalThis, 'devicePixelRatio', ratio); else Reflect.deleteProperty(globalThis, 'devicePixelRatio');
  }
}));

test('unavailable Canvas2D uses the existing quiet unsupported-feature fallback', () => browserFixture(canvas => {
  Object.assign(canvas, { getContext: () => null });
  assert.throws(() => createInkGardenRenderer(canvas, createInkGarden('73F2')),
    error => error instanceof DOMException && error.name === 'NotSupportedError');
}));

test('memory pigment decays in presentation while the permanent dry sheet stays cached', () => {
  const mark = { born: 10, life: 30 };
  assert.equal(inkMemoryOpacity(mark, 9), 0);
  assert.ok(inkMemoryOpacity(mark, 11) > inkMemoryOpacity(mark, 25));
  assert.equal(inkMemoryOpacity(mark, 40), 0);
  browserFixture(canvas => {
    const model = createInkGarden('73F2');
    model.afterimages.push({ id: 'remembered-flower', sourceId: 'donor', kind: 'flower', node: 4, born: 30,
      duration: .8, life: 35, angle: .2, length: 60, width: 56, color: '#7896b2', opacity: .25, exposure: 'ghost' });
    const renderer = createInkGardenRenderer(canvas, model), before = JSON.stringify(model);
    renderer.draw(40, false, false);
    const dry = renderer.statistics().dryRebuilds;
    renderer.draw(50, false, false);
    assert.equal(renderer.statistics().dryRebuilds, dry);
    assert.equal(JSON.stringify(model), before);
    assert.ok(renderer.statistics().cacheHits > 0);
    renderer.dispose();
  });
});
