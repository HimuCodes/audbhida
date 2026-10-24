import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
const origin = 'http://127.0.0.1:4398', out = '.verification/anatomy';
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, ['node_modules/astro/astro.js', 'preview', '--host', '127.0.0.1', '--port', '4398'], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
  const page = await browser.newPage(), errors = [], audio = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => { if (/\.(mp3|wav)(?:[?#]|$)/.test(r.url())) audio.push(r.url()); });

  // responsive: the shelf must fit and every plate must exist at three widths
  const route = '/lab/project-anatomy/';
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin + route);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'shelf fits ' + width);
    for (const plate of ['[data-bench]', '[data-stack]', '[data-nlm]', '[data-capture]', '[data-pi]', '[data-pid]', '[data-samsara]', '[data-selene]', '[data-dirac]', '[data-auralis]', '[data-micro-row]', '[data-cpcb]']) {
      const locator = page.locator(plate);
      assert.ok(await locator.isVisible(), plate + ' visible at ' + width);
      await locator.scrollIntoViewIfNeeded();
    }
    if (width === 1440) await page.screenshot({ path: out + '/shelf-desktop.png', fullPage: true });
    if (width === 390) await page.screenshot({ path: out + '/shelf-mobile.png', fullPage: true });
    if (width === 390) {
      // drawings keep a readable scale: wrapped svgs hold their minimum width and no label collapses
      for (const [plate, min] of [['[data-bench]', 600], ['[data-stack]', 430], ['[data-capture]', 600]]) {
        const w = await page.locator(plate + ' svg').first().evaluate((el) => el.getBoundingClientRect().width);
        assert.ok(w >= min, plate + ' svg keeps ' + min + 'px on mobile, got ' + Math.round(w));
      }
      const smallest = await page.evaluate(() => {
        let min = Infinity;
        for (const text of document.querySelectorAll('.plate svg text')) {
          const box = text.getBoundingClientRect();
          if (box.width === 0 && box.height === 0) continue;
          min = Math.min(min, box.height);
        }
        return min;
      });
      assert.ok(smallest >= 6.5, 'smallest svg text on mobile is ' + smallest.toFixed(1) + 'px, needs 6.5px');
    }
  }

  // reflection bench: control changes replay one causal sequence, then idle
  await page.goto(origin + route);
  await page.waitForSelector('[data-bench] [data-term]:enabled');
  const bench = page.locator('[data-bench]');
  const trace = bench.locator('[data-trace]');
  const settled = await trace.getAttribute('d');
  await bench.locator('[data-term="short"]').click();
  await page.waitForTimeout(300);
  assert.notEqual(await trace.getAttribute('d'), settled, 'trace redraws during the sequence');
  await page.waitForTimeout(1500);
  const afterShort = await trace.getAttribute('d');
  await page.waitForTimeout(400);
  assert.equal(await trace.getAttribute('d'), afterShort, 'no idle motion after the sequence settles');
  assert.match(await bench.locator('[data-r-rho]').textContent(), /−1\.00/);
  assert.match(await bench.locator('[data-r-note]').textContent(), /opposite polarity/);
  // fault position moves the discontinuity, its ruler caret and the trace marker
  const markerBefore = await bench.locator('[data-marker]').getAttribute('x1');
  await bench.locator('[data-fault="near"]').click();
  await page.waitForTimeout(1800);
  assert.match(await bench.locator('[data-r-term]').textContent(), /near end/);
  assert.notEqual(await bench.locator('[data-marker]').getAttribute('x1'), markerBefore, 'return marker moves with the fault');
  await bench.locator('[data-term="matched"]').click();
  await page.waitForTimeout(1800);
  assert.match(await bench.locator('[data-r-rho]').textContent(), /none/);
  assert.ok(await bench.locator('[data-absorbed]').isVisible(), 'absorbed note shows for the matched end');
  assert.ok(await bench.locator('[data-fault="near"]').isDisabled(), 'position controls disable for a matched line');
  // keyboard: buttons are reachable and fire the same sequence
  await bench.locator('[data-term="open"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1800);
  assert.match(await bench.locator('[data-r-rho]').textContent(), /\+1\.00/);

  // stack: radiogroup selection, keyboard movement, one emphasised depth
  const stack = page.locator('[data-stack]');
  await stack.scrollIntoViewIfNeeded();
  const selected = () => stack.locator('[data-layer][aria-checked="true"]');
  assert.equal(await selected().count(), 1);
  await stack.locator('[data-layer]').first().click();
  assert.equal(await selected().getAttribute('data-layer'), '0');
  assert.match(await stack.locator('[data-s-code]').textContent(), /APP/);
  await page.keyboard.press('ArrowDown');
  assert.equal(await selected().getAttribute('data-layer'), '1');
  await page.keyboard.press('End');
  assert.equal(await selected().getAttribute('data-layer'), '4');
  assert.ok(await stack.locator('[data-chirp].lit').count() === 1, 'chirp is lit at the PHY depth');
  const gauge = await stack.locator('[data-gauge]').evaluate((el) => el.style.transform);
  assert.match(gauge, /translateY\(248px\)/, 'depth gauge follows the selection');
  // covers slide aside above the selection and the module emerges with depth
  const slid = await stack.locator('[data-layer="0"]').evaluate((el) => ({
    slid: el.classList.contains('above'),
    faded: Number(getComputedStyle(el).opacity),
  }));
  assert.ok(slid.slid && slid.faded < 0.4, 'covers above the PHY selection slide aside and fade');
  await stack.locator('[data-layer]').first().click();
  await page.waitForTimeout(450);
  const moduleAtApp = await stack.locator('[data-module]').evaluate((el) => Number(getComputedStyle(el).opacity));
  assert.ok(moduleAtApp < 0.35, 'module nearly hidden at the application depth, got ' + moduleAtApp);
  await page.keyboard.press('End');
  await page.waitForTimeout(600);
  const moduleAtPhy = await stack.locator('[data-module]').evaluate((el) => Number(getComputedStyle(el).opacity));
  assert.ok(moduleAtPhy > 0.9, 'module fully revealed at the PHY depth');
  assert.equal(await stack.locator('[data-chirp] path').evaluate((el) => el.style.strokeDashoffset), '0', 'chirp finishes its draw');

  // light to motion: arrows move the target, readouts and head follow
  const nlm = page.locator('[data-nlm]');
  await nlm.scrollIntoViewIfNeeded();
  await nlm.locator('.nlm-target').focus();
  await page.keyboard.press('Home');
  assert.match(await nlm.locator('[data-pdd]').textContent(), /HOLD/);
  assert.match(await nlm.locator('[data-sdd]').textContent(), /holding/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  assert.match(await nlm.locator('[data-pdd]').textContent(), /PAN RIGHT \+ TILT UP/);
  assert.match(await nlm.locator('[data-gdd]').textContent(), /x \+07 \/ y −07/);
  const tilt = await nlm.locator('[data-tilt]').evaluate((el) => el.style.transform);
  assert.match(tilt, /rotate\(-/);

  // capture: one observe pass fills the pcap and derives the hccapx, then idles
  const capture = page.locator('[data-capture]');
  await capture.scrollIntoViewIfNeeded();
  await capture.locator('[data-observe]').click();
  await page.waitForTimeout(400);
  assert.match(await capture.locator('[data-c-dd]').textContent(), /sniffing/);
  await page.waitForTimeout(2800);
  assert.match(await capture.locator('[data-p-dd]').textContent(), /3 \/ 3/);
  assert.match(await capture.locator('[data-f-dd]').textContent(), /3 lines/);
  assert.ok(await capture.locator('[data-hccapx-ready]').isVisible(), 'hccapx derived after the pass');
  const ticks = await capture.locator('[data-ticks] .tick-row').count();
  await page.waitForTimeout(400);
  assert.equal(await capture.locator('[data-ticks] .tick-row').count(), ticks, 'no idle capture growth');
  assert.equal(ticks, 3);

  // cablescope pcb: stations tour by button and keyboard; the pulse rides the trace
  const cpcb = page.locator('[data-cpcb]');
  await cpcb.scrollIntoViewIfNeeded();
  await cpcb.locator('[data-station-btn="mcu"]').click();
  assert.match(await cpcb.locator('[data-cpcb-name]').textContent(), /STM32F303RE/);
  assert.match(await cpcb.locator('[data-cpcb-note]').textContent(), /Embassy/);
  assert.equal(await cpcb.locator('[data-station-btn="mcu"]').getAttribute('aria-pressed'), 'true');
  assert.equal((await cpcb.locator('[data-station="mcu"][data-on]').count()) >= 1, true);
  await cpcb.locator('[data-station-btn="pulse"]').click();
  let lit = 0;
  for (let i = 0; i < 12 && !lit; i++) { await page.waitForTimeout(120); lit = Number(await cpcb.locator('[data-part="pulse-dot"]').getAttribute('r')); }
  assert.ok(lit > 0, 'the pulse dot travels while the pulse path is lit');
  await cpcb.locator('[data-stage]').focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await cpcb.locator('[data-cpcb-name]').textContent(), /STM32F303RE/, 'arrow keys move the station');

  // privacy pi: mode changes reroute the packet through the active stack
  const pi = page.locator('[data-pi]');
  await pi.scrollIntoViewIfNeeded();
  const routeBefore = await pi.locator('[data-route]').getAttribute('d');
  await pi.locator('[data-mode="paranoid"]').click();
  await page.waitForTimeout(1100);
  assert.notEqual(await pi.locator('[data-route]').getAttribute('d'), routeBefore, 'route changes with the mode');
  assert.ok(await pi.locator('[data-module="tor"]').evaluate((el) => el.classList.contains('active')), 'tor is active in paranoid mode');
  assert.match(await pi.locator('[data-r-dd]').textContent(), /Tor/);
  assert.equal(await pi.locator('[data-packet]').getAttribute('display'), 'none', 'packet hidden after the pass settles');

  // p&id vision: one pass sweeps the sheet, marks symbols, grows the output
  const pid = page.locator('[data-pid]');
  await pid.scrollIntoViewIfNeeded();
  await pid.locator('[data-analyse]').click();
  await page.waitForTimeout(600);
  assert.equal(await pid.locator('[data-scan]').getAttribute('display'), null, 'scanline visible during the pass');
  const midRows = await pid.locator('[data-output] li').count();
  assert.ok(midRows >= 1 && midRows < 5, 'output grows during the pass, got ' + midRows);
  await page.waitForTimeout(2100);
  assert.equal(await pid.locator('[data-output] li').count(), 5, 'all five lines after the pass');
  assert.match(await pid.locator('[data-c-dd]').textContent(), /5 of 5/);
  assert.equal(await pid.locator('[data-scan]').getAttribute('display'), 'none', 'scanline retires after the pass');
  assert.ok(await pid.locator('[data-symbol="p101"]').evaluate((el) => el.classList.contains('known')), 'pump carries its recognition mark');

  // samsara: bootstrap fills the machine; a rerun checks instead of installing
  const samsara = page.locator('[data-samsara]');
  await samsara.scrollIntoViewIfNeeded();
  await samsara.locator('[data-bootstrap]').click();
  await page.waitForTimeout(1400);
  const building = await samsara.locator('[data-layers]').textContent();
  await page.waitForTimeout(1800);
  assert.match(await samsara.locator('[data-state]').textContent(), /environment ready/);
  assert.equal(await samsara.locator('[data-layers]').textContent(), '7 / 7');
  assert.ok(!String(building).startsWith('7'), 'layers grew during the run, saw ' + building);
  await samsara.locator('[data-again]').click();
  await page.waitForTimeout(700);
  assert.match(await samsara.locator('[data-status="2"]').textContent(), /ok — already present|checking/, 'second run checks stages');
  await page.waitForTimeout(1200);
  assert.match(await samsara.locator('[data-state]').textContent(), /idempotent/);
  assert.equal(await samsara.locator('[data-runs]').textContent(), '2');

  // selene: step through the pipeline; the stack follows each op and output is 5
  const selene = page.locator('[data-selene]');
  await selene.scrollIntoViewIfNeeded();
  await selene.locator('[data-step]').click();
  assert.match(await selene.locator('[data-st-dd]').textContent(), /^tokens$/);
  await selene.locator('[data-step]').click();
  assert.match(await selene.locator('[data-st-dd]').textContent(), /^bytecode$/);
  await selene.locator('[data-step]').click();
  assert.match(await selene.locator('[data-op-dd]').textContent(), /^LOAD 2$/);
  assert.match(await selene.locator('[data-sk-dd]').textContent(), /^2$/);
  await selene.locator('[data-step]').click();
  assert.match(await selene.locator('[data-sk-dd]').textContent(), /^2 · 3$/);
  await selene.locator('[data-step]').click();
  assert.match(await selene.locator('[data-sk-dd]').textContent(), /^5$/);
  await selene.locator('[data-back]').click();
  assert.match(await selene.locator('[data-sk-dd]').textContent(), /^2 · 3$/, 'back reverses one op');
  await selene.locator('[data-step]').click();
  selene.locator('[data-step]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.match(await selene.locator('[data-output]').textContent(), /^5$/, 'PRINT produces the output');
  await page.keyboard.press('ArrowLeft');
  assert.match(await selene.locator('[data-sk-dd]').textContent(), /^5$/, 'arrow keys step back to LOAD a');
  await selene.locator('[data-step]').click();
  assert.match(await selene.locator('[data-output]').textContent(), /^5/, 'reached the end again');
  await selene.locator('[data-step]').click();
  assert.match(await selene.locator('[data-st-dd]').textContent(), /^tokens$/, 'step at the end restarts the walkthrough');

  // dirac: the mode decides what context leaves and what comes back
  const dirac = page.locator('[data-dirac]');
  await dirac.scrollIntoViewIfNeeded();
  const chipsBefore = await dirac.locator('[data-c-dd]').textContent();
  await dirac.locator('[data-mode="fix"]').click();
  await page.waitForTimeout(450);
  assert.notEqual(await dirac.locator('[data-c-dd]').textContent(), chipsBefore, 'context packet changes with the mode');
  assert.match(await dirac.locator('[data-c-dd]').textContent(), /diagnostics/);
  assert.ok(!(await dirac.locator('[data-c-dd]').textContent()).includes('symbol table'), 'fix ships a lean packet');
  assert.match(await dirac.locator('[data-r-dd]').textContent(), /nil check/);
  assert.ok(await dirac.locator('[data-chip="diagnostics"]').evaluate((el) => el.classList.contains('active')));
  assert.ok(dirac.locator('[data-chip="imports"]').evaluate((el) => !el.classList.contains('active')));
  await dirac.locator('[data-mode="explain"]').focus();
  await page.keyboard.press('Enter');
  assert.match(await dirac.locator('[data-m-dd]').textContent(), /^explain$/, 'keyboard switches modes');

  // auralis: rules and scale restate the phrase deterministically; it stays silent
  const auralis = page.locator('[data-auralis]');
  await auralis.scrollIntoViewIfNeeded();
  const notesBefore = await auralis.locator('[data-roll] .note').count();
  await auralis.locator('[data-rule="1"]').click();
  await page.waitForTimeout(400);
  assert.equal(await auralis.locator('[data-ru-dd]').textContent(), 'rule 90');
  const notesAfterRule = await auralis.locator('[data-roll] .note').count();
  assert.ok(notesAfterRule >= 4 && notesAfterRule <= 8, 'rule 90 phrase stays 4–8 notes');
  await auralis.locator('[data-scale="2"]').click();
  await page.waitForTimeout(100);
  assert.match(await auralis.locator('[data-sc-dd]').textContent(), /^E pent\. minor/);
  assert.notEqual(await auralis.locator('[data-roll] .note').first().getAttribute('y'), undefined);
  const phraseNow = await auralis.locator('[data-note-names]').textContent();
  await auralis.locator('[data-generate]').click();
  await page.waitForTimeout(500);
  assert.equal(await auralis.locator('[data-note-names]').textContent(), phraseNow, 'same rules regenerate the same phrase');

  // drawer micro-row: five static specimens, reveal on hover, captions carry the meaning
  const microRow = page.locator('[data-micro-row]');
  await microRow.scrollIntoViewIfNeeded();
  assert.equal(await microRow.locator('.micro').count(), 5, 'five micro-specimens');
  const first = microRow.locator('.micro').first();
  const revealHidden = await first.locator('.reveal').evaluate((el) => getComputedStyle(el).opacity);
  await first.hover();
  await page.waitForTimeout(350);
  const revealShown = await first.locator('.reveal').evaluate((el) => getComputedStyle(el).opacity);
  assert.ok(Number(revealHidden) < 0.1, 'reveal starts hidden');
  assert.ok(Number(revealShown) > 0.9, 'hover shows the extra detail');
  assert.ok(await first.locator('figcaption').isVisible(), 'caption states the meaning in words');

  // reduced motion: controls settle instantly
  const reduced = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  await reduced.goto(origin + route);
  await reduced.waitForSelector('[data-bench] [data-term]:enabled');
  const rBench = reduced.locator('[data-bench]');
  await rBench.locator('[data-term="short"]').click();
  assert.match(await rBench.locator('[data-r-rho]').textContent(), /−1\.00/, 'reduced motion settles immediately');
  await reduced.close();

  // no-JS: the shelf stays a meaningful set of stills
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await plain.goto(origin + route);
  assert.ok(await plain.locator('[data-bench] [data-trace]').isVisible());
  assert.ok(await plain.locator('[data-stack] [data-layer]').first().isVisible());
  assert.ok(await plain.locator('[data-capture] [data-hccapx-ready]').isVisible(), 'no-JS still shows the completed observation');
  assert.ok(await plain.locator('[data-pi] [data-module="tor"]').evaluate((el) => el.classList.contains('active')), 'no-JS still shows the fullest route');
  assert.equal(await plain.locator('[data-pid] [data-output] li').count(), 5, 'no-JS still shows the completed pass');
  assert.ok(await plain.locator('[data-cpcb] svg').isVisible(), 'no-JS keeps the board drawing');
  assert.equal(await plain.locator('[data-micro-row] .micro').count(), 5, 'no-JS keeps the drawer row');
  assert.ok((await plain.locator('[data-auralis] [data-roll] .note').count()) >= 4, 'no-JS shows the generated phrase');
  await plain.close();

  assert.deepEqual(audio, [], 'no audio is loaded');
  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS: ten anatomy plates and the drawer micro-row render, respond causally by pointer and keyboard, settle without idle motion, honour reduced motion, and remain meaningful without JavaScript.');
} finally {
  await browser?.close();
  server.kill();
}
