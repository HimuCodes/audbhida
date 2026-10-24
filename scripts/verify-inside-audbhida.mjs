import { chromium } from 'playwright';
const BASE = process.env.IA_BASE ?? 'http://127.0.0.1:4321';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };

const browser = await chromium.launch();

// ---------- desktop full run ----------
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(BASE + '/lab/inside-audbhida/');
  await page.waitForSelector('svg.ia-machine[data-profile="wide"]');
  const count = await page.evaluate(() => document.querySelectorAll('svg.ia-machine').length);
  check('desktop uses the wide machine only', count === 1);
  const regions = await page.evaluate(() => [...document.querySelectorAll('[data-ia-region]')].map(g => g.dataset.iaRegion));
  check('wide machine carries all nine modules', ['display','seed','clock','motif','tape','voice','form','fx','bed'].every(r => regions.includes(r)), regions.join(','));
  const displayBefore = await page.evaluate(() => ({
    seed: document.querySelector('[id$="-disp-seed"]').textContent,
    event: document.querySelector('[id$="-disp-event"]').textContent,
  }));
  check('display shows the seed idle', /SEED 4C2A/.test(displayBefore.seed) && /E--/.test(displayBefore.event), JSON.stringify(displayBefore));
  const spec = await page.evaluate(() => ({
    panel: document.querySelector('.ia-spec') !== null,
    head: document.querySelector('.ia-spec-head')?.textContent?.replace(/\s+/g, ' ').trim(),
    rows: [...document.querySelectorAll('.ia-spec-rows dt')].map(dt => dt.textContent),
    hint: document.querySelector('.ia-spec-hint') !== null,
  }));
  check('title block panel frames the figure', spec.panel && /fig/.test(spec.head) && spec.rows.length === 5 && spec.hint, JSON.stringify(spec.head));
  const details = await page.evaluate(() => {
    const svg = document.querySelector('svg.ia-machine[data-profile="wide"]');
    return {
      vu: svg.querySelector('[id$="-vu-needle"]') !== null,
      sub: svg.querySelector('[id$="-sub-hand"]') !== null,
      gears: svg.querySelectorAll('.ia-gear').length,
      teeth: (svg.outerHTML.match(/fill="#d8d7d2"/g) || []).length,
      handles: svg.querySelectorAll('rect[rx="4.5"]').length,
      pins: svg.querySelectorAll('[data-ia-region="bed"] ellipse').length,
    };
  });
  check('mechanical detail present (VU, sub-dial, gears, sprockets, handles)', details.vu && details.sub && details.gears === 3 && details.handles === 2 && details.pins > 4, JSON.stringify(details));
  await page.click('[data-ia-run]');
  let dotVisible = 0, hotSeen = false, struckSeen = 0, growth = new Set(), handMoved = new Set(), displayEvent = new Set(), vuMoved = new Set();
  for (let i = 0; i < 150; i++) {
    const s = await page.evaluate(() => {
      const svg = document.querySelector('svg.ia-machine[data-profile="wide"]');
      return {
        dot: svg.querySelector('[id$="-dot"]').getAttribute('opacity'),
        hot: svg.querySelectorAll('.ia-hot').length,
        struck: svg.querySelectorAll('.ia-struck').length,
        growth: document.querySelector('[data-ia-r-growth]').textContent,
        hand: svg.querySelector('[id$="-clock-hand"]').getAttribute('x2'),
        vu: svg.querySelector('[id$="-vu-needle"]').getAttribute('x2'),
        disp: document.querySelector('[id$="-disp-event"]').textContent,
        state: document.querySelector('[data-ia-root]').dataset.iaState,
      };
    });
    if (s.dot === '1') dotVisible++;
    if (s.hot > 0) hotSeen = true;
    struckSeen = Math.max(struckSeen, s.struck);
    growth.add(s.growth); handMoved.add(s.hand); displayEvent.add(s.disp); vuMoved.add(s.vu);
    if (s.state !== 'running' && i > 20) break;
    await page.waitForTimeout(80);
  }
  check('traveling pulse rides the cables', dotVisible > 20, `visible frames: ${dotVisible}`);
  check('patch cables go hot during travel', hotSeen);
  check('voices strike', struckSeen >= 1, `max ${struckSeen}`);
  check('growth counter climbs', growth.size > 5, `${growth.size} values`);
  check('clock hand steps', handMoved.size >= 5, `${handMoved.size} positions (events share sixteenths)`);
  check('VU needle kicks with velocity', vuMoved.size >= 4, `${vuMoved.size} positions`);
  check('display event line updates', displayEvent.size > 8, `${displayEvent.size} lines`);
  await page.waitForFunction(() => document.querySelector('[data-ia-root]').dataset.iaState === 'idle', null, { timeout: 45000 });
  const fin = await page.evaluate(() => {
    const svg = document.querySelector('svg.ia-machine[data-profile="wide"]');
    return {
      bloom: !!svg.querySelector('[id$="-bloom"]'),
      growth: document.querySelector('[data-ia-r-growth]').textContent,
      status: document.querySelector('[data-ia-status]').textContent,
      led: svg.querySelector('[id$="-led"]').getAttribute('opacity'),
      disp: svg.querySelector('[id$="-disp-event"]').textContent,
    };
  });
  check('closing bloom opens in the bay', fin.bloom);
  check('completion announced and display settled', /complete/.test(fin.status) && fin.led === '0' && /E47/.test(fin.disp), fin.disp);
  // keyboard
  let regionFocused = null;
  for (let i = 0; i < 14 && !regionFocused; i++) {
    await page.keyboard.press('Tab');
    regionFocused = await page.evaluate(() => document.activeElement.dataset?.iaRegion ? document.activeElement.dataset.iaRegion : null);
  }
  check('machine regions keyboard reachable', !!regionFocused, regionFocused);
  await page.focus('[data-ia-seed]');
  const seedBefore = await page.textContent('[data-ia-r-seed]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1200);
  const seedAfter = await page.textContent('[data-ia-r-seed]');
  const knobs = await page.evaluate(() => ({
    ent: document.querySelector('[id$="-knob-ent"]') !== null,
    mem: document.querySelector('[id$="-knob-mem"]') !== null,
    motif: document.querySelector('[id$="-motif-pointer"]') !== null,
  }));
  check('keyboard new seed re-derives', seedBefore !== seedAfter && /^[0-9A-F]{4}$/.test(seedAfter), `${seedBefore} -> ${seedAfter}`);
  check('set-point knobs and motif pointer exist', knobs.ent && knobs.mem && knobs.motif);
  await page.close();
}

// ---------- URL seed ----------
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(BASE + '/lab/inside-audbhida/?seed=73F2');
  await page.waitForSelector('svg.ia-machine[data-profile="wide"]');
  const seed = await page.textContent('[data-ia-r-seed]');
  const marks = await page.evaluate(() => document.querySelectorAll('[id$="-tape"] rect, [id$="-tape"] circle').length);
  check('URL seed honored', seed === '73F2', seed);
  check('tape derives from seed', marks > 20, `${marks} marks`);
  await page.close();
}

// ---------- reduced motion ----------
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(BASE + '/lab/inside-audbhida/');
  await page.waitForSelector('svg.ia-machine[data-profile="wide"]');
  await page.click('[data-ia-run]');
  await page.waitForTimeout(2500);
  const r1 = await page.evaluate(() => ({
    state: document.querySelector('[data-ia-root]').dataset.iaState,
    event: document.querySelector('[data-ia-r-event]').textContent,
    ink: document.querySelectorAll('[data-ia-inkhost] path').length,
  }));
  check('reduced motion: discrete progress', r1.state === 'running' && +r1.event > 0 && r1.ink > 0, JSON.stringify(r1));
  await page.waitForFunction(() => document.querySelector('[data-ia-root]').dataset.iaState === 'idle', null, { timeout: 50000 });
  const r2 = await page.evaluate(() => !!document.querySelector('[id$="-bloom"]'));
  check('reduced motion: completes with bloom', r2);
  await page.close();
}

// ---------- mobile ----------
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.goto(BASE + '/lab/inside-audbhida/');
  await page.waitForSelector('svg.ia-machine[data-profile="compact"]');
  const profiles = await page.evaluate(() => [...document.querySelectorAll('svg.ia-machine')].map(m => m.dataset.profile));
  const regions = await page.evaluate(() => [...document.querySelectorAll('[data-ia-region]')].map(g => g.dataset.iaRegion));
  const touchAction = await page.evaluate(() => getComputedStyle(document.querySelector('.ia-stage')).touchAction);
  check('mobile uses the compact machine', profiles.length === 1 && profiles[0] === 'compact');
  check('compact keeps the conceptual path', ['display','seed','tape','voice','bed'].every(r => regions.includes(r)), regions.join(','));
  check('page scroll stays native', touchAction === 'pan-y', touchAction);
  const w = await page.evaluate(() => document.querySelector('svg.ia-machine').getBoundingClientRect().width);
  check('compact machine fits viewport', w <= 390, `width ${Math.round(w)}`);
  await page.tap('svg.ia-machine[data-profile="compact"]');
  await page.waitForTimeout(1500);
  const running = await page.evaluate(() => document.querySelector('[data-ia-root]').dataset.iaState);
  check('tap starts the run on mobile', running === 'running');
  await page.close();
}

// ---------- lab index preview ----------
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(BASE + '/lab/');
  const plates = await page.locator('.specimen-inside svg.ia-machine').count();
  const controls = await page.locator('.specimen-inside [data-ia-run]').count();
  check('lab index shows a static preview', plates >= 1, `${plates} plates`);
  check('preview has no live controls', controls === 0);
  await page.close();
}

await browser.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
