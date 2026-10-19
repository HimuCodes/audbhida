import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {execFileSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:4397';
const out = new URL('./review/plants-v1/', import.meta.url);
const sourceHash = '57cfea99e1fc2699ac35c1efa045573d60d986dc5072626f0ec02dcb64f6000c';
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
await mkdir(out, { recursive: true });
assert.ok((await fetch(origin)).ok, `start the local preview first: ${origin}`);
const browser = await chromium.launch({ headless: true, executablePath: edge });
const errors = [];
const externalRequests = [];
const capture = page => {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => {
    if (!request.url().startsWith(origin)) externalRequests.push(request.url());
  });
};

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  capture(page);
  await page.goto(`${origin}/?inspect=1&seed=73F2`);
  await page.waitForFunction(() => window.canopyArt && document.querySelector('#stage.enhanced'));
  await page.evaluate(() => { window.canopyArt.seek(3.4); window.canopyArt.setWind(0.55); });
  const state = await page.evaluate(() => window.canopyArt.state);
  const layoutHash=hash(await page.evaluate(()=>JSON.stringify(window.canopyArt.layout)));
  const poses=await page.evaluate(()=>window.canopyArt.specimens);
  assert.equal(poses.leaves.length,24);
  assert.deepEqual([...new Set(poses.flowers.map(p=>p.pose))].sort(),['bud','cup','open']);
  assert.equal(state.seed, '73F2');
  assert.equal(state.branches, 862, 'canonical branch topology');
  assert.equal(state.at, 3.4);
  const first = await page.locator('#stage').screenshot();
  await page.evaluate(() => { window.canopyArt.seek(3.4); window.canopyArt.setWind(0.55); });
  const second = await page.locator('#stage').screenshot();
  assert.equal(hash(first), hash(second), 'same seed, time and wind render identical PNGs');
  await writeFile(new URL('desktop-art.png', out), first);
  const canonicalPixels=await canvasData(page);
  await writeFile(new URL('../../poster.png', out), canonicalPixels);
  await page.screenshot({ path: fileURLToPath(new URL('desktop-page.png', out)), fullPage: true });
  await captureDetails(page,'plants');

  const baseline=execFileSync('git',['show','4054e57:experiments/canopy-art-direction/index.html'],{encoding:'utf8'});
  const inspectedBaseline=baseline.replace('get state(){return', 'get layout(){return allBranches.map(function(b){return[b.parent?allBranches.indexOf(b.parent):-1,b.pNode,b.rx,b.ry,b.ph];});},get state(){return');
  const current=await readFile(new URL('./index.html',import.meta.url),'utf8');
  const background=s=>s.slice(s.indexOf('function buildBackground()'),s.indexOf('function drawBranches('));
  assert.equal(background(current),background(baseline),'sky drawing code is unchanged');
  const before=await browser.newPage({viewport:{width:1440,height:1080}});
  await before.route(`${origin}/?inspect=1&seed=73F2`,route=>route.fulfill({contentType:'text/html',body:inspectedBaseline}));
  await before.goto(`${origin}/?inspect=1&seed=73F2`);
  await before.waitForFunction(()=>window.canopyArt);
  await before.evaluate(()=>{window.canopyArt.seek(3.4);window.canopyArt.setWind(.55);});
  assert.equal(hash(await before.evaluate(()=>JSON.stringify(window.canopyArt.layout))),layoutHash,'all authored/procedural paths, ancestry and wind phases match baseline');
  await before.locator('#stage').screenshot({path:fileURLToPath(new URL('baseline-art.png',out))});
  await captureDetails(before,'baseline');
  await before.close();
  const specimens=await browser.newPage({viewport:{width:1000,height:820}});capture(specimens);
  await specimens.goto(`${origin}/specimens.html`);
  await specimens.locator('canvas').screenshot({path:fileURLToPath(new URL('specimens.png',out))});
  await specimens.close();

  const canvas = page.locator('#c');
  await page.locator('#wind').focus();
  const initialWind = await page.locator('#wind').inputValue();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await page.locator('#wind').inputValue(), initialWind, 'focused wind control responds to keyboard');
  await canvas.focus();
  await page.evaluate(()=>window.canopyArt.play());
  await page.keyboard.press('Space');
  assert.equal((await page.evaluate(() => window.canopyArt.state)).playing, false, 'Space pauses');
  const pausedFrames = (await page.evaluate(() => window.canopyArt.state)).frames;
  await page.waitForTimeout(400);
  assert.equal((await page.evaluate(() => window.canopyArt.state)).frames, pausedFrames, 'paused canvas stops rendering');
  await page.keyboard.press('Space');
  assert.equal((await page.evaluate(() => window.canopyArt.state)).playing, true, 'Space resumes');

  // Exercise the application's visibility handler. This is a simulated document
  // visibility event, not a claim about physical background-tab throttling.
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  const hiddenBefore=(await page.evaluate(()=>window.canopyArt.state)).frames;
  await page.waitForTimeout(500);
  const hiddenFramesStop=(await page.evaluate(()=>window.canopyArt.state)).frames===hiddenBefore;
  assert.equal(hiddenFramesStop,true,'hidden visibility handler stops rendering');
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await page.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  capture(mobile);
  await mobile.goto(`${origin}/?inspect=1&seed=73F2`);
  await mobile.waitForFunction(() => window.canopyArt && document.querySelector('#stage.enhanced'));
  await mobile.evaluate(() => { window.canopyArt.seek(3.4); window.canopyArt.setWind(0.55); });
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile has no horizontal overflow');
  await mobile.screenshot({ path: fileURLToPath(new URL('mobile-page.png', out)), fullPage: true });
  await mobile.close();

  const noJs = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 1080 } });
  capture(noJs);
  await noJs.goto(origin);
  await noJs.locator('.poster').evaluate(image => image.decode());
  assert.ok(await noJs.locator('.poster').isVisible(), 'poster is visible without JavaScript');
  await noJs.screenshot({ path: fileURLToPath(new URL('no-js.png', out)), fullPage: true });
  await noJs.close();

  const reduced = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 1080 } });
  capture(reduced);
  await reduced.goto(`${origin}/?inspect=1&seed=73F2`);
  await reduced.waitForFunction(() => window.canopyArt && document.querySelector('#stage.enhanced'));
  const reducedBefore = await reduced.evaluate(() => window.canopyArt.state);
  assert.equal(reducedBefore.reduced, true);
  await reduced.waitForTimeout(500);
  assert.equal((await reduced.evaluate(() => window.canopyArt.state)).frames, reducedBefore.frames, 'reduced motion has no animation loop');
  await reduced.close();

  const noCanvas = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  capture(noCanvas);
  await noCanvas.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === '2d' ? null : getContext.call(this, type, ...args);
    };
  });
  await noCanvas.goto(origin);
  await noCanvas.locator('.poster').evaluate(image => image.decode());
  assert.ok(await noCanvas.locator('.poster').isVisible(), 'poster remains visible when Canvas2D is unavailable');
  await noCanvas.close();

  const noAtlas=await browser.newPage({viewport:{width:1440,height:1080}});
  // A failed material request is expected here; runtime errors are still failures.
  noAtlas.on('pageerror',error=>errors.push(error.message));
  await noAtlas.route('**/botanicals.js',route=>route.abort());
  await noAtlas.goto(origin);
  await noAtlas.locator('.poster').evaluate(image=>image.decode());
  assert.ok(await noAtlas.locator('.poster').isVisible(),'poster remains visible if the material script is unavailable');
  assert.equal(await noAtlas.locator('#stage').getAttribute('class'),'stage');
  assert.ok(await noAtlas.locator('#controls').isHidden(),'no inert controls when enhancement fails');
  await noAtlas.close();
  await writeFile(new URL('poster.png', out), await readFile(new URL('./poster.png', import.meta.url)));

  const originalHash = hash(await readFile(new URL('../../Autumn Canopy.html', import.meta.url)));
  assert.equal(originalHash, sourceHash, 'supplied source remains unchanged');
  assert.deepEqual(errors, [], 'no browser errors');
  assert.deepEqual(externalRequests, [], 'no external requests');
  const checks = {
    deterministicPng: true,
    keyboardWind: true,
    keyboardPauseAndResume: true,
    hiddenFramesStop,
    visibilityMethod:'simulated document.hidden + visibilitychange handler',
    skyCodeUnchanged:true,
    branchLayoutAndWindPhasesUnchanged:true,
    branchLayoutHash:layoutHash,
    plantMaterials:{leafVariants:poses.leaves.length,flowerVariants:poses.flowers.length},
    reducedMotionNoRAF: true,
    mobileFits: true,
    noJavaScriptPoster: true,
    noCanvas2dPoster: true,
    unavailableMaterialsPoster:true,
    suppliedOriginalUnchanged: true,
    canonicalBranchCount: state.branches,
    sourceHash: originalHash,
    errors,
    externalRequests,
    state,
  };
  await writeFile(new URL('checks.json', out), JSON.stringify(checks, null, 2) + '\n');
  console.log(JSON.stringify(checks, null, 2));
} finally {
  await browser.close();
}

async function canvasData(page){return Buffer.from(await page.locator('#c').evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64');}
async function captureDetails(page,prefix){
  const box=await page.locator('#stage').boundingBox(),scale=box.width/900;
  for(const [name,x,y,width,height] of [['junction',560,220,300,300],['leaves',250,340,300,240],['flowers',300,810,300,260]]){
    await page.screenshot({path:fileURLToPath(new URL(`${prefix}-${name}.png`,out)),clip:{x:box.x+x*scale,y:box.y+y*scale,width:width*scale,height:height*scale}});
  }
}
