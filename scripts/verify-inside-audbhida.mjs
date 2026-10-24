import { chromium } from 'playwright';
const BASE = 'http://127.0.0.1:4321';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };

const browser = await chromium.launch();

// ---------- desktop full run ----------
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(BASE + '/lab/inside-audbhida/');
  await page.waitForSelector('svg.ia-machine[data-profile="wide"]');
  const compactHidden = await page.locator('.ia-plate-compact svg').isHidden();
  check('desktop uses wide machine', compactHidden);
  await page.click('[data-ia-run]');
  // sample dot/tape for 12s at 80ms
  let dotVisible = 0, tapeMoved = false, struckSeen = 0, growthSamples = new Set();
  for (let i = 0; i < 150; i++) {
    const s = await page.evaluate(() => {
      const svg = document.querySelector('svg.ia-machine[data-profile="wide"]');
      const dot = svg.querySelector('[id$="-dot"]');
      const tape = svg.querySelector('[id$="-tape"]');
      return {
        dot: dot.getAttribute('opacity'),
        tape: (tape.getAttribute('transform') || '').match(/-?[\d.]+/)?.[0],
        struck: svg.querySelectorAll('.ia-struck').length,
        growth: document.querySelector('[data-ia-r-growth]').textContent,
        state: document.querySelector('[data-ia-root]').dataset.iaState,
      };
    });
    if (s.dot === '1') dotVisible++;
    if (s.tape && Math.abs(+s.tape) > 1) tapeMoved = true;
    struckSeen = Math.max(struckSeen, s.struck);
    growthSamples.add(s.growth);
    if (s.state !== 'running' && i > 20) break;
    await page.waitForTimeout(80);
  }
  check('traveling pulse appears during run', dotVisible > 20, `visible frames: ${dotVisible}`);
  check('tape advances', tapeMoved);
  check('resonators strike', struckSeen >= 1, `max struck: ${struckSeen}`);
  check('growth counter climbs', growthSamples.size > 5, `${growthSamples.size} distinct values`);
  // wait for completion (bloom + idle)
  await page.waitForFunction(() => document.querySelector('[data-ia-root]').dataset.iaState === 'idle', null, { timeout: 40000 });
  const fin = await page.evaluate(() => {
    const svg = document.querySelector('svg.ia-machine[data-profile="wide"]');
    return {
      bloom: !!svg.querySelector('[id$="-bloom"]'),
      growth: document.querySelector('[data-ia-r-growth]').textContent,
      status: document.querySelector('[data-ia-status]').textContent,
      inkPaths: svg.querySelectorAll('[data-ia-inkhost] path').length,
    };
  });
  check('closing bloom opens', fin.bloom);
  check('completion announced', /complete/.test(fin.status), fin.status);
  check('ink accumulated', fin.inkPaths > 40, `${fin.inkPaths} paths, growth ${fin.growth}`);

  // keyboard: regions focusable, seed via keyboard, run via keyboard
  let regionFocused = null;
  for (let i = 0; i < 12 && !regionFocused; i++) {
    await page.keyboard.press('Tab');
    regionFocused = await page.evaluate(() => document.activeElement.dataset?.iaRegion ? { region: document.activeElement.dataset.iaRegion, label: document.activeElement.getAttribute('aria-label') } : null);
  }
  check('machine regions are keyboard reachable with labels', !!regionFocused, JSON.stringify(regionFocused));
  // seed button via keyboard
  await page.focus('[data-ia-seed]');
  const seedBefore = await page.textContent('[data-ia-r-seed]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1200);
  const seedAfter = await page.textContent('[data-ia-r-seed]');
  check('keyboard new seed changes the register', seedBefore !== seedAfter && /^[0-9A-F]{4}$/.test(seedAfter), `${seedBefore} -> ${seedAfter}`);
  const wheelRot = await page.evaluate(() => !!document.querySelector('.ia-wheel-rot'));
  check('register wheels present after reseed', wheelRot);
  await page.close();
}

// ---------- seed determinism via URL ----------
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(BASE + '/lab/inside-audbhida/?seed=73F2');
  await page.waitForSelector('svg.ia-machine[data-profile="wide"]');
  const seed = await page.textContent('[data-ia-r-seed]');
  const marks = await page.evaluate(() => document.querySelectorAll('svg.ia-machine[data-profile="wide"] [id$="-tape"] rect, svg.ia-machine[data-profile="wide"] [id$="-tape"] circle').length);
  check('URL seed is honored', seed === '73F2', seed);
  check('tape marks derive from seed', marks > 20, `${marks} marks`);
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
    ink: document.querySelectorAll('svg.ia-machine[data-profile="wide"] [data-ia-inkhost] path').length,
  }));
  check('reduced motion: discrete progress without loop', r1.state === 'running' && +r1.event > 0 && r1.ink > 0, JSON.stringify(r1));
  await page.waitForFunction(() => document.querySelector('[data-ia-root]').dataset.iaState === 'idle', null, { timeout: 45000 });
  const r2 = await page.evaluate(() => ({
    bloom: !!document.querySelector('svg.ia-machine[data-profile="wide"] [id$="-bloom"]'),
    growth: document.querySelector('[data-ia-r-growth]').textContent,
  }));
  check('reduced motion: sequence completes with bloom', r2.bloom, `growth ${r2.growth}`);
  await page.close();
}

// ---------- mobile ----------
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.goto(BASE + '/lab/inside-audbhida/');
  await page.waitForSelector('svg.ia-machine[data-profile="compact"]');
  const profiles = await page.evaluate(() => [...document.querySelectorAll('svg.ia-machine')].map(m => m.dataset.profile));
  const touchAction = await page.evaluate(() => getComputedStyle(document.querySelector('.ia-stage')).touchAction);
  check('mobile uses compact machine only', profiles.length === 1 && profiles[0] === 'compact', JSON.stringify(profiles));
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
  const previewPlates = await page.locator('.specimen-inside svg.ia-machine').count();
  const previewControls = await page.locator('.specimen-inside [data-ia-run]').count();
  const link = await page.locator('a[href="/lab/inside-audbhida/"]').first().getAttribute('href');
  check('lab index shows static preview plate', previewPlates >= 1, `${previewPlates} plates`);
  check('preview has no live controls', previewControls === 0);
  check('lab index links the specimen', link === '/lab/inside-audbhida/');
  await page.close();
}

await browser.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
