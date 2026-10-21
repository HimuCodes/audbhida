import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createHarness, createPage, origin, review, seek, visitStudy } from './capture.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const { browser, report } = await createHarness();
const check = (name, condition, evidence) => {
  assert.ok(condition, name);
  report.checks.push({ name, passed: true, ...(evidence === undefined ? {} : { evidence }) });
};
const statistics = page => page.evaluate(() => window.livingInkStudy.statistics());
const pixels = page => page.evaluate(() => document.querySelector('#artwork').toDataURL('image/png'));


async function rasterComparison(page, left, right) {
  return page.evaluate(async ({ left, right }) => {
    const image = async source => { const result = new Image(); result.src = source; await result.decode(); return result; };
    const [a, b] = await Promise.all([image(left), image(right)]);
    const canvas = document.createElement('canvas'); canvas.width = a.width; canvas.height = a.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(a, 0, 0); const first = context.getImageData(0, 0, a.width, a.height).data;
    context.clearRect(0, 0, a.width, a.height); context.drawImage(b, 0, 0);
    const second = context.getImageData(0, 0, a.width, a.height).data;
    let changedPixels = 0, maxChannelDelta = 0, absoluteChannelDelta = 0;
    for (let i = 0; i < first.length; i += 4) {
      let changed = false;
      for (let channel = 0; channel < 4; channel++) {
        const delta = Math.abs(first[i + channel] - second[i + channel]);
        changed ||= delta > 0; maxChannelDelta = Math.max(maxChannelDelta, delta); absoluteChannelDelta += delta;
      }
      if (changed) changedPixels++;
    }
    return { exact: changedPixels === 0, changedPixels, totalPixels: a.width * a.height, maxChannelDelta, absoluteChannelDelta, meanAbsoluteRGBDelta: absoluteChannelDelta / (a.width * a.height * 3) };
  }, { left, right });
}
function checkEquivalent(name, result) {
  const passed = result.exact;
  report.checks.push({ name, passed, evidence: result });
  if (!result.exact) (report.limitations ??= []).push({ name, ...result });
}
async function replayCadence(page, cadence) {
  return page.evaluate(({ cadence }) => {
    const study = window.livingInkStudy;
    study.pause();
    study.artwork.reset('73F2');
    const fixture = study.fixture.filter(row => row.at <= 60).slice().sort((a, b) => a.at - b.at);
    let eventIndex = 0, time = 0, frame = 0, maxActive = 0;
    const feeds = [], draws = [], combined = [];
    const paint = at => {
      const frameStarted = performance.now();
      while (eventIndex < fixture.length && fixture[eventIndex].at <= Math.min(at, 60)) {
        const row = fixture[eventIndex++];
        const feedStarted = performance.now(); study.artwork.feed(row.event, row.at, row.state); feeds.push(performance.now() - feedStarted);
      }
      const drawStarted = performance.now(); study.artwork.draw(at, false); draws.push(performance.now() - drawStarted);
      combined.push(performance.now() - frameStarted); maxActive = Math.max(maxActive, study.artwork.statistics().activeMarkCount);
    };
    paint(0);
    while (time < 62) {
      time = Math.min(62, time + cadence[frame++ % cadence.length]);
      paint(time);
    }
    const summarize = values => { const sorted = values.slice().sort((a, b) => a - b); return { samples: sorted.length, p50: sorted[Math.floor(sorted.length * .5)] ?? 0, p95: sorted[Math.floor(sorted.length * .95)] ?? 0, max: sorted.at(-1) ?? 0 }; };
    return { pixels: document.querySelector('#artwork').toDataURL('image/png'), events: eventIndex, frames: frame, statistics: study.artwork.statistics(), trace: JSON.stringify(study.artwork.inspect()), maxActive, costs: { feedMs: summarize(feeds), drawMs: summarize(draws), combinedFrameMs: summarize(combined) } };
  }, { cadence });
}


async function semanticChecks(page) {
  await seek(page, 60);
  const result = await page.evaluate(() => {
    const study = window.livingInkStudy, trace = study.artwork.inspect(), marks = [...trace.baseMarks, ...trace.marks];
    const memories = marks.filter(mark => mark.memoryOf), byId = new Map(marks.map(mark => [mark.id, mark]));
    const provenance = memories.map(mark => {
      const donor = byId.get(mark.memoryOf), tier = mark.memoryTier ?? mark.exposure;
      return { id: mark.id, memoryOf: mark.memoryOf, tier, kind: mark.kind, born: mark.born,
        donorExists: Boolean(donor), earlierDonor: donor && (donor.born ?? -1) < mark.born,
        sharedSource: donor && mark.sourceId === (donor.sourceId ?? donor.id),
        offset: donor && (Math.abs(mark.x - donor.x) + Math.abs(mark.y - donor.y) > .01 || JSON.stringify(mark.path) !== JSON.stringify(donor.path)),
        eventBorn: study.fixture.some(row => Math.abs(row.at - mark.born) < .000001) };
    });
    const branches = marks.filter(mark => !mark.memoryOf && mark.kind === 'stroke' && mark.path?.length === 8 && mark.parentFamily === 'A' && mark.parentNode === 2);
    const attachment = trace.regions.B[0], parent = trace.regions.A[2];
    return { provenance, flowerMemories: memories.filter(mark => mark.kind === 'flower').length,
      branchCount: branches.length, attachmentError: Math.hypot(attachment.x - parent.x, attachment.y - parent.y),
      branchStartsConnected: branches.every(mark => Math.hypot(mark.path[0] - parent.x, mark.path[1] - parent.y) < .000001),
      statistics: study.statistics() };
  });
  check('Afterimages reference actual earlier event geometry', result.provenance.length > 0 && result.provenance.every(mark => mark.donorExists && mark.earlierDonor && mark.sharedSource && mark.offset && mark.eventBorn), result.provenance);
  check('Recent and distant memory remain bounded semantic exposures', result.provenance.length <= 10 && result.flowerMemories <= 4 && result.provenance.some(mark => mark.tier === 'recent') && result.provenance.some(mark => mark.tier === 'ghost'), { count: result.provenance.length, flowerMemories: result.flowerMemories });
  check('The secondary branch starts on the main structure', result.branchCount > 0 && result.attachmentError < .000001 && result.branchStartsConnected, { branchCount: result.branchCount, attachmentError: result.attachmentError });
  check('Owned raster memory remains exactly two bounded canvases', result.statistics.rasterBytes === result.statistics.canvasWidth * result.statistics.canvasHeight * 8 && result.statistics.canvasWidth <= 1200 && result.statistics.cachedBrushBytes === 0, result.statistics);

  await seek(page, 2.15);
  const glyph = await page.evaluate(() => window.livingInkStudy.artwork.inspect().marks.find(mark => mark.kind === 'glyph' && mark.born >= 2 && mark.born < 3));
  check('Origin notation has a bounded ping interval', glyph && glyph.pingDuration >= .6 && glyph.pingDuration <= 1.4, glyph);
  const signalMass = async (signal = glyph) => page.evaluate(mark => {
    const source = document.querySelector('#artwork'), canvas = document.createElement('canvas'); canvas.width = source.width; canvas.height = source.height;
    const context = canvas.getContext('2d', { willReadFrequently: true }); context.drawImage(source, 0, 0);
    const sx = canvas.width / 1000, sy = canvas.height / 750;
    const radius = mark.length * .85, x = Math.max(0, Math.floor((mark.x - radius) * sx)), y = Math.max(0, Math.floor((mark.y - radius) * sy));
    const width = Math.min(canvas.width - x, Math.ceil(radius * 2 * sx)), height = Math.min(canvas.height - y, Math.ceil(radius * 2 * sy));
    const data = context.getImageData(x, y, width, height).data; let blue = 0;
    for (let i = 0; i < data.length; i += 4) blue += Math.max(0, data[i + 2] - Math.max(data[i], data[i + 1]) - 5);
    return blue;
  }, signal);
  const ping = await signalMass(); await seek(page, 5); const faded = await signalMass();
  check('The same origin glyph visibly pings blue then fades', ping > 0 && ping > faded * 1.5, { at: [2.15, 5], blueSignalMass: [ping, faded], ratio: ping / Math.max(1, faded) });

  const wet = await page.evaluate(async () => {
    const { paintMark } = await import('/pigment.js'), { blueSpring } = await import('/palettes.js');
    const study = window.livingInkStudy; study.seek(5);
    const mark = study.artwork.inspect().marks.find(mark => mark.kind === 'stroke' && mark.born === 2 && !mark.memoryOf);
    const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 750;
    const context = canvas.getContext('2d', { willReadFrequently: true }), paper = blueSpring.paper;
    const measure = progress => { context.fillStyle = paper; context.fillRect(0, 0, 1000, 750); paintMark(context, mark, progress, blueSpring); const data = context.getImageData(0, 0, 1000, 750).data; const rgb = [parseInt(paper.slice(1, 3), 16), parseInt(paper.slice(3, 5), 16), parseInt(paper.slice(5, 7), 16)]; let mass = 0; for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) mass += Math.abs(rgb[c] - data[i + c]); return mass; };
    return { markId: mark.id, wetMass: measure(.8), dryMass: measure(1), dryRepeatMass: measure(1) };
  });
  check('A fully revealed fresh stroke is visibly stronger than its dry state', wet.wetMass > wet.dryMass * 1.1 && wet.dryMass === wet.dryRepeatMass, wet);
  await seek(page, 55.2);
  const bloomGlyph = await page.evaluate(() => window.livingInkStudy.artwork.inspect().marks.find(mark => mark.kind === 'glyph' && mark.role === 'bloom' && mark.born === 55));
  check('The main bloom has its own event notation', Boolean(bloomGlyph));
  const bloomPing = await signalMass(bloomGlyph); await seek(page, 60); const bloomFade = await signalMass(bloomGlyph);
  check('A significant bloom glyph visibly pings then settles into registration', bloomPing > 0 && bloomPing > bloomFade * 1.5, { at: [55.2, 60], blueSignalMass: [bloomPing, bloomFade], ratio: bloomPing / Math.max(1, bloomFade) });
}


function headSupport(trace) {
  const marks = [...trace.baseMarks, ...trace.marks], byId = new Map(marks.map(mark => [mark.id, mark]));
  const heads = marks.filter(mark => mark.kind === 'flower' && !mark.memoryOf && mark.exposure === 'current');
  const stems = marks.filter(mark => mark.kind === 'stroke' && !mark.memoryOf && mark.path?.length === 8);
  return heads.map(head => {
    const bud = byId.get(head.growsFrom), priorStems = stems.filter(stem => stem.born <= head.born);
    return { id: head.id, role: head.flowerRole, branchFamily: head.branchFamily, born: head.born, length: head.length,
      growsFrom: head.growsFrom, earlierBud: Boolean(bud && bud.kind === 'bud' && bud.born < head.born),
      budError: bud ? Math.hypot(head.x - bud.x, head.y - bud.y) : Infinity,
      supportError: Math.min(...priorStems.map(stem => Math.hypot(head.x - stem.path[6], head.y - stem.path[7]))) };
  });
}
async function spectralChecks(page) {
  await seek(page, 60);
  const trace = await page.evaluate(() => window.livingInkStudy.artwork.inspect()), supports = headSupport(trace);
  check('Three current flower heads occupy supported A, B and C sites', supports.length === 3 && ['A', 'B', 'C'].every(family => supports.some(head => head.branchFamily === family)) && supports.every(head => head.earlierBud && head.budError < .000001 && head.supportError < .000001), supports);
  const anatomy = await page.evaluate(async () => {
    const { flowerForm, flowerPetalCount } = await import('/pigment.js');
    const trace = window.livingInkStudy.artwork.inspect(), marks = [...trace.baseMarks, ...trace.marks], flowers = marks.filter(mark => mark.kind === 'flower' && !mark.memoryOf);
    const main = flowers.find(mark => mark.flowerRole === 'main'), partial = flowers.find(mark => mark.branchFamily === 'C');
    const forms = flowers.map(mark => {
      const plan = flowerForm(mark), angles = plan.petals.map(petal => petal.angle).sort((a, b) => a - b), gaps = angles.slice(1).map((angle, i) => angle - angles[i]);
      return { id: mark.id, role: mark.flowerRole, count: plan.petalCount, helperCount: flowerPetalCount(mark), opening: plan.opening,
        descriptorCount: plan.petals.length, finite: plan.petals.every(petal => [petal.angle, petal.length, petal.width, petal.x, petal.y, petal.curve].every(Number.isFinite)),
        angleGapRange: Math.max(...gaps) - Math.min(...gaps), lengthRange: Math.max(...plan.petals.map(petal => petal.length)) - Math.min(...plan.petals.map(petal => petal.length)),
        widthRange: Math.max(...plan.petals.map(petal => petal.width)) - Math.min(...plan.petals.map(petal => petal.width)), layers: [...new Set(plan.petals.map(petal => petal.layer))] };
    });
    const byId = new Map(marks.map(mark => [mark.id, mark]));
    const memories = marks.filter(mark => mark.kind === 'flower' && mark.memoryOf).map(mark => {
      const donor = byId.get(mark.memoryOf);
      return { id: mark.id, memoryOf: mark.memoryOf, angleDelta: donor ? Math.abs(mark.angle - donor.angle) : 0,
        offset: donor ? Math.hypot(mark.x - donor.x, mark.y - donor.y) : 0,
        earlierDonor: Boolean(donor && donor.born < mark.born), sameForm: Boolean(donor && JSON.stringify(flowerForm(mark)) === JSON.stringify(flowerForm(donor))) };
    });
    const attachment = trace.attachments.C, parent = attachment && trace.regions[attachment.parentFamily]?.[attachment.parentNode];
    const stems = marks.filter(mark => mark.kind === 'stroke' && mark.branchFamily === 'C' && !mark.memoryOf);
    const events = new Map(window.livingInkStudy.fixture.map(row => [row.state.occurrenceId, row]));
    const glyphs = marks.filter(mark => mark.kind === 'glyph' && Number.isFinite(mark.born)).map(mark => {
      const row = events.get(mark.sourceEvent), peers = marks.filter(other => other.born === mark.born && other.kind !== 'glyph');
      const meaningful = mark.role === 'origin' ? Boolean(row && row.event.layer === 'pulse' && row.state.noteIndex === 0 && peers.some(peer => peer.kind === 'stroke' && !peer.memoryOf))
        : mark.role === 'branch' ? peers.some(peer => !peer.memoryOf && ['stroke', 'leaf'].includes(peer.kind))
        : mark.role === 'echo' ? peers.some(peer => peer.memoryOf)
        : mark.role === 'bloom' ? peers.some(peer => peer.kind === 'flower' && !peer.memoryOf) : false;
      return { id: mark.id, role: mark.role, sourceEvent: mark.sourceEvent, eventMatched: Boolean(row && row.at === mark.born), meaningful };
    });
    return { forms, memories, glyphs, mainLength: main?.length, companionLength: flowers.find(mark => mark.flowerRole === 'companion')?.length,
      partialOpening: partial?.opening, distinctSites: flowers.every((head, i) => flowers.slice(i + 1).every(other => Math.hypot(head.x - other.x, head.y - other.y) > (head.length + other.length) * .25)),
      cAttachment: attachment, cConnected: Boolean(parent && stems.length && stems.some(stem => Math.hypot(stem.path[0] - parent.x, stem.path[1] - parent.y) < .000001)) };
  });
  check('The dominant bloom grows to the requested scale while three sites stay distinct', anatomy.mainLength >= 105 && anatomy.mainLength >= anatomy.companionLength * 1.5 && anatomy.distinctSites, anatomy);
  check('Actual flower plans use five to eight unequal layered petal strokes', anatomy.forms.every(form => form.count >= 5 && form.count <= 8 && form.count === form.helperCount && form.count === form.descriptorCount && form.finite && form.angleGapRange > .02 && form.lengthRange > .02 && form.widthRange > .02 && form.layers.length >= 2), anatomy.forms);
  check('The third flower is partially open on a connected short offshoot', anatomy.partialOpening > 0 && anatomy.partialOpening < 1 && anatomy.cConnected, { opening: anatomy.partialOpening, attachment: anatomy.cAttachment });
  check('Flower exposures rotate and offset real earlier botanical forms', anatomy.memories.length > 0 && anatomy.memories.every(memory => memory.earlierDonor && memory.sameForm && memory.angleDelta > .01 && memory.offset > 1), anatomy.memories);
  check('Glyph pings mark actual origins, branches, recalls and blooms', anatomy.glyphs.length > 0 && anatomy.glyphs.every(glyph => glyph.eventMatched && glyph.meaningful), anatomy.glyphs);

  const baselineBytes = await readFile(new URL('review/afterimage-v2/seed-73F2-60s.png', new URL('./', import.meta.url)));
  const footprint = await page.evaluate(async baseline => {
    const source = document.querySelector('#artwork'), canvas = document.createElement('canvas'); canvas.width = source.width; canvas.height = source.height;
    const context = canvas.getContext('2d', { willReadFrequently: true }); context.drawImage(source, 0, 0);
    const trace = window.livingInkStudy.artwork.inspect(), main = trace.marks.find(mark => mark.kind === 'flower' && mark.flowerRole === 'main' && !mark.memoryOf);
    const radius = main.length * 1.05, sx = canvas.width / 1000, sy = canvas.height / 750;
    const rect = { x: Math.max(0, Math.floor((main.x - radius) * sx)), y: Math.max(0, Math.floor((main.y - radius) * sy)), width: Math.ceil(radius * 2 * sx), height: Math.ceil(radius * 2 * sy) };
    const count = data => { let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i] - data[i + 1] > 5 && data[i + 2] - data[i + 1] > 2 && data[i] > data[i + 2]) n++; return n; };
    const current = count(context.getImageData(rect.x, rect.y, rect.width, rect.height).data);
    const image = new Image(); image.src = baseline; await image.decode();
    const old = document.createElement('canvas'); old.width = canvas.width; old.height = canvas.height; const previous = old.getContext('2d', { willReadFrequently: true }); previous.drawImage(image, 0, 0, old.width, old.height);
    return { v2PinkPixels: count(previous.getImageData(rect.x, rect.y, rect.width, rect.height).data), v3PinkPixels: current, region: rect };
  }, `data:image/png;base64,${baselineBytes.toString('base64')}`);
  check('The normal-resolution focal bloom has a stronger visible footprint than current v2', footprint.v3PinkPixels > footprint.v2PinkPixels, footprint);

  for (const at of [43, 50]) {
    await page.evaluate(() => window.livingInkStudy.reset('73F2')); await seek(page, at);
    await page.evaluate(() => window.livingInkStudy.constrain(.85, .18)); await seek(page, 60);
    const constrainedTrace = await page.evaluate(() => window.livingInkStudy.artwork.inspect()), constrainedSupport = headSupport(constrainedTrace);
    check(`A constraint at ${at}s keeps formed buds and flower heads attached to their stems`, constrainedSupport.length === 3 && constrainedSupport.every(head => head.earlierBud && head.budError < .000001 && head.supportError < .000001), constrainedSupport);
  }
  await page.evaluate(() => window.livingInkStudy.reset('73F2')); await seek(page, 60);
}
async function mobileChecks(browser) {
  const mobile = await createPage(browser, report, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await visitStudy(mobile.page, { time: 60 });
  const geometry = await mobile.page.locator('#artwork').evaluate(canvas => { const rect = canvas.getBoundingClientRect(); return { width: canvas.width, height: canvas.height, scale: canvas.width / rect.width, overflow: document.documentElement.scrollWidth > innerWidth }; });
  const mature = await statistics(mobile.page), originalPixels = await pixels(mobile.page);
  check('Mobile has an intentional portrait projection and capped backing', geometry.height > geometry.width && Math.abs(geometry.height / geometry.width - 4 / 3) < .01 && geometry.width <= 720 && geometry.scale <= 1.51 && !geometry.overflow, { geometry, statistics: mature });
  check('Portrait projection preserves the same botanical consequences', mature.leafPairs >= 3 && mature.leafPairs <= 4 && mature.flowerCount === 3 && mature.budCount >= 1 && mature.budCount <= 2);
  const hasConstraint = await mobile.page.evaluate(() => typeof window.livingInkStudy.constrain === 'function');
  if (hasConstraint) {
    await mobile.page.evaluate(() => window.livingInkStudy.constrain(.6, .4));
    const settledInput = await mobile.page.evaluate(() => ({ constraints: window.livingInkStudy.constraints, statistics: window.livingInkStudy.statistics() }));
    check('Input at the settled endpoint leaves no unfinished gesture or ledger entry', settledInput.constraints.length === 0 && settledInput.statistics.activeMarkCount === 0 && await pixels(mobile.page) === originalPixels, settledInput);
    await seek(mobile.page, 6);
    const unconstrained = await mobile.page.evaluate(() => JSON.stringify(window.livingInkStudy.artwork.inspect().marks.filter(mark => mark.born > 1 && mark.born <= 6 && mark.kind !== 'glyph')));
    await seek(mobile.page, 1);
    const beforePoint = await pixels(mobile.page);
    await mobile.page.locator('#artwork').tap({ position: { x: 230, y: 220 } });
    await mobile.page.evaluate(() => window.livingInkStudy.pause());
    const touched = await mobile.page.evaluate(() => ({ constraints: window.livingInkStudy.constraints, statistics: window.livingInkStudy.statistics() }));
    check('Touch creates one signal constraint without creating a flower', touched.constraints.length === 1 && touched.statistics.flowerCount === 0, touched);
    const point = await mobile.page.evaluate(() => window.livingInkStudy.artwork.inspect().marks.find(mark => mark.role === 'constraint'));
    check('Paused input immediately leaves its visible signal point in the canvas', !touched.statistics.playing && Boolean(point) && await pixels(mobile.page) !== beforePoint, { glyph: point, paused: !touched.statistics.playing });
    await seek(mobile.page, 6);
    const constrained = await mobile.page.evaluate(() => JSON.stringify(window.livingInkStudy.artwork.inspect().marks.filter(mark => mark.born > 1 && mark.born <= 6 && mark.kind !== 'glyph')));
    check('The constraint influences an upcoming gesture within five seconds', constrained !== unconstrained);
    await mobile.page.locator('#artwork').focus(); await mobile.page.keyboard.press('ArrowRight'); await mobile.page.keyboard.press('Enter');
    check('Keyboard aiming places the equivalent constraint', (await mobile.page.evaluate(() => window.livingInkStudy.constraints)).length === 2);
    await seek(mobile.page, 60); const nudged = await pixels(mobile.page); await seek(mobile.page, 0); await seek(mobile.page, 60);
    check('The same constraint ledger replays the same print', await pixels(mobile.page) === nudged);
    await mobile.page.evaluate(() => window.livingInkStudy.reset('73F2')); await seek(mobile.page, 60);
    check('Reset clears the constraint ledger and restores the canonical print', (await mobile.page.evaluate(() => window.livingInkStudy.constraints)).length === 0 && await pixels(mobile.page) === originalPixels);
  } else (report.skipped ??= []).push('Visitor constraints were not exposed by this checkpoint.');
  await mobile.context.close();
}
try {
  const { page } = await createPage(browser, report);
  await visitStudy(page);
  await seek(page, 0);
  const initial = await statistics(page);
  check('Initial frame has no resolved botanical forms', initial.leafPairs === 0 && initial.flowerCount === 0, initial);
  check('First entry is silent', initial.audioEnabled === false && (await page.evaluate(() => window.__inkAudio.contexts)) === 0);

  await seek(page, 60);
  const mature = await statistics(page), firstPixels = await pixels(page);
  check('The first minute resolves three to four leaf pairs, three actual flower heads and one or two unresolved buds', mature.leafPairs >= 3 && mature.leafPairs <= 4 && mature.flowerCount === 3 && mature.budCount >= 1 && mature.budCount <= 2, mature);
  await semanticChecks(page);
  await spectralChecks(page);
  await page.evaluate(() => window.livingInkStudy.reset('73F2'));
  await seek(page, 30);
  await seek(page, 60);
  check('Reset and seek restore the exact 60-second image', await pixels(page) === firstPixels, { sha256: hash(firstPixels) });

  const fast = await replayCadence(page, [1 / 30]);
  const slow = await replayCadence(page, [1 / 10]);
  const irregular = await replayCadence(page, [.017, .113, .043, .201]);
  check('Settled pigment is identical across 30 Hz, 10 Hz and irregular rendering', fast.pixels === slow.pixels && fast.pixels === irregular.pixels, {
    sha256: hash(fast.pixels), eventCount: fast.events,
    frameCounts: [fast.frames, slow.frames, irregular.frames],
    finalStatistics: fast.statistics,
  });
  check('Paced replay keeps the exact drawing trace across cadences', fast.trace === slow.trace && fast.trace === irregular.trace);
  check('Active marks stay bounded independently of render cadence', Math.max(fast.maxActive, slow.maxActive, irregular.maxActive) <= 16, { maxima: [fast.maxActive, slow.maxActive, irregular.maxActive] });
  report.performanceSnapshot = { scope: 'Synthetic rapid 30 Hz replay without wall-time waits; CPU submission only, not a live, aging or physical mobile profile.', ...fast.costs };
  await seek(page, 60);
  await page.evaluate(() => window.livingInkStudy.artwork.draw(62, false));
  check('Direct seek restores the exact settled drawing trace', await page.evaluate(() => JSON.stringify(window.livingInkStudy.artwork.inspect())) === fast.trace);
  checkEquivalent('Direct seek restores the exact consolidated terminal print', await rasterComparison(page, await pixels(page), fast.pixels));
  const stopped = await statistics(page);
  await page.waitForTimeout(300);
  const afterIdle = await statistics(page);
  check('Settled paused artwork schedules no further frames', stopped.frames === afterIdle.frames && !afterIdle.animating, afterIdle);

  await seek(page, 0);
  await page.locator('#play').click();
  await page.waitForFunction(() => window.livingInkStudy.statistics().at > .08);
  await page.evaluate(() => window.livingInkStudy.pause());
  const paused = await statistics(page);
  await page.waitForTimeout(150);
  const stillPaused = await statistics(page);
  check('Pause holds logical time and leaves the render loop stopped', paused.at === stillPaused.at && !stillPaused.playing && !stillPaused.animating);
  check('The spectral bloom study remains silent', (await page.evaluate(() => window.__inkAudio.contexts)) === 0 && (await page.evaluate(() => window.__inkAudio.starts)) === 0);
  await page.locator('[data-time="30"]').focus();
  await page.keyboard.press('Enter');
  check('Checkpoint controls work by keyboard', Math.abs((await statistics(page)).at - 30) < .001);

  await seek(page, 60);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#save').click();
  const download = await downloadPromise;
  const bytes = await readFile(await download.path());
  check('Save print downloads a valid PNG', bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), { filename: download.suggestedFilename(), bytes: bytes.length });
  const dimensions = await page.locator('#artwork').evaluate(canvas => ({ width: canvas.width, height: canvas.height }));
  check('Export contains the artwork backing dimensions', bytes.readUInt32BE(16) === dimensions.width && bytes.readUInt32BE(20) === dimensions.height, dimensions);

  await seek(page, 0);
  await page.locator('#play').click();
  await page.waitForFunction(() => window.livingInkStudy.statistics().at > .08);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hiddenStart = await statistics(page);
  await page.waitForTimeout(150);
  const hiddenEnd = await statistics(page);
  check('Hidden tabs pause score and drawing without catch-up', !hiddenEnd.playing && hiddenStart.at === hiddenEnd.at && hiddenStart.frames === hiddenEnd.frames);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  check('Returning to the tab keeps playback paused', !(await statistics(page)).playing);

  await page.setViewportSize({ width: 1440, height: 500 });
  await page.evaluate(() => { window.scrollTo(0, 0); window.livingInkStudy.play(); });
  await page.waitForFunction(() => window.livingInkStudy.statistics().playing);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => document.querySelector('#artwork').getBoundingClientRect().bottom <= 0 && !window.livingInkStudy.statistics().playing);
  const offscreenStart = await statistics(page);
  await page.waitForTimeout(150);
  check('Offscreen artwork pauses its score and render loop', offscreenStart.frames === (await statistics(page)).frames && !offscreenStart.playing);
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.evaluate(() => window.scrollTo(0, 0));

  const reduced = await createPage(browser, report, { reducedMotion: 'reduce' });
  await visitStudy(reduced.page);
  await seek(reduced.page, 60);
  await reduced.page.evaluate(() => window.livingInkStudy.artwork.draw(62, true));
  check('Reduced motion restores the exact settled drawing trace', await reduced.page.evaluate(() => JSON.stringify(window.livingInkStudy.artwork.inspect())) === fast.trace);
  checkEquivalent('Reduced motion restores the exact consolidated terminal print', await rasterComparison(reduced.page, await pixels(reduced.page), fast.pixels));
  const reducedStart = await statistics(reduced.page);
  await reduced.page.waitForTimeout(200);
  check('Reduced-motion paused frame remains idle', (await statistics(reduced.page)).frames === reducedStart.frames);
  await reduced.context.close();

  const noJs = await createPage(browser, report, { javaScriptEnabled: false });
  await noJs.page.goto(origin, { waitUntil: 'networkidle' });
  check('No-JavaScript entry shows the renderer-generated print', await noJs.page.locator('img').evaluateAll(images => images.some(image => image.complete && image.naturalWidth > 0 && getComputedStyle(image).display !== 'none' && image.getBoundingClientRect().width > 0)));
  await noJs.context.close();

  const blocked = await createPage(browser, report);
  await blocked.context.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) { return type === '2d' ? null : original.call(this, type, ...args); };
  });
  await blocked.page.goto(origin, { waitUntil: 'networkidle' });
  check('Unavailable Canvas2D keeps a visible print', await blocked.page.locator('img').evaluateAll(images => images.some(image => image.complete && image.naturalWidth > 0 && getComputedStyle(image).display !== 'none' && image.getBoundingClientRect().width > 0)));
  await blocked.context.close();

  await mobileChecks(browser);
  check('Runtime requests stay local', report.externalRequests.length === 0, report.externalRequests);
  check('No audio files are fetched', !report.requests.some(url => /\.(?:wav|mp3|ogg|m4a|aac)(?:$|[?#])/i.test(url)));
  check('No uncaught browser errors', report.errors.length === 0, report.errors);
  await page.evaluate(() => window.livingInkStudy.dispose());
  const disposed = await statistics(page);
  await page.waitForTimeout(150);
  check('Dispose leaves no render loop running', !disposed.animating && (await statistics(page)).frames === disposed.frames);
  report.summary = { passed: report.checks.filter(item => item.passed).length, failed: report.checks.filter(item => !item.passed).length, performanceProfiled: false, physicalMobileTested: false };
  if (report.summary.failed) process.exitCode = 1;
  await writeFile(new URL('checks.json', review), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report.summary));
} catch (error) {
  report.errors.push(error.stack || String(error));
  await writeFile(new URL('checks.json', review), JSON.stringify(report, null, 2) + '\n');
  throw error;
} finally { await browser.close(); }
