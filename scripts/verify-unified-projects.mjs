import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.SITE_URL||'http://127.0.0.1:4420';
const ids=['cablescope','privacy-pi','slipper-zero','nirvanagni','lorapwn','ginti','pid-vision','selene','dirac','samsara'];
const out='.verification/unified';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
const errors=[];const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
try{
 for(const width of [1440,768,390,320])for(const id of ids){
  await page.setViewportSize({width,height:1000});await page.goto(`${base}/made/${id}/`);await page.evaluate(()=>document.fonts.ready);
  await page.addStyleTag({content:'.viewport-focus{display:none!important}'});
  assert.equal(await page.locator('[data-primary-figure]').count(),1,id);
  assert.equal(await page.locator('.figure-downloads, .figure-package').count(),0,id+' has no distribution promotion');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${id} fits ${width}`);
  assert.deepEqual(await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id).filter((id,i,all)=>all.indexOf(id)!==i)),[],`${id} unique IDs`);
  const figure=page.locator('[data-primary-figure]');await figure.scrollIntoViewIfNeeded();await figure.screenshot({path:`${out}/${id}-${width}.png`});
 }
 for(const id of ids.slice(0,3)){
  await page.goto(`${base}/made/${id}/?autoplay=1`);const root=page.locator('[data-native-project]');await root.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('[data-native-project]')?.classList.contains('enhanced'));
  assert.equal(await root.getAttribute('data-phase'),'paused');assert.equal(await page.evaluate(()=>window.anatomyFigure),undefined);
  await root.locator('[data-replay]').click();await page.waitForTimeout(100);assert.equal(await root.getAttribute('data-phase'),'playing');
  await page.locator('.technical-study>summary').click();await page.waitForTimeout(100);assert.equal(await root.getAttribute('data-phase'),'paused');
  const technical=page.locator('.technical-study');assert.equal(await technical.getAttribute('open'),'');await technical.locator('summary').first().click();await technical.locator('summary').first().click();
  await root.locator('[data-inspect]').click();await root.locator('[data-zoom-in]').click();assert.equal(await root.locator('[data-zoom-readout]').textContent(),'150%');await page.keyboard.press('Escape');
  await page.emulateMedia({reducedMotion:'reduce'});await root.locator('[data-replay]').click();assert.equal(await root.getAttribute('data-phase'),'paused');await page.emulateMedia({reducedMotion:'no-preference'});
 }
 await page.goto(`${base}/made/slipper-zero/`);await page.locator('[data-packet-row="1"]>summary').click();assert.equal(await page.locator('[data-packet-row="1"]').getAttribute('open'),'');await page.locator('[data-replay-packet="1"]').click();await page.waitForTimeout(2200);assert.equal(await page.locator('[data-native-project]').getAttribute('data-phase'),'paused');
 // Real client navigation, including teardown while running and remount.
 await page.locator('[data-replay]').first().click();await page.locator('a[href="/made/"]').first().click();await page.locator('a[href="/made/cablescope/"]').first().click();await page.waitForFunction(()=>document.querySelector('[data-native-project]')?.classList.contains('enhanced'));
 assert.equal(await page.locator('[data-native-project]').count(),1);
 const nojs=await browser.newContext({javaScriptEnabled:false});const fallback=await nojs.newPage();
 for(const id of ids.slice(0,3)){await fallback.goto(`${base}/made/${id}/`);assert.equal(await fallback.locator('[data-play]').isDisabled(),true);assert.ok((await fallback.locator('[data-status]').textContent()).length>3);}
 await nojs.close();
 const failed=await browser.newContext();await failed.addInitScript(()=>{window.IntersectionObserver=class{constructor(){throw new Error('injected initialization failure');}};});const failure=await failed.newPage();await failure.goto(`${base}/made/privacy-pi/`);await failure.waitForTimeout(200);assert.equal(await failure.locator('[data-play]').isDisabled(),true);assert.ok((await failure.locator('[data-status]').textContent()).includes('complete'));await failed.close();
 await page.goto(`${base}/made/privacy-pi/`);await page.locator('[data-native-project]').scrollIntoViewIfNeeded();await page.locator('[data-replay]').first().click();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await page.locator('[data-native-project]').getAttribute('data-phase'),'paused');
 await page.goto(base+'/made/');
 assert.deepEqual(await page.locator('.listing h2 a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))),['cablescope','nirvanagni','lorapwn','ginti','slipper-zero','privacy-pi'].map(id=>'/made/'+id+'/'));
 assert.deepEqual(await page.locator('.more-work dt a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))),['pid-vision','selene','dirac','samsara'].map(id=>'/made/'+id+'/'));
 await page.goto(base+'/sound/');assert.equal(await page.locator('#auralis [data-auralis]').count(),1);
 assert.deepEqual(errors,[]);
 const sitemap=await (await fetch(base+'/sitemap.xml')).text();for(const id of ids)assert.ok(sitemap.includes(`/made/${id}/`));assert.ok(!sitemap.includes('project-svgs'));
 assert.equal(await page.locator('.figure-downloads, .figure-package').count(),0);
 for(const file of ['/downloads/project-anatomy.zip','/figures/cablescope.svg','/figures/privacy-pi-dark.svg','/figures/slipper-zero.svg'])assert.equal((await fetch(base+file)).status,404);
 console.log('Ten Made pages × four widths plus Sound hierarchy; unique IDs, paused native figures, technical coordination, inspection, packet replay, reduced motion, client navigation, no-JS and absence of public figure downloads passed.');
}finally{await browser.close();}
