import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';

const preview='[data-memory-preview]',overlay='[data-memory-overlay]';
// The shipping smoke reuses its browser and server. The standalone command
// retains the larger diagnostic matrix for explicit renderer/lifecycle work.
export async function verifyMemoryExpansion(browser,origin,{full=false}={}) {
const context=await browser.newContext({viewport:{width:1280,height:900}});
const restored=async(page,original)=>{
  await page.waitForFunction(url=>location.href===url,original.url);
  await page.waitForFunction(expected=>!document.querySelector('[data-memory-overlay]')&&document.body.getAttribute('data-memory-open')===expected,original.bodyState);
  assert.equal(await page.locator('[inert]').count(),original.inert,'background inert state is restored');
  assert.equal(await page.title(),original.title,'document title is restored');
  const returnedScroll=await page.evaluate(()=>scrollY);
  assert.ok(Math.abs(returnedScroll-original.scroll)<3,`scroll is restored (expected ${original.scroll}, received ${returnedScroll})`);
  assert.ok(await page.locator(preview).evaluate(element=>document.activeElement===element),'focus returns to specimen');
  assert.equal(await page.evaluate(()=>document.querySelector('.page').getAnimations().length),0,'page fade is canceled');
};
// The homepage retains immersive expansion; the Lab now opens the study page.
const prepare=async(page,route='/')=>{
  await page.goto(origin+route);await page.locator(preview).scrollIntoViewIfNeeded();await page.locator(preview).focus();
  return {url:page.url(),title:await page.title(),scroll:await page.evaluate(()=>scrollY),inert:await page.locator('[inert]').count(),bodyState:await page.locator('body').getAttribute('data-memory-open')};
};
try {
  if(full)await mkdir('.verification/memory-expansion',{recursive:true});
  const errors=[];
  if(full) {
  // Pause real Web Animations at their start so interruption is deterministic,
  // regardless of CPU speed or a slow browser runner.
  for(const exit of ['Escape','Back']) {
    const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{const animate=Element.prototype.animate;Element.prototype.animate=function(...args){const animation=animate.apply(this,args);if(this.classList.contains('memory-overlay-frame'))animation.pause();return animation;};});
    const original=await prepare(page);await page.locator(preview).click();await page.waitForSelector(overlay);
    if(exit==='Escape')await page.keyboard.press('Escape');else await page.goBack();
    await restored(page,original);await page.waitForTimeout(750);
    assert.equal(await page.locator(overlay).count(),0,`${exit} cannot finish a canceled opening later`);
    console.log(`PASS ${exit} during expansion restores page, history, scroll and focus`);await page.close();
  }
  // An opening can also be canceled before the destination markup arrives.
  for(const exit of ['Escape','Back']) {
    const page=await context.newPage();let release;const held=new Promise(resolve=>release=resolve);
    await page.route('**/lab/memory-study/',async route=>{await held;await route.continue().catch(()=>{});});
    const original=await prepare(page);await page.locator(preview).click();
    if(exit==='Escape')await page.keyboard.press('Escape');else await page.goBack();
    release();await restored(page,original);await page.waitForTimeout(750);
    assert.equal(await page.locator(overlay).count(),0,`${exit} during loading cannot open a stale overlay`);
    console.log(`PASS ${exit} during destination loading cancels opening`);await page.close();
  }
  // A failure after overlay creation must unwind every side effect.
  const failed=await context.newPage();
  await failed.addInitScript(()=>{const animate=Element.prototype.animate;Element.prototype.animate=function(...args){if(this.classList.contains('memory-overlay-frame'))throw new Error('Injected expansion failure');return animate.apply(this,args);};});
  const beforeFailure=await prepare(failed);await failed.locator(preview).click();
  await restored(failed,beforeFailure);console.log('PASS failed opening restores overlay, inert, body, title, history, scroll and focus');await failed.close();
  const noEntry=await context.newPage();
  await noEntry.addInitScript(()=>{window.memoryPushAttempts=0;window.memoryBackCalls=0;const push=history.pushState.bind(history),back=history.back.bind(history);history.pushState=(state,...args)=>{if(state?.memory){window.memoryPushAttempts++;throw new Error('Injected history failure');}return push(state,...args);};history.back=()=>{window.memoryBackCalls++;return back();};});
  const beforeHistoryFailure=await prepare(noEntry);await noEntry.locator(preview).click();await restored(noEntry,beforeHistoryFailure);
  assert.equal(await noEntry.evaluate(()=>window.memoryPushAttempts),1);assert.equal(await noEntry.evaluate(()=>window.memoryBackCalls),0,'an entry that was never pushed must never call history.back');
  console.log('PASS failed history push never traverses browser history');await noEntry.close();
  for(const [status,body]of [[503,'unavailable'],[200,'<main>Missing study</main>']]) {
    const page=await context.newPage();await page.route('**/lab/memory-study/',route=>route.fulfill({status,body,contentType:'text/html'}));
    const original=await prepare(page);await page.locator(preview).click();await restored(page,original);
    console.log(`PASS ${status===503?'HTTP error':'invalid destination markup'} restores the page`);await page.close();
  }
  const prior=await browser.newPage({reducedMotion:'reduce'}),priorState=await prepare(prior);
  await prior.evaluate(()=>{document.querySelector('.site-footer').inert=true;document.title='';document.body.dataset.memoryOpen='retained';});
  Object.assign(priorState,{title:'',inert:1,bodyState:'retained'});
  await prior.locator(preview).click();await prior.waitForSelector(`${overlay}[data-stage="open"]`);await prior.keyboard.press('Escape');await restored(prior,priorState);
  console.log('PASS prior inert state, empty title and body attribute are preserved');await prior.close();
  }
  // The real full study, its accessible exit, history replay and renderer lifetime.
  const views=full?[['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],['landscape',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}],['reduced',{viewport:{width:1280,height:900},reducedMotion:'reduce'}]]:[['mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]];
  for(const [name,options]of views) {
    const page=await browser.newPage(options);page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{window.memoryDraws=0;window.memoryOrphanDraws=0;for(const method of ['drawArrays','drawElements']){const draw=WebGL2RenderingContext.prototype[method];WebGL2RenderingContext.prototype[method]=function(...args){if(this.canvas.closest('[data-memory-study]')){window.memoryDraws++;if(!this.canvas.isConnected)window.memoryOrphanDraws++;}return draw.apply(this,args);};}});
    await page.addInitScript(()=>{
      window.coveredPortalPaints=0;
      for(const method of ['drawImage','fillRect']){
        const original=CanvasRenderingContext2D.prototype[method];
        CanvasRenderingContext2D.prototype[method]=function(...args){
          if(document.body.hasAttribute('data-memory-open')&&this.canvas.closest('[data-audbhida-portal]'))window.coveredPortalPaints++;
          return original.apply(this,args);
        };
      }
    });
    const original=await prepare(page);
    await page.locator(preview).press('Enter');await page.waitForSelector(`${overlay}[data-stage="open"]`);
    assert.equal(await page.locator(overlay).count(),1,'one overlay after entry');
    assert.equal(await page.locator(`${overlay} [data-memory-about]`).count(),1,'the full study retains its detail and attribution');
    assert.notEqual(await page.evaluate(()=>sessionStorage.getItem('himu:sound')),'on','Memory does not enable sound');
    await page.waitForSelector(`${overlay} [data-memory-study][data-ready="1"]`);
    const covered=await page.evaluate(()=>window.coveredPortalPaints);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(()=>window.coveredPortalPaints),covered,'the covered Audbhida preview does not paint behind Memory');
    const canvas=await page.locator(`${overlay} [data-memory-scene]`).boundingBox();
    assert.ok(canvas&&canvas.width>230&&canvas.height>170,'full study has a visible rendering surface');
    assert.ok(canvas.y>=0&&canvas.y+canvas.height<=options.viewport.height,'the complete artwork fits the viewport');
    if(name==='reduced')assert.equal(await page.locator(`${overlay} [data-memory-study]`).getAttribute('data-mode'),'still');
    assert.equal(await page.locator(`${overlay} [data-memory-scene]`).evaluate(canvas=>canvas.getContext('webgl2').getError()),0,'the real study renders without WebGL errors');
    // Exercise the application's cache lifecycle deterministically. Admission
    // to the browser's cache is optional and must not be a release condition.
    await page.evaluate(()=>{
      window.retainedMemory=document.querySelector('[data-memory-overlay]');
      window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      window.memoryResumeAt=window.memoryDraws;
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    });
    assert.ok(await page.evaluate(()=>window.retainedMemory===document.querySelector('[data-memory-overlay]')),'a cached lifecycle retains the actual study');
    if(name!=='reduced')await page.waitForFunction(()=>window.memoryDraws>window.memoryResumeAt,null,{timeout:5000});
    if(!full){await page.emulateMedia({reducedMotion:'reduce'});await page.waitForSelector(`${overlay} [data-memory-study][data-mode="still"]`);}
    if(full)await page.screenshot({path:`.verification/memory-expansion/${name}.png`});
    await page.locator('[data-memory-close]').focus();await page.keyboard.press('Tab');
    assert.ok(await page.locator(overlay).evaluate(root=>root.contains(document.activeElement)),'keyboard focus remains inside the study');
    await page.locator('[data-memory-close]').click();await restored(page,original);
    await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.memoryOrphanDraws),0,'removed studies stop rendering');
    await page.goForward();await page.waitForSelector(`${overlay}[data-stage="open"]`);
    assert.equal(await page.locator(overlay).count(),1,'Forward reconstructs exactly one study');
    await page.keyboard.press('Escape');await restored(page,original);
    if(full) {
    // Repeated activations during opening cannot duplicate the dialog.
    await page.locator(preview).evaluate(source=>{if(!(source instanceof HTMLElement))throw new Error('Memory specimen must be an HTML control');source.click();source.click();source.click();});
    await page.waitForSelector(`${overlay}[data-stage="open"]`);assert.equal(await page.locator(overlay).count(),1);
    await page.keyboard.press('Escape');await restored(page,original);
    }
    console.log(`PASS ${name} full study, keyboard exit, repeated entry, Forward and reduced-motion lifecycle`);await page.close();
  }
  if(full) {
  // Real navigation may use BFCache or reload the standalone destination.
  // Both are valid; require the corresponding page to be usable in each case.
  const cached=await browser.newPage();cached.on('pageerror',error=>errors.push(error.message));
  await cached.addInitScript(()=>{
    window.memoryRestore='pending';window.memoryFrameCount=0;window.memoryResumeAt=0;
    const draw=WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays=function(...args){if(this.canvas.closest('[data-memory-overlay]'))window.memoryFrameCount++;return draw.apply(this,args);};
    window.addEventListener('pageshow',event=>{window.memoryRestore=event.persisted?'cached':'loaded';if(event.persisted)window.memoryResumeAt=window.memoryFrameCount;});
  });
  const beforeCache=await prepare(cached,'/');await cached.locator(preview).click();await cached.waitForSelector(`${overlay}[data-stage="open"]`);
  await cached.waitForSelector(`${overlay} [data-memory-study][data-ready]`);
  await cached.evaluate(()=>{window.memoryRestore='pending';});
  await cached.goto(origin+'/about/');await cached.evaluate(()=>history.back());
  await cached.waitForFunction(()=>location.pathname==='/lab/memory-study/'&&window.memoryRestore!=='pending');
  if(await cached.evaluate(()=>window.memoryRestore==='cached')) {
  assert.equal(await cached.locator(`${overlay}[data-stage="open"]`).count(),1,'BFCache restores the study alongside its immersive URL');
  await cached.waitForFunction(()=>window.memoryFrameCount>window.memoryResumeAt,null,{timeout:5000});
  assert.notEqual(await cached.evaluate(()=>sessionStorage.getItem('himu:sound')),'on','BFCache restore never enables sound');
  await cached.keyboard.press('Escape');await restored(cached,beforeCache);
  console.log('PASS browser chose BFCache: live study, history and focus restored');
  } else {
    await cached.waitForSelector('[data-memory-study][data-ready]');
    assert.equal(await cached.title(),'Memory Study / himu');
    assert.equal(await cached.locator('[inert]').count(),0,'a fresh document is not trapped behind an overlay');
    assert.equal(await cached.locator(overlay).count(),0);
    assert.notEqual(await cached.evaluate(()=>sessionStorage.getItem('himu:sound')),'on');
    await cached.locator('.inner-header a[href="/lab/"]').click();await cached.waitForURL(origin+'/lab/');
    console.log('PASS browser chose a fresh document: standalone study and return link work');
  }
  await cached.close();
  }
  assert.deepEqual(errors,[],'no uncaught page errors');
  console.log('Memory expansion verification passed.');
} finally {await context.close();}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const origin='http://127.0.0.1:4392',dev=process.argv.includes('--dev');
  const server=spawn(process.execPath,['node_modules/astro/astro.js',dev?'dev':'preview','--host','127.0.0.1','--port','4392'],{stdio:['ignore','pipe','pipe']});
  let log='',browser;for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-4000);});
  try {
    let ready=false;for(let i=0;i<120;i++){try{if((await fetch(origin,{signal:AbortSignal.timeout(1000)})).ok){ready=true;break;}}catch{}if(server.exitCode!==null)break;await new Promise(resolve=>setTimeout(resolve,250));}
    assert.ok(ready,`Memory expansion server started.\n${log}`);
    browser=await chromium.launch({headless:true,ignoreDefaultArgs:['--disable-back-forward-cache'],args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
    await verifyMemoryExpansion(browser,origin,{full:true});
  } finally {await browser?.close();server.kill();}
}
