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
      renderer.dispose(); canvas.remove();
      return { comparisons, hashes, stats, initialGlError, glError, renderer: 'WebGL2' };
    });
    const { baselineAgainstPoster, baselineReplay, windLow, windHigh } = frames.comparisons;
    const stats = frames.stats;
    check('actual Edge WebGL zero-wind render matches the approved poster pixels', baselineAgainstPoster.changedPixels === 0, {
      ...baselineAgainstPoster, renderer: frames.renderer,
    });
    check('actual Edge WebGL zero-wind render replays pixel-identically', baselineReplay.changedPixels === 0, baselineReplay);
    check('actual Edge WebGL wind changes the finished canopy at fixed presentation time',
      windLow.changedPixels > 100 && windHigh.changedPixels > 100 && frames.initialGlError === 0 && frames.glError === 0,
      { windLow, windHigh, hashes: frames.hashes, initialGlError: frames.initialGlError, glError: frames.glError });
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

try {
  await runWindUnitChecks();
  await runWindBrowserChecks();
  if (PHASE === 'all') {
    throw new Error('SUN_VERIFY_PHASE=all awaits the final browser controller and optics API contract.');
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
console.log(JSON.stringify(report, null, 2));
if (report.result === 'failed') process.exitCode = 1;
