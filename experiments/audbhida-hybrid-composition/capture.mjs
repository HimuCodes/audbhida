import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { REVIEW_SEEDS } from './composition.js';
import { COLORWAY_IDS, COLORWAYS } from './colorways.js';

const origin = process.env.STUDY_ORIGIN || 'http://127.0.0.1:4399';
const out = new URL('./review/composition-v2/', import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const summaries = [], images = [], colorImages = [];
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
        images.push({ label: seed, url: `data:image/png;base64,${data}` });
      }
    }
    for (const colorway of COLORWAY_IDS) {
      await page.goto(`${origin}/?seed=73F2&colorway=${colorway}`);
      await page.waitForFunction(() => window.hybridStudy && document.querySelector('figure.enhanced'));
      await page.locator('figure').screenshot({ path: fileURLToPath(new URL(`${name}-${colorway}.png`, out)) });
      summaries.push({ name, viewport, ...await page.evaluate(() => window.hybridStudy.state) });
      if (name === 'desktop') {
        const data = await page.evaluate(() => {
          window.hybridStudy.renderAtWidth(1200);
          return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
        });
        colorImages.push({ label: COLORWAYS[colorway].name, url: `data:image/png;base64,${data}` });
        await writeFile(new URL(`./poster-${colorway}.png`, import.meta.url), Buffer.from(data, 'base64'));
        if (colorway === 'daylight') await writeFile(new URL('./poster.png', import.meta.url), Buffer.from(data, 'base64'));
      }
    }
    await page.goto(`${origin}/compare.html?seed=73F2`);
    await page.waitForFunction(() => window.hybridComparison && document.querySelectorAll('figure.enhanced').length === 4);
    await page.screenshot({ path: fileURLToPath(new URL(`${name}-comparison.png`, out)), fullPage: true });
    await page.close();
  }
  const sheet = await browser.newPage();
  const data = await sheet.evaluate(async images => {
    const canvas = document.createElement('canvas'); canvas.width = 960; canvas.height = 552;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f8f7f5'; ctx.fillRect(0, 0, 960, 552);
    for (let i = 0; i < images.length; i++) {
      const image = new Image(); image.src = images[i].url; await image.decode();
      const x = 12 + i % 3 * 320, y = 12 + Math.floor(i / 3) * 276;
      ctx.drawImage(image, x, y, 296, 222);
      ctx.fillStyle = '#53604e'; ctx.font = '12px monospace'; ctx.fillText(images[i].label, x, y + 244);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, images);
  await writeFile(new URL('six-seeds.png', out), Buffer.from(data, 'base64'));
  const colors = await sheet.evaluate(async images => {
    const canvas = document.createElement('canvas'); canvas.width = 1236; canvas.height = 996;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f8f7f5'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < images.length; i++) {
      const image = new Image(); image.src = images[i].url; await image.decode();
      const x = 12 + i % 2 * 618, y = 12 + Math.floor(i / 2) * 498;
      ctx.drawImage(image, x, y, 594, 445.5);
      ctx.fillStyle = '#53604e'; ctx.font = '13px system-ui'; ctx.fillText(`0${i + 1} · ${images[i].label}`, x, y + 470);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, colorImages);
  await writeFile(new URL('four-colorways.png', out), Buffer.from(colors, 'base64'));
  await writeFile(new URL('capture.json', out), JSON.stringify({ origin, static: true, summaries }, null, 2));
  console.log(JSON.stringify({ captures: summaries.length, poster: 'poster.png', contactSheet: 'review/composition-v2/four-colorways.png' }));
} finally { await browser.close(); }
