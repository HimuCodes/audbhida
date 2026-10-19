import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:4397';
const out = new URL('./review/light-v1/', import.meta.url);
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const inspectUrl = `${origin}/?inspect=1&seed=73F2`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const output = name => fileURLToPath(new URL(name, out));
const baselineRev = '591e504';
const baselineFiles = Object.fromEntries(['index.html', 'botanicals.js', 'wind.js'].map(name => [
  `/${name}`,
  execFileSync('git', ['show', `${baselineRev}:experiments/canopy-art-direction/${name}`], { encoding: 'utf8' }),
]));
const errors = [];
const externalRequests = [];

await mkdir(out, { recursive: true });
assert.ok((await fetch(origin)).ok, `start the local preview first: ${origin}`);
const browser = await chromium.launch({ headless: true, executablePath: edge });

function monitor(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => {
    if (!request.url().startsWith(origin)) externalRequests.push(request.url());
  });
}

function monitorRequests(page) {
  page.on('request', request => {
    if (!request.url().startsWith(origin)) externalRequests.push(request.url());
  });
}

async function openCurrent(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, ...options });
  monitor(page);
  await page.goto(inspectUrl);
  await page.waitForFunction(() => window.canopyArt && document.querySelector('#stage.enhanced'));
  return page;
}

async function prepare(page, light = false, paper = false) {
  return page.evaluate(({ light, paper }) => {
    const instrument = window.canopyArt;
    instrument.pause();
    instrument.setWind(0.55);
    instrument.seek(3.4);
    instrument.setLighting(light);
    instrument.setPaper(paper);
    return {
      state: instrument.state,
      layout: JSON.stringify(instrument.layout),
      pose: Array.from(instrument.samplePose()),
      motion: instrument.motion,
      lighting: instrument.lighting,
      paper: instrument.paper,
    };
  }, { light, paper });
}

async function captureStage(page, name) {
  const png = await page.locator('#stage').screenshot({ path: output(name) });
  return hash(png);
}

async function captureDetail(page, name, rect) {
  const box = await page.locator('#stage').boundingBox();
  const scale = box.width / 900;
  const png = await page.screenshot({
    path: output(name),
    clip: { x: box.x + rect[0] * scale, y: box.y + rect[1] * scale, width: rect[2] * scale, height: rect[3] * scale },
  });
  return hash(png);
}

async function rememberPixels(page, key) {
  return page.evaluate(key => {
    const canvas = document.querySelector('#c');
    const ctx = canvas.getContext('2d');
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    window[`__lightPixels_${key}`] = new Uint8ClampedArray(frame.data);
    const sx = canvas.width / 900, sy = canvas.height / 1200;
    const sky = [[450, 90], [560, 90], [650, 90], [450, 120], [560, 120], [650, 120]].map(([x, y]) => {
      const i = (Math.round(y * sy) * canvas.width + Math.round(x * sx)) * 4;
      return Array.from(frame.data.slice(i, i + 4));
    });
    return { width: canvas.width, height: canvas.height, sky };
  }, key);
}

async function comparePixels(page, beforeKey, afterKey, sunSource = null) {
  return page.evaluate(([beforeKey, afterKey, sunSource]) => {
    const canvas = document.querySelector('#c');
    const ctx = canvas.getContext('2d');
    const before = window[`__lightPixels_${beforeKey}`];
    const after = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let changedPixels = 0, absoluteDelta = 0, maxChannelDelta = 0, clippedPixels = 0;
    const regions = {
      leaf: [250, 340, 300, 240],
      flower: [300, 810, 300, 260],
      wood: [560, 220, 300, 300],
    };
    const regionStats = Object.fromEntries(Object.entries(regions).map(([name]) => [name, { pixels: 0, changedPixels: 0, absoluteDelta: 0, clippedNearWhitePixels: 0 }]));
    for (let i = 0; i < after.length; i += 4) {
      const pixel = i / 4, x = pixel % canvas.width, y = Math.floor(pixel / canvas.width);
      const vx = x * 900 / canvas.width, vy = y * 1200 / canvas.height;
      let pixelChanged = false;
      let pixelDelta = 0;
      for (let c = 0; c < 3; c++) {
        const delta = Math.abs(after[i + c] - before[i + c]);
        absoluteDelta += delta;
        pixelDelta += delta;
        maxChannelDelta = Math.max(maxChannelDelta, delta);
        if (delta > 2) pixelChanged = true;
      }
      if (pixelChanged) changedPixels++;
      for (const [name, [rx, ry, rw, rh]] of Object.entries(regions)) {
        if (vx >= rx && vx < rx + rw && vy >= ry && vy < ry + rh) {
          regionStats[name].pixels++;
          regionStats[name].absoluteDelta += pixelDelta;
          if (pixelChanged) regionStats[name].changedPixels++;
          if (after[i] >= 254 && after[i + 1] >= 254 && after[i + 2] >= 254) regionStats[name].clippedNearWhitePixels++;
        }
      }
      if (after[i] >= 254 && after[i + 1] >= 254 && after[i + 2] >= 254) clippedPixels++;
    }
    const sx = canvas.width / 900, sy = canvas.height / 1200;
    const sky = [[450, 90], [560, 90], [650, 90], [450, 120], [560, 120], [650, 120]].map(([x, y]) => {
      const i = (Math.round(y * sy) * canvas.width + Math.round(x * sx)) * 4;
      return Array.from(after.slice(i, i + 4));
    });
    const totalPixels = canvas.width * canvas.height;
    return {
      width: canvas.width,
      height: canvas.height,
      changedPixels,
      changedFraction: changedPixels / totalPixels,
      meanAbsoluteChannelDelta: absoluteDelta / (totalPixels * 3),
      maxChannelDelta,
      regions: Object.fromEntries(Object.entries(regionStats).map(([name, stats]) => [name, {
        ...stats,
        changedFraction: stats.changedPixels / stats.pixels,
        meanAbsoluteChannelDelta: stats.absoluteDelta / (stats.pixels * 3),
      }])),
      clippedNearWhitePixels: clippedPixels,
      clippedNearWhiteFraction: clippedPixels / totalPixels,
      sunSource,
      sky,
    };
  }, [beforeKey, afterKey, sunSource]);
}

async function measureSunCore(page, sunSource) {
  return page.evaluate(sun => {
    const canvas = document.querySelector('#c'), ctx = canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const before = window.__lightPixels_off;
    const sx = canvas.width / 900, sy = canvas.height / 1200;
    const cx = sun.x * sx, cy = sun.y * sy, radius = Math.max(2, sun.radius * Math.min(sx, sy));
    let corePixels = 0, brightCorePixels = 0, baselineBrightCorePixels = 0, brightest = 0, changedCorePixels = 0;
    for (let y = Math.max(0, Math.floor(cy - radius)); y < Math.min(canvas.height, Math.ceil(cy + radius)); y++) {
      for (let x = Math.max(0, Math.floor(cx - radius)); x < Math.min(canvas.width, Math.ceil(cx + radius)); x++) {
        if (Math.hypot(x - cx, y - cy) > radius) continue;
        const i = (y * canvas.width + x) * 4, minimum = Math.min(data[i], data[i + 1], data[i + 2]);
        corePixels++;
        if (minimum >= 235) brightCorePixels++;
        if (before[i] >= 235 && before[i + 1] >= 235 && before[i + 2] >= 235) baselineBrightCorePixels++;
        if (Math.abs(data[i] - before[i]) + Math.abs(data[i + 1] - before[i + 1]) + Math.abs(data[i + 2] - before[i + 2]) > 3) changedCorePixels++;
        brightest = Math.max(brightest, Math.max(data[i], data[i + 1], data[i + 2]));
      }
    }
    return { source: sun, corePixels, brightCorePixels, baselineBrightCorePixels, changedCorePixels, brightest, brightCoreFraction: brightCorePixels / corePixels };
  }, sunSource);
}

async function routeBaseline(page) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    const body = baselineFiles[path];
    if (body === undefined) return route.continue();
    const contentType = path.endsWith('.html') || path === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8';
    await route.fulfill({ status: 200, contentType, body });
  });
}

async function fallback(page, name, poster) {
  await page.route('**/poster.png', route => route.fulfill({ status: 200, contentType: 'image/png', body: poster }));
  await page.goto(origin);
  const image = page.locator('.poster');
  await image.evaluate(img => img.decode());
  assert.ok(await image.isVisible(), `${name} fallback poster is visible`);
  assert.ok(await image.evaluate(img => img.naturalWidth > 0 && img.naturalHeight > 0), `${name} poster decoded`);
  assert.ok(await page.locator('#controls').isHidden(), `${name} has no inert controls`);
  assert.equal(await page.locator('#stage').getAttribute('class'), 'stage', `${name} did not enter enhanced state`);
}

try {
  const page = await openCurrent();
  assert.equal(await page.locator('#paper').getAttribute('type'), 'checkbox');
  assert.ok(await page.locator('#paper').isVisible(), 'paper-grain checkbox is visible');
  assert.equal(await page.locator('#paper').isChecked(), true, 'paper grain is on by default');
  const currentIndex = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  const baselineIndex = baselineFiles['/index.html'];
  const background = source => source.slice(source.indexOf('function buildBackground()'), source.indexOf('function drawBranches('));
  assert.notEqual(background(currentIndex).indexOf('function buildBackground()'), -1);
  assert.equal(background(currentIndex), background(baselineIndex), 'canvas background renderer is unchanged');

  const offState = await prepare(page, false, false);
  assert.equal(await page.locator('#sunlight').getAttribute('type'), 'checkbox');
  assert.ok(await page.locator('#sunlight').isVisible(), 'sunlight checkbox is visible');
  assert.equal(offState.state.seed, '73F2');
  assert.equal(offState.state.at, 3.4);
  assert.equal(offState.lighting.enabled, false);
  assert.equal(offState.paper.enabled, false);
  const layoutHash = hash(Buffer.from(offState.layout));
  const offHash = await captureStage(page, 'desktop-off.png');
  const offLeaf = await captureDetail(page, 'leaf-off.png', [250, 340, 300, 240]);
  const offFlower = await captureDetail(page, 'flower-off.png', [300, 810, 300, 260]);
  const offWood = await captureDetail(page, 'wood-off.png', [560, 220, 300, 300]);
  const offPixels = await rememberPixels(page, 'off');

  const baseline = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  await routeBaseline(baseline);
  await baseline.goto(inspectUrl);
  await baseline.waitForFunction(() => window.canopyArt && document.querySelector('#stage.enhanced'));
  await baseline.evaluate(() => { window.canopyArt.pause(); window.canopyArt.setWind(0.55); window.canopyArt.seek(3.4); });
  const baselineHash = await captureStage(baseline, 'baseline-off.png');
  assert.equal(offHash, baselineHash, 'lighting off is pixel-identical to commit 591e504 at the canonical phase');
  await baseline.close();

  const beforeOn = await page.evaluate(() => ({
    state: window.canopyArt.state,
    layout: JSON.stringify(window.canopyArt.layout),
    pose: Array.from(window.canopyArt.samplePose()),
    motion: window.canopyArt.motion,
    paper: window.canopyArt.paper,
  }));
  await page.locator('#sunlight').focus();
  await page.keyboard.press('Space');
  const onState = await page.evaluate(() => ({
    state: window.canopyArt.state,
    layout: JSON.stringify(window.canopyArt.layout),
    pose: Array.from(window.canopyArt.samplePose()),
    motion: window.canopyArt.motion,
    lighting: window.canopyArt.lighting,
    paper: window.canopyArt.paper,
  }));
  assert.equal(await page.locator('#sunlight').isChecked(), true, 'Space enables sunlight');
  assert.equal(onState.lighting.enabled, true);
  assert.equal(onState.state.at, beforeOn.state.at, 'lighting toggle leaves time unchanged');
  assert.equal(onState.state.frames, beforeOn.state.frames, 'lighting toggle does not start rendering');
  assert.equal(onState.motion.gusts, beforeOn.motion.gusts, 'lighting toggle leaves gust state unchanged');
  assert.equal(onState.paper.enabled, false, 'surface lighting pair is measured with grain disabled');
  assert.equal(onState.layout, beforeOn.layout, 'lighting toggle does not change branch geometry or phases');
  assert.deepEqual(onState.pose, beforeOn.pose, 'lighting toggle does not change current branch pose');
  const lightingMetrics = onState.lighting;
  for (const [name, value] of Object.entries(lightingMetrics.sun)) assert.ok(Number.isFinite(value), `sun.${name} is finite`);
  const sunSource = lightingMetrics.sunSource;
  assert.ok(sunSource && ['x', 'y', 'radius', 'haloRadius'].every(key => Number.isFinite(sunSource[key])), 'sun source metadata is present');
  assert.ok(sunSource.x > 0 && sunSource.x < 900 && sunSource.y > 0 && sunSource.y < 1200);
  assert.equal(lightingMetrics.cachedSprites,240,'five bounded tones per accepted leaf/flower variant');
  assert.ok(lightingMetrics.cachePixels > 0 && lightingMetrics.cachePixels < 1000000, 'lit sprite cache is bounded');
  const onHash = await captureStage(page, 'desktop-on.png');
  const onLeaf = await captureDetail(page, 'leaf-on.png', [250, 340, 300, 240]);
  const onFlower = await captureDetail(page, 'flower-on.png', [300, 810, 300, 260]);
  const onWood = await captureDetail(page, 'wood-on.png', [560, 220, 300, 300]);
  const onPixels = await rememberPixels(page, 'on');
  const pixelDiff = await comparePixels(page, 'off', 'on', sunSource);
  const sunCore = await measureSunCore(page, sunSource);
  assert.ok(sunCore.brightCorePixels > 0 && sunCore.brightest >= 245 && sunCore.changedCorePixels > 0, 'a bright sun core is visibly painted at its declared source');
  assert.ok(pixelDiff.changedPixels > 0 && pixelDiff.maxChannelDelta > 0, 'light changes painted material pixels');
  assert.ok(pixelDiff.changedFraction < 0.75, 'lighting changes remain spatially limited');
  for (const name of ['leaf', 'flower', 'wood']) assert.ok(pixelDiff.regions[name].changedPixels > 0, `${name} material region changes under light`);
  assert.deepEqual(pixelDiff.sky, offPixels.sky, 'known open-sky pixels remain unchanged');
  assert.equal(pixelDiff.regions.flower.clippedNearWhitePixels, 0, 'canonical ivory petals remain unclipped in the flower region');
  assert.notEqual(offHash, onHash, 'whole stage changes with lighting enabled');
  assert.notEqual(offLeaf, onLeaf, 'leaf close-up changes with lighting');
  assert.notEqual(offFlower, onFlower, 'flower close-up changes with lighting');
  assert.notEqual(offWood, onWood, 'wood close-up changes with lighting');

  await page.locator('#sunlight').focus();
  await page.keyboard.press('Space');
  const roundTripState = await page.evaluate(() => ({ state: window.canopyArt.state, layout: JSON.stringify(window.canopyArt.layout), pose: Array.from(window.canopyArt.samplePose()) }));
  assert.equal(await page.locator('#sunlight').isChecked(), false);
  assert.equal(roundTripState.state.at, beforeOn.state.at);
  assert.equal(roundTripState.state.frames, beforeOn.state.frames);
  assert.equal(roundTripState.layout, beforeOn.layout);
  assert.deepEqual(roundTripState.pose, beforeOn.pose);
  const offReplayHash = await captureStage(page, 'desktop-off-replay.png');
  assert.equal(offReplayHash, offHash, 'off/on/off returns to the exact original pixels');
  const offReplayLeaf = await captureDetail(page, 'leaf-off-replay.png', [250, 340, 300, 240]);
  const offReplayFlower = await captureDetail(page, 'flower-off-replay.png', [300, 810, 300, 260]);
  const offReplayWood = await captureDetail(page, 'wood-off-replay.png', [560, 220, 300, 300]);
  assert.equal(offReplayLeaf, offLeaf);
  assert.equal(offReplayFlower, offFlower);
  assert.equal(offReplayWood, offWood);

  // Paper tooth has its own seeded surface; switching it cannot perturb the
  // already measured sun, wind pose, clock or gust queue.
  await page.evaluate(() => { window.canopyArt.setLighting(true); window.canopyArt.setPaper(false); });
  const paperOffHash = await captureStage(page, 'paper-off.png');
  assert.equal(paperOffHash, onHash, 'light-only pixels remain identical with paper disabled');
  const paperOffPixels = await rememberPixels(page, 'paper-off');
  const beforePaper = await page.evaluate(() => ({
    state: window.canopyArt.state,
    layout: JSON.stringify(window.canopyArt.layout),
    pose: Array.from(window.canopyArt.samplePose()),
    motion: window.canopyArt.motion,
    lighting: window.canopyArt.lighting,
  }));
  await page.locator('#paper').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#paper').isChecked(), true, 'Space enables paper grain');
  const paperOnFirstState = await page.evaluate(() => ({ state: window.canopyArt.state, layout: JSON.stringify(window.canopyArt.layout), pose: Array.from(window.canopyArt.samplePose()), motion: window.canopyArt.motion, paper: window.canopyArt.paper }));
  assert.equal(paperOnFirstState.paper.enabled, true);
  assert.equal(paperOnFirstState.state.at, beforePaper.state.at, 'paper toggle leaves time unchanged');
  assert.equal(paperOnFirstState.state.frames, beforePaper.state.frames, 'paper toggle does not start rendering');
  assert.equal(paperOnFirstState.motion.gusts, beforePaper.motion.gusts, 'paper toggle leaves gust state unchanged');
  assert.equal(paperOnFirstState.layout, beforePaper.layout, 'paper toggle leaves topology and phases unchanged');
  assert.deepEqual(paperOnFirstState.pose, beforePaper.pose, 'paper toggle leaves current pose unchanged');
  assert.equal(paperOnFirstState.paper.width * paperOnFirstState.paper.height * 4, paperOnFirstState.paper.bytes, 'paper cache dimensions match its RGBA byte count');
  assert.ok(paperOnFirstState.paper.bytes > 0 && paperOnFirstState.paper.bytes <= 4_500_000, 'paper cache stays within its own 4.32 MB budget');
  const paperOnHash = await captureStage(page, 'paper-on.png');
  const paperOnPixels = await rememberPixels(page, 'paper-on');
  const paperDiff = await comparePixels(page, 'paper-off', 'paper-on');
  assert.ok(paperDiff.changedPixels > 0, 'paper grain changes the seeded surface');
  assert.notDeepEqual(paperDiff.sky, paperOffPixels.sky, 'paper grain is visible in open sky');
  await page.locator('#paper').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#paper').isChecked(), false);
  const paperOffReplayHash = await captureStage(page, 'paper-off-replay.png');
  assert.equal(paperOffReplayHash, paperOffHash, 'paper off returns to the same sun-lit frame');
  await page.locator('#paper').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#paper').isChecked(), true);
  const paperOnReplayHash = await captureStage(page, 'paper-on-replay.png');
  assert.equal(paperOnReplayHash, paperOnHash, 'paper on/off/on has no grain shimmer');
  assert.deepEqual(await rememberPixels(page, 'paper-on-replay'), paperOnPixels, 'paper pixels replay exactly');
  const desktopFinishHash = await captureStage(page, 'desktop-finish.png');
  assert.equal(desktopFinishHash, paperOnHash, 'finish capture uses canonical sun and paper state');

  // Confirm the checkbox remains usable without a continuous loop in reduced motion.
  const reduced = await openCurrent({ reducedMotion: 'reduce' });
  await prepare(reduced, false);
  const reducedBefore = await reduced.evaluate(() => window.canopyArt.state);
  await reduced.locator('#sunlight').focus();
  await reduced.keyboard.press('Space');
  assert.equal(await reduced.locator('#sunlight').isChecked(), true);
  await reduced.waitForTimeout(350);
  const reducedAfter = await reduced.evaluate(() => window.canopyArt.state);
  assert.equal(reducedAfter.at, reducedBefore.at);
  assert.equal(reducedAfter.frames, reducedBefore.frames, 'reduced-motion lighting toggle does not start RAF');
  await reduced.locator('#paper').focus();
  await reduced.keyboard.press('Space');
  assert.equal(await reduced.locator('#paper').isChecked(), true, 'paper remains keyboard-toggleable in reduced motion');
  await reduced.waitForTimeout(250);
  const reducedPaperAfter = await reduced.evaluate(() => window.canopyArt.state);
  assert.equal(reducedPaperAfter.at, reducedBefore.at);
  assert.equal(reducedPaperAfter.frames, reducedBefore.frames, 'reduced-motion paper toggle does not start RAF');
  await reduced.screenshot({ path: output('reduced.png'), fullPage: true });
  await reduced.close();

  const mobile = await openCurrent({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await prepare(mobile, true, true);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile has no horizontal overflow');
  const toggleBox = await mobile.locator('#sunlight').boundingBox();
  assert.ok(toggleBox && toggleBox.x + toggleBox.width <= 390, 'sunlight control fits mobile viewport');
  const paperBox = await mobile.locator('#paper').boundingBox();
  assert.ok(paperBox && paperBox.x + paperBox.width <= 390, 'paper control fits mobile viewport');
  const mobileControls = await mobile.evaluate(() => {
    const sun = document.querySelector('#sunlight').closest('label').getBoundingClientRect();
    const paper = document.querySelector('#paper').closest('label').getBoundingClientRect();
    const wind = document.querySelector('#wind').getBoundingClientRect();
    return { sunlight: { x: sun.x, y: sun.y, right: sun.right }, paper: { x: paper.x, y: paper.y, right: paper.right }, wind: { y: wind.y } };
  });
  assert.ok(Math.abs(mobileControls.paper.y-mobileControls.sunlight.y)<1 && mobileControls.sunlight.y>mobileControls.wind.y, 'sunlight and paper stay grouped on the second mobile row');
  await mobile.screenshot({ path: output('mobile.png'), fullPage: true });
  await mobile.close();

  const large=await openCurrent({viewport:{width:1920,height:1440},deviceScaleFactor:2});
  const largeState=await prepare(large,true);
  assert.ok(largeState.lighting.cachePixels<1000000,'cache stays bounded at maximum backing size');
  await captureDetail(large,'wood-large.png',[620,60,260,300]);
  await large.close();

  // A live frame loop must stop on hidden and offscreen transitions even with lighting enabled.
  await page.evaluate(() => { window.canopyArt.setLighting(true); window.canopyArt.setWind(0.55); window.canopyArt.play(); });
  await page.waitForTimeout(250);
  const live = await page.evaluate(() => window.canopyArt.state);
  assert.ok(live.frames > beforeOn.state.frames, 'live breeze renders before lifecycle checks');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hidden = await page.evaluate(() => window.canopyArt.state);
  await page.waitForTimeout(300);
  const hiddenHeld = await page.evaluate(() => window.canopyArt.state);
  assert.equal(hiddenHeld.at, hidden.at);
  assert.equal(hiddenHeld.frames, hidden.frames);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(150);
  await page.evaluate(() => { document.querySelector('#stage').style.transform = 'translateY(3000px)'; });
  await page.waitForTimeout(200);
  const offscreen = await page.evaluate(() => window.canopyArt.state);
  await page.waitForTimeout(300);
  const offscreenHeld = await page.evaluate(() => window.canopyArt.state);
  assert.equal(offscreenHeld.at, offscreen.at, 'offscreen lighting scene holds time');
  assert.equal(offscreenHeld.frames, offscreen.frames, 'offscreen lighting scene stops frames');
  await page.close();

  // Generate the fallback still from a fresh canonical lit render, then reuse it
  // in all three degradation cases without modifying the experiment's source file.
  const posterPage = await openCurrent();
  await prepare(posterPage, true, true);
  const canonicalPoster = Buffer.from(await posterPage.locator('#c').evaluate(canvas => canvas.toDataURL('image/png').split(',')[1]), 'base64');
  await writeFile(output('poster.png'), canonicalPoster);
  await writeFile(new URL('./poster.png',import.meta.url),canonicalPoster);
  await posterPage.close();

  const noJs = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 1080 } });
  monitorRequests(noJs);
  await fallback(noJs, 'no-js', canonicalPoster);
  await noJs.screenshot({ path: output('no-js.png'), fullPage: true });
  await noJs.close();

  const noCanvas = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  monitorRequests(noCanvas);
  await noCanvas.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return type === '2d' ? null : getContext.call(this, type, ...args); };
  });
  await fallback(noCanvas, 'no-canvas2d', canonicalPoster);
  await noCanvas.close();

  const noAtlas = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  monitorRequests(noAtlas);
  await noAtlas.route('**/botanicals.js', route => route.abort());
  await fallback(noAtlas, 'missing-botanicals', canonicalPoster);
  await noAtlas.close();

  const noWind = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  monitorRequests(noWind);
  await noWind.route('**/wind.js', route => route.abort());
  await fallback(noWind, 'missing-wind', canonicalPoster);
  await noWind.close();

  const noLighting = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  monitorRequests(noLighting);
  await noLighting.route('**/lighting.js', route => route.abort());
  await fallback(noLighting, 'missing-lighting', canonicalPoster);
  await noLighting.close();

  const noPaper = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  monitorRequests(noPaper);
  await noPaper.route('**/paper.js', route => route.abort());
  await fallback(noPaper, 'missing-paper', canonicalPoster);
  await noPaper.close();

  assert.deepEqual(errors, [], 'no application runtime errors');
  assert.deepEqual(externalRequests, [], 'no external requests');
  const report = {
    baselineCommit: baselineRev,
    state: { seed: offState.state.seed, at: offState.state.at, branches: offState.state.branches, dpr: offState.state.dpr },
    baseline: { offHash, baselineHash, exactMatch: offHash === baselineHash },
    lighting: lightingMetrics,
    imageComparison: {
      offHash,
      onHash,
      offReplayHash,
      offLeaf,
      onLeaf,
      offFlower,
      onFlower,
      offWood,
      onWood,
      desktopFinishHash,
      ...pixelDiff,
      sunCore,
      paper: {
        offHash: paperOffHash,
        onHash: paperOnHash,
        offReplayHash: paperOffReplayHash,
        onReplayHash: paperOnReplayHash,
        paperDiff,
        metrics: paperOnFirstState.paper,
      },
      perceptualScope: 'Pixel counts and selected sky samples verify rendering behavior; they are not a complete perceptual assessment.',
    },
    invariants: {
      timeFramesGustsGeometryAndPoseUnaffected: true,
      offOnOffPixelReplay: true,
      backgroundSourceUnchanged: true,
      keyboardCheckbox: true,
      paperOnByDefault: true,
      paperOnOffOnNoShimmer: true,
      canonicalLitPaperPoster: true,
      reducedMotionTogglesWithoutRAF: true,
      mobileFits: true,
      mobileControlsWrap: mobileControls,
      hiddenAndOffscreenStop: true,
      noJsNoCanvasNoAtlasNoWindNoLightingNoPaperFallbacks: true,
      cacheBoundAtMaximumBackingSize:true,
    },
    reduced: { before: reducedBefore, afterLighting: reducedAfter, afterPaper: reducedPaperAfter },
    lifecycle: { live, hiddenHeld, offscreenHeld },
    errors,
    externalRequests,
  };
  await writeFile(output('checks.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
