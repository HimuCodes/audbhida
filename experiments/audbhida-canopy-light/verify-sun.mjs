import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createGeometry } from './geometry.js';
import { createPoseState, transformPoint, updatePose } from './motion.js';

const ROOT = new URL('../../', import.meta.url);
const REPORT_DIR = new URL('./review/sun-v1/', import.meta.url);
const PHASE = process.env.SUN_VERIFY_PHASE ?? 'wind';
const APPROVED_REVISION = '9ed2067';
const SEEDS = ['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09'];
const TIMES = [3.4, 5.6, 8.1];
const WINDS = [0, 0.35, 0.75];

if (!['wind', 'all'].includes(PHASE)) {
  throw new Error(`Unsupported SUN_VERIFY_PHASE=${PHASE}; use "wind" or "all".`);
}

const report = {
  runAt: new Date().toISOString(),
  phase: PHASE,
  approvedRevision: APPROVED_REVISION,
  seeds: SEEDS,
  checks: {},
  details: {},
};

function check(name, pass, details = {}) {
  report.checks[name] = { pass: Boolean(pass), ...details };
}

function bytesOf(array) {
  return Buffer.from(array.buffer, array.byteOffset, array.byteLength);
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

async function compareCompositorScreenshots(page, screenshots) {
  return page.evaluate(async images => {
    const decode = async base64 => {
      const image = new Image(); image.src = `data:image/png;base64,${base64}`; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true }); context.drawImage(image, 0, 0);
      const pixels = new Uint8Array(context.getImageData(0, 0, canvas.width, canvas.height).data);
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', pixels)))
        .map(value => value.toString(16).padStart(2, '0')).join('');
      canvas.remove(); return { pixels, width: image.naturalWidth, height: image.naturalHeight, hash };
    };
    const decoded = await Promise.all(images.map(decode));
    const comparisons = [];
    for (let a = 0; a < decoded.length; a += 1) for (let b = a + 1; b < decoded.length; b += 1) {
      const left = decoded[a], right = decoded[b]; let changedPixels = 0, maxChannelDelta = 0;
      for (let i = 0; i < Math.min(left.pixels.length, right.pixels.length); i += 4) {
        const delta = Math.max(Math.abs(left.pixels[i] - right.pixels[i]), Math.abs(left.pixels[i + 1] - right.pixels[i + 1]),
          Math.abs(left.pixels[i + 2] - right.pixels[i + 2]), Math.abs(left.pixels[i + 3] - right.pixels[i + 3]));
        if (delta > 2) changedPixels += 1;
        maxChannelDelta = Math.max(maxChannelDelta, delta);
      }
      comparisons.push({ a, b, changedPixels, maxChannelDelta,
        dimensionsMatch: left.width === right.width && left.height === right.height, pixelCount: left.width * left.height });
    }
    return { images: decoded.map(({ width, height, hash }) => ({ width, height, hash })), comparisons };
  }, screenshots.map(buffer => buffer.toString('base64')));
}

function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function applyRotation(point, pivot, angle) {
  const x = point[0] - pivot[0], y = point[1] - pivot[1];
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [pivot[0] + cos * x - sin * y, pivot[1] + sin * x + cos * y];
}

function browserPath() {
  return process.env.BROWSER_PATH || (process.platform === 'win32'
    ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
    : undefined);
}

function poseDigest(motion, time, wind) {
  const state = createPoseState(motion);
  const data = updatePose(state, motion, time, wind);
  return { data, hash: sha256(bytesOf(data)) };
}

function validateMotion(mesh, seed) {
  const motion = mesh.motion;
  if (!motion || motion.version !== 1 || !Array.isArray(motion.nodes) || motion.nodes.length < 1) {
    throw new Error(`${seed}: missing version 1 motion metadata.`);
  }
  if (!(motion.woodNodeIds instanceof Uint16Array) || motion.woodNodeIds.length !== mesh.vertices.length / mesh.stride) {
    throw new Error(`${seed}: wood motion ids do not match vertex count.`);
  }
  if (!(motion.leafNodeIds instanceof Uint16Array) || motion.leafNodeIds.length !== mesh.leafInstances.length / mesh.leafStride) {
    throw new Error(`${seed}: leaf motion ids do not match leaf count.`);
  }
  const badParents = [];
  for (let index = 0; index < motion.nodes.length; index += 1) {
    const node = motion.nodes[index];
    if (!node || !Number.isInteger(node.parent) || (index === 0 ? node.parent !== -1 : node.parent < 0 || node.parent >= index)) {
      badParents.push(index);
    }
    if (!node?.pivot || node.pivot.length !== 2 || ![...node.pivot, node.phase, node.frequency, node.amplitude].every(Number.isFinite)) {
      throw new Error(`${seed}: motion node ${index} has invalid numeric metadata.`);
    }
  }
  if (badParents.length) throw new Error(`${seed}: non-topological motion parents at ${badParents.slice(0, 8).join(', ')}.`);
  const invalidWood = motion.woodNodeIds.findIndex(nodeId => nodeId >= motion.nodes.length);
  const invalidLeaf = motion.leafNodeIds.findIndex(nodeId => nodeId >= motion.nodes.length);
  if (invalidWood >= 0 || invalidLeaf >= 0) throw new Error(`${seed}: motion attachment map references a missing node.`);
  return {
    nodes: motion.nodes.length,
    woodVertices: motion.woodNodeIds.length,
    leaves: motion.leafNodeIds.length,
    attachedWoodVertices: motion.woodNodeIds.reduce((count, nodeId) => count + Number(nodeId > 0), 0),
    attachedLeaves: motion.leafNodeIds.reduce((count, nodeId) => count + Number(nodeId > 0), 0),
  };
}

async function runWindUnitChecks() {
  const source = execFileSync('git', ['show', `${APPROVED_REVISION}:experiments/audbhida-canopy-light/geometry.js`], {
    cwd: fileURLToPath(ROOT),
    encoding: 'utf8',
  });
  const baselineModule = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  const arrayComparisons = [];

  for (const seed of SEEDS) {
    const before = baselineModule.createGeometry(seed);
    const after = createGeometry(seed);
    const verticesEqual = before.vertices.constructor === after.vertices.constructor
      && bytesOf(before.vertices).equals(bytesOf(after.vertices));
    const leavesEqual = before.leafInstances.constructor === after.leafInstances.constructor
      && bytesOf(before.leafInstances).equals(bytesOf(after.leafInstances));
    arrayComparisons.push({
      seed,
      verticesEqual,
      leafInstancesEqual: leavesEqual,
      baselineVertexBytes: before.vertices.byteLength,
      currentVertexBytes: after.vertices.byteLength,
      baselineLeafBytes: before.leafInstances.byteLength,
      currentLeafBytes: after.leafInstances.byteLength,
      baselineVertexHash: sha256(bytesOf(before.vertices)),
      currentVertexHash: sha256(bytesOf(after.vertices)),
      baselineLeafHash: sha256(bytesOf(before.leafInstances)),
      currentLeafHash: sha256(bytesOf(after.leafInstances)),
    });
  }
  check('six approved seeds preserve the original wood and leaf geometry bytes',
    arrayComparisons.every(result => result.verticesEqual && result.leafInstancesEqual), { seeds: arrayComparisons });

  const canonical = createGeometry(SEEDS[0]);
  const motionSummary = validateMotion(canonical, canonical.seed);
  check('motion metadata and per-vertex/per-leaf node maps are valid', true, motionSummary);

  const poseHashes = {};
  let replayStable = true;
  for (const wind of WINDS) {
    poseHashes[wind] = {};
    for (const time of TIMES) {
      const first = poseDigest(canonical.motion, time, wind);
      const replay = poseDigest(canonical.motion, time, wind);
      poseHashes[wind][time] = first.hash;
      replayStable &&= first.hash === replay.hash;
    }
  }
  check('pose generation replays exactly at fixed times and wind amounts', replayStable, { times: TIMES, winds: WINDS, hashes: poseHashes });

  const zeroPose = poseDigest(canonical.motion, 5.6, 0).data;
  const lowPose = poseDigest(canonical.motion, 5.6, 0.35).data;
  const highPose = poseDigest(canonical.motion, 5.6, 0.75).data;
  const rootIdentity = [zeroPose[0] === 1 && zeroPose[1] === 0 && zeroPose[2] === 0 && zeroPose[3] === 0]
    .every(Boolean);
  const allFinite = [...zeroPose, ...lowPose, ...highPose].every(Number.isFinite);
  let maxUnitError = 0;
  for (let index = 0; index < canonical.motion.nodes.length; index += 1) {
    const offset = index * 4;
    maxUnitError = Math.max(maxUnitError, Math.abs(lowPose[offset] ** 2 + lowPose[offset + 1] ** 2 - 1));
  }
  const zeroIsIdentity = canonical.motion.nodes.every((_, index) => {
    const offset = index * 4;
    return Math.abs(zeroPose[offset] - 1) < 1e-7 && Math.abs(zeroPose[offset + 1]) < 1e-7
      && Math.abs(zeroPose[offset + 2]) < 1e-7 && Math.abs(zeroPose[offset + 3]) < 1e-7;
  });
  const poseChangedAtWind = lowPose.some((value, index) => Math.abs(value - zeroPose[index]) > 1e-6)
    && highPose.some((value, index) => Math.abs(value - lowPose[index]) > 1e-6);
  check('zero wind keeps every transform fixed and nonzero wind moves the pose', rootIdentity && zeroIsIdentity && poseChangedAtWind && allFinite && maxUnitError < 1e-5, {
    rootIdentity, zeroIsIdentity, poseChangedAtWind, allFinite, maxUnitError,
    hashes: { zero: sha256(bytesOf(zeroPose)), low: sha256(bytesOf(lowPose)), high: sha256(bytesOf(highPose)) },
  });

  const testTime = 5.6, testWind = 0.75;
  const testData = poseDigest(canonical.motion, testTime, testWind).data;
  let maxPivotError = 0;
  for (let index = 1; index < canonical.motion.nodes.length; index += 1) {
    const node = canonical.motion.nodes[index];
    const childPivot = transformPoint(testData, index, node.pivot);
    const parentPivot = transformPoint(testData, node.parent, node.pivot);
    maxPivotError = Math.max(maxPivotError, distance(childPivot, parentPivot));
  }
  check('every child pivot remains attached to its independently transformed parent point', maxPivotError < 2e-5, {
    maxPivotError,
    nodesChecked: canonical.motion.nodes.length - 1,
    time: testTime,
    wind: testWind,
  });

  const instances = canonical.leafInstances, stride = canonical.leafStride;
  const nodeIds = canonical.motion.leafNodeIds;
  let maxLeafAnchorError = 0, sampledLeaves = 0;
  const sampleStep = Math.max(1, Math.floor(nodeIds.length / 2500));
  for (let index = 0; index < nodeIds.length; index += sampleStep) {
    const nodeId = nodeIds[index];
    const node = canonical.motion.nodes[nodeId];
    const offset = index * stride;
    const root = [instances[offset], instances[offset + 1]];
    const angle = Math.sin(testTime * node.frequency + node.phase) * node.amplitude * testWind;
    const expectedBeforeParent = applyRotation(root, node.pivot, angle);
    const expected = transformPoint(testData, node.parent, expectedBeforeParent);
    const actual = transformPoint(testData, nodeId, root);
    maxLeafAnchorError = Math.max(maxLeafAnchorError, distance(actual, expected));
    sampledLeaves += 1;
  }
  check('sampled leaf roots follow their supporting twig pose around an independent parent pivot', maxLeafAnchorError < 2e-5, {
    maxLeafAnchorError, sampledLeaves, totalLeaves: nodeIds.length, sampleStep, time: testTime, wind: testWind,
  });

  const clampedLow = poseDigest(canonical.motion, testTime, -0.5).hash;
  const zeroHash = poseDigest(canonical.motion, testTime, 0).hash;
  const clampedHigh = poseDigest(canonical.motion, testTime, 1.5).hash;
  const oneHash = poseDigest(canonical.motion, testTime, 1).hash;
  check('wind input clamps to the supported zero-to-one range', clampedLow === zeroHash && clampedHigh === oneHash, {
    belowZeroMatchesZero: clampedLow === zeroHash,
    aboveOneMatchesOne: clampedHigh === oneHash,
  });

  report.details.arrayComparisons = arrayComparisons;
  report.details.motionSummary = motionSummary;
  report.details.poseHashes = poseHashes;
}

async function runWindBrowserChecks() {
  const origin = process.env.HYBRID_ORIGIN ?? 'http://127.0.0.1:4404';
  const browser = await chromium.launch({ headless: true, ...(browserPath() ? { executablePath: browserPath() } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
    const externalRequests = [];
    await context.route('**/*', async route => {
      const url = route.request().url();
      if (!url.startsWith(`${origin}/`)) {
        externalRequests.push(url);
        await route.abort();
      } else await route.continue();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.readyState === 'interactive' || document.readyState === 'complete');
    const frames = await page.evaluate(async () => {
      const [{ createGeometry }, { createRenderer }] = await Promise.all([
        import('/geometry.js'),
        import('/renderer.js'),
      ]);
      const mesh = createGeometry('73F2');
      const canvas = document.createElement('canvas');
      canvas.width = 1000; canvas.height = 727;
      document.body.append(canvas);
      const renderer = await createRenderer(canvas, mesh, false);
      const gl = canvas.getContext('webgl2');
      const frame = (time, wind) => {
        renderer.render(time, { wind, shadows: true, transmission: true, lighting: true, halo: false, bloom: false });
        const pixels = new Uint8Array(canvas.width * canvas.height * 4);
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        const topDown = new Uint8Array(pixels.length), rowBytes = canvas.width * 4;
        for (let y = 0; y < canvas.height; y += 1) {
          topDown.set(pixels.subarray((canvas.height - 1 - y) * rowBytes, (canvas.height - y) * rowBytes), y * rowBytes);
        }
        return topDown;
      };
      const digest = async pixels => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', pixels)))
        .map(value => value.toString(16).padStart(2, '0')).join('');
      const compare = (left, right, threshold = 0) => {
        let changedPixels = 0, maxChannelDelta = 0;
        for (let i = 0; i < Math.min(left.length, right.length); i += 4) {
          const delta = Math.max(Math.abs(left[i] - right[i]), Math.abs(left[i + 1] - right[i + 1]),
            Math.abs(left[i + 2] - right[i + 2]), Math.abs(left[i + 3] - right[i + 3]));
          if (delta > threshold) changedPixels += 1;
          maxChannelDelta = Math.max(maxChannelDelta, delta);
        }
        return { changedPixels, pixelCount: Math.min(left.length, right.length) / 4, maxChannelDelta };
      };
      const poster = document.querySelector('.poster');
      await poster.decode();
      const posterCanvas = document.createElement('canvas');
      posterCanvas.width = 1000; posterCanvas.height = 727;
      const posterContext = posterCanvas.getContext('2d', { willReadFrequently: true });
      posterContext.drawImage(poster, 0, 0, 1000, 727);
      const posterPixels = Array.from(posterContext.getImageData(0, 0, 1000, 727).data);
      const initialGlError = gl.getError();
      const baseline = frame(3.4, 0);
      const replay = frame(3.4, 0);
      const low = frame(3.4, 0.35);
      const high = frame(3.4, 0.75);
      const stats = { ...renderer.stats };
      const glError = gl.getError();
      const comparisons = {
        baselineAgainstPoster: compare(baseline, posterPixels),
        baselineReplay: compare(baseline, replay),
        windLow: compare(baseline, low, 2),
        windHigh: compare(low, high, 2),
      };
      const hashes = {
        baseline: await digest(baseline), replay: await digest(replay), low: await digest(low), high: await digest(high),
      };
      const freshCanvas = document.createElement('canvas'); freshCanvas.width = 640; freshCanvas.height = 465; document.body.append(freshCanvas);
      const freshRenderer = await createRenderer(freshCanvas, mesh, true), freshGl = freshCanvas.getContext('webgl2');
      const directPoseFrame = () => {
        freshRenderer.render(5.6, { wind: .35, shadows: true, transmission: true, lighting: true,
          sun: false, rays: false, lensFlare: false, halo: false, bloom: false });
        const pixels = new Uint8Array(freshCanvas.width * freshCanvas.height * 4);
        freshGl.readPixels(0, 0, freshCanvas.width, freshCanvas.height, freshGl.RGBA, freshGl.UNSIGNED_BYTE, pixels);
        const topDown = new Uint8Array(pixels.length), rowBytes = freshCanvas.width * 4;
        for (let y = 0; y < freshCanvas.height; y += 1) {
          topDown.set(pixels.subarray((freshCanvas.height - 1 - y) * rowBytes, (freshCanvas.height - y) * rowBytes), y * rowBytes);
        }
        return topDown;
      };
      const firstPose = directPoseFrame(), firstPoseHash = await digest(firstPose);
      const repeatedPose = directPoseFrame(), repeatedPoseHash = await digest(repeatedPose);
      const skyCanvas = document.createElement('canvas'); skyCanvas.width = 640; skyCanvas.height = 465; document.body.append(skyCanvas);
      const skyRenderer = await createRenderer(skyCanvas, { vertices: new Float32Array(), leafInstances: new Float32Array(),
        stride: 16, leafStride: 14, reference: [1100, 800] }, true);
      skyRenderer.render(5.6, { wind: .35, shadows: true, transmission: true, lighting: true,
        sun: false, rays: false, lensFlare: false, halo: false, bloom: false });
      const skyPixelsGL = new Uint8Array(firstPose.length);
      skyCanvas.getContext('webgl2').readPixels(0, 0, skyCanvas.width, skyCanvas.height, freshGl.RGBA, freshGl.UNSIGNED_BYTE, skyPixelsGL);
      const skyPixels = new Uint8Array(skyPixelsGL.length), freshRowBytes = freshCanvas.width * 4;
      for (let y = 0; y < freshCanvas.height; y += 1) {
        skyPixels.set(skyPixelsGL.subarray((freshCanvas.height - 1 - y) * freshRowBytes, (freshCanvas.height - y) * freshRowBytes), y * freshRowBytes);
      }
      const firstVsRepeat = compare(firstPose, repeatedPose), firstVsSky = compare(firstPose, skyPixels, 2);
      const preview = document.createElement('canvas'); preview.width = freshCanvas.width; preview.height = freshCanvas.height;
      preview.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(firstPose), preview.width, preview.height), 0, 0);
      const firstPosePng = preview.toDataURL('image/png');
      skyRenderer.dispose(); freshRenderer.dispose(); freshCanvas.remove(); skyCanvas.remove(); preview.remove();
      renderer.dispose(); canvas.remove();
      return { comparisons, hashes, freshFirstPose: { size: [640, 465], wind: .35, time: 5.6,
        firstVsRepeat, firstVsSky, firstPoseHash, repeatedPoseHash, png: firstPosePng }, stats, initialGlError, glError, renderer: 'WebGL2' };
    });
    const firstPosePng = frames.freshFirstPose.png;
    await writeFile(new URL('./review/sun-v1/first-posed-frame.png', import.meta.url), Buffer.from(firstPosePng.split(',')[1], 'base64'));
    delete frames.freshFirstPose.png;
    const { baselineAgainstPoster, baselineReplay, windLow, windHigh } = frames.comparisons;
    const stats = frames.stats;
    check('actual Edge WebGL zero-wind render matches the approved poster pixels', baselineAgainstPoster.changedPixels === 0, {
      ...baselineAgainstPoster, renderer: frames.renderer,
    });
    check('actual Edge WebGL zero-wind render replays pixel-identically', baselineReplay.changedPixels === 0, baselineReplay);
    check('actual Edge WebGL wind changes the finished canopy at fixed presentation time',
      windLow.changedPixels > 100 && windHigh.changedPixels > 100 && frames.initialGlError === 0 && frames.glError === 0,
      { windLow, windHigh, hashes: frames.hashes, initialGlError: frames.initialGlError, glError: frames.glError });
    check('fresh 640×465 renderer first posed frame matches its repeat and contains canopy geometry',
      frames.freshFirstPose.firstVsRepeat.changedPixels === 0 && frames.freshFirstPose.firstVsSky.changedPixels > 10000
        && frames.freshFirstPose.firstPoseHash === frames.freshFirstPose.repeatedPoseHash,
      frames.freshFirstPose);
    check('renderer accounts for attached-motion GPU buffers within desktop budget',
      stats.poseBytes > 0 && stats.motionMapBytes > 0 && stats.gpuBytes <= 64 * 1024 * 1024,
      { poseBytes: stats.poseBytes, motionMapBytes: stats.motionMapBytes, gpuBytes: stats.gpuBytes, budgetBytes: 64 * 1024 * 1024 });
    check('Edge WebGL wind fixture stays local and reports no page errors', externalRequests.length === 0 && errors.length === 0 && response?.status() === 200,
      { status: response?.status(), externalRequests, errors });
    await context.close();
  } finally {
    await browser.close();
  }
}

async function runControllerChecks() {
  const origin = process.env.HYBRID_ORIGIN ?? 'http://127.0.0.1:4404';
  const browser = await chromium.launch({ headless: true, ...(browserPath() ? { executablePath: browserPath() } : {}) });
  const externalRequests = [], errors = [];
  const makeContext = async options => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, ...options });
    await context.route('**/*', async route => {
      const url = route.request().url();
      if (!url.startsWith(`${origin}/`)) { externalRequests.push(url); await route.abort(); }
      else await route.continue();
    });
    await context.addInitScript(() => {
      window.__rafRequests = 0; window.__rafCancels = 0;
      const request = window.requestAnimationFrame.bind(window), cancel = window.cancelAnimationFrame.bind(window);
      window.requestAnimationFrame = callback => { window.__rafRequests += 1; return request(callback); };
      window.cancelAnimationFrame = id => { window.__rafCancels += 1; return cancel(id); };
    });
    return context;
  };
  try {
    const context = await makeContext();
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.canopyLight?.state.mounted, { timeout: 30000 });
    const checks = await page.evaluate(async () => {
      const api = window.canopyLight;
      const canvas = document.querySelector('#canopy');
      const capture = () => {
        const copy = document.createElement('canvas'); copy.width = canvas.width; copy.height = canvas.height;
        const ctx = copy.getContext('2d', { willReadFrequently: true }); ctx.drawImage(canvas, 0, 0);
        return ctx.getImageData(0, 0, copy.width, copy.height).data;
      };
      const diff = (a, b) => {
        let changed = 0;
        for (let i = 0; i < Math.min(a.length, b.length); i += 4) {
          if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 2) changed += 1;
        }
        return changed;
      };
      const hash = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)))
        .map(value => value.toString(16).padStart(2, '0')).join('');
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      const toggleDelta = {}, toggleIndependent = {};
      const baselineSettings = { wind: 0, sun: false, rays: false, lensFlare: false, halo: false, bloom: false, shadows: true, transmission: true };
      api.setOptions(baselineSettings); api.seek(3.4);
      const baselineStats = JSON.parse(JSON.stringify(api.stats));
      const base = capture(), baseHash = await hash(base);
      for (const name of ['sun', 'rays', 'lensFlare']) {
        const before = api.state.options;
        api.setOptions({ [name]: true });
        toggleDelta[name] = diff(base, capture());
        const after = api.state.options;
        toggleIndependent[name] = Object.keys(baselineSettings).filter(key => key !== name)
          .every(key => after[key] === before[key]);
        api.setOptions({ [name]: false });
      }
      const restoredPixels = capture();
      const restoredBaseline = diff(base, restoredPixels);

      const flags = { shadows: false, transmission: false, sun: true, rays: true, lensFlare: true, halo: true, bloom: true, wind: 0.35 };
      api.setOptions(flags); api.seek(4.25);
      const opticsStats = JSON.parse(JSON.stringify(api.stats));
      const url = new URL(location.href), query = Object.fromEntries(url.searchParams.entries());
      const queryPersisted = Object.entries(flags).every(([key, value]) => query[key] === (typeof value === 'boolean' ? (value ? '1' : '0') : Number(value).toFixed(2)));
      const optionPersisted = Object.entries(flags).every(([key, value]) => api.state.options[key] === value);
      const fixedState = { seed: api.state.seed, time: api.state.time, hash: await hash(capture()) };
      await api.select('A104'); api.seek(5.6); const firstReplay = await hash(capture());
      api.seek(5.6); const secondReplay = await hash(capture());
      const replay = { seed: api.state.seed, time: api.state.time, exact: firstReplay === secondReplay, hash: firstReplay };

      api.setOptions({ wind: 0.3 }); api.seek(6.1); api.setPaused(false);
      await wait(170); const resumedTime = api.state.time; api.setPaused(true); const pausedTime = api.state.time;
      await wait(170); const frozenPausedTime = api.state.time;
      const pauseResume = { resumed: resumedTime > 6.1, paused: api.state.paused, frozen: pausedTime === frozenPausedTime,
        pauseDelta: resumedTime - 6.1 };

      api.setPaused(false); const hiddenStart = api.state.time;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange')); await wait(190); const hiddenEnd = api.state.time;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange')); await wait(180); const visibleEnd = api.state.time;
      const visibilityClock = { hiddenStable: hiddenEnd === hiddenStart, resumed: visibleEnd > hiddenEnd,
        hiddenStart, hiddenEnd, visibleEnd };

      api.setPaused(false); document.body.style.minHeight = '2600px'; window.scrollTo(0, 1700);
      for (let attempt = 0; attempt < 40 && api.state.visible; attempt += 1) await wait(25);
      const offscreenStart = api.state.time, offscreen = !api.state.visible;
      await wait(180); const offscreenEnd = api.state.time;
      const rect = document.querySelector('#stage').getBoundingClientRect();
      window.scrollTo(0, 0); await pageVisible(); await wait(180); const onScreenEnd = api.state.time;
      async function pageVisible() {
        for (let attempt = 0; attempt < 30 && !api.state.visible; attempt += 1) await wait(20);
      }
      const offscreenClock = { offscreen, stable: offscreenStart === offscreenEnd, resumed: onScreenEnd > offscreenEnd,
        offscreenStart, offscreenEnd, onScreenEnd, scrollY: window.scrollY, scrollHeight: document.documentElement.scrollHeight,
        stageTop: rect.top, stageBottom: rect.bottom, observerVisible: api.state.visible };

      api.setOptions({ wind: 0 }); api.seek(10); const gustAccepted = api.gust();
      await wait(450); const gustPeak = api.state.effectiveWind;
      await wait(700); const gustEnd = api.state;
      const gustCycle = { gustAccepted, peak: gustPeak, ended: !gustEnd.playing && gustEnd.paused,
        endWind: gustEnd.effectiveWind, endTime: gustEnd.time };

      api.setOptions({ wind: 0.3 });
      const startRenders = api.state.renders, startTime = api.state.time;
      await wait(750); const rendered = api.state.renders - startRenders, elapsed = api.state.time - startTime;
      const frameRate = elapsed > 0 ? rendered / elapsed : Infinity;
      api.dispose(); const disposed = api.state.disposed, rendersAtDispose = api.state.renders;
      await wait(100); const disposalStable = rendersAtDispose === api.state.renders;
      return {
        toggleDelta, toggleIndependent, restoredBaseline, baseHash,
        baselineStats, opticsStats,
        queryPersisted, optionPersisted, query, fixedState, replay, pauseResume, visibilityClock, offscreenClock, gustCycle,
        frameRate: { rendered, elapsed, fps: frameRate }, disposal: { disposed, stable: disposalStable },
        audioElements: document.querySelectorAll('audio,video').length,
      };
    }, { timeout: 30000 });

    check('Sun, rays, and lens flare toggle independently and restore the baseline',
      ['sun', 'rays', 'lensFlare'].every(name => checks.toggleDelta[name] > 20 && checks.toggleIndependent[name]) && checks.restoredBaseline === 0,
      { deltaPixels: checks.toggleDelta, independent: checks.toggleIndependent, restoredPixelsChanged: checks.restoredBaseline });
    check('all controls persist their query values and option state, including wind', checks.queryPersisted && checks.optionPersisted,
      { query: checks.query, fixedState: checks.fixedState });
    check('seed selection and fixed-time renders replay deterministically', checks.replay.seed === 'A104' && checks.replay.time === 5.6 && checks.replay.exact,
      checks.replay);
    check('pause freezes the presentation clock and resume advances it', checks.pauseResume.resumed && checks.pauseResume.paused && checks.pauseResume.frozen,
      checks.pauseResume);
    check('hidden tabs freeze the clock and resume when shown', checks.visibilityClock.hiddenStable && checks.visibilityClock.resumed,
      checks.visibilityClock);
    check('offscreen canopy freezes and resumes when it returns', checks.offscreenClock.offscreen && checks.offscreenClock.stable && checks.offscreenClock.resumed,
      checks.offscreenClock);
    check('gust reaches its peak and returns to its resting wind', checks.gustCycle.gustAccepted && checks.gustCycle.peak >= 0.68
      && checks.gustCycle.ended && checks.gustCycle.endWind === 0, checks.gustCycle);
    check('active renderer stays within the 30 fps draw cap', checks.frameRate.fps <= 31 && checks.frameRate.fps > 2, checks.frameRate);
    check('dispose stops the renderer and the page remains silent/local', checks.disposal.disposed && checks.disposal.stable
      && checks.audioElements === 0 && externalRequests.length === 0 && errors.length === 0 && response?.status() === 200,
      { ...checks.disposal, audioElements: checks.audioElements, externalRequests, errors, status: response?.status() });
    const desktopSolarBytes = checks.opticsStats.solar?.bytes ?? checks.opticsStats.solar?.visibilityBytes ?? null;
    const desktopAddedBytes = desktopSolarBytes == null ? null : desktopSolarBytes + checks.opticsStats.poseBytes + checks.opticsStats.motionMapBytes;
    check('desktop solar and motion additions stay within 4 MiB and 64 MiB total budgets',
      desktopAddedBytes != null && desktopAddedBytes <= 4 * 1024 * 1024 && checks.opticsStats.gpuBytes <= 64 * 1024 * 1024,
      { solarBytes: desktopSolarBytes, poseBytes: checks.opticsStats.poseBytes, motionMapBytes: checks.opticsStats.motionMapBytes,
        addedBytes: desktopAddedBytes, gpuBytes: checks.opticsStats.gpuBytes, budgetBytes: 4 * 1024 * 1024, totalBudgetBytes: 64 * 1024 * 1024 });
    await context.close();

    const reducedContext = await makeContext({ reducedMotion: 'reduce' });
    const reducedPage = await reducedContext.newPage();
    reducedPage.on('pageerror', error => errors.push(error.message));
    await reducedPage.goto(origin, { waitUntil: 'domcontentloaded' });
    await reducedPage.waitForFunction(() => window.canopyLight?.state.mounted, { timeout: 30000 });
    const reduced = await reducedPage.evaluate(() => {
      const api = window.canopyLight; api.setOptions({ wind: 0.65 });
      return { reduced: api.state.reduced, playing: api.state.playing, static: api.state.static,
        effectiveWind: api.state.effectiveWind, optionWind: api.state.options.wind, rafRequests: window.__rafRequests };
    });
    check('reduced-motion mode holds a static zero-wind pose', reduced.reduced && !reduced.playing && reduced.static
      && reduced.effectiveWind === 0 && reduced.optionWind === 0.65 && reduced.rafRequests === 0, reduced);
    await reducedPage.evaluate(() => window.canopyLight.dispose());
    await reducedContext.close();

    const mobileContext = await makeContext({ viewport: { width: 640, height: 420 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const mobilePage = await mobileContext.newPage();
    mobilePage.on('pageerror', error => errors.push(error.message));
    await mobilePage.goto(origin, { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForFunction(() => window.canopyLight?.state.mounted, { timeout: 30000 });
    const mobileStats = await mobilePage.evaluate(() => {
      const api = window.canopyLight;
      api.setOptions({ sun: true, rays: true, lensFlare: true, halo: true, bloom: true }); api.seek(3.4);
      return JSON.parse(JSON.stringify(api.stats));
    });
    const mobileSolarBytes = mobileStats.solar?.bytes ?? mobileStats.solar?.visibilityBytes ?? null;
    const mobileAddedBytes = mobileSolarBytes == null ? null : mobileSolarBytes + mobileStats.poseBytes + mobileStats.motionMapBytes;
    check('mobile solar and motion additions stay within 2 MiB at DPR 3 and 32 MiB total budgets',
      mobileAddedBytes != null && mobileAddedBytes <= 2 * 1024 * 1024 && mobileStats.gpuBytes <= 32 * 1024 * 1024
        && mobileStats.canvasWidth === 640,
      { solarBytes: mobileSolarBytes, poseBytes: mobileStats.poseBytes, motionMapBytes: mobileStats.motionMapBytes,
        addedBytes: mobileAddedBytes, gpuBytes: mobileStats.gpuBytes, canvas: [mobileStats.canvasWidth, mobileStats.canvasHeight],
        deviceScaleFactor: 3, expectedCanvasWidth: 640, budgetBytes: 2 * 1024 * 1024, totalBudgetBytes: 32 * 1024 * 1024 });
    await mobilePage.evaluate(() => window.canopyLight.dispose());
    await mobileContext.close();
  } finally {
    await browser.close();
  }
}

async function runPausedPersistenceChecks() {
  const origin = process.env.HYBRID_ORIGIN ?? 'http://127.0.0.1:4404';
  const browser = await chromium.launch({ headless: true, ...(browserPath() ? { executablePath: browserPath() } : {}) });
  const externalRequests = [], errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    await context.route('**/*', async route => {
      const url = route.request().url();
      if (!url.startsWith(`${origin}/`)) { externalRequests.push(url); await route.abort(); }
      else await route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.canopyLight?.state.mounted, { timeout: 30000 });
    const flags = { shadows: true, transmission: true, sun: true, rays: true, lensFlare: true, halo: true, bloom: true, wind: 0.42 };
    const initial = await page.evaluate(async flags => {
      const api = window.canopyLight;
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      api.setOptions(flags);
      await wait(520);
      api.setPaused(true);
      await wait(40);
      return { state: api.state, branchHash: api.stats.branchHash, query: Object.fromEntries(new URL(location.href).searchParams.entries()) };
    }, flags);
    const initialScreenshot = await page.locator('#canopy').screenshot();
    const checkFlags = state => Object.entries(flags).every(([key, value]) => state.query[key]
      === (typeof value === 'boolean' ? (value ? '1' : '0') : Number(value).toFixed(2)));
    const initialQueryOK = checkFlags(initial) && initial.query.paused === '1'
      && Number(initial.query.time) === initial.state.time && Number(initial.query.poseWind) === initial.state.effectiveWind;

    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(180);
    const hidden = await page.evaluate(() => {
      const state = window.canopyLight.state;
      return { time: state.time, effectiveWind: state.effectiveWind, paused: state.paused };
    });
    const hiddenScreenshot = await page.locator('#canopy').screenshot();
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });

    await page.evaluate(() => { document.body.style.minHeight = '2600px'; window.scrollTo(0, 1700); });
    await page.waitForFunction(() => !window.canopyLight.state.visible, { timeout: 10000 });
    await page.waitForTimeout(180);
    const offscreen = await page.evaluate(() => {
      const state = window.canopyLight.state;
      return { time: state.time, effectiveWind: state.effectiveWind, paused: state.paused, visible: state.visible };
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => window.canopyLight.state.visible, { timeout: 10000 });
    const returnedScreenshot = await page.locator('#canopy').screenshot();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.canopyLight?.state.mounted, { timeout: 30000 });
    const refreshed = await page.evaluate(() => {
      const api = window.canopyLight;
      return { state: api.state, branchHash: api.stats.branchHash, query: Object.fromEntries(new URL(location.href).searchParams.entries()) };
    });
    const refreshedScreenshot = await page.locator('#canopy').screenshot();
    const pausedScreens = await compareCompositorScreenshots(page,
      [initialScreenshot, hiddenScreenshot, returnedScreenshot, refreshedScreenshot]);
    initial.hash = pausedScreens.images[0].hash; hidden.hash = pausedScreens.images[1].hash;
    offscreen.hash = pausedScreens.images[2].hash; refreshed.hash = pausedScreens.images[3].hash;
    const pausedStable = (value, before) => value.paused && value.time === before.state.time
      && value.effectiveWind === before.state.effectiveWind && value.hash === before.hash;
    const refreshState = { paused: refreshed.state.paused, time: refreshed.state.time,
      effectiveWind: refreshed.state.effectiveWind, hash: refreshed.hash };
    const refreshQueryOK = checkFlags(refreshed) && refreshed.query.paused === '1'
      && Number(refreshed.query.time) === refreshed.state.time && Number(refreshed.query.poseWind) === refreshed.state.effectiveWind;

    await page.evaluate(async () => { await window.canopyLight.select('A104'); });
    await page.waitForFunction(() => window.canopyLight.state.mounted && window.canopyLight.state.seed === 'A104', { timeout: 30000 });
    const firstSeedPng = await page.locator('#canopy').screenshot();
    const changedSeed = await page.evaluate(async () => {
      const api = window.canopyLight, state = api.state, branchHash = api.stats.branchHash;
      await api.snapshot();
      return { state, branchHash, query: Object.fromEntries(new URL(location.href).searchParams.entries()) };
    });
    const redrawSeedPng = await page.locator('#canopy').screenshot();
    const pausedSeedPixels = await page.evaluate(async ([firstBase64, redrawBase64]) => {
      const decode = async value => {
        const image = new Image(); image.src = `data:image/png;base64,${value}`; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data; canvas.remove(); return { pixels, width: image.naturalWidth, height: image.naturalHeight };
      };
      const first = await decode(firstBase64), redraw = await decode(redrawBase64);
      let changedPixels = 0, maxChannelDelta = 0, bounds = null;
      for (let i = 0; i < Math.min(first.pixels.length, redraw.pixels.length); i += 4) {
        const delta = Math.max(Math.abs(first.pixels[i] - redraw.pixels[i]), Math.abs(first.pixels[i + 1] - redraw.pixels[i + 1]),
          Math.abs(first.pixels[i + 2] - redraw.pixels[i + 2]), Math.abs(first.pixels[i + 3] - redraw.pixels[i + 3]));
        if (delta > 2) {
          changedPixels += 1; const pixel = i / 4, x = pixel % first.width, y = Math.floor(pixel / first.width);
          bounds = bounds ? [Math.min(bounds[0], x), Math.min(bounds[1], y), Math.max(bounds[2], x), Math.max(bounds[3], y)] : [x, y, x, y];
        }
        maxChannelDelta = Math.max(maxChannelDelta, delta);
      }
      const hash = async pixels => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', pixels)))
        .map(value => value.toString(16).padStart(2, '0')).join('');
      return { firstHash: await hash(first.pixels), redrawHash: await hash(redraw.pixels), changedPixels, maxChannelDelta,
        bounds, pixelCount: first.width * first.height, dimensionsMatch: first.width === redraw.width && first.height === redraw.height };
    }, [firstSeedPng.toString('base64'), redrawSeedPng.toString('base64')]);
    Object.assign(changedSeed, pausedSeedPixels);
    await writeFile(new URL('./review/sun-v1/paused-seed-first-frame.png', import.meta.url), firstSeedPng);
    await writeFile(new URL('./review/sun-v1/paused-seed-explicit-redraw.png', import.meta.url), redrawSeedPng);
    const seedQueryOK = checkFlags(changedSeed) && changedSeed.query.seed === 'A104' && changedSeed.query.paused === '1'
      && Number(changedSeed.query.time) === changedSeed.state.time && Number(changedSeed.query.poseWind) === changedSeed.state.effectiveWind;
    const pausedSeedFirstFrameOK = changedSeed.dimensionsMatch && changedSeed.changedPixels === 0;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.canopyLight?.state.mounted && window.canopyLight.state.seed === 'A104', { timeout: 30000 });
    const seedRefreshPng = await page.locator('#canopy').screenshot();
    const seedRefresh = await page.evaluate(() => {
      const api = window.canopyLight;
      return { state: api.state, branchHash: api.stats.branchHash, query: Object.fromEntries(new URL(location.href).searchParams.entries()) };
    });
    const refreshedPixels = await page.evaluate(async ([firstBase64, refreshBase64]) => {
      const decode = async value => {
        const image = new Image(); image.src = `data:image/png;base64,${value}`; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data; canvas.remove(); return { pixels, width: image.naturalWidth, height: image.naturalHeight };
      };
      const first = await decode(firstBase64), refresh = await decode(refreshBase64);
      let changedPixels = 0, maxChannelDelta = 0;
      for (let i = 0; i < Math.min(first.pixels.length, refresh.pixels.length); i += 4) {
        const delta = Math.max(Math.abs(first.pixels[i] - refresh.pixels[i]), Math.abs(first.pixels[i + 1] - refresh.pixels[i + 1]),
          Math.abs(first.pixels[i + 2] - refresh.pixels[i + 2]), Math.abs(first.pixels[i + 3] - refresh.pixels[i + 3]));
        if (delta > 2) changedPixels += 1;
        maxChannelDelta = Math.max(maxChannelDelta, delta);
      }
      return { changedPixels, maxChannelDelta, pixelCount: first.width * first.height,
        dimensionsMatch: first.width === refresh.width && first.height === refresh.height };
    }, [firstSeedPng.toString('base64'), seedRefreshPng.toString('base64')]);
    const seedRefreshOK = checkFlags(seedRefresh) && seedRefresh.state.seed === 'A104' && seedRefresh.state.paused
      && seedRefresh.state.time === changedSeed.state.time && seedRefresh.state.effectiveWind === changedSeed.state.effectiveWind
      && refreshedPixels.dimensionsMatch && refreshedPixels.changedPixels === 0;

    const easing = await page.evaluate(async () => {
      const api = window.canopyLight, wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      const startTime = api.state.time, from = api.state.effectiveWind;
      api.setOptions({ wind: 0.9 });
      await wait(90); const early = api.state;
      await wait(110); const middle = api.state;
      await wait(300); const end = api.state;
      const progress = Math.max(0, Math.min(1, (middle.time - startTime) / .35));
      const smooth = progress * progress * (3 - 2 * progress);
      const expected = from + (.9 - from) * smooth;
      return { from, startTime, early: { time: early.time, wind: early.effectiveWind },
        middle: { time: middle.time, wind: middle.effectiveWind }, end: { time: end.time, wind: end.effectiveWind },
        progress, expected, error: Math.abs(middle.effectiveWind - expected) };
    });
    const easingOK = easing.early.wind > easing.from && easing.early.wind < .9
      && easing.middle.wind > easing.early.wind && easing.middle.wind < .9
      && easing.error < .035 && easing.end.wind > .89;
    await page.evaluate(() => window.canopyLight.dispose());

    check('paused state holds the same time, effective wind, and pixels while hidden and offscreen',
      initial.state.paused && pausedStable(hidden, initial) && pausedStable(offscreen, initial) && !offscreen.visible,
      { initial: { paused: initial.state.paused, time: initial.state.time, effectiveWind: initial.state.effectiveWind, hash: initial.hash }, hidden, offscreen });
    check('refresh restores every selected control flag and the exact paused pose',
      initialQueryOK && refreshQueryOK && pausedStable(refreshState, initial),
      { initialQueryOK, refreshQueryOK, refreshed: refreshState, initial: { time: initial.state.time, effectiveWind: initial.state.effectiveWind, hash: initial.hash } });
    check('changing seed preserves all selected controls and paused pose through a second refresh',
      seedQueryOK && seedRefreshOK && pausedSeedFirstFrameOK && changedSeed.state.seed === 'A104' && changedSeed.branchHash !== refreshed.branchHash,
      { seedQueryOK, seedRefreshOK, refreshedSeed: refreshed.state.seed, refreshedBranchHash: refreshed.branchHash,
        changedSeed: { seed: changedSeed.state.seed, branchHash: changedSeed.branchHash, paused: changedSeed.state.paused,
          time: changedSeed.state.time, effectiveWind: changedSeed.state.effectiveWind, hash: changedSeed.hash,
          firstCanvasHash: changedSeed.firstHash, explicitRedrawHash: changedSeed.redrawHash,
          directPixelDiff: { changedPixels: changedSeed.changedPixels, maxChannelDelta: changedSeed.maxChannelDelta,
            bounds: changedSeed.bounds, pixelCount: changedSeed.pixelCount } },
        seedRefresh: { seed: seedRefresh.state.seed, branchHash: seedRefresh.branchHash, paused: seedRefresh.state.paused,
          time: seedRefresh.state.time, effectiveWind: seedRefresh.state.effectiveWind, firstFramePixelDiff: refreshedPixels } });
    check('wind resumes with the documented smoothstep transition from the paused pose', easingOK, easing);
    check('pause persistence checks use local assets and have no browser errors',
      externalRequests.length === 0 && errors.length === 0 && response?.status() === 200,
      { externalRequests, errors, status: response?.status() });
    await context.close();
  } finally {
    await browser.close();
  }
}

async function runSolarMaskChecks() {
  const origin = process.env.HYBRID_ORIGIN ?? 'http://127.0.0.1:4404';
  const browser = await chromium.launch({ headless: true, ...(browserPath() ? { executablePath: browserPath() } : {}) });
  const externalRequests = [], errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    await context.route('**/*', async route => {
      const url = route.request().url();
      if (!url.startsWith(`${origin}/`)) { externalRequests.push(url); await route.abort(); }
      else await route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.canopyLight?.state.mounted, { timeout: 30000 });
    const fixedSource = await page.evaluate(() => {
      window.canopyLight.setOptions({ sun: true, wind: 0 }); window.canopyLight.seek(3.4);
      return window.canopyLight.solarVisibility();
    });
    const result = await page.evaluate(async () => {
      const [{ createRenderer }, { createGeometry }] = await Promise.all([import('/renderer.js'), import('/geometry.js')]);
      const canvas = document.createElement('canvas'); canvas.width = 400; canvas.height = 291; document.body.append(canvas);
      const makeMesh = (woodKind = null, withLeaf = false) => {
        const vertices = [];
        if (woodKind !== null) {
          const corners = [[-.14, -.12, 1], [.14, -.12, 1], [.14, .12, 1], [-.14, .12, 1]];
          for (const index of [0, 1, 2, 0, 2, 3]) {
            const [x, y, z] = corners[index];
            vertices.push(x, y, z, 0, 0, 1, .5, .5, 0, 0, 0, 0, .19, .185, .12, woodKind);
          }
        }
        const leafInstances = withLeaf
          ? new Float32Array([-.16, 0, 1, 0, 150, 0, 0, 0, .18, .43, .075, 0, 1.1, 0])
          : new Float32Array();
        return { vertices: new Float32Array(vertices), leafInstances, stride: 16, leafStride: 14, reference: [1100, 800] };
      };
      const sample = async (mesh, uv = [.5, .5], radius = .001) => {
        const renderer = await createRenderer(canvas, mesh, true);
        renderer.render(3.4, { wind: 0, sun: true, rays: true, lensFlare: true });
        const rgba = renderer.readSolarVisibility(uv, radius);
        const stats = JSON.parse(JSON.stringify(renderer.stats.solar));
        const glError = renderer.stats.glError;
        renderer.dispose();
        return { rgba, stats, glError };
      };
      const clear = await sample(makeMesh());
      const leaf = await sample(makeMesh(null, true));
      const wood = await sample(makeMesh(0));
      const fineWood = await sample(makeMesh(-2));
      const canonicalFineConnector = await sample(createGeometry('73F2'), [.6775271, .7999284], .0003);
      canvas.remove();
      return { clear, leaf, wood, fineWood, canonicalFineConnector };
    });
    const validRGBA = rgba => Array.isArray(rgba) && rgba.length === 4 && rgba.every(value => Number.isFinite(value) && value >= 0 && value <= 1);
    const clearOK = validRGBA(result.clear.rgba) && result.clear.rgba.every(value => value >= .98);
    const leafOK = validRGBA(result.leaf.rgba) && result.leaf.rgba.slice(0, 3).every(value => value > .01 && value < .99)
      && result.leaf.rgba[3] < .02;
    const opaqueOK = [result.wood, result.fineWood].every(value => validRGBA(value.rgba) && value.rgba.every(channel => channel <= .01));
    const canonicalFine = result.canonicalFineConnector.rgba;
    const canonicalFineOK = validRGBA(canonicalFine) && canonicalFine[3] <= .02 && canonicalFine.slice(0, 3).reduce((sum, value) => sum + value, 0) < .45;
    const sourceOK = validRGBA(fixedSource) && fixedSource[3] > .2 && fixedSource[3] < .9 && fixedSource.slice(0, 3).some(value => value < .95);
    check('fixed visible solar source reports partially transmitted source coverage', sourceOK,
      { rgba: fixedSource, expected: 'partially transmitted leaf/sky aperture at the authored source point' });
    check('camera solar mask clears to full sky transmission and clear aperture', clearOK,
      { rgba: result.clear.rgba, expected: [1, 1, 1, 1], stats: result.clear.stats });
    check('camera solar mask transmits leaf pigment in RGB while marking covered aperture', leafOK,
      { rgba: result.leaf.rgba, expected: '0 < RGB < 1; alpha clear fraction 0', stats: result.leaf.stats });
    check('camera solar mask makes ordinary and fine wood fully opaque', opaqueOK,
      { ordinaryWood: result.wood.rgba, fineWood: result.fineWood.rgba });
    check('canonical fine-wood connector remains opaque at its subpixel centerline', canonicalFineOK,
      { rgba: canonicalFine, sampleUV: [.6775271, .7999284], sampleRadius: .0003 });
    check('solar mask fixtures compile and stay within their documented budgets',
      [result.clear, result.leaf, result.wood, result.fineWood, result.canonicalFineConnector].every(value => value.glError === 0 && value.stats.withinBudget),
      { glErrors: [result.clear.glError, result.leaf.glError, result.wood.glError, result.fineWood.glError, result.canonicalFineConnector.glError],
        bytes: [result.clear.stats.bytes, result.leaf.stats.bytes, result.wood.stats.bytes, result.fineWood.stats.bytes, result.canonicalFineConnector.stats.bytes],
        budgets: [result.clear.stats.mask, result.leaf.stats.mask, result.wood.stats.mask, result.fineWood.stats.mask, result.canonicalFineConnector.stats.mask] });
    check('solar diagnostic fixture uses only local assets and has no browser errors',
      externalRequests.length === 0 && errors.length === 0 && response?.status() === 200,
      { externalRequests, errors, status: response?.status() });
    report.details.solarMaskFixtures = result;
    await context.close();
  } finally {
    await browser.close();
  }
}

async function runSolarShaderChecks() {
  const origin = process.env.HYBRID_ORIGIN ?? 'http://127.0.0.1:4404';
  const browser = await chromium.launch({ headless: true, ...(browserPath() ? { executablePath: browserPath() } : {}) });
  const externalRequests = [], errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    await context.route('**/*', async route => {
      const url = route.request().url();
      if (!url.startsWith(`${origin}/`)) { externalRequests.push(url); await route.abort(); }
      else await route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.canopyLight?.state.mounted, { timeout: 30000 });
    const result = await page.evaluate(async () => {
      const { createRenderer } = await import('/renderer.js');
      const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 727; document.body.append(canvas);
      const quad = (x0, y0, x1, y1, z, kind = 0) => {
        const values = [], points = [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
        for (const index of [0,1,2,0,2,3]) {
          const [x,y,height] = points[index];
          values.push(x,y,height, 0,0,1, .5,.5, 0,0,0,0, .19,.185,.12,kind);
        }
        return new Float32Array(values);
      };
      const mesh = wood => ({ vertices: wood ?? new Float32Array(), leafInstances: new Float32Array(),
        stride:16, leafStride:14, reference:[1100,800] });
      const renderer = await createRenderer(canvas, mesh());
      const gl = canvas.getContext('webgl2');
      const frame = options => {
        renderer.render(3.4, { wind:0, shadows:true, transmission:true, lighting:true, ...options });
        const data = new Uint8Array(canvas.width * canvas.height * 4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        return data;
      };
      const clearBase = frame({ sun:false, rays:false, lensFlare:false, halo:false, bloom:false });
      const sunOnly = frame({ sun:true, rays:false, lensFlare:false, halo:false, bloom:false });
      const sunAndRays = frame({ sun:true, rays:true, lensFlare:false, halo:false, bloom:false });
      const raysOnly = frame({ sun:false, rays:true, lensFlare:false, halo:false, bloom:false });
      const flareOnly = frame({ sun:false, rays:false, lensFlare:true, halo:false, bloom:false });
      const sunWithHalo = frame({ sun:true, rays:false, lensFlare:false, halo:true, bloom:false });
      const sunWithBloom = frame({ sun:true, rays:false, lensFlare:false, halo:false, bloom:true });
      const solarCenter = [Math.floor(.802 * canvas.width), Math.floor(.849 * canvas.height)];
      const differenceSummary = (before, after) => {
        let count = 0, maxDelta = 0; const bounds = [Infinity, Infinity, -Infinity, -Infinity], samples = [];
        for (let i=0; i<before.length; i+=4) {
          const delta = Math.max(Math.abs(before[i]-after[i]), Math.abs(before[i+1]-after[i+1]), Math.abs(before[i+2]-after[i+2]));
          if (delta > 2) {
            const pixel=i/4,x=pixel%canvas.width,y=Math.floor(pixel/canvas.width); count+=1; maxDelta=Math.max(maxDelta,delta);
            bounds[0]=Math.min(bounds[0],x); bounds[1]=Math.min(bounds[1],y); bounds[2]=Math.max(bounds[2],x); bounds[3]=Math.max(bounds[3],y);
            if(samples.length<3)samples.push({x,y,before:Array.from(before.slice(i,i+3)),after:Array.from(after.slice(i,i+3)),delta});
          }
        }
        const centerOffset=(solarCenter[1]*canvas.width+solarCenter[0])*4;
        return {count,bounds:count?bounds:null,maxDelta,samples,center:{x:solarCenter[0],y:solarCenter[1],
          before:Array.from(before.slice(centerOffset,centerOffset+4)),after:Array.from(after.slice(centerOffset,centerOffset+4))},
          coordinateOrigin:'framebuffer bottom-left'};
      };
      const toggleDiagnostics = {
        sun:differenceSummary(clearBase,sunOnly), rays:differenceSummary(clearBase,raysOnly),
        lensFlare:differenceSummary(clearBase,flareOnly), halo:differenceSummary(sunOnly,sunWithHalo),
        bloom:differenceSummary(sunOnly,sunWithBloom), sunAndRays:differenceSummary(clearBase,sunAndRays),
      };
      let sourceChanged = 0, rayChanged = 0, spokeChanged = 0, offAxisChanged = 0;
      let spokeEnergy = 0, offAxisEnergy = 0, maxRayRadius = 0;
      const sourceUV = [.802,.849];
      for (let y=0; y<canvas.height; y+=1) for (let x=0; x<canvas.width; x+=1) {
        const offset=(y*canvas.width+x)*4;
        const sourceDelta=Math.max(Math.abs(sunOnly[offset]-clearBase[offset]),Math.abs(sunOnly[offset+1]-clearBase[offset+1]),Math.abs(sunOnly[offset+2]-clearBase[offset+2]));
        if (sourceDelta>2) sourceChanged+=1;
        const rayDelta=Math.max(Math.abs(sunAndRays[offset]-sunOnly[offset]),Math.abs(sunAndRays[offset+1]-sunOnly[offset+1]),Math.abs(sunAndRays[offset+2]-sunOnly[offset+2]));
        if(rayDelta>2){
          const u=(x+.5)/canvas.width,v=(y+.5)/canvas.height,distance=Math.hypot(u-sourceUV[0],v-sourceUV[1]);
          const angle=Math.atan2((sourceUV[1]-v)*(canvas.height/canvas.width),sourceUV[0]-u);
          const spokeStep=Math.PI/4,wrapped=((angle%spokeStep)+spokeStep)%spokeStep;
          const spokeDistance=Math.min(wrapped,spokeStep-wrapped);
          rayChanged+=1;
          if(spokeDistance<=.12){spokeChanged+=1;spokeEnergy+=rayDelta;}
          else{offAxisChanged+=1;offAxisEnergy+=rayDelta;}
          maxRayRadius=Math.max(maxRayRadius,distance);
        }
      }
      renderer.dispose();
      const sourceWorldX=sourceUV[0]*2-1, sourceWorldY=(sourceUV[1]*2-1)*(800/1100);
      const testWoodCover=async kind=>{
        // The synthetic opaque foreground must also pass the main scene depth test
        // against the z=0 sky, while the solar mask itself intentionally has no depth.
        const sourceWood=quad(sourceWorldX-.055,sourceWorldY-.06,sourceWorldX+.055,sourceWorldY+.06,.01,kind);
        const blockedRenderer=await createRenderer(canvas,mesh(sourceWood));
        const blockedFrame=options=>{
          blockedRenderer.render(3.4,{wind:0,shadows:true,transmission:true,lighting:true,...options});
          const data=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;
        };
        const blockedBase=blockedFrame({sun:false,rays:false,lensFlare:false,halo:true,bloom:true});
        const differenceSummary=(a,b)=>{let count=0,maxDelta=0;const bounds=[Infinity,Infinity,-Infinity,-Infinity],samples=[];
          for(let i=0;i<a.length;i+=4){const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
            if(delta>0){const pixel=i/4,x=pixel%canvas.width,y=Math.floor(pixel/canvas.width);count+=1;maxDelta=Math.max(maxDelta,delta);
              bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
              if(samples.length<3)samples.push({x,y,before:Array.from(a.slice(i,i+3)),after:Array.from(b.slice(i,i+3)),delta});}
          }return {count,bounds:count?bounds:null,maxDelta,samples};};
        const sunOnly=blockedFrame({sun:true,rays:false,lensFlare:false,halo:true,bloom:true});
        const raysOnly=blockedFrame({sun:false,rays:true,lensFlare:false,halo:true,bloom:true});
        const flareOnly=blockedFrame({sun:false,rays:false,lensFlare:true,halo:true,bloom:true});
        const noSolar=blockedFrame({sun:false,rays:false,lensFlare:false,halo:false,bloom:false});
        const sunCore=blockedFrame({sun:true,rays:false,lensFlare:false,halo:false,bloom:false});
        const noSolarBloom=blockedFrame({sun:false,rays:false,lensFlare:false,halo:false,bloom:true});
        const sunWithBloom=blockedFrame({sun:true,rays:false,lensFlare:false,halo:false,bloom:true});
        const noSolarHalo=blockedFrame({sun:false,rays:false,lensFlare:false,halo:true,bloom:false});
        const sunWithHalo=blockedFrame({sun:true,rays:false,lensFlare:false,halo:true,bloom:false});
        const blockedAll=blockedFrame({sun:true,rays:true,lensFlare:true,halo:true,bloom:true});
        const blockedVisibility=blockedRenderer.readSolarVisibility(sourceUV);
        const adjacentClear=blockedRenderer.readSolarVisibility([.6,.5],.001);
        const sourceOffset=(Math.floor(sourceUV[1]*canvas.height)*canvas.width+Math.floor(sourceUV[0]*canvas.width))*4;
        const sourceCenterBase=Array.from(blockedBase.slice(sourceOffset,sourceOffset+4));
        const sourceCenterAll=Array.from(blockedAll.slice(sourceOffset,sourceOffset+4));
        const toggleDiffs={sun:differenceSummary(blockedBase,sunOnly),rays:differenceSummary(blockedBase,raysOnly),
          lensFlare:differenceSummary(blockedBase,flareOnly),sunCore:differenceSummary(noSolar,sunCore),
          sunBloom:differenceSummary(noSolarBloom,sunWithBloom),sunHalo:differenceSummary(noSolarHalo,sunWithHalo),
          all:differenceSummary(blockedBase,blockedAll)};
        const glError=gl.getError(),stats=JSON.parse(JSON.stringify(blockedRenderer.stats));
        blockedRenderer.dispose();
        return {blockedVisibility,adjacentClear,sourceCenterBase,sourceCenterAll,toggleDiffs,glError,stats};
      };
      const ordinaryWood=await testWoodCover(0), fineWood=await testWoodCover(-2);
      canvas.remove();
      return { sourceChanged, rayChanged, spokeChanged, offAxisChanged, spokeEnergy, offAxisEnergy, maxRayRadius,
        toggleDiagnostics, ordinaryWood, fineWood,
        pixelCount:canvas.width*canvas.height };
    });
    const localSunPass = result.sourceChanged > 20;
    const starburstPass = result.spokeChanged > 20 && result.spokeEnergy > result.offAxisEnergy * 3
      && result.offAxisChanged < result.spokeChanged * .15;
    const blocksWood = value => value.blockedVisibility.every(channel => channel <= .01)
      && value.adjacentClear.every(channel => channel >= .98) && value.toggleDiffs.all.count === 0 && value.glError === 0;
    const ordinaryWoodPass = blocksWood(result.ordinaryWood), fineWoodPass = blocksWood(result.fineWood);
    check('clear sky exposes the source and eight-spoke aperture without off-axis shafts', localSunPass && starburstPass,
      { sourcePixelsChanged: result.sourceChanged, rayPixels: result.rayChanged, spokePixels: result.spokeChanged,
        offAxisPixels: result.offAxisChanged, spokeEnergy: result.spokeEnergy, offAxisEnergy: result.offAxisEnergy,
        maxRayRadius: result.maxRayRadius, sourceUV: [.802,.849] });
    check('ordinary wood covering only the solar disk blocks source effects while adjacent sky stays clear', ordinaryWoodPass,
      { ...result.ordinaryWood, pixelCount: result.pixelCount });
    check('fine wood covering only the solar disk blocks source effects while adjacent sky stays clear', fineWoodPass,
      { ...result.fineWood, pixelCount: result.pixelCount });
    check('clear-sky and full-wood finish-pass fixtures stay under the renderer solar budget',
      result.ordinaryWood.stats.solar.withinBudget && result.fineWood.stats.solar.withinBudget
        && result.ordinaryWood.stats.solar.bytes <= 4 * 1024 * 1024 && result.fineWood.stats.solar.bytes <= 4 * 1024 * 1024,
      { ordinarySolar: result.ordinaryWood.stats.solar, fineSolar: result.fineWood.stats.solar,
        ordinaryGpuBytes: result.ordinaryWood.stats.gpuBytes, fineGpuBytes: result.fineWood.stats.gpuBytes, budgetBytes: 4 * 1024 * 1024 });
    check('solar finish-pass fixtures use local assets and have no browser errors',
      externalRequests.length === 0 && errors.length === 0 && response?.status() === 200,
      { externalRequests, errors, status: response?.status() });
    report.details.solarShaderFixtures = result;
    await context.close();
  } finally {
    await browser.close();
  }
}

try {
  await runWindUnitChecks();
  await runWindBrowserChecks();
  if (PHASE === 'all') {
    await runControllerChecks();
    await runPausedPersistenceChecks();
    await runSolarMaskChecks();
    await runSolarShaderChecks();
  }
} catch (error) {
  report.error = error?.stack ?? String(error);
}

const values = Object.values(report.checks);
report.result = report.error || values.some(value => !value.pass) ? 'failed' : 'passed';
report.passCount = values.filter(value => value.pass).length;
report.failureCount = values.filter(value => !value.pass).length;
await mkdir(REPORT_DIR, { recursive: true });
await writeFile(new URL(`checks-${PHASE}.json`, REPORT_DIR), `${JSON.stringify(report, null, 2)}\n`);
if (PHASE === 'all') {
  const opticsChecks = Object.fromEntries(Object.entries(report.checks).filter(([name]) =>
    /solar|camera|sun, rays|desktop solar|mobile solar/i.test(name)));
  const opticsReport = {
    runAt: report.runAt,
    phase: 'all',
    result: report.error || Object.values(opticsChecks).some(value => !value.pass) ? 'failed' : 'passed',
    passCount: Object.values(opticsChecks).filter(value => value.pass).length,
    failureCount: Object.values(opticsChecks).filter(value => !value.pass).length,
    checks: opticsChecks,
    details: { solarMaskFixtures: report.details.solarMaskFixtures ?? null },
  };
  await writeFile(new URL('checks-optics.json', REPORT_DIR), `${JSON.stringify(opticsReport, null, 2)}\n`);
}
console.log(JSON.stringify(report, null, 2));
if (report.result === 'failed') process.exitCode = 1;
