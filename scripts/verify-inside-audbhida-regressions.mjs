import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.IA_BASE ?? 'http://127.0.0.1:4321';
const OUT = '.qa/inside-audbhida-review';
mkdirSync(OUT, { recursive: true });
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(ok ? 'PASS' : 'FAIL', name, detail);
}

// Rasterize the actual SVG, including occlusion and clipping. DOM counts alone
// cannot distinguish visible ink from ink painted beneath an opaque floor.
async function pixels(page) {
  return page.evaluate(async () => {
    const svg = document.querySelector('svg.ia-machine');
    const box = svg.viewBox.baseVal;
    const snapshot = svg.cloneNode(true);
    const width = Math.ceil(box.width), height = Math.ceil(box.height);
    async function raster(hide) {
      const clone = snapshot.cloneNode(true);
      clone.setAttribute('width', String(width));
      clone.setAttribute('height', String(height));
      clone.querySelectorAll(hide).forEach(node => node.remove());
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
      try {
        const image = new Image(); image.src = url; await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fbfbfb'; ctx.fillRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
        return ctx.getImageData(0, 0, width, height).data;
      } finally { URL.revokeObjectURL(url); }
    }
    const all = await raster('nothing-to-hide');
    const noInk = await raster('[data-ia-inkhost]');
    const noTape = await raster('[id$="-tape"]');
    const path = new Path2D(svg.querySelector('[id$="-tape-clip"] path').getAttribute('d'));
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.lineWidth = 4; // allow the antialiased boundary, not displaced tape
    let ink = 0, tape = 0, spill = 0;
    const differs = (a, b, i) => Math.max(...[0, 1, 2].map(c => Math.abs(a[i + c] - b[i + c]))) > 12;
    for (let i = 0; i < all.length; i += 4) {
      if (differs(all, noInk, i)) ink++;
      if (differs(all, noTape, i)) {
        tape++;
        const x = (i / 4 % width + .5) * box.width / width + box.x;
        const y = (Math.floor(i / 4 / width) + .5) * box.height / height + box.y;
        if (!ctx.isPointInPath(path, x, y) && !ctx.isPointInStroke(path, x, y)) spill++;
      }
    }
    return { ink, tape, spill };
  });
}

// Sub-second payoff: the event readout shows `E-- ·-----` while idle and
// `E00 -----` the moment a run starts; record indexes are one-based, so the
// first real event is the first nonzero two-digit index. Poll to 1.2s and
// return the latency from run start, or null if no event landed.
async function firstEventMs(page, startedAt) {
  const line = page.locator('[id$="-disp-event"]');
  for (let waited = 0; waited <= 1200; waited += 100) {
    const match = /E(\d{2})/.exec(await line.textContent());
    if (match && Number(match[1]) > 0) return Date.now() - startedAt;
    if (waited < 1200) await page.waitForTimeout(100);
  }
  return null;
}

const browser = await chromium.launch();
try {
  for (const width of [1366, 390]) {
    for (const javaScriptEnabled of [true, false]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, javaScriptEnabled,
        hasTouch: width === 390, isMobile: width === 390 });
      await page.goto(BASE + '/lab/inside-audbhida/');
      if (javaScriptEnabled) await page.waitForSelector('[data-sound-toggle]:enabled');
      else await page.locator('.ia-plate:not([style]) svg').first().waitFor({ state: 'attached' });
      // The server provides both profiles; rasterize the displayed profile only.
      await page.evaluate(() => document.querySelectorAll('.ia-plate').forEach(plate => {
        if (getComputedStyle(plate).display === 'none') plate.remove();
      }));
      const label = `${width}px ${javaScriptEnabled ? 'live' : 'no-JS'}`;
      const p = await pixels(page);
      check(`${label}: ink visibly painted`, p.ink > 60, JSON.stringify(p));
      check(`${label}: tape contained`, p.tape > 0 && p.spill === 0, JSON.stringify(p));
      await page.evaluate(() => document.fonts.ready);
      const display = await page.evaluate(() => {
        const screen = document.querySelector('[data-ia-screen]');
        const texts = [...screen.querySelectorAll('text')];
        const boxes = texts.map(text => text.getBBox());
        const fits = boxes.every(b => b.x >= 0 && b.y >= 0 && b.x + b.width <= +screen.dataset.width && b.y + b.height <= +screen.dataset.height);
        const separate = boxes.slice(1).every((b, i) => b.y >= boxes[i].y + boxes[i].height);
        const sizes = texts.map(text => {
          const m = text.getScreenCTM();
          return parseFloat(getComputedStyle(text).fontSize) * Math.hypot(m.c, m.d);
        });
        return { fits, separate, sizes };
      });
      check(`${label}: display text fits without overlap`, display.fits && display.separate, JSON.stringify(display));
      if (width === 390) check(`${label}: display type at least 9px`, display.sizes.every(size => size >= 9), JSON.stringify(display.sizes));
      if (!javaScriptEnabled) {
        const truthful = await page.evaluate(() => {
          const segments = /([\d]+) committed\s+segments/.exec(document.querySelector('.ia-noscript').textContent)?.[1];
          const display = /G(\d+)/.exec(document.querySelector('[id$="-disp-growth"]').textContent)?.[1];
          return Number(segments) > 0 && Number(display) === Number(segments);
        });
        check(`${label}: growth readout matches the static record`, truthful);
      }
      await page.locator('.ia').screenshot({ path: `${OUT}/${width}-${javaScriptEnabled ? 'live' : 'static'}.png` });
      if (javaScriptEnabled) {
        const digitDistance = () => page.locator('.ia-wheel-rot').evaluateAll(groups => Math.max(...groups.map(g => {
          const digit = g.querySelector('text').getBoundingClientRect();
          const dial = g.closest('[id*="-wheel-"]').querySelector('ellipse').getBoundingClientRect();
          return Math.hypot(digit.x + digit.width / 2 - dial.x - dial.width / 2,
            digit.y + digit.height / 2 - dial.y - dial.height / 2);
        })));
        if (width === 390) await page.locator('.ia-digit').first().tap();
        else await page.locator('.ia-digit').first().click();
        let farthest = 0;
        for (const delay of [30, 150, 350, 600]) {
          await page.waitForTimeout(delay);
          farthest = Math.max(farthest, await digitDistance());
        }
        check(`${label}: digit click keeps numbers on dials through reseed`, farthest < 10, `${farthest.toFixed(2)}px`);
        if (width === 390) {
          await page.locator('[data-ia-region="tape"]').tap();
          check('mobile tape tap starts playback', await page.locator('[data-ia-root]').getAttribute('data-ia-state') === 'running');
          const seed = await page.locator('[id$="-disp-seed"]').textContent();
          await page.locator('[data-ia-region="seed"]').tap();
          check('mobile register tap reseeds without starting playback',
            await page.locator('[data-ia-root]').getAttribute('data-ia-state') === 'idle'
            && seed !== await page.locator('[id$="-disp-seed"]').textContent());
        }
        // Pass 3: the transport lever is a real control, and a wheel click
        // advances only its own digit instead of reseeding fresh.
        const lever = page.locator('[data-ia-lever]');
        const leverReady = await lever.evaluate(node => {
          node.focus();
          return document.activeElement === node
            && node.getAttribute('role') === 'button'
            && node.getAttribute('tabindex') === '0';
        });
        check(`${label}: transport lever present and focusable`, leverReady);
        const throwStartedAt = Date.now();
        await page.keyboard.press('Enter');
        check(`${label}: lever Enter starts the run`, await page.locator('[data-ia-root]').getAttribute('data-ia-state') === 'running');
        // The payoff must be sub-second: the first specimen event lands on the
        // display within 1s of the throw. Retry once near the bound before failing.
        const firstAttempt = await firstEventMs(page, throwStartedAt);
        let payoff = firstAttempt, payoffDetail = `${firstAttempt ?? '>1200'} ms after running`;
        if (payoff === null || payoff > 1000) {
          await page.locator('[data-ia-region="seed"]').click();
          await page.locator('[data-ia-lever]').evaluate(node => node.focus());
          const retriedAt = Date.now();
          await page.keyboard.press('Enter');
          payoff = await firstEventMs(page, retriedAt);
          payoffDetail = `${payoff ?? '>1200'} ms after running (retry; first attempt ${firstAttempt ?? '>1200'} ms)`;
        }
        check(`${label}: first event lands within 1s of the throw`, payoff !== null && payoff <= 1000, payoffDetail);
        const seedLine = page.locator('[id$="-disp-seed"]');
        const beforeWheel = await seedLine.textContent();
        await page.locator('[id$="-wheel-0"] .ia-digit').click();
        const afterWheel = await seedLine.textContent();
        const expectedDigit = ((parseInt(beforeWheel[5], 16) + 1) % 16).toString(16).toUpperCase();
        check(`${label}: wheel click advances only its own digit`,
          afterWheel === `SEED ${expectedDigit}${beforeWheel.slice(6)}`, `${beforeWheel} -> ${afterWheel}`);
        await page.click('svg.ia-machine');
        await page.waitForTimeout(3500);
        check(`${label}: digits stay on dials during playback`, await digitDistance() < 10);
        const moving = await pixels(page);
        check(`${label}: moving tape contained`, moving.spill === 0, JSON.stringify(moving));
      }
      await page.close();
    }
  }
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(BASE + '/lab/inside-audbhida/');
  await page.waitForSelector('[data-sound-toggle]:enabled');
  for (let visit = 1; visit <= 2; visit++) {
    await page.click('svg.ia-machine');
    await page.waitForTimeout(1400);
    await page.evaluate(() => { window.oldSpecimen = document.querySelector('[data-ia-root]'); });
    await page.locator('.inner-header a').click();
    await page.waitForURL('**/lab/');
    check(`navigation ${visit}: old run disposed`, await page.evaluate(() =>
      !window.oldSpecimen.isConnected && window.oldSpecimen.dataset.iaState === 'idle'));
    await page.locator('a[href="/lab/inside-audbhida/"]').first().click();
    await page.waitForURL('**/lab/inside-audbhida/');
    await page.waitForSelector('[data-sound-toggle]:enabled');
    check(`navigation ${visit}: controls remounted`, await page.locator('[data-sound-toggle]').isEnabled());
  }
  const seed = await page.locator('[id$="-disp-seed"]').textContent();
  await page.focus('[data-ia-region="seed"]');
  await page.keyboard.press('Space');
  check('remounted seed register works by keyboard', seed !== await page.locator('[id$="-disp-seed"]').textContent());
  await page.close();
  // Source-module probes run against Astro dev so they observe the same shared
  // engine/session singleton as the page. They wrap real scheduling, not mocks.
  if (process.env.IA_DEV === '1') {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const sound = await browser.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion });
      await sound.addInitScript(() => {
        window.audioProbe = { ticks: [], scheduled: [], cancelled: 0 };
        const start = AudioBufferSourceNode.prototype.start;
        const stop = AudioBufferSourceNode.prototype.stop;
        AudioBufferSourceNode.prototype.start = function(when, ...args) {
          if (this.buffer && Math.abs(this.buffer.duration - .012) < .0001) {
            window.audioProbe.ticks.push({ node: this, when, stopped: false,
              samples: Array.from(this.buffer.getChannelData(0).slice(0, 32)) });
          }
          return start.call(this, when, ...args);
        };
        AudioBufferSourceNode.prototype.stop = function(...args) {
          const tick = window.audioProbe.ticks.find(tick => tick.node === this);
          if (tick) tick.stopped = true;
          return stop.apply(this, args);
        };
      });
      await sound.goto(BASE + '/lab/inside-audbhida/');
      await sound.waitForSelector('[data-sound-toggle]:enabled');
      await sound.evaluate(async () => {
        const { audio } = await import('/src/lib/signal/audio.ts');
        const schedule = audio.schedule.bind(audio), cancel = audio.cancel.bind(audio);
        audio.schedule = (event, when) => { window.audioProbe.scheduled.push({ id: event.id, when }); schedule(event, when); };
        audio.cancel = (...args) => { window.audioProbe.cancelled++; cancel(...args); };
        const { claimSound, releaseSound } = await import('/src/lib/signal/session.ts');
        window.takeSound = () => { window.competitor = () => {}; claimSound(window.competitor); };
        window.dropSound = () => releaseSound(window.competitor);
      });
      await sound.click('[data-sound-toggle]');
      await sound.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true');
      await sound.click('svg.ia-machine');
      const initial = await sound.evaluate(() => ({
        ticks: window.audioProbe.ticks.length,
        samples: window.audioProbe.ticks[0]?.samples,
        finales: window.audioProbe.scheduled.filter(e => e.id === 'ia-finale').length,
      }));
      check(`${reducedMotion}: grain ticks scheduled`, initial.ticks > 0);
      check(`${reducedMotion}: finale scheduled once up front`, initial.finales === 1);
      await sound.evaluate(() => document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: true })));
      const paused = await sound.evaluate(() => window.audioProbe.ticks.every(tick => tick.stopped));
      check(`${reducedMotion}: pause cancels every tick`, paused);
      await sound.evaluate(() => document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: false })));
      check(`${reducedMotion}: resume schedules replacement ticks`, await sound.evaluate(count =>
        window.audioProbe.ticks.length > count, initial.ticks));
      await sound.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      check(`${reducedMotion}: hidden tab cancels ticks`, await sound.evaluate(() => window.audioProbe.ticks.every(tick => tick.stopped)));
      await sound.evaluate(() => {
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
        document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: true }));
      });
      const beforeConsent = await sound.evaluate(async () => {
        const { disableSound, enableSound } = await import('/src/lib/signal/session.ts');
        disableSound();
        const count = window.audioProbe.ticks.length;
        await enableSound();
        return count;
      });
      check(`${reducedMotion}: consent while covered defers playback`, await sound.evaluate(count => window.audioProbe.ticks.length === count, beforeConsent));
      await sound.evaluate(() => document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: false })));
      check(`${reducedMotion}: uncovered run uses deferred consent`, await sound.evaluate(count => window.audioProbe.ticks.length > count, beforeConsent));
      await sound.evaluate(() => window.takeSound());
      check(`${reducedMotion}: ownership revocation clears local owner`, await sound.locator('[data-ia-root]').getAttribute('data-ia-audio') === 'off');
      const stolen = await sound.evaluate(() => ({ ticks: window.audioProbe.ticks.length, cancelled: window.audioProbe.cancelled }));
      await sound.evaluate(() => {
        document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: true }));
        document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: false }));
      });
      check(`${reducedMotion}: resume respects competing owner`, await sound.evaluate(before =>
        window.audioProbe.ticks.length === before.ticks && window.audioProbe.cancelled === before.cancelled, stolen));
      await sound.locator('.inner-header a').click();
      await sound.waitForURL('**/lab/');
      check(`${reducedMotion}: disposal preserves competing audio`, await sound.evaluate(count => window.audioProbe.cancelled === count, stolen.cancelled));
      await sound.evaluate(() => window.dropSound());
      await sound.locator('a[href="/lab/inside-audbhida/"]').first().click();
      await sound.waitForURL('**/lab/inside-audbhida/');
      await sound.waitForSelector('[data-sound-toggle]:enabled');
      const before = await sound.evaluate(() => window.audioProbe.ticks.length);
      await sound.click('svg.ia-machine');
      check(`${reducedMotion}: seeded tick repeats across mounts`, await sound.evaluate(({ before, samples }) =>
        JSON.stringify(window.audioProbe.ticks[before]?.samples) === JSON.stringify(samples), { before, samples: initial.samples }));
      await sound.close();
    }
  }
} finally { await browser.close(); }
console.log(`${results.filter(r => r.ok).length}/${results.length} regression checks passed`);
process.exitCode = results.some(r => !r.ok) ? 1 : 0;
