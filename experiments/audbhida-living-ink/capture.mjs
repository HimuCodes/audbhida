import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = new URL('./', import.meta.url);
export const review = new URL('review/', here);
export const origin = process.env.LIVING_INK_ORIGIN || 'http://127.0.0.1:4426/';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function playwright() {
  try { return await import('playwright'); }
  catch {
    const modulePath = process.env.LIVING_INK_PLAYWRIGHT || 'C:/Users/himan/Downloads/himu-signal-garden-docs-v0.3/node_modules/playwright/index.mjs';
    return import(pathToFileURL(modulePath).href);
  }
}

export async function createHarness() {
  await mkdir(review, { recursive: true });
  const { chromium } = await playwright();
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  });
  return { browser, report: {
    seed: '73F2', palette: 'Blue Spring', origin,
    browser: browser.version(), scope: 'First living ink material checkpoint. Local headless Chromium; viewport emulation is not physical device testing.',
    captures: [], checks: [], errors: [], externalRequests: [], requests: [],
  } };
}

export async function createPage(browser, report, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1, ...options });
  await context.addInitScript(() => {
    window.__inkAudio = { contexts: 0, starts: 0 };
    const OriginalContext = window.AudioContext;
    if (OriginalContext) window.AudioContext = new Proxy(OriginalContext, {
      construct(target, args) { window.__inkAudio.contexts++; return Reflect.construct(target, args); },
    });
    if (window.AudioScheduledSourceNode) {
      const original = AudioScheduledSourceNode.prototype.start;
      AudioScheduledSourceNode.prototype.start = function(...args) { window.__inkAudio.starts++; return original.apply(this, args); };
    }
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    report.requests.push(url.href);
    if (url.origin === new URL(origin).origin || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    report.externalRequests.push(url.href);
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => report.errors.push(error.message));
  return { page, context };
}

export async function visitStudy(page) {
  await page.goto(new URL('?seed=73F2&time=0&inspect=1', origin).href, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.livingInkStudy && document.querySelector('#artwork')?.width > 0);
  await page.evaluate(() => window.livingInkStudy.pause());
}

export async function seek(page, seconds) {
  await page.evaluate(async at => {
    const study = window.livingInkStudy;
    study.pause();
    await study.seek(at);
    study.pause();
  }, seconds);
}

export async function saveArtwork(page, report, name, details = {}) {
  const png = await page.locator('#artwork').screenshot();
  await writeFile(new URL(name, review), png);
  report.captures.push({ name, sha256: sha256(png), ...details });
  return png;
}

async function closeups(page, report) {
  const regions = await page.evaluate(() => {
    const canvas = document.querySelector('#artwork'), context = canvas.getContext('2d');
    const { width, height } = canvas;
    // A single inspection-only readback locates pigment; no readbacks are used by animation.
    const data = context.getImageData(0, 0, width, height).data;
    const paper = [data[0], data[1], data[2]];
    const columns = 6, rows = 5, bins = Array.from({ length: columns * rows }, (_, i) => ({ column: i % columns, row: Math.floor(i / columns), count: 0 }));
    for (let y = 0; y < height; y += 3) for (let x = 0; x < width; x += 3) {
      const i = (y * width + x) * 4;
      const difference = Math.abs(data[i] - paper[0]) + Math.abs(data[i + 1] - paper[1]) + Math.abs(data[i + 2] - paper[2]);
      if (data[i + 3] > 16 && difference > 45) bins[Math.min(rows - 1, Math.floor(y / height * rows)) * columns + Math.min(columns - 1, Math.floor(x / width * columns))].count++;
    }
    bins.sort((a, b) => b.count - a.count);
    const selected = [];
    for (const bin of bins) {
      if (selected.some(other => Math.abs(bin.column - other.column) + Math.abs(bin.row - other.row) < 2)) continue;
      selected.push(bin);
      if (selected.length === 2) break;
    }
    const rect = canvas.getBoundingClientRect();
    return selected.map(bin => ({
      x: Math.max(0, Math.min(width * .7, ((bin.column + .5) / columns - .15) * width)),
      y: Math.max(0, Math.min(height * .68, ((bin.row + .5) / rows - .16) * height)),
      width: width * .3, height: height * .32, css: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      canvas: { width, height }, occupiedSamples: bin.count,
    }));
  });
  for (let i = 0; i < regions.length; i++) {
    const region = regions[i], scaleX = region.css.width / region.canvas.width, scaleY = region.css.height / region.canvas.height;
    const name = `pigment-closeup-${i + 1}.png`;
    const png = await page.screenshot({ clip: {
      x: region.css.x + region.x * scaleX,
      y: region.css.y + region.y * scaleY,
      width: region.width * scaleX,
      height: region.height * scaleY,
    } });
    await writeFile(new URL(name, review), png);
    report.captures.push({ name, sha256: sha256(png), region });
  }
}

export async function runCapture() {
  const { browser, report } = await createHarness();
  try {
    const { page } = await createPage(browser, report);
    await visitStudy(page);
    const images = [];
    for (const at of [0, 30, 60]) {
      await seek(page, at);
      const png = await saveArtwork(page, report, `seed-73F2-${at}s.png`, { at });
      images.push({ at, url: `data:image/png;base64,${png.toString('base64')}` });
      report.checks.push({ at, statistics: await page.evaluate(() => window.livingInkStudy.statistics()) });
    }
    await closeups(page, report);
    const print = await page.evaluate(() => document.querySelector('#artwork').toDataURL('image/png').split(',')[1]);
    const printBytes = Buffer.from(print, 'base64');
    await writeFile(new URL('canonical-print.png', review), printBytes);
    await writeFile(new URL('poster.png', here), printBytes);
    report.captures.push({ name: 'canonical-print.png', sha256: sha256(printBytes), at: 60, artworkOnly: true });
    await page.goto(new URL('?seed=73F2&time=60', origin).href, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => Boolean(window.livingInkStudy));
    await seek(page, 60);
    await page.screenshot({ path: fileURLToPath(new URL('page-60s.png', review)), fullPage: true });
    const sheet = await browser.newPage({ viewport: { width: 1440, height: 540 }, deviceScaleFactor: 1 });
    await sheet.setContent(`<html><head><style>*{box-sizing:border-box}body{margin:0;padding:26px;background:#f8f7f5;color:#3b403c;font-family:Arial,sans-serif}h1{font-size:19px;font-weight:400;margin:0 0 6px}p{font:12px monospace;margin:0 0 24px;color:#656963}.frames{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}figure{margin:0}img{display:block;width:100%;height:auto}figcaption{font:12px monospace;padding-top:13px}footer{margin-top:20px;font-size:12px;color:#656963}</style></head><body><h1>Audbhida / living ink study</h1><p>73F2 · Blue Spring · first material checkpoint</p><div class="frames">${images.map(image => `<figure><img src="${image.url}"><figcaption>${image.at} seconds</figcaption></figure>`).join('')}</div><footer>Abstract pigment → repeated structure → botanical emergence</footer></body></html>`);
    await sheet.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await sheet.screenshot({ path: fileURLToPath(new URL('review-sheet.png', review)), fullPage: true });
    await sheet.close();
    assert.deepEqual(report.externalRequests, [], 'the study must not request external assets');
    assert.deepEqual(report.errors, [], 'the study must not have uncaught page errors');
    const runtimeFiles = await Promise.all(['index.html', 'style.css', 'main.js', 'prng.js', 'glyphs.js', 'palettes.js', 'pigment.js', 'score-fixture.js', 'renderer.js', 'poster.png'].map(async name => ({ name, bytes: (await stat(new URL(name, here))).size })));
    report.runtimeTransfer = { uncompressedBytes: runtimeFiles.reduce((sum, file) => sum + file.bytes, 0), files: runtimeFiles, note: 'Uncompressed local runtime bytes including fallback print; excludes review captures and tooling.' };
    await writeFile(new URL('capture.json', review), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ captures: report.captures.map(item => item.name), checks: report.checks }, null, 2));
    return report;
  } catch (error) {
    report.errors.push(error.stack || String(error));
    await writeFile(new URL('capture.json', review), JSON.stringify(report, null, 2) + '\n');
    throw error;
  } finally { await browser.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(pathToFileURL(process.argv[1]))) await runCapture();
