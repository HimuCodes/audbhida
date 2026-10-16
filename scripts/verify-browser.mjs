import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mode = process.argv.includes('--dev') ? 'development' : 'production';
const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4325';
const server = process.env.PREVIEW_URL ? undefined : spawn(process.execPath, ['node_modules/astro/astro.js', mode === 'production' ? 'preview' : 'dev', '--host', '127.0.0.1', '--port', '4325'], { stdio: 'ignore', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
let browser;
await mkdir('.verification', { recursive: true });
try {
  let reachable = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { reachable = (await fetch(origin)).ok; } catch { /* starting */ }
    if (reachable) break; await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(reachable, 'local Astro server started');
  for (const route of [
    '/to%20be%20published%20as%20is/Antimatter.md',
    '/local-sources/writing/Antimatter.md',
    encodeURI('/@fs/' + process.cwd().replaceAll('\\', '/') + '/local-sources/writing/Antimatter.md'),
    encodeURI('/@fs/' + process.cwd().replaceAll('\\', '/') + '/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md'),
    encodeURI('/@fs/' + process.cwd().replaceAll('\\', '/') + '/.verification/audio.json'),
  ]) {
    assert.ok([403, 404].includes((await fetch(origin + route)).status), `unpublished source is unavailable: ${route}`);
  }
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
  const errors = [];
  const music = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  music.on('pageerror', error => errors.push(error.message));
  const musicRequests = [];
  music.on('request', request => musicRequests.push(request.url()));
  await music.goto(`${origin}/sound/`);
  await music.waitForSelector('[data-sound-toggle]:enabled');
  assert.equal(await music.locator('.releases audio').count(), 5, 'five verified tracks');
  assert.ok(!musicRequests.some(url => /\.(mp3|wav)(?:[?#]|$)/.test(url)), 'no recordings fetched before consent or Play');
  const firstTrack = music.locator('.releases audio').first(), secondTrack = music.locator('.releases audio').nth(1);
  await firstTrack.evaluate(audio => audio.play());
  await music.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
  assert.ok(await firstTrack.evaluate(audio => !audio.paused));
  await secondTrack.evaluate(audio => audio.play());
  assert.ok(await firstTrack.evaluate(audio => audio.paused), 'only one recording owns playback');
  assert.ok(await secondTrack.evaluate(audio => !audio.paused));
  await music.locator('[data-sound-toggle]').click();
  assert.ok(await secondTrack.evaluate(audio => audio.paused), 'global mute stops the track');
  await secondTrack.evaluate(audio => audio.play());
  await music.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
  // Headless Chromium keeps pages visible; exercise the real hidden-state listener.
  await music.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await music.waitForFunction(() => [...document.querySelectorAll('audio')].every(audio => audio.paused));
  await music.close();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const requests = [];
  page.on('pageerror', error => errors.push(error.message)); page.on('request', request => requests.push(request.url()));
  await page.goto(`${origin}/signal/`);
  await page.waitForSelector('[data-instrument].js-ready');
  await page.waitForSelector('[data-audbhida][data-stage="open"]');
  await page.locator('[data-audbhida-tune]>summary').click();
  assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'), 'false');
  assert.ok(!requests.some(url => /\/audio\/.*\.(?:wav|mp3)/.test(url)), 'no audio assets before consent');
  await page.waitForFunction(() => Number(document.querySelector('[data-instrument]').dataset.segments) > 12);
  await page.locator('[data-pause]').click();
  const paused = await page.locator('[data-instrument]').getAttribute('data-segments');
  await page.waitForTimeout(450);
  assert.equal(await page.locator('[data-instrument]').getAttribute('data-segments'), paused);
  await page.locator('canvas').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
  assert.match(await page.locator('[data-status]').textContent(), /Planted/);
  assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'), 'false');
  await page.locator('[data-export]').click();
  await page.locator('[data-pause]').click();
  await page.locator('[data-sound-toggle]').click();
  await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
  const selectedRequests=requests.filter(url=>url.includes('/audio/oddity/'));
  assert.ok(selectedRequests.length>0&&selectedRequests.length<=4,'only the compatible selected material set loads');
  await page.locator('[data-audbhida-exit]').click();
  await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
  assert.match(await page.locator('[data-caption]').textContent(), /sound on|gentle event|pluck to hear/);
  await page.locator('[data-trace] a').click();
  await page.waitForSelector('[data-audbhida][data-stage="open"]');
  await page.waitForFunction(() => document.querySelector('[data-sound-state]')?.textContent === 'sound on ●');
  await page.locator('[data-sound-toggle]').click();
  assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'), 'false');
  await page.goto(`${origin}/drawer/`);
  await page.waitForSelector('[data-sound-toggle]:enabled');
  const clip = page.locator('[data-sound-clip]').first();
  await clip.evaluate(audio => { audio.dataset.plays = '0'; audio.addEventListener('play', () => audio.dataset.plays = String(Number(audio.dataset.plays) + 1)); });
  await page.locator('[data-sound-toggle]').click();
  await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
  await clip.scrollIntoViewIfNeeded();
  await page.waitForTimeout(350);
  assert.equal(await clip.getAttribute('data-plays'), '0', 'Drawer recordings do not autoplay after consent');
  assert.ok(await clip.evaluate(audio => audio.paused));
  await clip.evaluate(audio => audio.play());
  await page.waitForFunction(() => Number(document.querySelector('[data-sound-clip]').dataset.plays) >= 1);
  await page.locator('[data-sound-toggle]').click();
  assert.ok(await clip.evaluate(audio => audio.paused));
  await clip.evaluate(audio => audio.play());
  await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
  await page.locator('[data-sound-toggle]').click();
  assert.ok(await clip.evaluate(audio => audio.paused));
  await page.goto(`${origin}/signal/`);
  await page.waitForSelector('[data-instrument].js-ready');
  await page.screenshot({ path: '.verification/signal-desktop.png', fullPage: true });
  const growing = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await growing.goto(`${origin}/signal/?entropy=0.8`);
  await growing.waitForFunction(() => Number(document.querySelector('[data-instrument]').dataset.segments) > 160, null, { timeout: 35000 });
  await growing.screenshot({ path: '.verification/signal-grown.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/signal/?seed=A19C&entropy=0.85&mutation=4&memory=2`);
  await page.waitForSelector('[data-instrument].js-ready');
  assert.equal(await page.locator('[data-entropy]').inputValue(), '85');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.waitForTimeout(1600); await page.screenshot({ path: '.verification/signal-mobile.png', fullPage: true });
  const reduced = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  await reduced.goto(`${origin}/signal/`); await reduced.waitForSelector('[data-instrument].js-ready');
  await reduced.waitForSelector('[data-audbhida][data-stage="open"]');
  const discreteCount = Number(await reduced.locator('[data-instrument]').getAttribute('data-render-count'));
  await reduced.waitForTimeout(500);
  assert.ok(Number(await reduced.locator('[data-instrument]').getAttribute('data-render-count'))-discreteCount<15,'reduced motion advances on semantic events, without a continuous animation loop');
  await reduced.goto(`${origin}/lab/rhythm/`);
  const pulses = reduced.locator('[data-rhythm-setting=pulses]');
  await pulses.focus(); await reduced.keyboard.press('ArrowRight');
  assert.equal(await pulses.inputValue(), '6');
  assert.equal(await reduced.locator('[data-dots] circle[r="5"]').count(), 6);
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  for (const route of ['/', '/made/', '/sound/', '/notes/', '/about/', '/signal/', '/lab/', '/lab/rhythm/', '/drawer/', '/made/cablescope/', '/made/nirvanagni/', '/made/lorapwn/', '/made/ginti/', '/made/slipper-zero/', '/notes/why-i-build-weird-things/']) {
    await plain.goto(origin + route); assert.ok(await plain.locator('h1').isVisible());
    assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no overflow at ${route}`);
  }
  const writing = JSON.parse(await readFile('src/data/writing-sources.json', 'utf8'));
  for (const record of writing.filter(item => item.kind === 'poem')) {
    await plain.goto(`${origin}/notes/${record.id}/`);
    const source = await readFile(record.file, 'utf8');
    const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
    assert.equal(await plain.locator('.poem-text').textContent(), body, `poem text and whitespace preserved: ${record.id}`);
    assert.ok(!await plain.locator('time').count(), 'no invented poem date');
    assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'poem has no mobile overflow');
  }
  await plain.goto(origin + '/notes/repetition/');
  assert.ok(await plain.locator('.prose').evaluate(element=>parseFloat(getComputedStyle(element).lineHeight)/parseFloat(getComputedStyle(element).fontSize)>1.65));
  await plain.goto(origin); await plain.screenshot({ path: '.verification/home-no-js.png', fullPage: true });
  assert.deepEqual(errors, []);
  if(mode==='production')assert.ok(!requests.some(url=>url.includes('/@vite/client')||url.includes('/src/')), 'production requests use built assets');
  const report = { mode, checks: ['unpublished source URLs inaccessible', 'five manual tracks / one audible owner / global mute / hidden-tab pause', 'exact undated poem rendering', 'no autoplay/fetch before consent', 'growth and pause', 'keyboard planting while muted', 'shared sound across navigation', 'manual Drawer playback', 'global mute', 'SVG export', 'mobile', 'share settings', 'reduced motion', 'no-JS pages'], consoleErrors: errors };
  await writeFile(`.verification/browser-${mode}.json`, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally { await browser?.close(); server?.kill(); }
