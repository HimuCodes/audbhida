// Authoring verification only: uses the parent website's Playwright install.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const base=process.env.ANATOMY_URL||'http://127.0.0.1:4330';
const out=new URL('../../.verification/shareable/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
const errors=[],external=[];const context=await browser.newContext();
context.on('page',page=>{page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('file:'))external.push(r.url());});});
const page=await context.newPage();
const ids=['cablescope','privacy-pi','slipper-zero'];
try{
  for(const id of ids){
    for(const width of [1440,768,390,320]){
      await page.setViewportSize({width,height:1000});await page.goto(`${base}/${id}.html`);
      await page.waitForFunction(()=>window.anatomyFigure);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${id} fits ${width}`);
      assert.equal(await page.locator('button:disabled,select:disabled,input:disabled').count(),0);
      assert.ok(await page.locator('.component-label').count()>=4);assert.ok(await page.locator('.component-key strong').count()>=4);
      await page.screenshot({path:new URL(`${id}-${width}.png`,out).pathname.slice(1),fullPage:true});
    }
    await page.setViewportSize({width:1100,height:950});
    for(const theme of ['light','dark']){
      await page.goto(`${base}/${id}.html?theme=${theme}`);
      await page.locator('.drawing>svg').screenshot({path:new URL(`${id}-${theme}.png`,out).pathname.slice(1)});
      await page.locator('[data-play]').focus();await page.keyboard.press('Enter');
      await page.waitForTimeout(1300);assert.ok((await page.evaluate(()=>anatomyFigure.state.time))<3);
      await page.locator('.drawing>svg').screenshot({path:new URL(`${id}-${theme}-active.png`,out).pathname.slice(1)});
      await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!anatomyFigure.state.playing);
      await page.emulateMedia({reducedMotion:'no-preference'});
      if(process.env.ANATOMY_LINES){const {LINE_ENDS}=await import(pathToFileURL(process.env.ANATOMY_LINES));const lines=await page.evaluate(`(${LINE_ENDS})({select:'svg',tolerance:1})`);assert.equal(lines.problems.length,0,JSON.stringify(lines.problems));}
    }
  }
  await page.goto(`${base}/cablescope.html`);await page.selectOption('[data-setting=load]','3');assert.equal(await page.locator('[data-setting=distance]').isDisabled(),true);
  await page.selectOption('[data-setting=load]','1');await page.selectOption('[data-setting=distance]','0.3');
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!anatomyFigure.state.playing&&anatomyFigure.state.time===6);assert.match(await page.locator('[data-status]').textContent(),/recorded/);
  await page.goto(`${base}/slipper-zero.html`);await page.locator('[data-setting=omit]').check();assert.match(await page.locator('[data-status]').textContent(),/no usable/);assert.equal(await page.locator('[data-ready]').getAttribute('opacity'),'.1'.replace(/^\./,'0.'));
  assert.equal(await page.locator('[data-packet-row="3"]').getAttribute('data-state'),'not-received');
  await page.locator('[data-packet-row="0"] summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('[data-packet-row="0"]').getAttribute('open'),'');assert.match(await page.locator('[data-packet-row="0"] dl').textContent(),/0x0080/);
  await page.locator('[data-setting=omit]').uncheck();await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-replay]').click();await page.waitForTimeout(650);
  assert.ok(Number(await page.locator('[data-radio-ring=ap]').getAttribute('opacity'))>0);assert.equal(await page.locator('[data-flight=radio-ap-client]').textContent(),'BEACON');assert.equal(await page.locator('[data-trail=radio-ap-client]').getAttribute('opacity'),'0.75');
  await page.locator('.record-panel').screenshot({path:new URL('slipper-packet-inspector.png',out).pathname.slice(1)});
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!anatomyFigure.state.playing);
  await page.goto(`${base}/privacy-pi.html`);await page.selectOption('[data-setting=mode]','tor');assert.equal(await page.locator('[data-path=direct]').getAttribute('opacity'),'0');assert.equal(await page.locator('[data-path=tor]').getAttribute('opacity'),'0.22');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-replay]').click();await page.waitForTimeout(200);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  const hidden=await page.evaluate(()=>anatomyFigure.state.time);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>anatomyFigure.state.time),hidden);
  await page.evaluate(()=>anatomyFigure.destroy());const destroyed=await page.evaluate(()=>anatomyFigure.state.time);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>anatomyFigure.state.time),destroyed);
  const nojs=await browser.newContext({javaScriptEnabled:false});const fallback=await nojs.newPage();
  for(const id of ids){await fallback.goto(`${base}/${id}.html`);assert.ok(await fallback.locator('button:disabled').count()>0);assert.ok((await fallback.locator('[data-status]').textContent()).length>20);await fallback.goto(`${base}/${id}.svg`);assert.equal(await fallback.locator('parsererror').count(),0);}
  await nojs.close();
  const failureContext=await browser.newContext();await failureContext.addInitScript(()=>{window.IntersectionObserver=class{constructor(){throw new Error('deliberate initialization failure');}};});const failed=await failureContext.newPage();await failed.goto(`${base}/cablescope.html`);assert.equal(await failed.locator('[data-play]').isDisabled(),true);assert.match(await failed.locator('[data-status]').textContent(),/recorded/);await failureContext.close();
  const offline=await browser.newPage();for(const id of ids){await offline.goto(new URL(`dist/${id}.html`,import.meta.url).href);await offline.waitForFunction(()=>window.anatomyFigure);assert.equal(await offline.locator('[data-play]').isEnabled(),true);}await offline.close();
  await page.goto(`${base}/`);await page.waitForTimeout(800);for(const frame of page.frames().slice(1))assert.ok(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const slipperEmbed=page.locator('iframe').nth(2);await slipperEmbed.scrollIntoViewIfNeeded();const embedded=await (await slipperEmbed.elementHandle()).contentFrame();await embedded.waitForFunction(()=>window.anatomyFigure);await page.waitForTimeout(200);
  const closedHeight=await slipperEmbed.evaluate(el=>el.getBoundingClientRect().height);await embedded.locator('[data-packet-row="0"] summary').click();await page.waitForFunction(h=>document.querySelectorAll('iframe')[2].getBoundingClientRect().height>h,closedHeight);
  await embedded.locator('[data-packet-row="0"] summary').click();await page.waitForFunction(h=>document.querySelectorAll('iframe')[2].getBoundingClientRect().height<=h,closedHeight);
  await page.screenshot({path:new URL('gallery.png',out).pathname.slice(1),fullPage:true});
  const detailContext=await browser.newContext({viewport:{width:1100,height:950},deviceScaleFactor:4});const detail=await detailContext.newPage();
  for(const id of ids)for(const theme of ['light','dark']){await detail.goto(`${base}/${id}.html?theme=${theme}`);await detail.locator('.drawing>svg').screenshot({path:new URL(`${id}-${theme}-4x.png`,out).pathname.slice(1)});}await detailContext.close();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('3 figures × 4 widths × 2 themes; keyboard, models/controls, reduced motion, disposal, no-JS, SVG parsing, embeds and offline requests passed.');
}finally{await browser.close();}
