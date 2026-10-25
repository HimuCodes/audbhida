import { chromium } from 'playwright';
const BASE = process.env.IA_BASE ?? 'http://127.0.0.1:4321';
const browser = await chromium.launch();
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(ok ? 'PASS' : 'FAIL', name, detail); };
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
      follower: document.querySelector('[data-motion="follower"]').getAttribute('transform'),
      dia: document.querySelector('[data-motion="diaphragm"]').getAttribute('opacity'),
    }));
    await page.waitForTimeout(1800);
    const a = await read();
    let lit = false;
    const dias = new Set();
    for (let i = 0; i < 24; i++) {
      const s = await read();
      lit ||= s.reader > .45;
      dias.add(s.dia);
      await page.waitForTimeout(25);
    }
    const b = await read();
    const xy = state => [...state.tape.matchAll(/-?[\d.]+/g)].map(m => +m[0]);
    const aa = xy(a), bb = xy(b);
    check(`${width}: capstans turn without tape slip`, Math.abs(Math.hypot(bb[0] - aa[0], bb[1] - aa[1]) - Math.abs(b.angle - a.angle) * 3.5) < .1);
    check(`${width}: reader responds to passing events`, lit);
    // One in-page trace of the gated pipeline: the pick's transform, the
    // tines' blade paths, the tip discs and the (absent) group transforms,
    // sampled per frame for ~4s of run — two bars of onsets.
    const trace = await page.evaluate(() => new Promise(resolve => {
      const pick = document.querySelector('[data-motion="pick"]');
      const blades = [...document.querySelectorAll('[data-tine-blade]')];
      const tips = [...document.querySelectorAll('[data-tine-tip]')];
      const groups = [...document.querySelectorAll('[data-motion="tine"]')];
      const samples = [];
      const t0 = performance.now();
      const tick = () => {
        samples.push({
          pick: pick.getAttribute('transform'),
          blades: blades.map(b => b.getAttribute('d')),
          tips: tips.map(t => t.getAttribute('transform')),
          groups: groups.map(g => g.getAttribute('transform')),
        });
        if (performance.now() - t0 < 4200) requestAnimationFrame(tick); else resolve(samples);
      };
      requestAnimationFrame(tick);
    }));
    const nums = tf => (tf?.match(/-?\d+\.?\d*/g) ?? []).map(Number);
    const picks = trace.map(s => nums(s.pick)).filter(v => v.length >= 2);
    const xs = picks.map(v => v[0]), ys = picks.map(v => v[1]);
    const travelling = new Set(xs.map(x => Math.round(x * 10) / 10)).size;
    check(`${width}: pick travels the rank`, travelling > 1 && Math.max(...xs) - Math.min(...xs) > 4, `distinct x ${travelling}, span ${(Math.max(...xs) - Math.min(...xs)).toFixed(1)}`);
    // A dip happens while the pick is parked on a tine: the dip spring's
    // excursion below its hover, and its release back up. Travel steps move
    // x as well, so frames that move x are excluded.
    const excursion = run => {
      if (run.length < 3) return 0;
      const lo = Math.min(...run.map(i => ys[i])), hi = Math.max(...run.map(i => ys[i]));
      return hi - lo;
    };
    let dip = 0, run = [];
    for (let i = 1; i < picks.length; i++) {
      if (Math.abs(xs[i] - xs[i - 1]) < .25) { run.push(i); continue; }
      dip = Math.max(dip, excursion(run));
      run = [];
    }
    dip = Math.max(dip, excursion(run));
    check(`${width}: pick dips at onsets`, dip > .5, `dip excursion ${dip.toFixed(2)}`);
    const bent = new Set(trace.flatMap(s => s.blades));
    const straight = trace[0].blades;
    check(`${width}: plucked tine blade path varies`, bent.size > 4 && trace.some(s => s.blades.some((d, i) => d !== straight[i])), `${bent.size} distinct paths`);
    check(`${width}: tine roots never translate`, trace.every(s => s.groups.every(g => g === null)));
    const translationOnly = await page.evaluate(() =>
      ['[data-motion="pick"]', '[data-motion="follower"]', '[data-motion="diaphragm"]', '[data-tine-tip]', '[id$="-tape"]']
        .flatMap(sel => [...document.querySelectorAll(sel)].map(n => n.getAttribute('transform')))
        .every(tf => tf === null || /^translate\(/.test(tf)));
    check(`${width}: animated transforms stay translation-only`, translationOnly);
    check(`${width}: diaphragm pulses with commits`, dias.size > 2, `${dias.size} states`);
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
