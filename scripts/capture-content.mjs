import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const stage = process.argv[2];
assert.ok(['before', 'after'].includes(stage), 'choose before or after');
const output = `.verification/content-v09/${stage}`;
await mkdir(output, { recursive: true });
const walk = async dir => (await Promise.all((await readdir(dir, { withFileTypes: true })).map(entry =>
  entry.isDirectory() ? walk(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
const hash = data => createHash('sha256').update(data).digest('hex');
const sources = {};
for (const dir of ['src/lib/signal', 'src/components/signal', 'src/pages/signal']) {
  for (const file of await walk(dir)) sources[file.replaceAll('\\', '/')] = hash(await readFile(file));
}
await writeFile(`${output}/signal-sources.json`, JSON.stringify(sources, null, 2));
const server = spawn(process.execPath, ['node_modules/astro/astro.js', 'preview', '--host', '127.0.0.1', '--port', '4340'], { stdio: 'ignore' });
let browser;
const report = [];
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch('http://127.0.0.1:4340')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready);
  browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_PATH });
  for (const [size, viewport] of [['desktop', { width: 1280, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    for (const [name, route] of [['home', '/'], ['made', '/made/'], ['sound', '/sound/'], ['notes', '/notes/'], ['drawer', '/drawer/'], ['about', '/about/'], ['signal', '/signal/']]) {
      const page = await browser.newPage({ viewport, javaScriptEnabled: false, reducedMotion: 'reduce' });
      assert.ok((await page.goto(`http://127.0.0.1:4340${route}`, { waitUntil: 'networkidle' })).ok());
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(async img => { img.loading = 'eager'; try { await img.decode(); } catch {} }));
      });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no overflow at ${route}/${size}`);
      const file = `${output}/${name}-${size}.png`;
      await page.screenshot({ path: file, fullPage: true });
      report.push({ route, size, file, sha256: hash(await readFile(file)) });
      await page.close();
    }
  }
  await writeFile(`${output}/screenshots.json`, JSON.stringify(report, null, 2));
  console.log(`Captured ${report.length} ${stage} screenshots; recorded Signal source hashes.`);
} finally { await browser?.close(); server.kill(); }
