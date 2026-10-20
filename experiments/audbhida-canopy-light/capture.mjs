import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const origin = process.env.CANOPY_ORIGIN || 'http://127.0.0.1:4404';
const out = new URL('./review/optics-v1/', import.meta.url);
const effects = [
  ['baseline', 'Both off — approved canopy', { halo: false, bloom: false }],
  ['halo', 'Halo only', { halo: true, bloom: false }],
  ['bloom', 'Bloom only', { halo: false, bloom: true }],
  ['both', 'Halo + Bloom', { halo: true, bloom: true }],
];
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
    for (const [effect, label, options] of effects) {
      await page.evaluate(changes => window.canopyLight.setOptions(changes), options);
      const png = await page.evaluate(() => window.canopyLight.snapshot().split(',')[1]);
      await writeFile(new URL(`${name}-${effect}.png`, out), Buffer.from(png, 'base64'));
      if (name === 'desktop') images.push({ label, data: `data:image/png;base64,${png}` });
      records.push({ name, effect, viewport, ...await page.evaluate(() => ({ state: window.canopyLight.state, stats: window.canopyLight.stats })) });
      if (effect === 'baseline' || effect === 'both') await page.screenshot({ path: fileURLToPath(new URL(`${name}-${effect}-page.png`, out)), fullPage: true });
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
  await writeFile(new URL('comparison.png', out), Buffer.from(png, 'base64'));
  await writeFile(new URL('capture.json', out), JSON.stringify({ origin, defaultEffects: false, static: true, records }, null, 2));
  console.log(JSON.stringify({ captures: records.length, output: fileURLToPath(out) }));
} finally { await browser.close(); }
