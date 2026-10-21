import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createHarness, createPage, origin, review, seek, visitStudy } from './capture.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const { browser, report } = await createHarness();
const check = (name, condition, evidence) => {
  assert.ok(condition, name);
  report.checks.push({ name, passed: true, ...(evidence === undefined ? {} : { evidence }) });
};
const statistics = page => page.evaluate(() => window.livingInkStudy.statistics());
const pixels = page => page.evaluate(() => document.querySelector('#artwork').toDataURL('image/png'));


async function rasterComparison(page, left, right) {
  return page.evaluate(async ({ left, right }) => {
    const image = async source => { const result = new Image(); result.src = source; await result.decode(); return result; };
    const [a, b] = await Promise.all([image(left), image(right)]);
    const canvas = document.createElement('canvas'); canvas.width = a.width; canvas.height = a.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(a, 0, 0); const first = context.getImageData(0, 0, a.width, a.height).data;
    context.clearRect(0, 0, a.width, a.height); context.drawImage(b, 0, 0);
    const second = context.getImageData(0, 0, a.width, a.height).data;
    let changedPixels = 0, maxChannelDelta = 0, absoluteChannelDelta = 0;
    for (let i = 0; i < first.length; i += 4) {
      let changed = false;
      for (let channel = 0; channel < 4; channel++) {
        const delta = Math.abs(first[i + channel] - second[i + channel]);
        changed ||= delta > 0; maxChannelDelta = Math.max(maxChannelDelta, delta); absoluteChannelDelta += delta;
      }
      if (changed) changedPixels++;
    }
    return { exact: changedPixels === 0, changedPixels, totalPixels: a.width * a.height, maxChannelDelta, absoluteChannelDelta, meanAbsoluteRGBDelta: absoluteChannelDelta / (a.width * a.height * 3) };
  }, { left, right });
}
function checkEquivalent(name, result) {
  const passed = result.exact;
  report.checks.push({ name, passed, evidence: result });
  if (!result.exact) (report.limitations ??= []).push({ name, ...result });
}
async function replayCadence(page, cadence) {
  return page.evaluate(({ cadence }) => {
    const study = window.livingInkStudy;
    study.pause();
    study.artwork.reset('73F2');
    const fixture = study.fixture.filter(row => row.at <= 60).slice().sort((a, b) => a.at - b.at);
    let eventIndex = 0, time = 0, frame = 0;
    const paint = at => {
      while (eventIndex < fixture.length && fixture[eventIndex].at <= Math.min(at, 60)) {
        const row = fixture[eventIndex++];
        study.artwork.feed(row.event, row.at, row.state);
      }
      study.artwork.draw(at, false);
    };
    paint(0);
    while (time < 62) {
      time = Math.min(62, time + cadence[frame++ % cadence.length]);
      paint(time);
    }
    return { pixels: document.querySelector('#artwork').toDataURL('image/png'), events: eventIndex, frames: frame, statistics: study.artwork.statistics(), trace: JSON.stringify(study.artwork.inspect()) };
  }, { cadence });
}

try {
  const { page } = await createPage(browser, report);
  await visitStudy(page);
  await seek(page, 0);
  const initial = await statistics(page);
  check('Initial frame has no resolved botanical forms', initial.leafPairs === 0 && initial.flowerCount === 0, initial);
  check('First entry is silent', initial.audioEnabled === false && (await page.evaluate(() => window.__inkAudio.contexts)) === 0);

  await seek(page, 60);
  const mature = await statistics(page), firstPixels = await pixels(page);
  check('The first minute resolves three to five leaf pairs and exactly one flower', mature.leafPairs >= 3 && mature.leafPairs <= 5 && mature.flowerCount === 1, mature);
  await page.evaluate(() => window.livingInkStudy.reset('73F2'));
  await seek(page, 30);
  await seek(page, 60);
  check('Reset and seek restore the exact 60-second image', await pixels(page) === firstPixels, { sha256: hash(firstPixels) });

  const fast = await replayCadence(page, [1 / 30]);
  const slow = await replayCadence(page, [1 / 10]);
  const irregular = await replayCadence(page, [.017, .113, .043, .201]);
  check('Settled pigment is identical across 30 Hz, 10 Hz and irregular rendering', fast.pixels === slow.pixels && fast.pixels === irregular.pixels, {
    sha256: hash(fast.pixels), eventCount: fast.events,
    frameCounts: [fast.frames, slow.frames, irregular.frames],
    finalStatistics: fast.statistics,
  });
  check('Paced replay keeps the exact drawing trace across cadences', fast.trace === slow.trace && fast.trace === irregular.trace);
  await seek(page, 60);
  await page.evaluate(() => window.livingInkStudy.artwork.draw(62, false));
  check('Direct seek restores the exact settled drawing trace', await page.evaluate(() => JSON.stringify(window.livingInkStudy.artwork.inspect())) === fast.trace);
  checkEquivalent('Direct seek restores the exact consolidated terminal print', await rasterComparison(page, await pixels(page), fast.pixels));
  const stopped = await statistics(page);
  await page.waitForTimeout(300);
  const afterIdle = await statistics(page);
  check('Settled paused artwork schedules no further frames', stopped.frames === afterIdle.frames && !afterIdle.animating, afterIdle);

  await seek(page, 0);
  await page.locator('#play').click();
  await page.waitForFunction(() => window.livingInkStudy.statistics().at > .08);
  await page.evaluate(() => window.livingInkStudy.pause());
  const paused = await statistics(page);
  await page.waitForTimeout(150);
  const stillPaused = await statistics(page);
  check('Pause holds logical time and leaves the render loop stopped', paused.at === stillPaused.at && !stillPaused.playing && !stillPaused.animating);
  check('Playback remains silent in the first material checkpoint', (await page.evaluate(() => window.__inkAudio.contexts)) === 0 && (await page.evaluate(() => window.__inkAudio.starts)) === 0);
  await page.locator('[data-time="30"]').focus();
  await page.keyboard.press('Enter');
  check('Checkpoint controls work by keyboard', Math.abs((await statistics(page)).at - 30) < .001);

  await seek(page, 60);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#save').click();
  const download = await downloadPromise;
  const bytes = await readFile(await download.path());
  check('Save print downloads a valid PNG', bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), { filename: download.suggestedFilename(), bytes: bytes.length });
  const dimensions = await page.locator('#artwork').evaluate(canvas => ({ width: canvas.width, height: canvas.height }));
  check('Export contains the artwork backing dimensions', bytes.readUInt32BE(16) === dimensions.width && bytes.readUInt32BE(20) === dimensions.height, dimensions);

  await seek(page, 0);
  await page.locator('#play').click();
  await page.waitForFunction(() => window.livingInkStudy.statistics().at > .08);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hiddenStart = await statistics(page);
  await page.waitForTimeout(150);
  const hiddenEnd = await statistics(page);
  check('Hidden tabs pause score and drawing without catch-up', !hiddenEnd.playing && hiddenStart.at === hiddenEnd.at && hiddenStart.frames === hiddenEnd.frames);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  check('Returning to the tab keeps playback paused', !(await statistics(page)).playing);

  await page.setViewportSize({ width: 1440, height: 500 });
  await page.evaluate(() => { window.scrollTo(0, 0); window.livingInkStudy.play(); });
  await page.waitForFunction(() => window.livingInkStudy.statistics().playing);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => document.querySelector('#artwork').getBoundingClientRect().bottom <= 0 && !window.livingInkStudy.statistics().playing);
  const offscreenStart = await statistics(page);
  await page.waitForTimeout(150);
  check('Offscreen artwork pauses its score and render loop', offscreenStart.frames === (await statistics(page)).frames && !offscreenStart.playing);
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.evaluate(() => window.scrollTo(0, 0));

  const reduced = await createPage(browser, report, { reducedMotion: 'reduce' });
  await visitStudy(reduced.page);
  await seek(reduced.page, 60);
  await reduced.page.evaluate(() => window.livingInkStudy.artwork.draw(62, true));
  check('Reduced motion restores the exact settled drawing trace', await reduced.page.evaluate(() => JSON.stringify(window.livingInkStudy.artwork.inspect())) === fast.trace);
  checkEquivalent('Reduced motion restores the exact consolidated terminal print', await rasterComparison(reduced.page, await pixels(reduced.page), fast.pixels));
  const reducedStart = await statistics(reduced.page);
  await reduced.page.waitForTimeout(200);
  check('Reduced-motion paused frame remains idle', (await statistics(reduced.page)).frames === reducedStart.frames);
  await reduced.context.close();

  const noJs = await createPage(browser, report, { javaScriptEnabled: false });
  await noJs.page.goto(origin, { waitUntil: 'networkidle' });
  check('No-JavaScript entry shows the renderer-generated print', await noJs.page.locator('img').evaluateAll(images => images.some(image => image.complete && image.naturalWidth > 0 && getComputedStyle(image).display !== 'none' && image.getBoundingClientRect().width > 0)));
  await noJs.context.close();

  const blocked = await createPage(browser, report);
  await blocked.context.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) { return type === '2d' ? null : original.call(this, type, ...args); };
  });
  await blocked.page.goto(origin, { waitUntil: 'networkidle' });
  check('Unavailable Canvas2D keeps a visible print', await blocked.page.locator('img').evaluateAll(images => images.some(image => image.complete && image.naturalWidth > 0 && getComputedStyle(image).display !== 'none' && image.getBoundingClientRect().width > 0)));
  await blocked.context.close();

  check('Runtime requests stay local', report.externalRequests.length === 0, report.externalRequests);
  check('No audio files are fetched', !report.requests.some(url => /\.(?:wav|mp3|ogg|m4a|aac)(?:$|[?#])/i.test(url)));
  check('No uncaught browser errors', report.errors.length === 0, report.errors);
  await page.evaluate(() => window.livingInkStudy.dispose());
  const disposed = await statistics(page);
  await page.waitForTimeout(150);
  check('Dispose leaves no render loop running', !disposed.animating && (await statistics(page)).frames === disposed.frames);
  report.summary = { passed: report.checks.filter(item => item.passed).length, failed: report.checks.filter(item => !item.passed).length, performanceProfiled: false, physicalMobileTested: false };
  if (report.summary.failed) process.exitCode = 1;
  await writeFile(new URL('checks.json', review), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report.summary));
} catch (error) {
  report.errors.push(error.stack || String(error));
  await writeFile(new URL('checks.json', review), JSON.stringify(report, null, 2) + '\n');
  throw error;
} finally { await browser.close(); }
