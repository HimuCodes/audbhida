import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
const before = process.argv.includes('--before');
const pilots = process.argv.includes('--pilots');
const origin = 'http://127.0.0.1:4403';
const out = `.verification/project-svgs/${before ? 'before' : 'after'}`;
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, ['node_modules/astro/astro.js', 'preview', '--host', '127.0.0.1', '--port', '4403'], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(r => setTimeout(r, 200)); }
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
  const page = await browser.newPage(), errors = [], audio = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/\.(mp3|wav|ogg)(?:[?#]|$)/.test(r.url())) audio.push(r.url()); });
  const ids = before || !pilots ? ['cablescope', 'nirvanagni', 'lorapwn', 'slipper-zero'] : ['cablescope', 'nirvanagni'];
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const id of ids) {
      await page.goto(origin + '/made/' + id + '/');
      await page.evaluate(() => document.fonts.ready);
      // Keep the site's fixed viewport veil out of isolated figure captures.
      await page.addStyleTag({content:'.viewport-focus{display:none!important}'});
      const figure = page.locator('.artifact').first();
      await figure.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} fits ${width}`);
      if (!before) assert.equal(await page.locator('.artifact').count(), 1, `${id} has one artifact`);
      await figure.screenshot({ path: `${out}/${id}-${width}.png` });
    }
  }
  if (before) { console.log('Captured the main-branch SVG baseline at four widths.'); }
  else {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(origin + '/made/cablescope/');
    const bench = page.locator('[data-bench]');
    await bench.scrollIntoViewIfNeeded();
    await bench.locator('[data-term="short"]').focus(); await page.keyboard.press('Enter');
    await page.waitForTimeout(1700);
    assert.match(await bench.locator('[data-r-rho]').textContent(), /−1.00/);
    const end = await bench.locator('[data-marker]').getAttribute('x1');
    await bench.locator('[data-fault="near"]').click(); await page.waitForTimeout(1700);
    assert.ok(Number(await bench.locator('[data-marker]').getAttribute('x1')) < Number(end));
    await bench.locator('[data-term="matched"]').click();
    assert.ok(await bench.locator('[data-fault="near"]').isDisabled());
    assert.equal(await bench.locator('[data-marker]').getAttribute('display'), 'none');
    await bench.locator('[data-term="open"]').click();
    await bench.locator('[data-replay]').click();
    await page.waitForTimeout(500);
    await bench.screenshot({path:`${out}/cablescope-in-flight.png`});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(() => document.querySelector('[data-bench]')?.getAttribute('data-animation') === 'settled');
    await bench.locator('[data-term="resistance"]').click();
    assert.match(await bench.locator('[data-r-rho]').textContent(), /\+0.50/);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await bench.locator('[data-replay]').click();
    await page.evaluate(() => { Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal(await bench.getAttribute('data-animation'), 'settled');
    await page.goto(origin+'/made/nirvanagni/');
    if (await page.locator('[data-nlm]').count()) {
      const nlm=page.locator('[data-nlm]');await nlm.scrollIntoViewIfNeeded();
      await nlm.locator('.nlm-target').focus();await page.keyboard.press('Home');
      assert.match(await nlm.locator('[data-pdd]').textContent(),/HOLD/);
      const pan=await nlm.locator('[data-pan]').textContent();
      await page.waitForTimeout(240);
      assert.equal(await nlm.locator('[data-pan]').textContent(),pan,'held axis does not drift');
      await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
      assert.match(await nlm.locator('[data-pdd]').textContent(),/PAN RIGHT/);
      await nlm.locator('[data-aim-y]').fill('10');
      assert.match(await nlm.locator('[data-pdd]').textContent(),/TILT UP/);
      await page.waitForTimeout(240);
      await nlm.screenshot({path:`${out}/nirvanagni-command.png`});
      assert.equal(await nlm.locator('.nlm-field').evaluate(el=>getComputedStyle(el).touchAction),'pan-y');
      assert.equal(await nlm.locator('.nlm-target').evaluate(el=>getComputedStyle(el).touchAction),'none');
    }
    const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await plain.goto(origin+'/made/cablescope/');
    assert.ok(await plain.locator('[data-bench] [data-trace]').isVisible());
    assert.ok(await plain.locator('[data-term="open"]').isDisabled());
    await plain.goto(origin+'/made/nirvanagni/');
    assert.ok(await plain.locator('[data-nlm] [data-aim-x]').isDisabled());
    assert.match(await plain.locator('[data-pdd]').textContent(),/PAN RIGHT \+ TILT UP/);
    await plain.close();
    if(!pilots){
      await page.goto(origin+'/made/lorapwn/');
      const radio=page.locator('[data-stack]');await radio.scrollIntoViewIfNeeded();
      await radio.locator('[data-depth]').selectOption('3');
      assert.match(await radio.locator('[data-s-code]').textContent(),/HAL/);
      await radio.locator('[data-sf="7"]').focus();await page.keyboard.press('Enter');
      assert.equal(await radio.locator('[data-symbol-time]').textContent(),'1.024 ms');
      await radio.locator('[data-sf="8"]').click();
      assert.equal(await radio.locator('[data-symbol-time]').textContent(),'2.048 ms');
      await page.goto(origin+'/made/slipper-zero/');
      const capture=page.locator('[data-capture]');await capture.scrollIntoViewIfNeeded();
      await capture.locator('[data-omit]').check();await page.waitForTimeout(2800);
      assert.match(await capture.locator('[data-handshake]').textContent(),/incomplete/);
      assert.equal(await capture.locator('.packet-log .captured').count(),3);
      await capture.locator('[data-omit]').uncheck();await page.waitForTimeout(2800);
      assert.match(await capture.locator('[data-handshake]').textContent(),/M1 \+ M2/);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(audio,[]);
    console.log('PASS: SVG pilots, responsive composition, causal controls, keyboard, reduced motion, hidden-tab settlement and no-JS.');
  }
} finally { await browser?.close(); server.kill(); }
