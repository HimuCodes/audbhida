import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const before = process.argv.includes('--before');
const pilots = process.argv.includes('--pilots');
const gallery = process.argv.includes('--gallery');
if(!before&&!gallery){await import('./verify-unified-projects.mjs');process.exit(0);}
const origin = 'http://127.0.0.1:4403';
const out = `.verification/project-svgs/${before ? 'before' : 'after'}`;
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, ['node_modules/astro/astro.js', gallery ? 'dev' : 'preview', '--host', '127.0.0.1', '--port', '4403'], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(r => setTimeout(r, 200)); }
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
  const page = await browser.newPage(), errors = [], audio = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/\.(mp3|wav|ogg)(?:[?#]|$)/.test(r.url())) audio.push(r.url()); });
  const ids = before || !pilots ? ['cablescope', 'nirvanagni', 'lorapwn', 'slipper-zero','ginti'] : ['cablescope', 'nirvanagni'];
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
      if(id==='cablescope'||id==='nirvanagni')assert.equal(await page.locator('.project-flow li').count(),5,'project system explanation remains');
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
    const blocked=await browser.newPage({viewport:{width:390,height:844}});
    await blocked.route('**/*',route=>route.request().resourceType()==='script'?route.abort():route.continue());
    await blocked.goto(origin+'/made/cablescope/');
    assert.ok(await blocked.locator('[data-trace]').isVisible(),'blocked enhancement retains the drawn explanation');
    assert.equal(await blocked.locator('[data-bench] button:enabled').count(),0,'failed initialization leaves controls disabled');
    await blocked.close();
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
      await page.goto(origin+'/sound/');
      const auralis=page.locator('[data-auralis]');await auralis.scrollIntoViewIfNeeded();
      await auralis.locator('[data-rule]').focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
      assert.equal(await auralis.locator('[data-rule]').inputValue(),'1','rhythm is keyboard-selectable');
      assert.equal(await auralis.locator('[data-note-step]').count(),2);
      assert.equal(await auralis.locator('[data-onset].on').count(),2);
      await auralis.locator('[data-onset="10"]').click();
      assert.equal(await auralis.locator('[data-note-step="10"]').getAttribute('class'),'note chosen');
      await auralis.locator('[data-scale]').selectOption('1');
      assert.equal(await auralis.locator('[data-note-step]').count(),2,'scale changes pitch without adding onsets');
      await page.addStyleTag({content:'.viewport-focus{display:none!important}'});
      await auralis.screenshot({path:`${out}/auralis-selected.png`});
      if(!gallery){assert.equal((await page.request.get(origin+'/lab/project-anatomy/')).status(),404,'review gallery is absent in production');}
    }
    if(gallery){
      await page.goto(origin+'/lab/project-anatomy/');
      await page.waitForSelector('[data-pi] button:enabled');
      assert.equal(await page.locator('.plate').count(),10);
      for(const width of [1440,768,390,320]){
        await page.setViewportSize({width,height:1000});
        await page.addStyleTag({content:'.viewport-focus{display:none!important}'});
        for(const id of ['privacy-pi','pid-vision','samsara','selene','dirac','auralis']){
          const figure=page.locator(`#${id} .plate`);await figure.scrollIntoViewIfNeeded();
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`gallery ${id} fits ${width}`);
          await figure.screenshot({path:`${out}/${id}-${width}.png`});
        }
      }
      await page.setViewportSize({width:1280,height:1000});
      const pi=page.locator('[data-pi]');await pi.scrollIntoViewIfNeeded();
      await pi.locator('[data-mode="paranoid"]').focus();await page.keyboard.press('Enter');
      assert.match(await pi.locator('[data-traffic]').textContent(),/PrivoxyTor/);
      assert.ok(!(await pi.locator('[data-traffic]').textContent()).includes('Pi-hole'));
      const pid=page.locator('[data-pid]');await pid.scrollIntoViewIfNeeded();
      await pid.locator('[data-analyse]').click();await page.waitForTimeout(2400);
      assert.equal(await pid.locator('[data-link].known').count(),5);
      await pid.locator('[data-output-link="pump-valve"]').focus();
      assert.ok(await pid.locator('[data-link="pump-valve"]').evaluate(el=>el.classList.contains('selected')));
      const samsara=page.locator('[data-samsara]');await samsara.scrollIntoViewIfNeeded();
      await samsara.locator('[data-again]').click();await page.waitForTimeout(300);
      assert.equal(await samsara.locator('[data-layers]').textContent(),'7 / 7','rerun preserves installed layers');
      await page.waitForTimeout(1400);assert.match(await samsara.locator('[data-state]').textContent(),/idempotent/);
      await samsara.locator('[data-again]').click();await page.waitForTimeout(1700);
      assert.equal(await samsara.locator('[data-runs]').textContent(),'3');
      const selene=page.locator('[data-selene]');await selene.scrollIntoViewIfNeeded();
      await selene.locator('[data-step]').click();
      for(let i=0;i<2;i++)await selene.locator('[data-step]').click();
      assert.equal(await selene.locator('[data-stage="parser"]').getAttribute('class'),'current');
      for(let i=0;i<4;i++)await selene.locator('[data-step]').click();
      assert.equal(await selene.locator('[data-output]').textContent(),'hello, world!');
      const dirac=page.locator('[data-dirac]');await dirac.scrollIntoViewIfNeeded();
      await dirac.locator('[data-mode="hover"]').click();await page.waitForTimeout(800);
      assert.equal(await dirac.locator('[data-context].included').count(),2);
      assert.match(await dirac.locator('[data-method]').textContent(),/textDocument\/hover/);
      assert.match(await dirac.locator('[data-response]').textContent(),/greeting/);
      const plainGallery=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
      await plainGallery.goto(origin+'/lab/project-anatomy/');
      assert.equal(await plainGallery.locator('.plate').count(),10);
      assert.equal(await plainGallery.locator('.plate button:enabled,.plate input:enabled,.plate select:enabled').count(),0);
      assert.equal(await plainGallery.locator('[data-pi] [data-r-mode]').textContent(),'standard');
      assert.match(await plainGallery.locator('[data-pi] [data-services]').textContent(),/Pi-hole · Unbound/);
      assert.equal(await plainGallery.locator('[data-auralis] [data-note-step]').count(),await plainGallery.locator('[data-auralis] [data-onset].on').count());
      await plainGallery.close();
      if(process.env.ANATOMY_SKILL){
        const {LINE_ENDS}=await import(pathToFileURL(process.env.ANATOMY_SKILL+'/scripts/line-ends.mjs').href);
        const mechanical={
          cablescope:'.cable-view .core,.cable-view .ruler,.cable-view .braid',
          nirvanagni:'.head-view .ring',lorapwn:'.cutaway .support',
          'slipper-zero':'.output-wire','privacy-pi':'.network-lane .route',
          'pid-vision':'.connection',samsara:'.workstation path.case',selene:'.tree-line',
          dirac:'.request-wire,.return-wire',
        };
        await page.setViewportSize({width:1280,height:1000});
        for(const [id,selector]of Object.entries(mechanical)){
          const figure=page.locator(`#${id} .plate`);await figure.scrollIntoViewIfNeeded();
          await figure.locator(selector).evaluateAll(els=>els.forEach(el=>el.classList.add('iso-line')));
          const check=await page.evaluate(({source,id})=>{
            const run=Function('return ('+source+')')();
            return run({select:'#'+id+' .plate',show:true});
          },{source:LINE_ENDS,id});
          await figure.screenshot({path:`${out}/${id}-line-ends.png`});
          await page.locator('[data-line-ends]').evaluateAll(els=>els.forEach(el=>el.remove()));
          assert.ok(check.lines>0,`${id} checks physical connectors`);
          assert.equal(check.problems.length,0,`${id} line ends: ${JSON.stringify(check.problems)}`);
        }
      }
      // Four-times raster close-ups of each mechanism, separate from page chrome.
      const detail=await browser.newPage({viewport:{width:960,height:900},deviceScaleFactor:4});
      await detail.goto(origin+'/lab/project-anatomy/');
      await detail.addStyleTag({content:'.viewport-focus{display:none!important}'});
      for(const [id,selector]of Object.entries({cablescope:'.cable-row',nirvanagni:'.head-view',lorapwn:'.cutaway','slipper-zero':'.air-view','privacy-pi':'.network-lane','pid-vision':'.pid-sheet',samsara:'.workstation',selene:'.call-tree',dirac:'.bridge-drawing',auralis:'.phrase-sheet'})){
        await detail.locator(`#${id} ${selector}`).first().screenshot({path:`${out}/${id}-4x.png`});
      }
      await detail.close();
    }
    // Trusted touch input: target drag works, a vertical swipe on blank field scrolls.
    const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await phone.goto(origin+'/made/nirvanagni/');
    const phoneField=phone.locator('.nlm-field');await phoneField.scrollIntoViewIfNeeded();
    const fieldBox=await phoneField.boundingBox();
    await phone.touchscreen.tap(fieldBox.x+fieldBox.width*.2,fieldBox.y+fieldBox.height*.7);
    assert.match(await phone.locator('[data-pdd]').textContent(),/PAN LEFT/);
    const targetBox=await phone.locator('.nlm-target').boundingBox(),cdp=await phone.context().newCDPSession(phone);
    const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    await touch('touchStart',targetBox.x+22,targetBox.y+22);
    await touch('touchMove',fieldBox.x+fieldBox.width*.8,fieldBox.y+fieldBox.height*.3);await touch('touchEnd',0,0);
    assert.match(await phone.locator('[data-pdd]').textContent(),/PAN RIGHT/);
    await phoneField.scrollIntoViewIfNeeded();const blank=await phoneField.boundingBox();const scrollBefore=await phone.evaluate(()=>scrollY);
    await touch('touchStart',blank.x+12,blank.y+blank.height-25);
    for(let i=1;i<=4;i++){await touch('touchMove',blank.x+12,blank.y+blank.height-25-i*25);await phone.waitForTimeout(35);}
    await touch('touchEnd',0,0);await phone.waitForTimeout(250);
    assert.ok(await phone.evaluate(()=>scrollY)>scrollBefore,'blank camera field keeps native touch scroll');
    await phone.close();
    // Dispose during a running sequence: pending callbacks must not touch its DOM.
    await page.goto(origin+'/made/cablescope/');await page.locator('[data-bench]').scrollIntoViewIfNeeded();
    await page.locator('[data-replay]').click();
    await page.evaluate(()=>document.dispatchEvent(Object.assign(new Event('astro:before-swap'),{
      newDocument:document.implementation.createHTMLDocument('next'),
      viewTransition:{finished:Promise.resolve()},to:new URL('/made/',location.origin),navigationType:'push',
    })));
    const disposedTrace=await page.locator('[data-trace]').getAttribute('d');
    await page.waitForTimeout(200);assert.equal(await page.locator('[data-trace]').getAttribute('d'),disposedTrace);
    await page.goto(origin+'/made/nirvanagni/');await page.goto(origin+'/made/cablescope/');
    await page.locator('[data-bench]').scrollIntoViewIfNeeded();await page.locator('[data-term="short"]').click();
    assert.match(await page.locator('[data-r-rho]').textContent(),/−1.00/,'new mount responds after disposal');
    assert.deepEqual(errors,[]);assert.deepEqual(audio,[]);
    console.log(`PASS: ${gallery?'all ten SVGs in development':'integrated project SVGs'}, responsive composition, causal controls, keyboard, reduced motion, hidden-tab settlement, disposal and no-JS.`);
  }
} finally { await browser?.close(); server.kill(); }
