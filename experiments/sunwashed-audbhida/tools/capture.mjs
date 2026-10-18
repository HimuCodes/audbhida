import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { visualReplay } from '../../../tests/support/visual-replay.ts';
import { feedGarden } from '../../../src/lib/signal/garden.ts';
import { createEcology, feedGlyphs } from '../../../src/lib/signal/glyph-events.ts';

const folder = new URL('../', import.meta.url), root = new URL('../../../', import.meta.url);
const seeds = ['08E6', '10DC', '202F'], scenes = [];
for (const seed of seeds) {
  const { state, garden, events } = visualReplay(seed, 90), ecology = createEcology(seed);
  for (const item of events) { feedGarden(garden, item.event, item.at, state); feedGlyphs(ecology, garden, item.event, item.at, state); }
  scenes.push({ seed, bpm: state.bpm, duration: 90, events, nodes: garden.nodes, flowers: ecology.flowers });
}
const sources = {};
for (const path of ['tests/support/visual-replay.ts', 'src/lib/signal/generator.ts', 'src/lib/signal/garden.ts', 'src/lib/signal/glyph-events.ts', 'src/lib/signal/bloom.ts']) {
  sources[path] = createHash('sha256').update(await readFile(new URL(path, root))).digest('hex');
}
const fixture = { method: 'Unchanged visualReplay / feedGarden / feedGlyphs. Same managed-entry prewarm and scheduled microtiming. Silent; no alternate score or topology generator.', sources, scenes };
await writeFile(new URL('fixtures.json', folder), JSON.stringify(fixture) + '\n');
console.log('Exported three original 90-second score / rooted-graph fixtures.');
if (process.argv.includes('--fixtures-only')) process.exit(0);

const { chromium } = await import('playwright');
const origin = process.argv.find(arg => arg.startsWith('--origin='))?.slice(9) || 'http://127.0.0.1:4385';
const path = '/experiments/sunwashed/index.html';
const review = new URL('review/', folder); await mkdir(review, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
const results = { method: 'Local headless browser; Internet requests blocked. All PNGs use the original fixtures. No audio context or media requests.', scenes: [], checks: {}, errors: [] }, captures = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1120 }, deviceScaleFactor: 1 });
  const requests = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url()); requests.push(url.href);
    return url.origin === origin || url.protocol === 'data:' ? route.continue() : route.abort();
  });
  await context.addInitScript(() => { window['__audioContexts'] = 0; const Original = window.AudioContext; window.AudioContext = class extends Original { constructor(...args) { super(...args); window['__audioContexts']++; } }; });
  const page = await context.newPage(); page.on('pageerror', error => results.errors.push(error.message));
  await page.goto(origin + path); await page.waitForFunction(() => window.sunwashedStudy);
  for (const seed of seeds) {
    await page.evaluate(seed => { window.sunwashedStudy.setSeed(seed); window.sunwashedStudy.pause(); }, seed);
    for (const at of [10, 30, 60]) {
      await page.evaluate(at => { window.sunwashedStudy.seek(at); window.sunwashedStudy.pause(); }, at);
      const png = await page.locator('canvas').screenshot(); captures.push({ seed, at, png: png.toString('base64') });
      const state = await page.evaluate(() => window.sunwashedStudy.state);
      results.scenes.push({ seed, at, nodes: state.nodes.length, flowers: state.flowers.length, events: state.events, sha256: createHash('sha256').update(png).digest('hex') });
      if (seed === '08E6' && at === 60) await writeFile(new URL('poster.png', folder), png);
    }
  }
  await page.evaluate(() => { window.sunwashedStudy.setSeed('08E6'); window.sunwashedStudy.seek(30); window.sunwashedStudy.pause(); });
  const repeat = await page.locator('canvas').screenshot(); assert.equal(createHash('sha256').update(repeat).digest('hex'), results.scenes.find(s => s.seed === '08E6' && s.at === 30).sha256);
  results.checks.sameBrowserRepeat = true;
  const canvas = page.locator('canvas'); await canvas.focus(); await canvas.press('ArrowLeft'); await canvas.press('Enter');
  assert.ok((await page.evaluate(() => window.sunwashedStudy.state.input.sequence)) >= 2); results.checks.keyboard = true;
  await canvas.press('Space'); assert.equal(await page.evaluate(() => window.sunwashedStudy.state.playing), true);
  await page.waitForTimeout(5000); results.profile = await page.evaluate(() => window.sunwashedStudy.metrics());
  await page.evaluate(() => window.sunwashedStudy.pause());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { window.sunwashedStudy.seek(60); window.sunwashedStudy.pause(); });
  await page.screenshot({ path: fileURLToPath(new URL('mobile.png', review)), fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); results.checks.mobileOverflow = false;
  // Real touch via an emulated context, rather than synthetic pointer capture.
  const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await touchContext.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const touchPage = await touchContext.newPage(); await touchPage.goto(origin + path); await touchPage.waitForFunction(() => window.sunwashedStudy);
  await touchPage.locator('canvas').tap({ position: { x: 120, y: 200 } });
  assert.ok(await touchPage.evaluate(() => window.sunwashedStudy.state.input.sequence > 0)); results.checks.touch = true; await touchContext.close();
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.reload(); await page.waitForFunction(() => window.sunwashedStudy);
  const before = await page.evaluate(() => window.sunwashedStudy.state.frames); await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.sunwashedStudy.state.frames), before); results.checks.reducedMotionIdle = true;
  await page.screenshot({ path: fileURLToPath(new URL('reduced-motion.png', review)), fullPage: true });
  assert.equal(await page.evaluate(() => window['__audioContexts']), 0); assert.equal(requests.some(url => /\.(mp3|wav|ogg)(?:$|[?#])/.test(url)), false); results.checks.silent = true;
  results.checks.externalRequests = requests.filter(url => new URL(url).origin !== origin);
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.reload(); await page.waitForFunction(() => window.sunwashedStudy);
  const hidden = await context.newPage(); await hidden.goto('about:blank'); await hidden.bringToFront();
  // CDP lifecycle test explicitly dispatches hidden visibility, avoiding headless tab heuristics.
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const stopped = await page.evaluate(() => ({ frames: window.sunwashedStudy.state.frames, at: window.sunwashedStudy.state.at })); await page.waitForTimeout(400);
  assert.deepEqual(await page.evaluate(() => ({ frames: window.sunwashedStudy.state.frames, at: window.sunwashedStudy.state.at })), stopped); results.checks.hiddenTabStops = true;
  await hidden.close();
  const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 1000 } });
  const still = await nojs.newPage(); await still.goto(origin + path); assert.ok(await still.locator('.poster').evaluate(img => img.naturalWidth > 0));
  await still.screenshot({ path: fileURLToPath(new URL('no-js.png', review)), fullPage: true }); results.checks.noJS = true; await nojs.close();
  const sheet = await browser.newPage({ viewport: { width: 1440, height: 1010 } });
  await sheet.setContent(`<html><body style="margin:0;padding:18px;background:#f8f7f5;font:13px Arial;color:#273625"><h1 style="font-size:20px;font-weight:400">Audbhida / sunwashed study — 10 · 30 · 60 seconds</h1><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${captures.map(c => `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/png;base64,${c.png}"><figcaption style="padding:6px 0">${c.seed} / ${c.at}s</figcaption></figure>`).join('')}</div></body></html>`);
  await sheet.screenshot({ path: fileURLToPath(new URL('contact-sheet.png', review)), fullPage: true });
  assert.deepEqual(results.errors, []);
  await writeFile(new URL('metrics.json', review), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results, null, 2));
} finally { await browser.close(); }
