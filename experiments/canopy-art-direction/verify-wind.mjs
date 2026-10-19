import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:4397';
const out = new URL('./review/wind-v1/', import.meta.url);
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const seedUrl = `${origin}/?inspect=1&seed=73F2`;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const file = name => fileURLToPath(new URL(name, out));

await mkdir(out, { recursive: true });
assert.ok((await fetch(origin)).ok, `start the local preview first: ${origin}`);
const browser = await chromium.launch({ headless: true, executablePath: edge });
const errors = [];
const externalRequests = [];
const monitored = page => {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => {
    if (!request.url().startsWith(origin)) externalRequests.push(request.url());
  });
};

async function openInstrument(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, ...options });
  monitored(page);
  await page.goto(seedUrl);
  await page.waitForFunction(() => window.canopyArt && document.querySelector('#stage.enhanced'));
  return page;
}

async function position(page, at, wind) {
  return page.evaluate(({ at, wind }) => {
    window.canopyArt.pause();
    window.canopyArt.setWind(wind);
    window.canopyArt.seek(at);
    return {
      state: window.canopyArt.state,
      motion: window.canopyArt.motion,
      pose: Array.from(window.canopyArt.samplePose()),
    };
  }, { at, wind });
}

async function stagePng(page, name) {
  const png = await page.locator('#stage').screenshot({ path: file(name) });
  return hash(png);
}

const maxDelta = (a, b) => {
  assert.equal(a.length, b.length, 'sampled pose has stable length');
  let delta = 0;
  for (let i = 0; i < a.length; i++) delta = Math.max(delta, Math.abs(a[i] - b[i]));
  return delta;
};

try {
  const page = await openInstrument();
  const sourceHash = hash(await readFile(new URL('../../Autumn Canopy.html', import.meta.url)));
  assert.equal(sourceHash, '57cfea99e1fc2699ac35c1efa045573d60d986dc5072626f0ec02dcb64f6000c');
  const layoutHash=hash(await page.evaluate(()=>JSON.stringify(window.canopyArt.layout)));
  const plantChecks=JSON.parse(await readFile(new URL('./review/plants-v1/checks.json',import.meta.url),'utf8'));
  assert.equal(layoutHash,plantChecks.branchLayoutHash,'accepted plant layout remains unchanged');

  // Event time, rather than render cadence, determines the full visual state.
  await position(page, 2, 0.55);
  const directHash = await stagePng(page, 'replay-direct.png');
  for (const t of [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]) await page.evaluate(t => window.canopyArt.seek(t), t);
  await page.evaluate(() => window.canopyArt.setWind(0.55));
  await page.evaluate(() => window.canopyArt.seek(2));
  const steppedHash = await stagePng(page, 'replay-stepped.png');
  assert.equal(steppedHash, directHash, 'same seed, time and wind replay identically across seek cadence');

  const calm = await position(page, 3.4, 0);
  const calmHash = await stagePng(page, 'wind-calm.png');
  const calmLater=await position(page,9,0);
  assert.equal(hash(await page.locator('#stage').screenshot()),calmHash,'zero wind is identical at different times');
  assert.equal(calmLater.motion.maxLeafFlutter,0,'all attached organs settle at zero wind');
  await page.evaluate(()=>window.canopyArt.play());
  const noWindFrames=(await page.evaluate(()=>window.canopyArt.state)).frames;
  await page.waitForTimeout(250);
  assert.equal((await page.evaluate(()=>window.canopyArt.state)).frames,noWindFrames,'zero wind has no continuous render loop');
  const breeze = await position(page, 3.4, 0.55);
  const breezeHash = await stagePng(page, 'wind-breeze.png');
  await writeFile(new URL('./poster.png',import.meta.url),Buffer.from(await page.locator('#c').evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64'));
  const gusty = await position(page, 3.4, 1.35);
  const gustyHash = await stagePng(page, 'wind-gusty.png');
  for (const [name, result] of [['calm', calm], ['breeze', breeze], ['gusty', gusty]]) {
    for (const key of ['attachmentError', 'maxStretch', 'rootError', 'maxBranchOffset', 'heavyTipOffset', 'twigTipOffset', 'maxLeafFlutter']) {
      assert.ok(Number.isFinite(result.motion[key]), `${name}.${key} is finite`);
    }
    assert.ok(result.motion.attachmentError <= 0.002, `${name} preserves parent-child joints`);
    assert.ok(result.motion.maxStretch <= 0.002, `${name} preserves branch lengths`);
    assert.ok(result.motion.rootError <= 0.002, `${name} preserves fixed root positions`);
    assert.ok(result.motion.maxBranchOffset < 100, `${name} branch response remains bounded`);
    assert.ok(result.motion.heavyTipOffset < 5 && result.motion.twigTipOffset < 60, `${name} heavy wood remains stiff and fine tips stay bounded`);
    assert.ok(result.motion.maxLeafFlutter <= .12, `${name} leaf flutter stays within .12 radians`);
  }
  assert.notEqual(calmHash, breezeHash, 'breeze changes the still at a fixed phase');
  assert.notEqual(breezeHash, gustyHash, 'stronger wind changes the still at a fixed phase');
  assert.ok(breeze.motion.maxBranchOffset > calm.motion.maxBranchOffset + 0.01, 'wind increases branch displacement from calm');
  assert.ok(gusty.motion.maxBranchOffset > breeze.motion.maxBranchOffset, 'stronger wind increases branch displacement');

  // A paused localized gust renders once, stays in bounds, and seek clears it.
  const beforeGust = await position(page, 3.4, 0.55);
  await page.evaluate(() => window.canopyArt.gust());
  const afterKeyGust = await page.evaluate(() => ({
    state: window.canopyArt.state,
    motion: window.canopyArt.motion,
    pose: Array.from(window.canopyArt.samplePose()),
  }));
  assert.equal(afterKeyGust.motion.gusts, beforeGust.motion.gusts + 1, 'keyboard gust creates one event');
  const keyGustDelta = maxDelta(beforeGust.pose, afterKeyGust.pose);
  assert.ok(keyGustDelta > 0.001 && keyGustDelta < 20, 'paused gust produces a small immediate pose change');
  assert.equal(afterKeyGust.state.frames, beforeGust.state.frames, 'paused gust does not start the animation loop');
  await stagePng(page, 'wind-gust.png');
  const cleared = await position(page, 3.4, 0.55);
  assert.equal(maxDelta(beforeGust.pose, cleared.pose), 0, 'seek restores the same no-gust pose');

  // Same localized event history, evaluated directly or through intermediate draws.
  await position(page,3.4,.55);await page.evaluate(()=>window.canopyArt.gust(300,430));
  await page.evaluate(()=>window.canopyArt.advance(4.2));
  const gustDirectHash=hash(await page.locator('#stage').screenshot());
  await position(page,3.4,.55);await page.evaluate(()=>window.canopyArt.gust(300,430));
  for(const at of [3.5,3.7,3.9,4.2])await page.evaluate(at=>window.canopyArt.advance(at),at);
  assert.equal(hash(await page.locator('#stage').screenshot()),gustDirectHash,'gust event replay is independent of render cadence');
  await page.evaluate(()=>window.canopyArt.advance(8));
  assert.equal((await page.evaluate(()=>window.canopyArt.motion)).gusts,0,'gust envelope expires after 3.8 presentation seconds');
  const expiredHash=hash(await page.locator('#stage').screenshot());
  await position(page,8,.55);
  assert.equal(hash(await page.locator('#stage').screenshot()),expiredHash,'expired gust leaves no residual bend');
  for(let i=0;i<12;i++)await page.evaluate(()=>window.canopyArt.gust());
  assert.equal((await page.evaluate(()=>window.canopyArt.motion)).gusts,4,'rapid input keeps at most four gusts');
  await position(page,3.4,.55);

  const canvas = page.locator('#c');
  await canvas.focus();
  await page.keyboard.press('Enter');
  const keyboardGusts = (await page.evaluate(() => window.canopyArt.motion)).gusts;
  assert.equal(keyboardGusts, cleared.motion.gusts + 1, 'Enter invokes the localized gust');
  await position(page, 3.4, 0.55);
  const pointerStart = (await page.evaluate(() => window.canopyArt.motion)).gusts;
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
  assert.equal((await page.evaluate(() => window.canopyArt.motion)).gusts, pointerStart + 1, 'pointer tap invokes the localized gust');

  // Space must pause the running clock and resume it without catching up.
  await canvas.focus();
  await page.evaluate(() => window.canopyArt.play());
  await page.waitForTimeout(350);
  const running = await page.evaluate(() => window.canopyArt.state);
  assert.ok(running.at > 3.4 && running.frames > 0, 'play advances time and renders');
  await page.keyboard.press('Space');
  const paused = await page.evaluate(() => window.canopyArt.state);
  assert.equal(paused.playing, false);
  await page.waitForTimeout(350);
  const held = await page.evaluate(() => window.canopyArt.state);
  assert.equal(held.at, paused.at, 'pause freezes event time');
  assert.equal(held.frames, paused.frames, 'pause stops frames');
  await page.keyboard.press('Space');
  const resumedAt = (await page.evaluate(() => window.canopyArt.state)).at;
  await page.waitForTimeout(200);
  const resumed = await page.evaluate(() => window.canopyArt.state);
  assert.ok(resumed.at > resumedAt && resumed.at - held.at < 0.5, 'resume continues without a hidden-time jump');

  // Simulate the visibility event and real offscreen geometry separately.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hidden = await page.evaluate(() => window.canopyArt.state);
  await page.waitForTimeout(300);
  const hiddenHeld = await page.evaluate(() => window.canopyArt.state);
  assert.equal(hiddenHeld.at, hidden.at);
  assert.equal(hiddenHeld.frames, hidden.frames);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(150);
  await page.evaluate(() => { window.canopyArt.play(); document.querySelector('#stage').style.transform = 'translateY(3000px)'; });
  await page.waitForTimeout(200);
  const offscreen = await page.evaluate(() => window.canopyArt.state);
  await page.waitForTimeout(300);
  const offscreenHeld = await page.evaluate(() => window.canopyArt.state);
  assert.equal(offscreenHeld.at, offscreen.at, 'offscreen stage does not advance time');
  assert.equal(offscreenHeld.frames, offscreen.frames, 'offscreen stage does not render');
  await page.evaluate(() => { document.querySelector('#stage').style.transform = ''; window.canopyArt.play(); });
  await page.waitForTimeout(180);
  assert.ok((await page.evaluate(() => window.canopyArt.state)).at > offscreen.at, 'visible stage resumes from held time');
  await page.close();

  // Reduced motion remains still until a keyboard/control event asks for a step.
  const reduced = await openInstrument({ reducedMotion: 'reduce' });
  const reducedInitial = await reduced.evaluate(() => ({ state: window.canopyArt.state, motion: window.canopyArt.motion }));
  assert.equal(reducedInitial.state.reduced, true);
  await reduced.waitForTimeout(400);
  const reducedHeld = await reduced.evaluate(() => window.canopyArt.state);
  assert.equal(reducedHeld.at, reducedInitial.state.at);
  assert.equal(reducedHeld.frames, reducedInitial.state.frames, 'reduced motion has no continuous RAF');
  const windControl = reduced.locator('#wind');
  await windControl.focus();
  await reduced.keyboard.press('ArrowRight');
  assert.notEqual(await windControl.inputValue(), '0.55', 'wind remains keyboard-adjustable in reduced motion');
  const discreteBefore = await reduced.evaluate(() => window.canopyArt.motion.gusts);
  await reduced.locator('#c').focus();
  await reduced.keyboard.press('Enter');
  assert.equal(await reduced.evaluate(() => window.canopyArt.motion.gusts), discreteBefore + 1, 'reduced-motion gust is a discrete event');
  await reduced.waitForTimeout(300);
  const afterDiscrete = await reduced.evaluate(() => window.canopyArt.state);
  assert.equal(afterDiscrete.at, reducedInitial.state.at);
  assert.equal(afterDiscrete.frames, reducedInitial.state.frames);
  const reducedPose=await reduced.evaluate(()=>window.canopyArt.samplePose());
  await reduced.setViewportSize({width:1441,height:1081});
  await reduced.waitForTimeout(100);
  await reduced.setViewportSize({width:1440,height:1080});
  await reduced.waitForTimeout(100);
  assert.deepEqual(await reduced.evaluate(()=>window.canopyArt.samplePose()),reducedPose,'discrete gust pose survives resize');
  await reduced.screenshot({ path: file('wind-reduced.png'), fullPage: true });
  await reduced.close();

  const mobile = await openInstrument({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await position(mobile, 3.4, 0.55);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile has no horizontal overflow');
  await mobile.screenshot({ path: file('wind-mobile.png'), fullPage: true });
  await mobile.close();

  // The poster remains usable when either enhancement dependency is absent.
  const noJs = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 1080 } });
  monitored(noJs);
  await noJs.goto(origin);
  await noJs.locator('.poster').evaluate(image => image.decode());
  assert.ok(await noJs.locator('.poster').isVisible());
  await noJs.screenshot({ path: file('wind-no-js.png'), fullPage: true });
  await noJs.close();

  const noCanvas = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  monitored(noCanvas);
  await noCanvas.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === '2d' ? null : getContext.call(this, type, ...args);
    };
  });
  await noCanvas.goto(origin);
  await noCanvas.locator('.poster').evaluate(image => image.decode());
  assert.ok(await noCanvas.locator('.poster').isVisible());
  await noCanvas.close();

  const noAtlas = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  noAtlas.on('pageerror', error => errors.push(error.message));
  await noAtlas.route('**/botanicals.js', route => route.abort());
  await noAtlas.goto(origin);
  await noAtlas.locator('.poster').evaluate(image => image.decode());
  assert.ok(await noAtlas.locator('.poster').isVisible());
  assert.equal(await noAtlas.locator('#stage').getAttribute('class'), 'stage');
  assert.ok(await noAtlas.locator('#controls').isHidden());
  await noAtlas.close();

  const noWind=await browser.newPage();
  noWind.on('pageerror',error=>errors.push(error.message));
  await noWind.route('**/wind.js',route=>route.abort());await noWind.goto(origin);
  await noWind.locator('.poster').evaluate(image=>image.decode());
  assert.ok(await noWind.locator('.poster').isVisible());
  assert.ok(await noWind.locator('#controls').isHidden());await noWind.close();

  assert.deepEqual(errors, [], 'no application runtime errors');
  assert.deepEqual(externalRequests, [], 'no external requests');
  const report = {
    seed: '73F2',
    sourceHash,
    layoutHash,
    cadenceReplay: { directHash, steppedHash, gustDirectHash, identical: directHash === steppedHash },
    windSnapshots: { calmHash, breezeHash, gustyHash },
    motion: {
      calm: calm.motion,
      breeze: breeze.motion,
      gusty: gusty.motion,
      pausedKeyboardGustDelta: keyGustDelta,
      afterPausedGust: afterKeyGust.motion,
      afterClear: cleared.motion,
      hiddenHeld: true,
      offscreenHeld: true,
      reduced: { initial: reducedInitial, heldFrames: reducedHeld.frames, finalFrames: afterDiscrete.frames },
    },
    checks: {
      deterministicAcrossCadence: true,
      acceptedPlantLayoutUnchanged:true,
      trueStillAtZeroWind:true,
      gustReplayAndExpiry:true,
      reducedGustSurvivesResize:true,
      windChangesPoseAndRemainsBounded: true,
      jointsLengthsAndRootsInvariant: true,
      keyboardAndPointerGusts: true,
      pausedGustIsImmediateAndBounded: true,
      pauseResumeNoCatchup: true,
      hiddenAndOffscreenStop: true,
      reducedMotionDiscreteOnly: true,
      mobileFits: true,
      fallbackPoster: true,
    },
    errors,
    externalRequests,
  };
  await writeFile(file('checks.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
