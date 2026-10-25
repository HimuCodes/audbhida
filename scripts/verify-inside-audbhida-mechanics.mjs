import { chromium } from 'playwright';
const BASE = process.env.IA_BASE ?? 'http://127.0.0.1:4321';
const browser = await chromium.launch();
const results = [];
const check = (name, ok) => { results.push(ok); console.log(ok ? 'PASS' : 'FAIL', name); };
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(BASE + '/lab/inside-audbhida/');
    await page.waitForSelector('[data-sound-toggle]:enabled');
    await page.click('[data-ia-region="tape"]');
    const read = () => page.evaluate(() => ({
      tape: document.querySelector('[id$="-tape"]').getAttribute('transform'),
      angle: Number(document.querySelector('[data-ia-capstan]').dataset.angle),
      reader: Number(document.querySelector('[id$="-reader-eye"]').getAttribute('opacity')),
      tine: document.querySelector('[data-part-id$="-tine-pulse"]').getAttribute('transform'),
      follower: document.querySelector('[data-motion="follower"]').getAttribute('transform'),
      dia: document.querySelector('[data-motion="diaphragm"]').getAttribute('opacity'),
    }));
    await page.waitForTimeout(1800);
    const a = await read();
    let lit = false, plucked = false;
    const tines = new Set(), dias = new Set();
    for (let i = 0; i < 30; i++) {
      const s = await read();
      lit ||= s.reader > .45;
      if (s.tine && s.tine !== 'translate(-0.00 0.00)' && !s.tine.includes('-0.00')) plucked = true;
      tines.add(s.tine); dias.add(s.dia);
      await page.waitForTimeout(25);
    }
    const b = await read();
    const xy = state => [...state.tape.matchAll(/-?[\d.]+/g)].map(m => +m[0]);
    const aa = xy(a), bb = xy(b);
    check(`${width}: capstans turn without tape slip`, Math.abs(Math.hypot(bb[0] - aa[0], bb[1] - aa[1]) - Math.abs(b.angle - a.angle) * 3.5) < .1);
    check(`${width}: reader responds to passing events`, lit);
    check(`${width}: plucked tine moves along its axis`, tines.size > 2 && plucked);
    await page.waitForTimeout(1600);
    check(`${width}: tine transform is translation-only`, await page.evaluate(() =>
      /translate\(/.test(document.querySelector('[data-part-id$="-tine-pulse"]').getAttribute('transform') || '')));
    check(`${width}: diaphragm pulses with commits`, dias.size > 2);
      const ghostOk = await page.evaluate(() => {
        const ghost = document.querySelector('.ia-ghost'), floor = document.querySelector('[data-ia-bay-floor]');
        if (!ghost || !floor) return false;
        const g = ghost.getBoundingClientRect(), f = floor.getBoundingClientRect();
        return g.left >= f.left - 2 && g.right <= f.right + 2 && g.top >= f.top - 2 && g.bottom <= f.bottom + 2;
      });
      check(`${width}: previous record stays inside its bed`, ghostOk);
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
