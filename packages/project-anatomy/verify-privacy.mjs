import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ANATOMY_URL||'http://127.0.0.1:4330',out=new URL('../../.verification/privacy-upgrade/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
const page=await browser.newPage({viewport:{width:1100,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto(base+'/privacy-pi.html');await page.waitForFunction(()=>window.anatomyFigure);
  assert.equal(await page.locator('.component-label').count(),6);
  for(const mode of ['direct','proxy','tor'])for(const query of ['0','1']){
    await page.selectOption('[data-setting=mode]',mode);await page.selectOption('[data-setting=query]',query);
    assert.equal(await page.locator('[data-path=dns-resolve]').getAttribute('opacity'),query==='1'?'0':'0.22');assert.equal(await page.locator('[data-led=resolver]').evaluate(el=>el.classList.contains('on')),query==='0');
    assert.equal(await page.locator('[data-block-stop]').getAttribute('opacity'),query==='1'?'1':'0');assert.match(await page.locator('[data-dns-record]').textContent(),query==='1'?/0.0.0.0/:/203.0.113.42/);
    for(const route of ['direct','proxy','tor'])assert.equal(await page.locator(`[data-path="${route}"]`).getAttribute('opacity'),route===mode?'0.22':'0');
    assert.equal(await page.locator('[data-app-outcome]').textContent(),'separate request complete');assert.equal(await page.locator('[data-led=destination]').evaluate(el=>el.classList.contains('on')),true);
    await page.locator('.drawing>svg').screenshot({path:new URL(`${mode}-${query}.png`,out).pathname.slice(1)});
  }
  await page.selectOption('[data-setting=mode]','tor');await page.selectOption('[data-setting=query]','1');await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-replay]').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>anatomyFigure.state.time>1.25&&anatomyFigure.state.time<1.5);assert.equal(await page.locator('[data-block-stop]').getAttribute('opacity'),'1');assert.equal(await page.locator('[data-led=resolver]').evaluate(el=>el.classList.contains('on')),false);
  await page.waitForFunction(()=>anatomyFigure.state.time>1.65&&anatomyFigure.state.time<2.1);assert.equal(await page.locator('[data-dot=dns-block]').getAttribute('opacity'),'1');await page.locator('.drawing>svg').screenshot({path:new URL('blocked-reply.png',out).pathname.slice(1)});
  await page.waitForFunction(()=>anatomyFigure.state.time>3.4);assert.equal(await page.locator('[data-dot=tor]').getAttribute('opacity'),'1');assert.equal(await page.locator('[data-privacy-step=application]').getAttribute('aria-current'),'step');
  await page.waitForFunction(()=>anatomyFigure.state.time===7);assert.match(await page.locator('[data-status]').textContent(),/DNS blocked.*application request complete/);
  // Inspect retains one SVG and returns keyboard focus.
  await page.locator('[data-inspect]').click();await page.locator('[data-zoom-in]').click();await page.locator('[data-zoom-in]').click();assert.equal(await page.locator('[data-zoom-readout]').textContent(),'200%');await page.locator('[data-pan-stage]').focus();const view=await page.locator('svg').getAttribute('viewBox');await page.keyboard.press('ArrowRight');assert.notEqual(await page.locator('svg').getAttribute('viewBox'),view);await page.keyboard.press('Escape');await page.locator('.drawing>svg').waitFor();assert.equal(await page.locator('[data-inspect]').evaluate(el=>el===document.activeElement),true);
  for(const [width,theme]of [[390,'light'],[320,'dark']]){
    await page.setViewportSize({width,height:1000});await page.goto(`${base}/privacy-pi.html?theme=${theme}`);
    // Capture and verify every active stage with controlled RAF time.
    await page.clock.install();await page.clock.pauseAt(new Date());await page.locator('[data-replay]').click();
    for(let i=0;i<24;i++){await page.clock.runFor(300);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`active labels fit ${width}`);}
    await page.screenshot({path:new URL(`page-${width}-${theme}.png`,out).pathname.slice(1),fullPage:true});
    await page.clock.resume();
  }
  await page.emulateMedia({reducedMotion:'reduce'});await page.selectOption('[data-setting=mode]','proxy');await page.selectOption('[data-setting=query]','1');await page.selectOption('[data-setting=query]','0');await page.selectOption('[data-setting=query]','1');assert.match(await page.locator('[data-dns-record]').textContent(),/ads.garden.example/);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-replay]').click();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!anatomyFigure.state.playing);assert.equal(await page.evaluate(()=>anatomyFigure.state.time),7);
  await page.locator('[data-inspect]').click();await page.evaluate(()=>anatomyFigure.destroy());assert.equal(await page.locator('dialog').evaluate(el=>el.open),false);assert.equal(await page.locator('.drawing>svg').count(),1);
  assert.deepEqual(errors,[]);console.log('Privacy six query/route cases, blocked reply, independent application, keyboard replay, active narrow labels, rapid input, reduced motion and zoom/disposal passed.');
}finally{await browser.close();}
