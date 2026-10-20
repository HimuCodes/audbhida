import { chromium } from 'playwright';
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';

const origin = process.env.CANOPY_ORIGIN || 'http://127.0.0.1:4404';
const output = new URL('./review/sun-v1/', import.meta.url);
const seeds = ['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09'];
const enabled = { sun: true, rays: true, lensFlare: true, halo: true, bloom: true, wind: .35 };
const disabled = { sun: false, rays: false, lensFlare: false, halo: false, bloom: false, wind: 0 };
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
const records = [], sheets = {};

async function frame(page, name, options, time = 3.4) {
  const result = await page.evaluate(({ options, time }) => {
    const study = window.canopyLight;
    study.setOptions(options); study.seek(time);
    const png = study.snapshot();
    return { png, state: study.state, stats: study.stats, solar: study.solarVisibility?.() };
  }, { options, time });
  await writeFile(new URL(`${name}.png`, output), Buffer.from(result.png.split(',')[1], 'base64'));
  records.push({ name, ...result, png: undefined });
  return { label: name, data: result.png };
}

async function sheet(entries, name, columns = 3) {
  const page = await browser.newPage();
  const png = await page.evaluate(async ({ entries, columns }) => {
    const cw = 360, ch = 294, canvas = document.createElement('canvas');
    canvas.width = cw * columns; canvas.height = ch * Math.ceil(entries.length / columns);
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f8f7f5'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const [i, entry] of entries.entries()) {
      const image = new Image(); image.src = entry.data; await image.decode();
      const x = i % columns * cw + 12, y = Math.floor(i / columns) * ch + 12;
      ctx.drawImage(image, x, y, cw - 24, (cw - 24) * image.height / image.width);
      ctx.fillStyle = '#3c483b'; ctx.font = '12px monospace'; ctx.fillText(entry.label, x, y + 266);
    }
    return canvas.toDataURL().split(',')[1];
  }, { entries, columns });
  await writeFile(new URL(`${name}.png`, output), Buffer.from(png, 'base64')); await page.close();
}

try {
  for (const [size, viewport] of [['desktop', { width: 1440, height: 1080 }], ['mobile', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: size === 'mobile' ? 3 : 1 });
    await page.goto(`${origin}/`); await page.waitForFunction(() => window.canopyLight?.state.mounted);
    sheets[size] = [];
    for (const seed of seeds) {
      await page.evaluate(seed => window.canopyLight.select(seed), seed);
      sheets[size].push(await frame(page, `${size}-${seed}`, enabled));
    }
    await page.evaluate(() => window.canopyLight.select('73F2'));
    await page.screenshot({ path: fileURLToPath(new URL(`${size}-controls.png`, output)), fullPage: true });
    if (size === 'desktop') {
      const comparison = [];
      for (const [name, options] of [
        ['approved-still', disabled], ['sun-only', { ...disabled, sun: true }],
        ['sun-rays', { ...disabled, sun: true, rays: true }],
        ['sun-bloom', { ...disabled, sun: true, rays: true, bloom: true }],
        ['sun-halo', { ...disabled, sun: true, rays: true, halo: true }],
        ['sun-all', { ...enabled, wind: 0 }],
      ]) comparison.push(await frame(page, name, options));
      await sheet(comparison, 'effects-comparison');
      const breeze = [];
      for (const time of [3.4, 5.6, 8.1]) breeze.push(await frame(page, `breeze-${time}`, enabled, time));
      await sheet(breeze, 'breeze-poses');
      const temp = await mkdtemp(fileURLToPath(new URL('.breeze-', output)));
      try {
        // Fixed-time replay gives a constant-rate recording without accumulating hidden time.
        for (let i = 0; i < 90; i++) {
          const png = await page.evaluate(time => {
            window.canopyLight.seek(time); return window.canopyLight.snapshot().split(',')[1];
          }, 3.4 + i / 30);
          await writeFile(`${temp}/${String(i).padStart(4, '0')}.png`, Buffer.from(png, 'base64'));
        }
        execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', `${temp}/%04d.png`, '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', fileURLToPath(new URL('breeze.mp4', output))]);
      } finally { await rm(temp, { recursive: true, force: true }); }
    }
    await page.close(); await sheet(sheets[size], `six-seeds-${size}`);
  }
  await writeFile(new URL('capture.json', output), JSON.stringify({ origin, fps: 30, recording: '90 deterministic samples, 3 seconds', records }, null, 2));
  console.log(JSON.stringify({ captures: records.length, output: fileURLToPath(output) }));
} finally { await browser.close(); }
