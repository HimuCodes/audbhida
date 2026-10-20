import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const origin = process.env.CANOPY_ORIGIN || 'http://127.0.0.1:4404';
const out = new URL('./review/hierarchy-v1/', import.meta.url);
const effects = [
  ['baseline', 'Grouped canopy — effects off', { halo: false, bloom: false }],
  ['halo', 'Halo only', { halo: true, bloom: false }],
  ['bloom', 'Bloom only', { halo: false, bloom: true }],
  ['both', 'Halo + Bloom', { halo: true, bloom: true }],
];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const records = [], images = [], seeds = [];
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 1080 }], ['mobile', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await page.goto(`${origin}/?seed=73F2`);
    await page.waitForFunction(() => window.canopyLight?.state.mounted || document.querySelector('#stage').dataset.fallback);
    const mounted = await page.evaluate(() => window.canopyLight.state.mounted);
    if (!mounted) throw new Error(await page.locator('#stage').getAttribute('data-fallback'));
    await page.evaluate(() => document.fonts.ready);
    for (const [effect, label, options] of effects) {
      await page.evaluate(changes => window.canopyLight.setOptions(changes), options);
      const png = await page.evaluate(() => window.canopyLight.snapshot().split(',')[1]);
      await writeFile(new URL(`${name}-${effect}.png`, out), Buffer.from(png, 'base64'));
      if (name === 'desktop') {
        images.push({ label, data: `data:image/png;base64,${png}` });
        if (effect === 'baseline') await writeFile(new URL('./poster.png', import.meta.url), Buffer.from(png, 'base64'));
      }
      records.push({ name, effect, viewport, ...await page.evaluate(() => ({ state: window.canopyLight.state, stats: window.canopyLight.stats })) });
      if (effect === 'baseline' || effect === 'both') await page.screenshot({ path: fileURLToPath(new URL(`${name}-${effect}-page.png`, out)), fullPage: true });
    }
    if (name === 'desktop') {
      for (const seed of ['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09']) {
        await page.evaluate(async seed => { await window.canopyLight.select(seed); window.canopyLight.setOptions({ halo: false, bloom: false }); }, seed);
        const png = await page.evaluate(() => window.canopyLight.snapshot().split(',')[1]);
        await writeFile(new URL(`seed-${seed}.png`, out), Buffer.from(png, 'base64'));
        seeds.push({ label: seed, data: `data:image/png;base64,${png}` });
        records.push({ name, seed, ...await page.evaluate(() => ({ state: window.canopyLight.state, stats: window.canopyLight.stats })) });
      }
      await page.evaluate(async () => { await window.canopyLight.select('73F2'); window.canopyLight.setOptions({ view: 'coverage' }); });
      const mask = await page.evaluate(() => window.canopyLight.snapshot().split(',')[1]);
      await writeFile(new URL('coverage.png', out), Buffer.from(mask, 'base64'));
    }
    await page.close();
  }
  const sheet = await browser.newPage();
  const png = await sheet.evaluate(async images => {
    const canvas = document.createElement('canvas'); canvas.width = 1440; canvas.height = 1120;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f8f7f5'; ctx.fillRect(0, 0, 1440, 1120);
    for (const [i, entry] of images.entries()) {
      const image = new Image(); image.src = entry.data; await image.decode();
      const x = 16 + i % 2 * 720, y = 16 + Math.floor(i / 2) * 560;
      ctx.drawImage(image, x, y, 688, 500); ctx.fillStyle = '#4c5c49'; ctx.font = '16px monospace'; ctx.fillText(entry.label, x, y + 530);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, images);
  await writeFile(new URL('optics-comparison.png', out), Buffer.from(png, 'base64'));
  const previous = await readFile(new URL('./review/botanical-v1/desktop-baseline.png', import.meta.url));
  for (const [filename, entries, columns, cellWidth, cellHeight] of [
    ['comparison.png', [{ label: 'Previous colour pass', data: `data:image/png;base64,${previous.toString('base64')}` }, images[0]], 2, 720, 560],
    ['six-seeds.png', seeds, 3, 340, 280],
  ]) {
    const result = await sheet.evaluate(async ({ entries, columns, cellWidth, cellHeight }) => {
      const canvas = document.createElement('canvas'); canvas.width = columns * cellWidth; canvas.height = Math.ceil(entries.length / columns) * cellHeight;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f8f7f5'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const [i, entry] of entries.entries()) {
        const image = new Image(); image.src = entry.data; await image.decode();
        const x = 12 + i % columns * cellWidth, y = 12 + Math.floor(i / columns) * cellHeight;
        const width = cellWidth - 24, height = width * image.naturalHeight / image.naturalWidth;
        ctx.drawImage(image, x, y, width, height); ctx.fillStyle = '#4c5c49'; ctx.font = '13px monospace'; ctx.fillText(entry.label, x, y + height + 24);
      }
      return canvas.toDataURL('image/png').split(',')[1];
    }, { entries, columns, cellWidth, cellHeight });
    await writeFile(new URL(filename, out), Buffer.from(result, 'base64'));
  }
  await writeFile(new URL('capture.json', out), JSON.stringify({ origin, defaultEffects: false, static: true, records }, null, 2));
  console.log(JSON.stringify({ captures: records.length, output: fileURLToPath(out) }));
} finally { await browser.close(); }
