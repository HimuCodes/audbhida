import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:4398';
const outputDir = new URL('./review/transmission-v1/lifecycle/', import.meta.url);
const output = name => fileURLToPath(new URL(name, outputDir));
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const errors = [], externalRequests = [];

await mkdir(outputDir, { recursive: true });
assert.ok((await fetch(origin)).ok, `start the local preview first: ${origin}`);
const browser = await chromium.launch({ headless: true, executablePath: edge });

function monitor(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => {
    if (!request.url().startsWith(origin)) externalRequests.push(request.url());
  });
}

async function openStudy(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, ...options });
  monitor(page);
  await page.goto(`${origin}/?inspect=1`);
  await page.waitForFunction(() => window.canopyReference && document.querySelector('#stage.live'));
  return page;
}

async function capture(page, key, time, options, takePageScreenshot = true) {
  const frame = await page.evaluate(({ key, time, options }) => {
    const study = window.canopyReference;
    study.pause();
    study.setOptions(options);
    study.seek(time);
    const canvas = document.querySelector('#canopy');
    const gl = canvas.getContext('webgl2');
    const rgba = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    const png = study.snapshot();
    window.__memoryFrames ??= {};
    window.__memoryFrames[key] = rgba;
    return { png, state: study.state, stats: study.stats, pixels: rgba.length };
  }, { key, time, options });
  const png = Buffer.from(frame.png.slice('data:image/png;base64,'.length), 'base64');
  await writeFile(output(`${key}.png`), png);
  if (takePageScreenshot) await page.locator('#stage').screenshot({ path: output(`${key}-page.png`) });
  return { ...frame, sha256: hash(png), rgba: null };
}

async function compareFrames(page, first, second) {
  return page.evaluate(([first, second]) => {
    const a = window.__memoryFrames[first], b = window.__memoryFrames[second];
    if (!a || !b || a.length !== b.length) throw new Error('frame buffers are unavailable or mismatched');
    const canvas = document.querySelector('#canopy');
    let changedPixels = 0, absoluteDelta = 0, intermediate = 0;
    const n = a.length / 4;
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      absoluteDelta += d;
      if (d > 3) changedPixels++;
      if (b[i] > 12 && b[i] < 243) intermediate++;
    }
    return { width: canvas.width, height: canvas.height, changedPixels, changedFraction: changedPixels / n, meanAbsoluteChannelDelta: absoluteDelta / (n * 3), secondIntermediatePixels: intermediate };
  }, [first, second]);
}

async function runAperture(page, blockerZ, key) {
  return page.evaluate(async ({ blockerZ, key }) => {
    const { createRenderer } = await import('./renderer.js');
    const host = document.createElement('canvas'); host.width = 512; host.height = 912;
    host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;left:-10000px;top:0;width:512px;height:912px';
    document.body.append(host);
    const fixture = {
      vertices: (() => {
        const data = [];
        const quad = (x0,y0,x1,y1,z) => {
          const points=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]], uv=[[0,0],[1,0],[1,1],[0,1]], n=[0,0,-1], bend=[0,0,0,0], color=[.4,.4,.4];
          for(const i of [0,1,2,0,2,3])data.push(...points[i],...n,...uv[i],...bend,...color,0);
        };
        quad(-1,-1.77717,1,1.77717,.5);
        const outer=.62,hole=.025;
        quad(-outer,-outer,-hole,outer,blockerZ);quad(hole,-outer,outer,outer,blockerZ);
        quad(-hole,-outer,hole,-hole,blockerZ);quad(-hole,hole,hole,outer,blockerZ);
        return new Float32Array(data);
      })(), leafInstances:new Float32Array(0), stride:16, leaves:0, stems:5,
    };
    const renderer = await createRenderer(host, fixture, true);
    renderer.render(3.4,{wind:0,shadows:true,transmission:false,view:'lighting',direction:[0,0],sunRadius:.04});
    const gl=host.getContext('webgl2'),rgba=new Uint8Array(host.width*host.height*4);
    gl.readPixels(0,0,host.width,host.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    const png=host.toDataURL('image/png');
    const stats=renderer.stats.glError;renderer.dispose();host.remove();
    return {png,rgba:Array.from(rgba),width:512,height:912,glError:stats};
  }, { blockerZ, key });
}

function apertureMetrics(frame) {
  const { rgba, width, height } = frame;
  let lit = 0, weight = 0, xSum = 0, ySum = 0, max = 0;
  const cx = width / 2, cy = height / 2, roi = width * .12;
  for (let py = Math.floor(cy - roi); py < Math.ceil(cy + roi); py++) {
    for (let px = Math.floor(cx - roi); px < Math.ceil(cx + roi); px++) {
      const i = ((height - 1 - py) * width + px) * 4;
      const value = rgba[i];
      if (value > 0) {
        lit++;
        const w = value;
        weight += w; xSum += px * w; ySum += py * w; max = Math.max(max, value);
      }
    }
  }
  const mx = xSum / weight, my = ySum / weight;
  let moment = 0;
  for (let py = Math.floor(cy - roi); py < Math.ceil(cy + roi); py++) {
    for (let px = Math.floor(cx - roi); px < Math.ceil(cx + roi); px++) {
      const i = ((height - 1 - py) * width + px) * 4, value = rgba[i];
      if (value > 0) moment += value * ((px - mx) ** 2 + (py - my) ** 2);
    }
  }
  return { thresholdPixels: lit, centroid: [mx, my], rmsRadius: Math.sqrt(moment / weight), brightest: max, roiPixels: (roi * 2) ** 2 };
}

try {
  const page = await openStudy();
  await page.evaluate(() => window.canopyReference.seek(3.4));
  const initial = await page.evaluate(() => ({ state: window.canopyReference.state, stats: window.canopyReference.stats }));
  assert.equal(initial.state.time, 3.4);
  assert.ok(initial.stats.meshBytes > 0 && initial.stats.woodVertices > 0);
  assert.equal(initial.state.options.wind, 0.7);
  assert.ok(await page.locator('#controls').isVisible());
  assert.equal(await page.locator('#shadows').isChecked(), true);
  assert.equal(await page.locator('#transmission').isChecked(), true);

  const canonical = await capture(page, 'desktop', 3.4, { wind: .7, shadows: true, transmission: true, view: 'finished' });
  const posterPath = output('actualposter.png');
  await writeFile(posterPath, Buffer.from(canonical.png.slice('data:image/png;base64,'.length), 'base64'));
  await writeFile(new URL('./poster.png',import.meta.url), Buffer.from(canonical.png.slice('data:image/png;base64,'.length), 'base64'));
  const sameReplay = await capture(page, 'desktop-replay', 3.4, { wind: .7, shadows: true, transmission: true, view: 'finished' }, false);
  assert.equal(sameReplay.sha256, canonical.sha256, 'same seed, time and options replay to identical pixels');

  const lightOff = await capture(page, 'light-off', 3.4, { wind: 0, shadows: false, transmission: false, halo: false, view: 'finished' });
  const lightOn = await capture(page, 'light-on', 3.4, { wind: 0, shadows: true, transmission: false, halo: false, view: 'finished' });
  const lightDiff = await compareFrames(page, 'light-off', 'light-on');
  assert.ok(lightDiff.changedPixels > 100, 'real depth-map shadows change visible canopy pixels');
  assert.ok(lightDiff.changedFraction < .95, 'shadow toggle does not replace the whole image');
  assert.notEqual(lightOff.sha256, lightOn.sha256);

  // Exercise the visible checkbox with Space, at a held clock and zero wind.
  await page.evaluate(() => { window.canopyReference.pause(); window.canopyReference.setOptions({ wind: 0, shadows: false, transmission: false, view: 'finished' }); });
  const beforeKeyboard = await page.evaluate(() => window.canopyReference.state.time);
  await page.locator('#shadows').focus(); await page.keyboard.press('Space');
  assert.equal(await page.locator('#shadows').isChecked(), true, 'Space enables the light control');
  assert.equal((await page.evaluate(() => window.canopyReference.state)).time, beforeKeyboard, 'light toggle does not advance the held scene clock');
  await page.locator('#transmission').focus(); await page.keyboard.press('Space');
  assert.equal(await page.locator('#transmission').isChecked(), true, 'Space toggles the backlight control on');
  await page.locator('#transmission').focus(); await page.keyboard.press('Space');
  assert.equal(await page.locator('#transmission').isChecked(), false);
  await page.locator('#shadows').focus(); await page.keyboard.press('Space');
  assert.equal(await page.locator('#shadows').isChecked(), false);
  const keyboardState = await page.evaluate(() => window.canopyReference.state);
  assert.equal(keyboardState.time, beforeKeyboard);

  const hard = await capture(page, 'hard-light', 3.4, { wind: 0, shadows: true, transmission: false, view: 'lighting', sunRadius: 0, direction: [.35, .45] }, false);
  const soft = await capture(page, 'soft-light', 3.4, { wind: 0, shadows: true, transmission: false, view: 'lighting', sunRadius: .04, direction: [.35, .45] }, false);
  const softDiff = await compareFrames(page, 'hard-light', 'soft-light');
  assert.ok(softDiff.changedPixels > 0, 'finite sun disk changes actual shadow visibility');
  assert.ok(hard.stats.glError === 0 && soft.stats.glError === 0, 'lighting views report no WebGL errors');

  const zero34 = await capture(page, 'wind-zero', 3.4, { wind: 0, shadows: true, transmission: false, view: 'finished' });
  const zero94 = await capture(page, 'wind-zero-later', 9.4, { wind: 0, shadows: true, transmission: false, view: 'finished' }, false);
  assert.equal(zero34.sha256, zero94.sha256, 'zero wind holds the same pose and lighting at different scene times');
  const breeze = await capture(page, 'wind-breeze', 9.4, { wind: .7, shadows: true, transmission: false, view: 'finished' });
  const windDiff = await compareFrames(page, 'wind-zero-later', 'wind-breeze');
  assert.ok(windDiff.changedPixels > 100, 'nonzero wind changes visible foliage and its shadow at fixed time');

  // The authored wood prefix has zero bend attributes. Render it alone at two
  // times through the same GPU path so moving leaves cannot mask a false pass.
  const woodReplay = await page.evaluate(async () => {
    const [{ createGeometry }, { createRenderer }] = await Promise.all([import('./geometry.js'), import('./renderer.js')]);
    const source = createGeometry(), count = source.woodVertices * 16;
    const vertices = source.vertices.slice(0, count);
    let maxBend = 0;
    for (let i = 0; i < count; i += 16) for (let j = 8; j < 12; j++) maxBend = Math.max(maxBend, Math.abs(vertices[i + j]));
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 456; document.body.append(canvas);
    const renderer = await createRenderer(canvas, { ...source, vertices, leafInstances:new Float32Array(0), leaves:0 }, true);
    const read = time => { renderer.render(time,{wind:.7,shadows:false,transmission:false}); const gl=canvas.getContext('webgl2'),p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return Array.from(p); };
    const first=read(3.4),later=read(9.4),equal=first.every((value,index)=>value===later[index]);
    const glError=canvas.getContext('webgl2').getError();renderer.dispose();canvas.remove();
    return { woodVertices:source.woodVertices,maxBend,equal,glError };
  });
  assert.ok(woodReplay.woodVertices > 1000);
  assert.equal(woodReplay.maxBend, 0, 'authored wood vertices have no wind bend');
  assert.equal(woodReplay.equal, true, 'wood-only GPU image remains fixed as scene time advances');
  assert.equal(woodReplay.glError, 0);

  const lowFixture = await runAperture(page, 1, 'aperture-low');
  const highFixture = await runAperture(page, 3, 'aperture-high');
  for (const [name, fixture] of [['aperture-low', lowFixture], ['aperture-high', highFixture]]) {
    const bytes = Buffer.from(fixture.png.slice('data:image/png;base64,'.length), 'base64');
    await writeFile(output(`${name}.png`), bytes);
    assert.equal(fixture.glError, 0, `${name} fixture has no WebGL errors`);
  }
  const apertureLow = apertureMetrics(lowFixture), apertureHigh = apertureMetrics(highFixture);
  assert.ok(apertureLow.thresholdPixels > 0 && apertureHigh.thresholdPixels > 0, 'aperture opening projects real lit samples');
  assert.ok(apertureHigh.rmsRadius > apertureLow.rmsRadius, 'higher blockers produce a wider finite-source penumbra');
  assert.ok(Math.hypot(apertureLow.centroid[0] - 256, apertureLow.centroid[1] - 456) < 12, 'low aperture light remains centered on its projection');
  assert.ok(Math.hypot(apertureHigh.centroid[0] - 256, apertureHigh.centroid[1] - 456) < 12, 'high aperture light remains centered on its projection');

  const mobile = await openStudy({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await mobile.evaluate(() => { window.canopyReference.pause(); window.canopyReference.seek(3.4); });
  const mobileState = await mobile.evaluate(() => ({ state: window.canopyReference.state, stage: document.querySelector('#stage').getBoundingClientRect().toJSON(), scrollWidth: document.documentElement.scrollWidth, innerWidth }));
  assert.ok(mobileState.state.width <= 560 && mobileState.state.width > 0);
  assert.ok(mobileState.scrollWidth <= mobileState.innerWidth, 'mobile page has no horizontal overflow');
  assert.ok(mobileState.stage.width <= 366);
  await mobile.locator('#stage').screenshot({ path: output('mobile-page.png') });
  await mobile.close();

  const large=await openStudy({viewport:{width:1920,height:1600},deviceScaleFactor:2});
  const largeBudget=await large.evaluate(()=>{window.canopyReference.pause();return{state:window.canopyReference.state,stats:window.canopyReference.stats};});
  assert.equal(largeBudget.state.width,736,'desktop backing width reaches its fixed cap');
  assert.ok(largeBudget.state.time>=3.4,'initial RAF timestamps cannot move the presentation clock backward');
  assert.ok(largeBudget.stats.meshBytes+largeBudget.stats.renderBytes<64*1024*1024,'logical buffers and targets stay below 64 MiB at desktop cap');
  assert.equal(largeBudget.stats.glError,0);
  await large.close();
  const narrowHiDpi=await openStudy({viewport:{width:390,height:844},deviceScaleFactor:3});
  const compactBudget=await narrowHiDpi.evaluate(()=>{window.canopyReference.pause();return{state:window.canopyReference.state,stats:window.canopyReference.stats};});
  assert.ok(compactBudget.state.width<=560 && compactBudget.stats.shadowSize===1024);
  assert.ok(compactBudget.state.time>=3.4,'compact startup keeps the presentation clock monotonic');
  assert.ok(compactBudget.stats.meshBytes+compactBudget.stats.renderBytes<32*1024*1024,'logical buffers and targets stay below 32 MiB at compact DPR cap');
  assert.equal(compactBudget.stats.glError,0);
  await narrowHiDpi.close();

  const reduced = await openStudy({ reducedMotion: 'reduce' });
  const reducedBefore = await reduced.evaluate(() => window.canopyReference.state);
  assert.equal(reducedBefore.reduced, true);
  await reduced.waitForTimeout(400);
  const reducedHeld = await reduced.evaluate(() => window.canopyReference.state);
  assert.equal(reducedHeld.time, reducedBefore.time, 'reduced motion holds the scene clock');
  assert.equal(reducedHeld.frames, reducedBefore.frames, 'reduced motion starts no render loop');
  await reduced.locator('#wind').focus(); await reduced.keyboard.press('ArrowRight');
  await reduced.waitForTimeout(200);
  const reducedWind = await reduced.evaluate(() => window.canopyReference.state);
  assert.equal(reducedWind.time, reducedBefore.time);
  await reduced.locator('#transmission').focus();await reduced.keyboard.press('Space');
  await reduced.locator('#halo').focus();await reduced.keyboard.press('Space');
  const reducedMaterials=await reduced.evaluate(()=>window.canopyReference.state);
  await reduced.waitForTimeout(200);
  const reducedMaterialsHeld=await reduced.evaluate(()=>window.canopyReference.state);
  assert.equal(reducedMaterials.time,reducedBefore.time,'material controls keep reduced-motion time fixed');
  assert.equal(reducedMaterialsHeld.frames,reducedMaterials.frames,'backlight and halo controls do not start a reduced-motion loop');
  await reduced.locator('#stage').screenshot({ path: output('reduced-page.png') });
  await reduced.close();

  await page.evaluate(() => { window.canopyReference.setOptions({ wind: .7, transmission: true, halo: true, sunRadius: .018 }); window.canopyReference.play(); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hidden = await page.evaluate(() => window.canopyReference.state);
  await page.waitForTimeout(350);
  const hiddenHeld = await page.evaluate(() => window.canopyReference.state);
  assert.equal(hiddenHeld.time, hidden.time, 'simulated hidden document stops scene time');
  assert.equal(hiddenHeld.frames, hidden.frames, 'simulated hidden document stops rendering');
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(300);
  const visibleAgain = await page.evaluate(() => window.canopyReference.state);
  assert.ok(visibleAgain.time > hiddenHeld.time, 'scene resumes after visibility returns');

  // Move the stage outside the viewport so the real IntersectionObserver path
  // is exercised without replacing the observer or directly editing its state.
  await page.evaluate(() => { document.querySelector('#stage').style.transform = 'translateY(200vh)'; });
  await page.waitForFunction(() => window.canopyReference.state.visible === false);
  const offscreen = await page.evaluate(() => window.canopyReference.state);
  await page.waitForTimeout(350);
  const offscreenHeld = await page.evaluate(() => window.canopyReference.state);
  assert.equal(offscreenHeld.time, offscreen.time, 'offscreen stage stops scene time');
  assert.equal(offscreenHeld.frames, offscreen.frames, 'offscreen stage stops rendering');
  await page.evaluate(() => { document.querySelector('#stage').style.transform = ''; });
  await page.waitForFunction(() => window.canopyReference.state.visible === true);
  await page.evaluate(() => window.canopyReference.pause());

  const contextLost = await page.evaluate(() => window.canopyReference.loseContext());
  assert.equal(contextLost, true, 'browser exposes the WebGL context loss test extension');
  await page.waitForFunction(() => window.canopyReference.state.lost && !document.querySelector('#stage').classList.contains('live'));
  assert.ok(await page.locator('.poster').isVisible(), 'context loss reveals the static poster');
  await page.evaluate(() => window.canopyReference.restoreContext());
  await page.waitForFunction(() => !window.canopyReference.state.lost && document.querySelector('#stage.live'));
  const finalState = await page.evaluate(() => ({ state: window.canopyReference.state, glError: document.querySelector('#canopy').getContext('webgl2').getError() }));
  assert.equal(finalState.glError, 0, 'restored renderer has no WebGL errors');
  await page.evaluate(() => window.canopyReference.dispose());
  assert.equal((await page.evaluate(() => window.canopyReference.state)).disposed, true, 'explicit disposal stops the renderer');

  const noJs = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 900, height: 900 } });
  monitor(noJs); await noJs.goto(origin);
  await noJs.locator('.poster').evaluate(image => image.decode());
  assert.ok(await noJs.locator('.poster').isVisible(), 'no-JavaScript view retains the authored poster');
  assert.ok(await noJs.locator('#controls').isHidden(), 'no-JavaScript view has no inert controls');
  await noJs.close();

  const noWebGL = await browser.newPage({ viewport: { width: 900, height: 900 } });
  monitor(noWebGL);
  await noWebGL.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) { return type === 'webgl2' ? null : original.call(this, type, ...args); };
  });
  await noWebGL.goto(origin);
  await noWebGL.locator('.poster').evaluate(image => image.decode());
  await noWebGL.waitForFunction(() => document.querySelector('#stage').dataset.fallback);
  assert.ok(await noWebGL.locator('.poster').isVisible(), 'unavailable WebGL retains the authored poster');
  assert.ok(await noWebGL.locator('#controls').isHidden(), 'unavailable WebGL hides inert controls');
  await noWebGL.close();

  assert.deepEqual(externalRequests, [], 'study makes no external network requests');
  assert.deepEqual(errors, [], 'browser reports no page or console errors');
  await page.close();

  const report = {
    origin, browser: 'Microsoft Edge / Playwright',
    canonical: { sha256: canonical.sha256, poster: 'actualposter.png', state: canonical.state, stats: canonical.stats },
    deterministicReplay: { first: canonical.sha256, replay: sameReplay.sha256, exact: canonical.sha256 === sameReplay.sha256 },
    light: { off: lightOff.sha256, on: lightOn.sha256, diff: lightDiff, softDiskDiff: softDiff, hardStats: hard.stats, softStats: soft.stats },
    wind: { zeroAt3_4: zero34.sha256, zeroAt9_4: zero94.sha256, breezeAt9_4: breeze.sha256, zeroExactAcrossTime: zero34.sha256 === zero94.sha256, pixelDiff: windDiff, fixedWoodGpuReplay: woodReplay },
    aperture: { lowBlockerZ1: apertureLow, highBlockerZ3: apertureHigh },
    mobile: mobileState,
    logicalResourceBounds:{large:largeBudget,compactHighDpi:compactBudget,limitation:'Logical byte estimates omit allocation overhead, default framebuffer and CPU/decoded assets.'},
    reducedMotion: { before: reducedBefore, held: reducedHeld, afterKeyboardWind: reducedWind,afterMaterialControls:reducedMaterialsHeld },
    lifecycle: { hidden, hiddenHeld, visibleAgain, offscreen, offscreenHeld, contextRestored: finalState },
    fallbacks: { noJavaScript: true, unavailableWebGL: true },
    checks: { noExternalRequests: externalRequests.length === 0, noBrowserErrors: errors.length === 0 },
  };
  await writeFile(output('checks.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
