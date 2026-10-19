import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { REVIEW_SEEDS } from './composition.js';

const origin = process.env.STUDY_ORIGIN || 'http://127.0.0.1:4399';
const out = new URL('./review/composition-v1/', import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const summaries = [], images = [];
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 1080 }], ['mobile', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    for (const seed of REVIEW_SEEDS) {
      await page.goto(`${origin}/?seed=${seed}`);
      await page.waitForFunction(() => window.hybridStudy && document.querySelector('figure.enhanced'));
      await page.evaluate(() => document.fonts.ready);
      await page.locator('figure').screenshot({ path: fileURLToPath(new URL(`${name}-${seed}.png`, out)) });
      if (seed === '73F2') await page.screenshot({ path: fileURLToPath(new URL(`${name}-page.png`, out)), fullPage: true });
      summaries.push({ name, viewport, ...await page.evaluate(() => window.hybridStudy.state) });
      if (name === 'desktop') {
        const data = await page.evaluate(() => {
          window.hybridStudy.renderAtWidth(900);
          return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
        });
        images.push({ seed, url: `data:image/png;base64,${data}` });
        if (seed === '73F2') await writeFile(new URL('./poster.png', import.meta.url), Buffer.from(data, 'base64'));
      }
    }
    await page.close();
  }
  const sheet = await browser.newPage();
  const data = await sheet.evaluate(async images => {
    const canvas = document.createElement('canvas'); canvas.width = 960; canvas.height = 928;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f8f7f5'; ctx.fillRect(0, 0, 960, 928);
    for (let i = 0; i < images.length; i++) {
      const image = new Image(); image.src = images[i].url; await image.decode();
      const x = 12 + i % 3 * 320, y = 12 + Math.floor(i / 3) * 464;
      ctx.drawImage(image, x, y, 296, 395);
      ctx.fillStyle = '#53604e'; ctx.font = '12px monospace'; ctx.fillText(images[i].seed, x, y + 418);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, images);
  await writeFile(new URL('six-seeds.png', out), Buffer.from(data, 'base64'));
  await writeFile(new URL('capture.json', out), JSON.stringify({ origin, static: true, summaries }, null, 2));
  console.log(JSON.stringify({ captures: summaries.length, poster: 'poster.png', contactSheet: 'review/composition-v1/six-seeds.png' }));
} finally { await browser.close(); }
