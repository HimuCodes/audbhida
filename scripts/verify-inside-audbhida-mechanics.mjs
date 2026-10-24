import { chromium } from 'playwright';
const BASE = process.env.IA_BASE ?? 'http://127.0.0.1:4321';
const browser = await chromium.launch();
const results = [];
const check = (name, ok) => { results.push(ok); console.log(ok ? 'PASS' : 'FAIL', name); };
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(BASE + '/lab/inside-audbhida/');
    await page.waitForSelector('[data-ia-run]:enabled');
    await page.click('[data-ia-run]');
    const read = () => page.evaluate(() => ({
      tape: document.querySelector('[id$="-tape"]').getAttribute('transform'),
      angle: Number(document.querySelector('[data-ia-capstan]').dataset.angle),
      reader: Number(document.querySelector('[id$="-reader-eye"]').getAttribute('opacity')),
      string: document.querySelector('[data-ia-string]').getAttribute('d'),
      writer: document.querySelector('[id$="-writer-carriage"]').getAttribute('transform'),
      commit: document.querySelector('[data-ia-writer]').dataset.commit,
    }));
    await page.waitForTimeout(1800);
    const a = await read();
    let lit = false;
    const strings = new Set();
    const writers = new Set();
    for (let i = 0; i < 30; i++) { const s = await read(); lit ||= s.reader > .45; strings.add(s.string); writers.add(s.writer); await page.waitForTimeout(25); }
    const b = await read();
    const xy = state => [...state.tape.matchAll(/-?[\d.]+/g)].map(m => +m[0]);
    const aa = xy(a), bb = xy(b);
    check(`${width}: capstans turn without tape slip`, Math.abs(Math.hypot(bb[0] - aa[0], bb[1] - aa[1]) - Math.abs(b.angle - a.angle) * 3.5) < .1);
    check(`${width}: reader responds to passing events`, lit);
    check(`${width}: pulse deforms the string`, strings.size > 2);
    const ends = d => { const n = [...d.matchAll(/-?[\d.]+/g)].map(m => +m[0]); return JSON.stringify([n[0], n[1], n.at(-2), n.at(-1)]); };
    check(`${width}: string endpoints stay on their anchors`, new Set([...strings].map(ends)).size === 1);
    check(`${width}: stamper moves between score-derived roots`, writers.size > 3 && Number(b.commit) > 0);
    check(`${width}: previous record stays inside its bed`, await page.evaluate(() => {
      const ghost = document.querySelector('.ia-ghost').getBoundingClientRect();
      const floor = document.querySelector('[data-ia-bay-floor]').getBoundingClientRect();
      return ghost.left >= floor.left - 2 && ghost.right <= floor.right + 2 && ghost.top >= floor.top - 2 && ghost.bottom <= floor.bottom + 2;
    }));
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: true })));
    const paused = await read();
    await page.waitForTimeout(300);
    check(`${width}: transport holds while covered`, JSON.stringify(paused) === JSON.stringify(await read()));
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('audbhida:visibility', { detail: false })));
    await page.waitForTimeout(400);
    check(`${width}: transport resumes`, (await read()).angle !== paused.angle);
    await page.close();
  }
} finally { await browser.close(); }
console.log(`${results.filter(Boolean).length}/${results.length} mechanics checks passed`);
process.exitCode = results.every(Boolean) ? 0 : 1;
