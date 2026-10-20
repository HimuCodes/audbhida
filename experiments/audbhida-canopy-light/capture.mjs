import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const origin = process.env.CANOPY_ORIGIN || 'http://127.0.0.1:4404';
const out = new URL('./review/light-v1/', import.meta.url);
const seeds = ['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09'];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const records = [], images = [];
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 1080 }], ['mobile', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await page.goto(`${origin}/?seed=73F2`);
    await page.waitForFunction(() => window.canopyLight?.state.mounted || document.querySelector('#stage').dataset.fallback);
    const mounted = await page.evaluate(() => window.canopyLight.state.mounted);
    if (!mounted) throw new Error(await page.locator('#stage').getAttribute('data-fallback'));
    await page.evaluate(() => document.fonts.ready);
    for (const seed of seeds) {
      await page.evaluate(seed => window.canopyLight.select(seed), seed);
      await page.waitForFunction(seed => window.canopyLight.state.seed === seed && window.canopyLight.state.mounted, seed);
      const png = await page.evaluate(() => window.canopyLight.snapshot().split(',')[1]);
      await writeFile(new URL(`${name}-${seed}.png`, out), Buffer.from(png, 'base64'));
      if (name === 'desktop') {
        images.push({ label: seed, data: `data:image/png;base64,${png}` });
        if (seed === '73F2') await writeFile(new URL('./poster.png', import.meta.url), Buffer.from(png, 'base64'));
      }
      records.push({ name, viewport, ...await page.evaluate(() => ({ state: window.canopyLight.state, stats: window.canopyLight.stats })) });
      if (seed === '73F2') await page.screenshot({ path: fileURLToPath(new URL(`${name}-page.png`, out)), fullPage: true });
    }
    await page.evaluate(() => window.canopyLight.select('73F2'));
    for (const [label, options] of [
      ['light-off', { lighting: false, shadows: false, transmission: false }],
      ['transmission-off', { lighting: true, shadows: true, transmission: false }],
      ['shadows-off', { lighting: true, shadows: false, transmission: true }],
      ['transmission-view', { lighting: true, shadows: true, transmission: true, view: 'transmission' }],
    ]) {
      await page.evaluate(changes => window.canopyLight.setOptions({ view: 'finished', ...changes }), options);
      const png = await page.evaluate(() => window.canopyLight.snapshot().split(',')[1]);
      await writeFile(new URL(`${name}-${label}.png`, out), Buffer.from(png, 'base64'));
    }
    await page.close();
  }
  const sheet = await browser.newPage();
  const png = await sheet.evaluate(async images => {
    const canvas = document.createElement('canvas'); canvas.width = 1020; canvas.height = 560;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f8f7f5'; ctx.fillRect(0, 0, 1020, 560);
    for (const [i, entry] of images.entries()) {
      const image = new Image(); image.src = entry.data; await image.decode();
      const x = 12 + i % 3 * 340, y = 12 + Math.floor(i / 3) * 280;
      ctx.drawImage(image, x, y, 316, 230); ctx.fillStyle = '#4c5c49'; ctx.font = '12px monospace'; ctx.fillText(entry.label, x, y + 252);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, images);
  await writeFile(new URL('six-seeds.png', out), Buffer.from(png, 'base64'));
  await writeFile(new URL('capture.json', out), JSON.stringify({ origin, halo: false, static: true, records }, null, 2));
  console.log(JSON.stringify({ seeds: seeds.length, captures: records.length, halo: false, output: fileURLToPath(out) }));
} finally { await browser.close(); }
