import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();
const out = path.join(root, 'experiments/audbhida-hybrid-composition/review/baseline');
const origin = process.env.BASELINE_ORIGIN ?? 'http://127.0.0.1:4400';
const seed = '0B77';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
await mkdir(out, { recursive: true });

const tracked = execFileSync('git', ['ls-files', '-z', '--', 'experiments/canopy-art-direction', 'experiments/memory-canopy-reference'], { encoding: 'buffer' })
  .toString('utf8').split('\0').filter(Boolean);
const production = execFileSync('git', ['ls-files', '-z', '--', 'src/pages/index.astro', 'src/pages/lab/memory-study.astro', 'src/pages/signal', 'src/components/lab', 'src/components/signal', 'src/lib/memory', 'src/lib/signal'], { encoding: 'buffer' })
  .toString('utf8').split('\0').filter(Boolean);
const sourceHashes = {};
for (const file of [...new Set([...tracked, ...production])].sort()) sourceHashes[file] = hash(await readFile(path.join(root, file)));
await writeFile(path.join(out, 'source-sha256.json'), JSON.stringify({ capturedAt: new Date().toISOString(), gitHead: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), files: sourceHashes }, null, 2) + '\n');

const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
const records = [];
try {
  const targets = [
    { name: 'home', url: `${origin}/`, sizes: [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]] },
    { name: 'memory-study', url: `${origin}/lab/memory-study/`, sizes: [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]] },
    { name: 'signal-audbhida', url: `${origin}/signal/?seed=${seed}`, sizes: [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]] },
    { name: 'canopy-art-direction', url: 'http://127.0.0.1:4397/', sizes: [['desktop', { width: 1440, height: 1000 }]] },
    { name: 'memory-canopy-reference', url: 'http://127.0.0.1:4398/', sizes: [['desktop', { width: 1440, height: 1000 }]] },
  ];
  for (const target of targets) for (const [size, viewport] of target.sizes) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(async image => { image.loading = 'eager'; try { await image.decode(); } catch {} }));
    });
    if (target.name === 'signal-audbhida') await page.waitForTimeout(1200);
    const state = await page.evaluate(() => ({
      title: document.title,
      viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
      scroll: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
      audbhida: document.querySelector('[data-audbhida]') ? {
        stage: document.querySelector('[data-audbhida]').dataset.stage ?? null,
        canvas: Boolean(document.querySelector('[data-audbhida] canvas')),
        canvasVisible: Boolean(document.querySelector('[data-audbhida] canvas:not([hidden])')),
        printVisible: Boolean(document.querySelector('[data-audbhida] .static-print:not([hidden])')),
        soundPressed: document.querySelector('[data-sound-toggle]')?.getAttribute('aria-pressed') ?? null,
        soundEnabled: document.querySelector('[data-sound-toggle]')?.disabled === false,
      } : null,
      memory: document.querySelector('[data-memory-study]') ? {
        renderer: document.querySelector('[data-memory-study]').dataset.renderer ?? null,
        canvas: Boolean(document.querySelector('[data-memory-study] canvas')),
      } : null,
      bodyText: document.body.innerText.slice(0, 500),
    }));
    const file = `${target.name}-${size}.png`;
    const screenshot = await page.screenshot({ path: path.join(out, file), animations: 'disabled' });
    records.push({ name: target.name, size, url: target.url.replace(origin, ''), seed: target.name === 'signal-audbhida' ? seed : null,
      viewport, capturedAt: new Date().toISOString(), responseStatus: response?.status() ?? null, screenshot: file,
      screenshotSha256: hash(screenshot), state, errors });
    await page.close();
  }
} finally { await browser.close(); }
await writeFile(path.join(out, 'captures.json'), JSON.stringify({ capturedAt: new Date().toISOString(), origin, seed, reducedMotion: 'reduce', audioConsent: 'untouched; no sound interaction', captures: records }, null, 2) + '\n');
console.log(JSON.stringify(records.map(({ name, size, responseStatus, screenshot, state, errors }) => ({ name, size, responseStatus, screenshot, audbhida: state.audbhida, memory: state.memory, errors })), null, 2));
