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

const browser = await chromium.launch();
try {
  for (const width of [1366, 390]) {
    for (const javaScriptEnabled of [true, false]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, javaScriptEnabled });
      await page.goto(BASE + '/lab/inside-audbhida/');
      if (javaScriptEnabled) await page.waitForSelector('[data-ia-run]:enabled');
      else await page.locator('.ia-plate:not([style]) svg').first().waitFor({ state: 'attached' });
      // The server provides both profiles; rasterize the displayed profile only.
      await page.evaluate(() => document.querySelectorAll('.ia-plate').forEach(plate => {
        if (getComputedStyle(plate).display === 'none') plate.remove();
      }));
      const label = `${width}px ${javaScriptEnabled ? 'live' : 'no-JS'}`;
      const p = await pixels(page);
      check(`${label}: ink visibly painted`, p.ink > 60, JSON.stringify(p));
      check(`${label}: tape contained`, p.tape > 0 && p.spill === 0, JSON.stringify(p));
      await page.locator('.ia').screenshot({ path: `${OUT}/${width}-${javaScriptEnabled ? 'live' : 'static'}.png` });
      if (javaScriptEnabled) {
        await page.click('[data-ia-run]');
        await page.waitForTimeout(3500);
        const moving = await pixels(page);
        check(`${label}: moving tape contained`, moving.spill === 0, JSON.stringify(moving));
      }
      await page.close();
    }
  }
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(BASE + '/lab/inside-audbhida/');
  await page.waitForSelector('[data-ia-run]:enabled');
  for (let visit = 1; visit <= 2; visit++) {
    await page.click('[data-ia-run]');
    await page.waitForTimeout(1400);
    await page.evaluate(() => { window.oldSpecimen = document.querySelector('[data-ia-root]'); });
    await page.locator('.inner-header a').click();
    await page.waitForURL('**/lab/');
    check(`navigation ${visit}: old run disposed`, await page.evaluate(() =>
      !window.oldSpecimen.isConnected && window.oldSpecimen.dataset.iaState === 'idle'));
    await page.locator('a[href="/lab/inside-audbhida/"]').first().click();
    await page.waitForURL('**/lab/inside-audbhida/');
    await page.waitForSelector('[data-ia-run]:enabled');
    check(`navigation ${visit}: controls remounted`, await page.locator('[data-ia-run]').isEnabled());
  }
  const seed = await page.locator('[id$="-disp-seed"]').textContent();
  await page.focus('[data-ia-region="seed"]');
  await page.keyboard.press('Space');
  check('remounted seed register works by keyboard', seed !== await page.locator('[id$="-disp-seed"]').textContent());
  await page.close();
} finally { await browser.close(); }
console.log(`${results.filter(r => r.ok).length}/${results.length} regression checks passed`);
process.exitCode = results.some(r => !r.ok) ? 1 : 0;
