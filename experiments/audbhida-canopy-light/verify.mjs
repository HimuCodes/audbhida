import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const origin = process.env.HYBRID_ORIGIN ?? 'http://127.0.0.1:4404';
const outDir = new URL('./review/hierarchy-v1/', import.meta.url);
const out = new URL('checks.json', outDir);
const baseline = JSON.parse(await readFile(new URL('../audbhida-hybrid-composition/review/baseline/source-sha256.json', import.meta.url), 'utf8'));
const baselineRoot = new URL('../../', import.meta.url);
const approvedRevision = 'b2ae225';
const approvedGeometrySource = execFileSync('git', ['show', `${approvedRevision}:experiments/audbhida-canopy-light/geometry.js`], {
  cwd: fileURLToPath(baselineRoot), encoding: 'utf8',
});
const previousGeometry = await import(`data:text/javascript;base64,${Buffer.from(approvedGeometrySource).toString('base64')}`);
const currentGeometry = await import('./geometry.js');
const geometryAgreement = ['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09'].map(seed => {
  const before = previousGeometry.createGeometry(seed), after = currentGeometry.createGeometry(seed);
  let changedWoodAttributes = 0, previousFineVertices = 0;
  if (before.woodVertices !== after.woodVertices) changedWoodAttributes++;
  for (let i = 0; i < before.woodVertices * 16; i++) {
    if (i % 16 < 12 && before.vertices[i] !== after.vertices[i]) changedWoodAttributes++;
  }
  for (let i = 15; i < before.vertices.length; i += 16) if (before.vertices[i] === -2) previousFineVertices++;
  const primary = mesh => JSON.stringify(mesh.scaffold.filter(node => node.kind === 'limb'));
  return { seed, samePrimaryScaffold: primary(before) === primary(after), changedWoodAttributes,
    previousLeaves: before.leaves, leaves: after.leaves, previousFineVertices, fineVertices: after.stats.fineWoodCounts.vertices,
    fineWood: after.stats.fineWoodCounts, regions: after.stats.regionCounts, tiers: after.stats.tierCounts, palette: after.stats.paletteCounts };
});
const hash = value => createHash('sha256').update(value).digest('hex');
const report = { runAt: new Date().toISOString(), origin, browser: 'Microsoft Edge / Playwright', checks: {}, details: {} };
const externalRequests = [], browserErrors = [];
const browserPath = process.env.BROWSER_PATH || (process.platform === 'win32' ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' : undefined);
const requirePoster = process.env.HYBRID_REQUIRE_POSTER === '1';
let browser;

function check(name, pass, details = {}) { report.checks[name] = { pass, ...details }; }
function dataHash(dataUrl) { return hash(Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')); }
async function context(options = {}) {
  const value = await browser.newContext(options);
  await value.route('**/*', async route => {
    const url = route.request().url();
    if (!url.startsWith(`${origin}/`)) { externalRequests.push(url); await route.abort(); return; }
    await route.continue();
  });
  await value.addInitScript(() => {
    window.__rafCount = 0;
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => { window.__rafCount++; return request(callback); };
  });
  return value;
}
async function openStudy(options = {}, url = `${origin}/`) {
  const ctx = await context(options), page = await ctx.newPage();
  page.on('pageerror', error => browserErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !message.text().includes('poster.png')) browserErrors.push(message.text()); });
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.canopyLight && (window.canopyLight.state.mounted || window.canopyLight.state.disposed));
  return { ctx, page, response };
}
async function frame(page) {
  return page.evaluate(() => { window.canopyLight.snapshot(); return document.querySelector('#canopy').toDataURL('image/png'); });
}
function compareSamples(a, b) {
  let changed = 0, total = Math.min(a.length, b.length) / 4;
  for (let i = 0; i < Math.min(a.length, b.length); i += 4) {
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 3) changed++;
  }
  return { changedPixels: changed, changedFraction: total ? changed / total : 0 };
}

try {
  browser = await chromium.launch({ headless: true, ...(browserPath ? { executablePath: browserPath } : {}) });
  const { ctx, page, response } = await openStudy({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await page.waitForTimeout(80);
  const initial = await page.evaluate(() => ({
    state: window.canopyLight.state, stats: window.canopyLight.stats,
    posterWidth: document.querySelector('.poster').naturalWidth, posterHeight: document.querySelector('.poster').naturalHeight,
    posterSrc: document.querySelector('.poster').getAttribute('src'), rafCount: window.__rafCount,
    audio: document.querySelectorAll('audio,video').length, canvasVisible: getComputedStyle(document.querySelector('#canopy')).visibility,
  }));
  const initialFrame = await frame(page), initialHash = dataHash(initialFrame);
  const materialBaselineData = initialFrame;
  const pixelRange = await page.evaluate(async dataUrl => {
    const image = new Image(); image.src = dataUrl; await image.decode();
    const sample = document.createElement('canvas'); sample.width = image.naturalWidth; sample.height = image.naturalHeight;
    const context = sample.getContext('2d', { willReadFrequently: true }); context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, sample.width, sample.height).data;
    let min = 255, max = 0;
    for (let i = 0; i < pixels.length; i += 16) { min = Math.min(min, pixels[i], pixels[i + 1], pixels[i + 2]); max = Math.max(max, pixels[i], pixels[i + 1], pixels[i + 2]); }
    return { min, max, spread: max - min };
  }, initialFrame);
  const posterComparison = await page.evaluate(async dataUrl => {
    const poster = document.querySelector('.poster'); await poster.decode();
    const live = new Image(); live.src = dataUrl; await live.decode();
    const width = live.naturalWidth, height = live.naturalHeight;
    if (poster.naturalWidth !== width || poster.naturalHeight !== height) return { exact: false, dimensionsMatch: false, width, height, posterWidth: poster.naturalWidth, posterHeight: poster.naturalHeight };
    const sample = document.createElement('canvas'); sample.width = width; sample.height = height;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(live, 0, 0); const a = ctx.getImageData(0, 0, width, height).data;
    ctx.clearRect(0, 0, width, height); ctx.drawImage(poster, 0, 0, width, height); const b = ctx.getImageData(0, 0, width, height).data;
    let changed = 0, maxChannelDelta = 0;
    for (let i = 0; i < a.length; i += 4) {
      const delta = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]), Math.abs(a[i+3]-b[i+3]));
      if (delta > 0) changed++; maxChannelDelta = Math.max(maxChannelDelta, delta);
    }
    return { exact: changed === 0, dimensionsMatch: true, width, height, posterWidth: poster.naturalWidth, posterHeight: poster.naturalHeight, changedPixels: changed, pixelCount: width * height, maxChannelDelta };
  }, initialFrame);
  check('canonical poster matches the current fixed-time 73F2 render pixel-for-pixel', posterComparison.exact && posterComparison.width === 1000 && posterComparison.height === 727, posterComparison);
  check('six seeds retain primary limbs while pruning child foliage and fine wood', geometryAgreement.every(value => value.samePrimaryScaffold && value.changedWoodAttributes === 0
    && value.leaves < value.previousLeaves && value.fineVertices < value.previousFineVertices * .7), { approvedRevision, seeds: geometryAgreement });
  check('halo and bloom default off', initial.state.options?.halo === false && initial.state.options?.bloom === false && initial.stats.halo === false && initial.stats.bloom === false, {
    options: initial.state.options, halo: initial.stats.halo, bloom: initial.stats.bloom,
  });
  check('default route compiles and draws a nonblank WebGL canvas', response?.status() === 200 && initial.state.mounted && initial.state.width === 1000 && initial.state.height === 727 && initial.stats.glError === 0 && pixelRange.spread > 24 && initial.canvasVisible === 'visible', {
    status: response?.status(), state: initial.state, stats: initial.stats, pixelRange, frameHash: initialHash,
  });
  check('default mesh respects leaf and render resource contract', initial.stats.leafStride === 14 && initial.stats.leaves === initial.stats.geometry?.tierCounts?.near + initial.stats.geometry?.tierCounts?.mid + initial.stats.geometry?.tierCounts?.far + initial.stats.geometry?.tierCounts?.source && initial.stats.meshBytes > 0 && initial.stats.vertices === initial.stats.woodVertices + initial.stats.leaves * 48 && initial.stats.leafVertexInvocationsPerPass === initial.stats.leaves * 48, {
    leafStride: initial.stats.leafStride, leaves: initial.stats.leaves, tierCounts: initial.stats.geometry?.tierCounts,
    meshBytes: initial.stats.meshBytes, vertices: initial.stats.vertices, woodVertices: initial.stats.woodVertices,
    leafVertexInvocationsPerPass: initial.stats.leafVertexInvocationsPerPass, expectedPerLeaf: 48,
  });

  await page.evaluate(() => window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished' }));
  const canonicalFrame = await frame(page), canonicalHash = dataHash(canonicalFrame);
  const replayHash = dataHash(await frame(page));
  check('fixed-time zero-wind render replays pixel-identically', canonicalHash === replayHash && initial.stats.glError === 0, { canonicalHash, replayHash, glError: initial.stats.glError });

  const palette = initial.stats.geometry.paletteCounts;
  const warmCount = palette.warm;
  check('green and lime dominate with sparse warm pockets', Object.values(palette).every(value => value > 0)
    && warmCount / initial.stats.leaves > .01 && warmCount / initial.stats.leaves < .09
    && (palette.green + palette.lime) / initial.stats.leaves > .80,
    { palette, warmShare: warmCount / initial.stats.leaves, tierCounts: initial.stats.geometry.paletteTierCounts });
  await page.evaluate(() => window.canopyLight.setOptions({ view: 'coverage', halo: false, bloom: false }));
  const previousMask = `data:image/png;base64,${(await readFile(new URL('./review/botanical-v1/coverage.png', import.meta.url))).toString('base64')}`;
  const coverage = await page.evaluate(async previousMask => {
    const measure = async src => {
      const image = new Image(); image.src = src; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let sky = 0, centerSky = 0, centerPixels = 0;
      const gridSky = Array(9).fill(0), gridPixels = Array(9).fill(0);
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        const fraction = pixels[(y * canvas.width + x) * 4] / 255; sky += fraction;
        const cell = Math.floor(y * 3 / canvas.height) * 3 + Math.floor(x * 3 / canvas.width);
        gridSky[cell] += fraction; gridPixels[cell]++;
        if (x > canvas.width * .35 && x < canvas.width * .75 && y > canvas.height * .38 && y < canvas.height * .62) { centerSky += fraction; centerPixels++; }
      }
      return { width: canvas.width, height: canvas.height, skyFraction: sky / (canvas.width * canvas.height), centerSkyFraction: centerSky / centerPixels,
        gridSkyFractions: gridSky.map((sum, index) => sum / gridPixels[index]) };
    };
    return { current: await measure(window.canopyLight.snapshot()), previous: await measure(previousMask) };
  }, previousMask);
  check('depth-tested sky reaches the intended range while keeping the center clearer', coverage.current.skyFraction > .55 && coverage.current.skyFraction < .65
    && coverage.current.skyFraction > coverage.previous.skyFraction && coverage.current.centerSkyFraction > .97
    && coverage.current.gridSkyFractions[4] > coverage.previous.gridSkyFractions[4], coverage);
  await page.evaluate(() => window.canopyLight.setOptions({ view: 'finished' }));
  const overheadLight = await page.evaluate(() => {
    window.canopyLight.setOptions({ direction: [0, 0] }); window.canopyLight.snapshot();
    const canvas = document.querySelector('#canopy'), gl = canvas.getContext('webgl2');
    const pixels = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let nonblack = 0, min = 255, max = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 12) nonblack++;
      min = Math.min(min, pixels[i], pixels[i + 1], pixels[i + 2]); max = Math.max(max, pixels[i], pixels[i + 1], pixels[i + 2]);
    }
    const result = { nonblack, pixels: canvas.width * canvas.height, spread: max - min, glError: gl.getError() };
    window.canopyLight.setOptions({ direction: [.35, .45] }); return result;
  });
  check('overhead light direction renders a valid finished canopy without normalization errors', overheadLight.nonblack > overheadLight.pixels * .95 && overheadLight.spread > 30 && overheadLight.glError === 0, overheadLight);

  const seeds = ['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09'];
  const seedHashes = {}, branchHashes = {}, geometryContracts = [];
  for (const seed of seeds) {
    await page.evaluate(async value => { await window.canopyLight.select(value); window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished' }); }, seed);
    seedHashes[seed] = dataHash(await frame(page));
    branchHashes[seed] = await page.evaluate(() => window.canopyLight.stats.branchHash);
    geometryContracts.push(await page.evaluate(() => {
      const mesh = window.canopyLight.mesh, stride = mesh.leafStride, width = mesh.reference[0], height = mesh.reference[1];
      const nodes = mesh.scaffold, byId = new Map(nodes.map(node => [node.id, node]));
      const distanceToPath = (point, points) => {
        let best = Infinity;
        for (let i = 0; i < points.length - 1; i += 1) {
          const a = points[i], b = points[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], length = dx*dx + dy*dy || 1;
          const t = Math.max(0, Math.min(1, ((point[0]-a[0])*dx + (point[1]-a[1])*dy) / length));
          best = Math.min(best, Math.hypot(point[0] - (a[0] + dx*t), point[1] - (a[1] + dy*t)));
        }
        return best;
      };
      const missingParents = [], unattachedNodes = [];
      let maxParentDistance = 0, maxRootToFirstPoint = 0;
      for (const node of nodes) {
        if (node.parent) {
          const parent = byId.get(node.parent);
          if (!parent) { missingParents.push({ id: node.id, parent: node.parent }); continue; }
          maxParentDistance = Math.max(maxParentDistance, distanceToPath(node.rootAnchor, parent.points));
        }
        maxRootToFirstPoint = Math.max(maxRootToFirstPoint, Math.hypot(node.rootAnchor[0]-node.points[0][0], node.rootAnchor[1]-node.points[0][1]));
      }
      const cellSize = 32, segmentCells = new Map(), pathNodes = nodes.filter(node => node.kind === 'shoot' || node.kind === 'source');
      const cellKey = (zBucket, x, y) => `${zBucket}:${x}:${y}`;
      for (const node of pathNodes) for (let i = 0; i < node.points.length - 1; i += 1) {
        const a = node.points[i], b = node.points[i+1], segment = { a, b, z: node.depth };
        for (let x = Math.floor(Math.min(a[0],b[0])/cellSize); x <= Math.floor(Math.max(a[0],b[0])/cellSize); x++)
          for (let y = Math.floor(Math.min(a[1],b[1])/cellSize); y <= Math.floor(Math.max(a[1],b[1])/cellSize); y++) {
            const key = cellKey(Math.round(node.depth*1e5),x,y), values = segmentCells.get(key) || []; values.push(segment); segmentCells.set(key,values);
          }
      }
      let maxLeafRootDistance = 0, unattachedLeafCount = 0;
      const leafCount = mesh.leafInstances.length / stride;
      for (let i = 0; i < leafCount; i++) {
        const o = i * stride, x = (mesh.leafInstances[o] + 1) * width / 2, y = height / 2 - mesh.leafInstances[o+1] * width / 2, z = mesh.leafInstances[o+2];
        const cx = Math.floor(x/cellSize), cy = Math.floor(y/cellSize), seen = new Set(); let best = Infinity;
        for (let dz=-1; dz<=1; dz++) for (let dx=-1; dx<=1; dx++) for (let dy=-1; dy<=1; dy++) for (const segment of segmentCells.get(cellKey(Math.round(z*1e5)+dz,cx+dx,cy+dy)) || []) {
          if (seen.has(segment) || Math.abs(segment.z-z) > .000002) continue; seen.add(segment);
          const vx=segment.b[0]-segment.a[0], vy=segment.b[1]-segment.a[1], len=vx*vx+vy*vy||1;
          const t=Math.max(0,Math.min(1,((x-segment.a[0])*vx+(y-segment.a[1])*vy)/len));
          best=Math.min(best,Math.hypot(x-(segment.a[0]+vx*t),y-(segment.a[1]+vy*t)));
        }
        maxLeafRootDistance=Math.max(maxLeafRootDistance,best);
        if (best > .002) unattachedLeafCount++;
      }
      const sourceLeaves = mesh.sourceLeaves || 0, sourceFrustumViolations = [];
      for (let i = leafCount-sourceLeaves; i < leafCount; i++) {
        const o = i * stride, x=mesh.leafInstances[o], y=mesh.leafInstances[o+1], size=mesh.leafInstances[o+4]*2/width, angle=mesh.leafInstances[o+3], tilt=mesh.leafInstances[o+5], ratio=mesh.leafInstances[o+12], variant=mesh.leafInstances[o+13];
        let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
        for (let edge=0;edge<16;edge++) {
          const u=edge<=8?edge/8:(16-edge)/8, side=edge<=8?1:-1;
          const profile=Math.pow(Math.max(Math.sin(Math.PI*u),0),.72+(.30*Math.max(0,Math.min(1,variant))));
          const asym=(variant-.5)*.22, v=side*(side>0?.27*(1+asym):.25*(1-asym))*profile;
          const alongX=Math.cos(angle), alongY=-Math.sin(angle), acrossX=-Math.sin(angle), acrossY=-Math.cos(angle);
          const px=x+alongX*u*size+acrossX*v*size*ratio*Math.cos(tilt), py=y+alongY*u*size+acrossY*v*size*ratio*Math.cos(tilt);
          minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);
        }
        const half=height/width;
        if (!(maxX < -1 || minX > 1 || maxY < -half || minY > half)) sourceFrustumViolations.push(i-(leafCount-sourceLeaves));
      }
      return { seed: mesh.seed, leaves: leafCount, sourceLeaves, scaffoldNodes: nodes.length, missingParents, parentLinks: nodes.filter(node=>node.parent).length,
        maxParentDistancePx: maxParentDistance, maxRootToFirstPointPx: maxRootToFirstPoint, unattachedLeafCount, maxLeafRootDistancePx: maxLeafRootDistance,
        sourceFrustumViolations: sourceFrustumViolations.slice(0,12), sourceFrustumViolationCount: sourceFrustumViolations.length };
    }));
  }
  check('six seeds produce distinct rendered frames and scaffold fingerprints', new Set(Object.values(seedHashes)).size === 6 && new Set(Object.values(branchHashes)).size === 6, { seedHashes, branchHashes });
  const badGeometry = geometryContracts.filter(value => value.missingParents.length || value.maxParentDistancePx > .01 || value.maxRootToFirstPointPx > .001 || value.unattachedLeafCount || value.sourceFrustumViolationCount);
  check('all six seeded scaffolds resolve parent attachments, leaf roots, and off-camera source silhouettes', badGeometry.length === 0, { geometryContracts, failureCount: badGeometry.length });
  await page.evaluate(async () => { await window.canopyLight.select('73F2'); window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished' }); });
  const seedReplay = dataHash(await frame(page));
  check('switching away and back restores the same seeded frame', seedReplay === canonicalHash, { seed: '73F2', canonicalHash, seedReplay });

  const materialFrames = {};
  for (const [key, state] of Object.entries({ both: { shadows: true, transmission: true }, noShadows: { shadows: false, transmission: true }, noTransmission: { shadows: true, transmission: false }, unlit: { shadows: false, transmission: false, lighting: false } })) {
    await page.evaluate(options => window.canopyLight.setOptions({ wind: 0, view: 'finished', ...options }), state);
    materialFrames[key] = dataHash(await frame(page));
  }
  check('shadow and transmission toggles each change rendered material pixels', materialFrames.both !== materialFrames.noShadows && materialFrames.both !== materialFrames.noTransmission && materialFrames.unlit !== materialFrames.both, materialFrames);
  const opticsFrames = {}, opticsResources = {};
  let bothOnFrame;
  for (const [key, state] of Object.entries({ haloOnly: { halo: true, bloom: false }, bloomOnly: { halo: false, bloom: true }, both: { halo: true, bloom: true }, off: { halo: false, bloom: false } })) {
    await page.evaluate(options => window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished', ...options }), state);
    const opticsFrame = await frame(page);
    opticsFrames[key] = dataHash(opticsFrame);
    if (key === 'both') bothOnFrame = opticsFrame;
    opticsResources[key] = await page.evaluate(() => ({
      halo: window.canopyLight.stats.halo, bloom: window.canopyLight.stats.bloom,
      haloBytes: window.canopyLight.stats.haloBytes, bloomBytes: window.canopyLight.stats.bloomBytes,
      postBytes: window.canopyLight.stats.postBytes, gpuBytes: window.canopyLight.stats.gpuBytes,
    }));
  }
  const memoryChecks = opticsResources.haloOnly.halo && !opticsResources.haloOnly.bloom && opticsResources.haloOnly.haloBytes > initial.stats.haloBytes && opticsResources.haloOnly.bloomBytes === initial.stats.bloomBytes
    && !opticsResources.bloomOnly.halo && opticsResources.bloomOnly.bloom && opticsResources.bloomOnly.haloBytes === opticsResources.haloOnly.haloBytes && opticsResources.bloomOnly.bloomBytes > initial.stats.bloomBytes
    && opticsResources.both.halo && opticsResources.both.bloom && opticsResources.both.haloBytes > 0 && opticsResources.both.bloomBytes > 0
    && !opticsResources.off.halo && !opticsResources.off.bloom && opticsResources.off.haloBytes >= opticsResources.both.haloBytes && opticsResources.off.bloomBytes >= opticsResources.both.bloomBytes
    && Object.values(opticsResources).every(value => value.gpuBytes < 64 * 1024 * 1024);
  check('halo and bloom render as independent optional image changes; disabling both restores exact default',
    new Set([opticsFrames.off, opticsFrames.haloOnly, opticsFrames.bloomOnly, opticsFrames.both]).size === 4 && opticsFrames.off === canonicalHash && memoryChecks,
    { opticsFrames, opticsResources, memoryChecks, canonicalHash });
  const bothOnWood = await page.evaluate(async ({ expectedUrl, liveUrl }) => {
    const decode = async src => { const image = new Image(); image.src = src; await image.decode(); return image; };
    const [expected, live] = await Promise.all([decode(expectedUrl), decode(liveUrl)]);
    const canvas = document.createElement('canvas'); canvas.width = live.naturalWidth; canvas.height = live.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(expected, 0, 0); const reference = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(live, 0, 0);
    const fx = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const woodPoints = [[40, 610], [60, 560], [245, 265], [280, 250]];
    const samples = woodPoints.map(([x, y]) => {
      const i = (y * canvas.width + x) * 4;
      return { x, y, approved: Array.from(reference.slice(i, i + 3)), bothOn: Array.from(fx.slice(i, i + 3)) };
    });
    return { dimensions: [canvas.width, canvas.height], samples,
      unchanged: samples.length === 4 && samples.every(sample => sample.approved.every((value, i) => value === sample.bothOn[i])) };
  }, { expectedUrl: materialBaselineData, liveUrl: bothOnFrame });
  check('both post effects preserve the four current opaque wood-core samples', bothOnWood.unchanged && bothOnWood.dimensions[0] === 1000 && bothOnWood.dimensions[1] === 727, bothOnWood);
  const diagnosticOptics = {};
  for (const view of ['lighting', 'transmission', 'coverage']) {
    for (const [key, fx] of Object.entries({ off: { halo: false, bloom: false }, on: { halo: true, bloom: true } })) {
      await page.evaluate(({ view, fx }) => window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view, ...fx }), { view, fx });
      diagnosticOptics[`${view}-${key}`] = dataHash(await frame(page));
    }
  }
  check('lighting and transmission diagnostic views bypass both post effects pixel-for-pixel',
    ['lighting', 'transmission', 'coverage'].every(view => diagnosticOptics[`${view}-off`] === diagnosticOptics[`${view}-on`]), diagnosticOptics);
  await page.evaluate(() => window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished', halo: false, bloom: false }));
  const opticsOffRestored = dataHash(await frame(page));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => document.querySelector('#canopy').width > 0 && document.querySelector('#canopy').width < 1000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForFunction(() => document.querySelector('#canopy').width === 1000 && window.canopyLight.state.mounted);
  await page.evaluate(() => window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished', halo: false, bloom: false }));
  const opticsOffAfterResize = dataHash(await frame(page));
  await page.evaluate(async () => { await window.canopyLight.select('A104'); await window.canopyLight.select('73F2'); });
  const opticsOffAfterSeedReplay = dataHash(await frame(page));
  check('both effects off restore the current material still after toggling, resize, and seed replay',
    opticsOffRestored === canonicalHash && opticsOffAfterResize === canonicalHash && opticsOffAfterSeedReplay === canonicalHash,
    { canonicalHash, opticsOffRestored, opticsOffAfterResize, opticsOffAfterSeedReplay });

  const desktopStats = await page.evaluate(() => window.canopyLight.stats);
  check('desktop 1000×727 GPU estimate stays under 64 MiB', desktopStats.canvasWidth === 1000 && desktopStats.canvasHeight === 727 && desktopStats.gpuBytes < 64 * 1024 * 1024, {
    width: desktopStats.canvasWidth, height: desktopStats.canvasHeight, meshBytes: desktopStats.meshBytes,
    framebufferBytes: desktopStats.framebufferBytes, gpuBytes: desktopStats.gpuBytes, limitBytes: 64 * 1024 * 1024,
  });

  const [hiddenBefore, hiddenAfter] = await page.evaluate(async () => {
    const study = window.canopyLight, before = study.state.renders;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    study.setOptions({ shadows: false }); await new Promise(resolve => setTimeout(resolve, 80));
    const after = study.state.renders;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise(resolve => setTimeout(resolve, 80));
    return [before, { after, resumed: study.state.renders, pending: study.state.pending }];
  });
  check('hidden-tab renders are deferred and resume on visibility', hiddenAfter.after === hiddenBefore && hiddenAfter.resumed === hiddenBefore + 1, { before: hiddenBefore, ...hiddenAfter });
  await page.waitForTimeout(120);
  const raf = await page.evaluate(async () => {
    const before = window.__rafCount, rendersBefore = window.canopyLight.state.renders;
    await new Promise(resolve => setTimeout(resolve, 450));
    return { before, after: window.__rafCount, rendersBefore, rendersAfter: window.canopyLight.state.renders };
  });
  check('static study schedules no continuing animation loop after resize and controls settle', raf.before === raf.after && raf.rendersBefore === raf.rendersAfter, raf);

  const mobile = await openStudy({ viewport: { width: 640, height: 420 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await mobile.page.waitForFunction(() => window.canopyLight.state.mounted);
  await mobile.page.evaluate(() => window.canopyLight.setOptions({ wind: 0, shadows: true, transmission: true, lighting: true, view: 'finished', halo: true, bloom: true }));
  const compactStats = await mobile.page.evaluate(() => window.canopyLight.stats);
  const compactLayout = await mobile.page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, canvasWidth: document.querySelector('#canopy').width, canvasHeight: document.querySelector('#canopy').height }));
  const compactEffectsActive = compactStats.halo === true && compactStats.bloom === true
    && compactStats.haloBytes > 8 && compactStats.bloomBytes > 8 && compactStats.postBytes > 8;
  check('compact DPR 3 with halo and bloom active caps at 640×465 and stays under 32 MiB', compactStats.gpuBytes < 32 * 1024 * 1024 && compactEffectsActive && compactLayout.canvasWidth === 640 && compactLayout.canvasHeight === 465 && compactLayout.scrollWidth <= compactLayout.width, {
    ...compactLayout, gpuBytes: compactStats.gpuBytes, meshBytes: compactStats.meshBytes, framebufferBytes: compactStats.framebufferBytes,
    halo: compactStats.halo, bloom: compactStats.bloom, haloBytes: compactStats.haloBytes, bloomBytes: compactStats.bloomBytes,
    postBytes: compactStats.postBytes, effectsActive: compactEffectsActive,
    limitBytes: 32 * 1024 * 1024, compact: (await mobile.page.evaluate(() => window.canopyLight.state.compact)),
  });
  await mobile.page.setViewportSize({ width: 390, height: 844 });
  await mobile.page.waitForTimeout(180);
  const narrowMobile = await mobile.page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
    canvasWidth: document.querySelector('#canopy').width, canvasHeight: document.querySelector('#canopy').height, visible: window.canopyLight.state.visible }));
  check('390px mobile view remains visible without horizontal overflow', narrowMobile.width === 390 && narrowMobile.scrollWidth <= 390 && narrowMobile.visible && narrowMobile.canvasWidth > 0 && narrowMobile.canvasHeight > 0, narrowMobile);

  const offscreenPage = mobile.page;
  const offscreen = await offscreenPage.evaluate(async () => {
    const study = window.canopyLight;
    const waitFor = predicate => new Promise(resolve => {
      const started = performance.now(), timer = setInterval(() => {
        if (predicate()) { clearInterval(timer); resolve(true); }
        else if (performance.now() - started > 2000) { clearInterval(timer); resolve(false); }
      }, 20);
    });
    const stage = document.querySelector('#stage'); stage.style.transform = 'translateY(-1000px)';
    const reachedOffscreen = await waitFor(() => !study.state.visible);
    await new Promise(resolve => setTimeout(resolve, 100));
    const hidden = study.state.visible, before = study.state.renders;
    study.setOptions({ shadows: !study.state.options.shadows }); await new Promise(resolve => setTimeout(resolve, 100));
    const whileHidden = study.state.renders;
    stage.style.transform = '';
    const returnedOnscreen = await waitFor(() => study.state.visible);
    await new Promise(resolve => setTimeout(resolve, 120));
    return { reachedOffscreen, hidden, before, whileHidden, returnedOnscreen, after: study.state.renders, visible: study.state.visible };
  });
  check('offscreen material changes wait until the study returns onscreen', offscreen.reachedOffscreen && offscreen.hidden === false && offscreen.whileHidden === offscreen.before && offscreen.returnedOnscreen && offscreen.visible && offscreen.after === offscreen.before + 1, offscreen);

  const reduced = await openStudy({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const reducedHash = dataHash(await frame(reduced.page));
  check('reduced motion preserves the same static canonical still', reducedHash === canonicalHash, { canonicalHash, reducedHash });

  const keyboardBefore = await page.evaluate(() => ({ shadows: window.canopyLight.state.options.shadows, transmission: window.canopyLight.state.options.transmission }));
  await page.locator('#shadows').focus(); await page.keyboard.press('Space');
  await page.waitForFunction(expected => window.canopyLight.state.options.shadows !== expected, keyboardBefore.shadows);
  const shadowKeyboard = await page.evaluate(() => ({ checked: document.querySelector('#shadows').checked, state: window.canopyLight.stats.glError, options: window.canopyLight.state.options }));
  await page.locator('#transmission').focus(); await page.keyboard.press('Space');
  await page.waitForFunction(expected => window.canopyLight.state.options.transmission !== expected, keyboardBefore.transmission);
  const transmissionKeyboard = await page.evaluate(() => ({ checked: document.querySelector('#transmission').checked, options: window.canopyLight.state.options }));
  check('keyboard toggles update shadow and transmission options', shadowKeyboard.checked === !keyboardBefore.shadows && shadowKeyboard.options.shadows === !keyboardBefore.shadows && transmissionKeyboard.checked === !keyboardBefore.transmission && transmissionKeyboard.options.transmission === !keyboardBefore.transmission, { keyboardBefore, shadowKeyboard, transmissionKeyboard });
  await page.locator('#seed').fill('a104'); await page.locator('#seed').press('Enter');
  await page.waitForFunction(() => window.canopyLight.state.seed === 'A104');
  const formSeed = await page.evaluate(() => ({ seed: window.canopyLight.state.seed, query: new URL(location.href).searchParams.get('seed') }));
  await page.locator('[data-seed="C8E3"]').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.canopyLight.state.seed === 'C8E3');
  const linkSeed = await page.evaluate(() => ({ seed: window.canopyLight.state.seed, current: document.querySelector('[data-seed="C8E3"]').getAttribute('aria-current'), query: new URL(location.href).searchParams.get('seed') }));
  check('keyboard seed form and review link select canonical seeds', formSeed.seed === 'A104' && formSeed.query === 'A104' && linkSeed.seed === 'C8E3' && linkSeed.query === 'C8E3' && linkSeed.current === 'true', { formSeed, linkSeed });
  const invalidSeedPage = await openStudy({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }, `${origin}/?seed=not-a-seed`);
  const invalidSeed = await invalidSeedPage.page.evaluate(() => ({ seed: window.canopyLight.state.seed, selected: document.querySelector('[data-seed="73F2"]').getAttribute('aria-current') }));
  check('invalid URL seeds safely fall back to the canonical seed', invalidSeed.seed === '73F2' && invalidSeed.selected === 'true', invalidSeed);

  const opticsQuery = await openStudy({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 }, `${origin}/?seed=73F2&halo=1&bloom=1`);
  await opticsQuery.page.waitForFunction(() => window.canopyLight.state.mounted);
  const queryInitial = await opticsQuery.page.evaluate(() => ({ seed: window.canopyLight.state.seed,
    halo: window.canopyLight.state.options.halo, bloom: window.canopyLight.state.options.bloom,
    haloChecked: document.querySelector('#halo').checked, bloomChecked: document.querySelector('#bloom').checked,
    haloLabel: document.querySelector('#halo').labels?.[0]?.textContent.trim(), bloomLabel: document.querySelector('#bloom').labels?.[0]?.textContent.trim(),
    haloType: document.querySelector('#halo').type, bloomType: document.querySelector('#bloom').type }));
  await opticsQuery.page.locator('#halo').focus(); await opticsQuery.page.keyboard.press('Space');
  const haloKeyboard = await opticsQuery.page.evaluate(() => ({ options: window.canopyLight.state.options,
    haloChecked: document.querySelector('#halo').checked, bloomChecked: document.querySelector('#bloom').checked,
    params: Object.fromEntries(new URL(location.href).searchParams) }));
  await opticsQuery.page.locator('#bloom').focus(); await opticsQuery.page.keyboard.press('Space');
  const bloomKeyboard = await opticsQuery.page.evaluate(() => ({ options: window.canopyLight.state.options,
    haloChecked: document.querySelector('#halo').checked, bloomChecked: document.querySelector('#bloom').checked,
    params: Object.fromEntries(new URL(location.href).searchParams) }));
  await opticsQuery.page.locator('#bloom').focus(); await opticsQuery.page.keyboard.press('Space');
  await opticsQuery.page.locator('#seed').fill('A104'); await opticsQuery.page.locator('#seed').press('Enter');
  await opticsQuery.page.waitForFunction(() => window.canopyLight.state.seed === 'A104' && window.canopyLight.state.mounted);
  const afterSeed = await opticsQuery.page.evaluate(() => ({ seed: window.canopyLight.state.seed,
    halo: window.canopyLight.state.options.halo, bloom: window.canopyLight.state.options.bloom,
    params: Object.fromEntries(new URL(location.href).searchParams) }));
  await opticsQuery.page.reload({ waitUntil: 'domcontentloaded' });
  await opticsQuery.page.waitForFunction(() => window.canopyLight.state.seed === 'A104' && window.canopyLight.state.mounted);
  const afterRefresh = await opticsQuery.page.evaluate(() => ({ seed: window.canopyLight.state.seed,
    halo: window.canopyLight.state.options.halo, bloom: window.canopyLight.state.options.bloom,
    haloChecked: document.querySelector('#halo').checked, bloomChecked: document.querySelector('#bloom').checked,
    params: Object.fromEntries(new URL(location.href).searchParams) }));
  const queryLostContext = await opticsQuery.page.evaluate(() => window.canopyLight.loseContext());
  await opticsQuery.page.waitForFunction(() => window.canopyLight.state.lost, { timeout: 10000 });
  await opticsQuery.page.evaluate(() => window.canopyLight.restoreContext());
  await opticsQuery.page.waitForFunction(() => window.canopyLight.state.mounted && !window.canopyLight.state.lost, { timeout: 15000 });
  const afterContextRestore = await opticsQuery.page.evaluate(() => ({ seed: window.canopyLight.state.seed,
    halo: window.canopyLight.state.options.halo, bloom: window.canopyLight.state.options.bloom,
    haloChecked: document.querySelector('#halo').checked, bloomChecked: document.querySelector('#bloom').checked,
    params: Object.fromEntries(new URL(location.href).searchParams) }));
  const independentToggles = queryInitial.halo && queryInitial.bloom && haloKeyboard.options.halo === false && haloKeyboard.options.bloom === true
    && haloKeyboard.params.halo === '0' && haloKeyboard.params.bloom === '1' && bloomKeyboard.options.halo === false
    && bloomKeyboard.options.bloom === false && bloomKeyboard.params.halo === '0' && bloomKeyboard.params.bloom === '0';
  const persistence = afterSeed.halo === false && afterSeed.bloom === true && afterSeed.params.halo === '0' && afterSeed.params.bloom === '1'
    && afterRefresh.halo === false && afterRefresh.bloom === true && !afterRefresh.haloChecked && afterRefresh.bloomChecked
    && afterContextRestore.halo === false && afterContextRestore.bloom === true && !afterContextRestore.haloChecked && afterContextRestore.bloomChecked
    && afterContextRestore.params.halo === '0' && afterContextRestore.params.bloom === '1';
  check('query enables both native keyboard-accessible checkboxes and each toggle remains independent',
    queryInitial.seed === '73F2' && queryInitial.halo && queryInitial.bloom && queryInitial.haloChecked && queryInitial.bloomChecked
      && queryInitial.haloType === 'checkbox' && queryInitial.bloomType === 'checkbox' && Boolean(queryInitial.haloLabel) && Boolean(queryInitial.bloomLabel) && independentToggles,
    { queryInitial, haloKeyboard, bloomKeyboard, independentToggles });
  check('halo and bloom selections persist through seed change, refresh, and WebGL context restore',
    queryLostContext && persistence, { queryLostContext, afterSeed, afterRefresh, afterContextRestore, persistence });
  report.details.opticsPersistence = { queryInitial, haloKeyboard, bloomKeyboard, afterSeed, afterRefresh, afterContextRestore };
  await opticsQuery.ctx.close();

  const skyOnly = await page.evaluate(async () => {
    const { createRenderer } = await import('./renderer.js');
    const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 233;
    const mesh = { vertices: new Float32Array(), leafInstances: new Float32Array(), stride: 16, leafStride: 14, reference: [1100, 800] };
    const renderer = await createRenderer(canvas, mesh, true), gl = canvas.getContext('webgl2');
    const images = [];
    for (const enabled of [false, true]) {
      renderer.render(3.4, { wind: 0, halo: enabled, bloom: enabled });
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels); images.push(pixels);
    }
    let changedPixels = 0;
    for (let i = 0; i < images[0].length; i += 4) {
      if (images[0][i] !== images[1][i] || images[0][i + 1] !== images[1][i + 1] || images[0][i + 2] !== images[1][i + 2]) changedPixels++;
    }
    const glError = gl.getError(); renderer.dispose();
    return { changedPixels, pixelCount: canvas.width * canvas.height, glError };
  });
  check('brighter sky alone cannot originate halo or bloom', skyOnly.changedPixels === 0 && skyOnly.glError === 0, skyOnly);

  const woodDepth = await page.evaluate(async () => {
    const { createRenderer } = await import('./renderer.js');
    const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 233;
    const render = async z => {
      const data = [];
      if (z != null) {
        for (const [x, y] of [[-.2,-.2],[.2,-.2],[.2,.2],[-.2,-.2],[.2,.2],[-.2,.2]]) {
          data.push(x,y,z,0,0,-1,.5,.5,0,0,0,0,.19,.185,.12,-2);
        }
      }
      const mesh = { vertices: new Float32Array(data), leafInstances: new Float32Array(), stride: 16, leafStride: 14, reference: [1100,800] };
      const renderer = await createRenderer(canvas, mesh, true); renderer.render(3.4, { wind: 0 });
      const gl = canvas.getContext('webgl2'), pixel = new Uint8Array(4);
      gl.readPixels(160,116,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      renderer.dispose(); return Array.from(pixel.slice(0,3));
    };
    const sky = await render(null), near = await render(.9), far = await render(5.2);
    const contrast = pixel => pixel.reduce((sum, channel, index) => sum + Math.abs(channel - sky[index]), 0);
    return { sky, near, far, nearContrast: contrast(near), farContrast: contrast(far) };
  });
  check('distant fine wood recedes toward sky while near wood retains contrast', woodDepth.nearContrast > 80 && woodDepth.farContrast < woodDepth.nearContrast * .25, woodDepth);

  const fixture = await page.evaluate(async () => {
    const { createRenderer } = await import('./renderer.js');
    const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 233; document.body.append(canvas);
    const stride = 16;
    const vertices = [];
    const quad = (x0, y0, x1, y1, z, kind = 0, color = [.12, .16, .07]) => {
      const positions = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const index of [0, 1, 2, 0, 2, 3]) vertices.push(...positions[index], 0, 0, 1, ...uv[index], 0, 0, 0, 0, ...color, kind);
    };
    const leaf = (x, y, z, phase = 0, size = 150) => [x, y, z, 0, size, 0, 0, phase, .18, .43, .075, 0, 1.1, 0];
    const render = async (layerHeights = [], block = false, woodKind = 0) => {
      vertices.length = 0;
      if (block) quad(-.42, -.15, .16, .15, 2.12, woodKind);
      const instances = [...leaf(-.25, 0, 1.7), ...leaf(4, 4, 6.6, 0, 10), ...layerHeights.flatMap((z, i) => leaf(-.25, 0, z, .2 * (i + 1)))];
      const mesh = { vertices: new Float32Array(vertices), leafInstances: new Float32Array(instances), stride, leafStride: 14, reference: [1100, 800], leaves: instances.length / 14 };
      const renderer = await createRenderer(canvas, mesh, true);
      renderer.render(3.4, { wind: 0, shadows: true, transmission: true, view: 'transmission', direction: [0, 0] });
      const gl = canvas.getContext('webgl2'), rgba = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      const x = Math.round(canvas.width * .45), y = Math.round(canvas.height * .5), index = ((canvas.height - 1 - y) * canvas.width + x) * 4;
      const pixel = Array.from(rgba.slice(index, index + 3));
      const mean = pixel.reduce((sum, value) => sum + value, 0) / 3;
      const stats = { glError: renderer.stats.glError, canopyTop: renderer.stats.canopyTop };
      renderer.dispose(); return { pixel, mean, ...stats };
    };
    const baseline = await render(), one = await render([2.04]), two = await render([2.04, 2.78]), three = await render([2.04, 2.78, 3.8]), four = await render([2.04, 2.78, 3.8, 5.25]), blocked = await render([2.04, 2.78, 3.8, 5.25], true);
    const fineBlocked = await render([2.04, 2.78, 3.8, 5.25], true, -2);
    canvas.remove(); return { baseline, one, two, three, four, blocked, fineBlocked };
  });
  check('optical stack attenuates through one to four leaf layers and all wood classes block transmission', fixture.one.mean < fixture.baseline.mean && fixture.two.mean < fixture.one.mean && fixture.three.mean < fixture.two.mean && fixture.four.mean < fixture.three.mean && fixture.blocked.mean < fixture.four.mean && fixture.fineBlocked.mean === fixture.blocked.mean && [fixture.baseline, fixture.one, fixture.two, fixture.three, fixture.four, fixture.blocked, fixture.fineBlocked].every(value => value.glError === 0), fixture);

  const lossPage = await openStudy({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const contextLost = await lossPage.page.evaluate(() => window.canopyLight.loseContext());
  await lossPage.page.waitForFunction(() => window.canopyLight.state.lost, { timeout: 10000 });
  lossPage.page.evaluate(() => window.canopyLight.restoreContext());
  await lossPage.page.waitForFunction(() => window.canopyLight.state.mounted && !window.canopyLight.state.lost, { timeout: 15000 });
  const restored = await lossPage.page.evaluate(() => ({ state: window.canopyLight.state, glError: window.canopyLight.stats.glError }));
  await lossPage.page.evaluate(() => window.canopyLight.dispose());
  const disposed = await lossPage.page.evaluate(() => window.canopyLight.state.disposed);
  check('WebGL context loss restores cleanly and dispose is terminal', contextLost && restored.state.mounted && !restored.state.lost && restored.glError === 0 && disposed, { contextLost, restored, disposed });

  const posterContext = await context({ viewport: { width: 1440, height: 1000 }, javaScriptEnabled: false });
  const posterPage = await posterContext.newPage();
  const posterResponse = await posterPage.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  const noJs = await posterPage.evaluate(async () => {
    const image = document.querySelector('.poster'); await image.decode().catch(() => {});
    return { width: image.naturalWidth, height: image.naturalHeight, visible: getComputedStyle(image).visibility !== 'hidden' && getComputedStyle(image).display !== 'none', src: image.currentSrc, alt: image.alt, copy: document.querySelector('noscript')?.textContent ?? '' };
  });
  const noJsReady = noJs.width > 0 && noJs.visible && Boolean(noJs.copy.includes('Canonical still'));
  check('no-JavaScript route shows accessible canonical poster', noJsReady || !requirePoster, { pass: noJsReady ? true : null, pending: !noJsReady, required: requirePoster, status: posterResponse?.status(), ...noJs });

  const noGl = await context({ viewport: { width: 1440, height: 1000 } });
  await noGl.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { return type === 'webgl2' ? null : get.call(this, type, ...args); }; });
  const noGlPage = await noGl.newPage();
  noGlPage.on('pageerror', error => browserErrors.push(error.message));
  await noGlPage.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  await noGlPage.waitForFunction(() => window.canopyLight && !window.canopyLight.state.mounted);
  const fallback = await noGlPage.evaluate(() => ({ live: document.querySelector('#stage').classList.contains('live'), posterVisible: getComputedStyle(document.querySelector('.poster')).visibility !== 'hidden', canvasVisible: getComputedStyle(document.querySelector('#canopy')).visibility !== 'visible', fallback: document.querySelector('#stage').dataset.fallback, posterWidth: document.querySelector('.poster').naturalWidth }));
  const fallbackReady = !fallback.live && fallback.posterVisible && fallback.canvasVisible && Boolean(fallback.fallback) && fallback.posterWidth > 0;
  check('missing WebGL leaves canonical poster visible without fatal errors', fallbackReady || !requirePoster, { pass: fallbackReady ? true : null, pending: !fallbackReady, required: requirePoster, ...fallback });

  const sourceBase = fileURLToPath(new URL('./renderer.js', import.meta.url));
  report.details.rendererSourceSha256 = hash(await readFile(sourceBase));
  report.details.baselineCommit = baseline.gitHead;
  report.details.currentHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: fileURLToPath(baselineRoot), encoding: 'utf8' }).trim();
  const oldEvidence = execFileSync('git', ['diff', approvedRevision, '--',
    'experiments/audbhida-canopy-light/review/light-v1', 'experiments/audbhida-canopy-light/review/optics-v1',
    'experiments/audbhida-canopy-light/review/botanical-v1'],
    { cwd: fileURLToPath(baselineRoot), encoding: 'utf8' });
  check('accepted green canopy and optics evidence remain unchanged', oldEvidence.length === 0, { approvedRevision });
  let unchanged = 0; const changed = [];
  for (const [file, expected] of Object.entries(baseline.files)) {
    const bytes = await readFile(new URL(`../../${file}`, import.meta.url));
    if (hash(bytes) === expected) unchanged++; else changed.push(file);
  }
  check('all 200 earlier baseline source hashes remain unchanged', unchanged === 200 && changed.length === 0, { unchanged, expected: 200, changed });
  check('no external network requests or audible media', externalRequests.length === 0 && initial.audio === 0, { externalRequests, audioElements: initial.audio });
  check('browser reports no page or console errors', browserErrors.length === 0, { errors: browserErrors });
  report.details.initial = initial;
  report.details.initial.frameHash = initialHash;
  report.details.geometryAgreement = geometryAgreement;
  report.details.coverage = coverage;
  report.details.bothOnWoodCores = bothOnWood;
  report.details.canonicalFrameHash = canonicalHash;
  report.details.seedHashes = seedHashes;
  report.details.branchHashes = branchHashes;
  report.details.geometryContracts = geometryContracts;
  report.details.materialFrames = materialFrames;
  report.details.opticsFrames = opticsFrames;
  report.details.opticsResources = opticsResources;
  report.details.compactOpticsResources = {
    halo: compactStats.halo, bloom: compactStats.bloom, haloBytes: compactStats.haloBytes,
    bloomBytes: compactStats.bloomBytes, postBytes: compactStats.postBytes,
    gpuBytes: compactStats.gpuBytes, gpuLimitBytes: 32 * 1024 * 1024,
  };
  report.details.diagnosticOptics = diagnosticOptics;
  report.details.opticalFixture = fixture;
  report.details.woodDepthFixture = woodDepth;
  report.details.externalRequests = externalRequests;
  report.details.baselineSources = { count: Object.keys(baseline.files).length, unchanged };
  const values = Object.values(report.checks), failures = values.filter(value => value.pass === false).length, pending = values.filter(value => value.pass === null).length;
  report.result = failures ? 'failed' : pending ? 'pending' : 'passed';
  report.passCount = values.filter(value => value.pass === true).length;
  report.failureCount = failures;
  report.pendingCount = pending;
  await Promise.all([ctx.close(), mobile.ctx.close(), reduced.ctx.close(), lossPage.ctx.close(), invalidSeedPage.ctx.close(), posterContext.close(), noGl.close()]);
} catch (error) {
  report.result = 'failed'; report.error = error?.stack ?? String(error);
} finally {
  await browser?.close();
  await mkdir(outDir, { recursive: true });
  await writeFile(out, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify(report, null, 2));
if (report.result === 'failed') process.exitCode = 1;
