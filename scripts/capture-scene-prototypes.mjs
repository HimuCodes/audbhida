import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const origin = 'http://127.0.0.1:4384', out = 'docs/verification/v0.9.6-prototype';
const fixtures = JSON.parse(await readFile('tests/fixtures/audbhida-scenes.json', 'utf8'));
const profileMode = process.argv.includes('--profile');
const previous = profileMode ? JSON.parse(await readFile(`${out}/capture-metrics.json`, 'utf8')) : undefined;
const server = spawn(process.execPath, ['node_modules/astro/astro.js', 'dev', '--host', '127.0.0.1', '--port', '4384'], {stdio: 'ignore', env: {...process.env, ASTRO_TELEMETRY_DISABLED: '1'}});
let browser;
const report = {method: 'Exact musical-time replay, same managed-entry topology prewarm, real renderer, 30 Hz drawing / 5 Hz bounded optical snapshots. Silent capture harness; no public route or scene override.', viewport: {width: 1440, height: 1000}, scenes: [], errors: []};
await mkdir(out, {recursive: true});
try {
  for (let i = 0; i < 100; i++) {try {if ((await fetch(origin)).ok) break;} catch {} await new Promise(resolve => setTimeout(resolve, 200));}
  browser = await chromium.launch({headless: true, ...(process.env.BROWSER_PATH ? {executablePath: process.env.BROWSER_PATH} : {})});
  for (const fixture of fixtures.scenes) {
    const page = await browser.newPage({viewport: report.viewport, deviceScaleFactor: 1});
    page.on('pageerror', error => report.errors.push(error.message));
    const audio = []; page.on('request', req => {if (/\.(mp3|wav)(?:[?#]|$)/.test(req.url())) audio.push(req.url());});
    // Intercepted only inside this private Playwright page; nothing is served by the website.
    await page.route(origin + '/__visual-prototype__', route => route.fulfill({contentType: 'text/html', body: '<!doctype html><html><body style="margin:0;overflow:hidden"><main data-instrument style="width:100vw;height:100vh"><canvas style="display:block;width:100%;height:100%"></canvas></main></body></html>'}));
    await page.goto(origin + '/__visual-prototype__');
    await page.evaluate(async ({seed}) => {
      const {createAudbhidaArtwork} = await import('/src/lib/signal/audbhida-visual.ts');
      const {visualReplay} = await import('/tests/support/visual-replay.ts');
      const {feedGarden} = await import('/src/lib/signal/garden.ts');
      const root = document.querySelector('[data-instrument]'), canvas = root.querySelector('canvas'), artwork = createAudbhidaArtwork(seed, root);
      const {state, garden, events} = visualReplay(seed, 70); let frame = 0, index = 0;
      const drawAt = at => {
        while (index < events.length && events[index].at <= at) {const item = events[index++]; feedGarden(garden, item.event, item.at, state); artwork.feed(item.event, garden, item.at, state);}
        artwork.draw(canvas, garden, at, false);
      };
      window.renderUntil = end => {
        const times = [];
        for (; frame <= end * 30; frame++) {
          const at = frame / 30;
          const start = performance.now(); drawAt(at); times.push(performance.now() - start);
        }
        times.sort((a, b) => a - b);
        return {at: end, nodes: garden.nodes.length, events: index, stats: {...root.dataset}, drawMs: {median: times[Math.floor(times.length * .5)], p95: times[Math.floor(times.length * .95)], max: times.at(-1)}, heap: performance.memory?.usedJSHeapSize};
      };
      window.profileScene = () => new Promise(resolve => {
        let start, last; const frames = [], draws = [];
        const summary = values => {values.sort((a, b) => a - b); return {median: values[Math.floor(values.length * .5)], p95: values[Math.floor(values.length * .95)], max: values.at(-1)};};
        function tick(now) {
          if (start === undefined) start = last = now; else frames.push(now - last); last = now;
          const began = performance.now(); drawAt(60 + (now - start) / 1000); draws.push(performance.now() - began);
          if (now - start < 10000) requestAnimationFrame(tick);
          else resolve({frames: frames.length, intervalsMs: summary(frames), drawMs: summary(draws), heap: performance.memory?.usedJSHeapSize, stats: {...root.dataset}});
        }
        requestAnimationFrame(tick);
      });
    }, fixture);
    const captures = [];
    for (const at of [10, 30, 60]) {
      const metrics = await page.evaluate(at => window.renderUntil(at), at), name = `${fixture.kind}-${at}s.png`;
      const png = await page.screenshot(profileMode ? {} : {path: `${out}/${name}`});
      assert.equal(metrics.stats.scene, fixture.kind); assert.ok(Number(metrics.stats.visibleBranches) / metrics.nodes < .5); assert.ok(Number(metrics.stats.panes) <= 3);
      const sha256 = createHash('sha256').update(png).digest('hex');
      if (profileMode) assert.equal(sha256, previous.scenes.find(s => s.seed === fixture.seed).captures.find(c => c.at === at).sha256, `${name} repeats pixel-identically in this browser`);
      captures.push({...metrics, file: name, sha256});
    }
    const profile = profileMode ? await page.evaluate(() => window.profileScene()) : undefined;
    assert.deepEqual(audio, [], 'visual harness does not request sound'); report.scenes.push({seed: fixture.seed, kind: fixture.kind, captures, profile}); await page.close();
  }
  assert.deepEqual(report.errors, []);
  await writeFile(`${out}/${profileMode ? 'frame-profiles' : 'capture-metrics'}.json`, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report.scenes.map(s => ({seed: s.seed, kind: s.kind, profile: s.profile, captures: s.captures.map(c => ({at: c.at, nodes: c.nodes, stats: c.stats, drawMs: c.drawMs}))})), null, 2));
} finally {await browser?.close(); server.kill();}
