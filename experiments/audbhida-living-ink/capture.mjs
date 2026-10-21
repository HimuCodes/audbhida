import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = new URL('./', import.meta.url);
export const review = new URL(process.env.LIVING_INK_REVIEW || 'review/spectral-v3/', here);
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
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  return { browser, report: {
    seed: '73F2', palette: 'Blue Spring', origin, browser: browser.version(),
    scope: 'Spectral bloom material refinement. Local headless Chromium; mobile uses viewport/touch emulation, not a physical phone.',
    captures: [], checks: [], errors: [], externalRequests: [], requests: [],
  } };
}
export async function createPage(browser, report, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1, ...options });
  await context.addInitScript(() => {
    window.__inkAudio = { contexts: 0, starts: 0 };
    const OriginalContext = window.AudioContext;
    if (OriginalContext) window.AudioContext = new Proxy(OriginalContext, { construct(target, args) { window.__inkAudio.contexts++; return Reflect.construct(target, args); } });
    if (window.AudioScheduledSourceNode) {
      const original = AudioScheduledSourceNode.prototype.start;
      AudioScheduledSourceNode.prototype.start = function(...args) { window.__inkAudio.starts++; return original.apply(this, args); };
    }
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url()); report.requests.push(url.href);
    if (url.origin === new URL(origin).origin || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    report.externalRequests.push(url.href); return route.abort();
  });
  const page = await context.newPage(); page.setDefaultTimeout(10000);
  page.on('pageerror', error => report.errors.push(error.message));
  return { page, context };
}
export async function visitStudy(page, { seed = '73F2', time = 0, inspect = true } = {}) {
  await page.goto(new URL(`?seed=${seed}&time=${time}${inspect ? '&inspect=1' : ''}`, origin).href, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.livingInkStudy && document.querySelector('#artwork')?.width > 0);
  await page.evaluate(() => window.livingInkStudy.pause());
}
export async function seek(page, seconds) {
  await page.evaluate(async at => { const study = window.livingInkStudy; study.pause(); await study.seek(at); study.pause(); }, seconds);
}
export async function saveArtwork(page, report, name, details = {}) {
  const png = await page.locator('#artwork').screenshot(); await writeFile(new URL(name, review), png);
  report.captures.push({ name, sha256: sha256(png), ...details }); return png;
}
async function nativePrint(page, name) {
  const png = await page.evaluate(() => document.querySelector('#artwork').toDataURL('image/png').split(',')[1]);
  const bytes = Buffer.from(png, 'base64'); await writeFile(new URL(name, here), bytes); return bytes;
}
function markBounds(marks, padding = 24) {
  const points = [];
  for (const mark of marks) {
    if (mark.path?.length === 8) for (let i = 0; i < 8; i += 2) points.push({ x: mark.path[i], y: mark.path[i + 1] });
    const radius = Math.max(mark.length || 20, mark.width || 20) * .85;
    points.push({ x: mark.x - radius, y: mark.y - radius }, { x: mark.x + radius, y: mark.y + radius });
  }
  assert.ok(points.length, 'a semantic closeup needs at least one mark');
  const left = Math.min(...points.map(point => point.x)) - padding, top = Math.min(...points.map(point => point.y)) - padding;
  return { x: left, y: top, width: Math.max(...points.map(point => point.x)) + padding - left, height: Math.max(...points.map(point => point.y)) + padding - top };
}
async function saveCrop(page, report, name, bounds, details = {}) {
  const geometry = await page.locator('#artwork').evaluate(canvas => { const rect = canvas.getBoundingClientRect(); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, designWidth: canvas.width < canvas.height ? 750 : 1000, designHeight: canvas.width < canvas.height ? 1000 : 750 }; });
  const x = Math.max(0, bounds.x), y = Math.max(0, bounds.y);
  const right = Math.min(geometry.designWidth, bounds.x + bounds.width), bottom = Math.min(geometry.designHeight, bounds.y + bounds.height);
  const png = await page.screenshot({ clip: { x: geometry.x + x / geometry.designWidth * geometry.width, y: geometry.y + y / geometry.designHeight * geometry.height, width: (right - x) / geometry.designWidth * geometry.width, height: (bottom - y) / geometry.designHeight * geometry.height } });
  await writeFile(new URL(name, review), png); report.captures.push({ name, sha256: sha256(png), bounds, ...details }); return png;
}
async function comparisonSheet(browser, images, name, columns, heading, subheading) {
  const page = await browser.newPage({ viewport: { width: 1440, height: columns === 2 ? 680 : 900 }, deviceScaleFactor: 1 });
  await page.setContent(`<html><head><style>*{box-sizing:border-box}body{margin:0;padding:26px;background:#f8f7f5;color:#3b403c;font-family:Arial,sans-serif}h1{font-size:18px;font-weight:400;margin:0 0 6px}p{font:12px monospace;margin:0 0 22px;color:#656963}.frames{display:grid;grid-template-columns:repeat(${columns},1fr);gap:24px 20px}figure{margin:0}img{display:block;width:100%;height:auto}figcaption{font:12px monospace;padding-top:10px}</style></head><body><h1>${heading}</h1><p>${subheading}</p><div class="frames">${images.map(item => `<figure><img src="data:image/png;base64,${item.bytes.toString('base64')}"><figcaption>${item.label}</figcaption></figure>`).join('')}</div></body></html>`);
  await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await page.screenshot({ path: fileURLToPath(new URL(name, review)), fullPage: true }); await page.close();
}
async function semanticCloseups(page, browser, report) {
  await seek(page, 60);
  const trace = await page.evaluate(() => window.livingInkStudy.artwork.inspect());
  const marks = [...trace.baseMarks, ...trace.marks], memories = marks.filter(mark => mark.memoryOf);
  assert.ok(memories.length, 'afterimage closeup requires event-derived memory');
  const donor = marks.find(mark => mark.id === memories.at(-1).memoryOf);
  await saveCrop(page, report, 'afterimage-closeup.png', markBounds([memories.at(-1), ...(donor ? [donor] : [])], 28), { memoryOf: memories.at(-1).memoryOf });
  const blooms = marks.filter(mark => mark.kind === 'flower' && !mark.memoryOf);
  const main = blooms.find(mark => mark.flowerRole === 'main');
  if (main) await saveCrop(page, report, 'main-bloom-closeup.png', markBounds([main], 22), { flowerRole: main.flowerRole, length: main.length });
  const partial = blooms.find(mark => mark.branchFamily === 'C');
  if (partial) {
    const stem = marks.find(mark => mark.kind === 'stroke' && mark.branchFamily === 'C' && !mark.memoryOf);
    await saveCrop(page, report, 'partial-bloom-attachment-closeup.png', markBounds([partial, ...(stem ? [stem] : [])], 20), { flowerRole: partial.flowerRole, branchFamily: 'C', opening: partial.opening });
  }
  await saveCrop(page, report, 'multi-flower-branching-closeup.png', markBounds(blooms, 42), { primaryFlowers: blooms.length });
  await seek(page, 2.15);
  const early = await page.evaluate(() => window.livingInkStudy.artwork.inspect());
  const glyph = early.marks.find(mark => mark.kind === 'glyph' && mark.born >= 2 && mark.born < 3);
  assert.ok(glyph, 'the origin event needs a visible glyph ping');
  const bounds = markBounds([glyph], 15);
  const ping = await saveCrop(page, report, 'glyph-ping-2.15s.png', bounds, { at: 2.15, markId: glyph.id });
  await seek(page, 5);
  const fade = await saveCrop(page, report, 'glyph-fade-5s.png', bounds, { at: 5, markId: glyph.id });
  await comparisonSheet(browser, [{ bytes: ping, label: '2.15s / origin ping' }, { bytes: fade, label: '5s / same notation, dry' }], 'glyph-ping-and-fade.png', 2, 'Audbhida / signal notation', 'The same event, fresh and settled');
  await seek(page, 55.2);
  const bloomGlyph = await page.evaluate(() => window.livingInkStudy.artwork.inspect().marks.find(mark => mark.kind === 'glyph' && mark.role === 'bloom' && mark.born === 55));
  assert.ok(bloomGlyph, 'the main bloom event needs its notation ping');
  const bloomBounds = markBounds([bloomGlyph], 15);
  const bloomPing = await saveCrop(page, report, 'bloom-ping-55.2s.png', bloomBounds, { at: 55.2, markId: bloomGlyph.id });
  await seek(page, 60);
  const bloomFade = await saveCrop(page, report, 'bloom-fade-60s.png', bloomBounds, { at: 60, markId: bloomGlyph.id });
  await comparisonSheet(browser, [{ bytes: bloomPing, label: '55.2s / main bloom ping' }, { bytes: bloomFade, label: '60s / settled registration' }], 'bloom-ping-and-fade.png', 2, 'Audbhida / bloom notation', 'The same significant bloom event, arriving and settled');
  await seek(page, 60);
}
export async function runCapture() {
  const { browser, report } = await createHarness();
  try {
    const { page } = await createPage(browser, report); await visitStudy(page);
    const images = [];
    for (const at of [0, 5, 15, 30, 45, 60]) {
      await seek(page, at); const bytes = await saveArtwork(page, report, `seed-73F2-${at}s.png`, { at });
      images.push({ label: `${at} seconds`, bytes }); report.checks.push({ at, statistics: await page.evaluate(() => window.livingInkStudy.statistics()) });
    }
    const printBytes = await nativePrint(page, 'poster.png'); await writeFile(new URL('canonical-print.png', review), printBytes);
    report.captures.push({ name: 'canonical-print.png', sha256: sha256(printBytes), at: 60, artworkOnly: true });
    await semanticCloseups(page, browser, report);
    await visitStudy(page, { time: 60, inspect: false });
    await page.screenshot({ path: fileURLToPath(new URL('page-60s.png', review)), fullPage: true });
    await comparisonSheet(browser, images, 'review-sheet.png', 3, 'Audbhida / spectral bloom', '73F2 · Blue Spring · spectral bloom refinement');
    const baseline = await readFile(new URL('review/afterimage-v2/seed-73F2-60s.png', here));
    await comparisonSheet(browser, [{ bytes: baseline, label: 'Ink + Afterimage v2 / 60 seconds' }, { bytes: images.at(-1).bytes, label: 'Spectral Bloom v3 / 60 seconds' }], 'before-after-60s.png', 2, 'Audbhida / material comparison', 'The same seed, same elapsed time');
    await visitStudy(page, { seed: '19BD', time: 60 }); await saveArtwork(page, report, 'seed-19BD-60s.png', { seed: '19BD', at: 60 });
    const mobile = await createPage(browser, report, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await visitStudy(mobile.page, { time: 60, inspect: false });
    await saveArtwork(mobile.page, report, 'mobile-390x844-60s.png', { at: 60, viewport: '390x844', physicalDevice: false });
    await mobile.page.screenshot({ path: fileURLToPath(new URL('mobile-page-390x844-60s.png', review)), fullPage: true });
    await nativePrint(mobile.page, 'poster-mobile.png');
    report.mobile = await mobile.page.evaluate(() => window.livingInkStudy.statistics()); await mobile.context.close();
    assert.deepEqual(report.externalRequests, [], 'the study must not request external assets'); assert.deepEqual(report.errors, [], 'the study must not have uncaught page errors');
    const runtimeFiles = await Promise.all(['index.html', 'style.css', 'main.js', 'prng.js', 'glyphs.js', 'palettes.js', 'pigment.js', 'score-fixture.js', 'renderer.js', 'poster.png', 'poster-mobile.png'].map(async name => ({ name, bytes: (await stat(new URL(name, here))).size })));
    report.runtimeTransfer = { uncompressedBytes: runtimeFiles.reduce((sum, file) => sum + file.bytes, 0), files: runtimeFiles, note: 'Uncompressed runtime files including both responsive fallback prints; excludes review captures and tooling.' };
    await writeFile(new URL('capture.json', review), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ captures: report.captures.map(item => item.name), runtimeBytes: report.runtimeTransfer.uncompressedBytes, mobile: report.mobile }, null, 2)); return report;
  } catch (error) { report.errors.push(error.stack || String(error)); await writeFile(new URL('capture.json', review), JSON.stringify(report, null, 2) + '\n'); throw error; }
  finally { await browser.close(); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(pathToFileURL(process.argv[1]))) await runCapture();
