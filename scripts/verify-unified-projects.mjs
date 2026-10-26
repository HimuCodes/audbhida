import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {browserOptions} from './browser-options.mjs';
const base=process.env.SITE_URL||'http://127.0.0.1:4420';
const ids=['cablescope','privacy-pi','slipper-zero','nirvanagni','lorapwn','ginti','pid-vision','selene','dirac','samsara'];
const browser=await chromium.launch(browserOptions);
const errors=[],page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
try{
 for(const width of [1440,768,390,320])for(const id of ids){
  await page.setViewportSize({width,height:1000});await page.goto(base+'/made/'+id+'/');await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('[data-primary-figure]').count(),1,id);
  assert.equal(await page.locator('.figure-downloads,.figure-package').count(),0,id+' has no distribution promotion');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' fits '+width);
  assert.deepEqual(await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id).filter((id,i,all)=>all.indexOf(id)!==i)),[],id+' unique IDs');
 }
 for(const id of ids.slice(0,3)){
  await page.goto(base+'/made/'+id+'/?autoplay=1');const root=page.locator('[data-hardware]');await root.scrollIntoViewIfNeeded();
  assert.equal(await root.getAttribute('data-hardware-state'),'object','autoplay query does not start hardware');
  assert.equal(await root.locator('svg').count(),0,'interactive geometry waits for a deliberate state choice');
  assert.deepEqual(await page.locator('.project-jumps a').evaluateAll(nodes=>nodes.map(n=>n.hash)),['#project-model','#project-story','#project-technical']);
  assert.equal(await page.locator('.project-overview p').count(),1,'overview stays concise');
  assert.equal(await root.getAttribute('data-model-animating'),'false');
  await root.locator('[data-model-state=principle]').click();await page.waitForFunction(()=>Number(document.querySelector('[data-hardware]')?.getAttribute('data-model-clock'))>0,null,{timeout:5000});
  await page.locator('.technical-study>summary').click();await page.waitForTimeout(100);assert.equal(await root.getAttribute('data-model-playing'),'false','opening technical study releases primary owner');
  const technical=page.locator('.technical-study');assert.equal(await technical.getAttribute('open'),'');
  await technical.locator('summary').first().click();await technical.locator('summary').first().click();
  await page.emulateMedia({reducedMotion:'reduce'});await root.locator('[data-model-state=principle]').click();assert.equal(await root.getAttribute('data-model-animating'),'false');await page.emulateMedia({reducedMotion:'no-preference'});
 }
 await page.goto(base+'/made/slipper-zero/');await page.locator('.technical-study>summary').click();
 const capture=page.locator('[data-static-technical]');assert.match(await capture.textContent(),/PCAP/);assert.match(await capture.textContent(),/HCCAPX/);
 assert.equal(await capture.locator('svg,canvas,button,input').count(),0,'secondary explanation has no simulation runtime');
 await page.locator('.technical-study>summary').click();
 await page.locator('[data-hardware] [data-model-state=principle]').click();
 await page.locator('a[href="/made/"]').first().click();await page.locator('a[href="/made/cablescope/"]').first().click();
 await page.waitForSelector('[data-hardware-project=cablescope]');
 assert.equal(await page.locator('[data-hardware]').count(),1);assert.equal(await page.locator('[data-hardware]').getAttribute('data-hardware-state'),'object');
 const nojs=await browser.newContext({javaScriptEnabled:false}),fallback=await nojs.newPage();
 for(const id of ids.slice(0,3)){
  await fallback.goto(base+'/made/'+id+'/');assert.equal(await fallback.locator('[data-model-state]:enabled').count(),0);assert.ok(await fallback.locator('[data-hardware] img').isVisible());
  await fallback.locator('.technical-study>summary').click();assert.ok((await fallback.locator('.technical-study').textContent()).length>100);
 }
 await nojs.close();
 const failed=await browser.newContext();await failed.addInitScript(()=>{window.IntersectionObserver=class{constructor(){throw new Error('injected initialization failure');}};});
 const failure=await failed.newPage();await failure.goto(base+'/made/privacy-pi/');await failure.locator('[data-model-state=structure]').click();await failure.waitForSelector('[data-hardware-failed]');
 assert.equal(await failure.locator('[data-model-state]:enabled').count(),0);assert.ok(await failure.locator('[data-hardware] img').isVisible());await failed.close();
 const blocked=await browser.newPage();await blocked.route('**/models/*.svg',route=>route.abort());await blocked.goto(base+'/made/cablescope/');
 await blocked.locator('[data-hardware]').scrollIntoViewIfNeeded();await blocked.locator('[data-model-state=structure]').click();await blocked.waitForSelector('[data-hardware-failed]');
 assert.ok(await blocked.locator('[data-hardware] img').isVisible());assert.equal(await blocked.locator('[data-model-state]:enabled').count(),0);await blocked.close();
 await page.goto(base+'/made/privacy-pi/');const root=page.locator('[data-hardware]');await root.scrollIntoViewIfNeeded();await root.locator('[data-model-state=principle]').click();
 await page.waitForFunction(()=>Number(document.querySelector('[data-hardware]')?.getAttribute('data-model-clock'))>0,null,{timeout:5000});await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 const clock=await root.getAttribute('data-model-clock');await page.waitForTimeout(120);assert.equal(await root.getAttribute('data-model-clock'),clock);
 await page.goto(base+'/made/');
 assert.deepEqual(await page.locator('.listing h2 a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))),['cablescope','nirvanagni','lorapwn','ginti','slipper-zero','privacy-pi'].map(id=>'/made/'+id+'/'));
 assert.equal(await page.locator('.project-preview img').count(),3);assert.equal(await page.locator('[data-hardware]').count(),0,'Made index has static prints only');
 assert.deepEqual(await page.locator('.more-work dt a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))),['pid-vision','selene','dirac','samsara'].map(id=>'/made/'+id+'/'));
 await page.goto(base+'/sound/');assert.equal(await page.locator('#auralis [data-auralis]').count(),1);
 assert.deepEqual(errors,[]);
 const sitemap=await(await fetch(base+'/sitemap.xml')).text();for(const id of ids)assert.ok(sitemap.includes('/made/'+id+'/'));
 for(const file of ['/downloads/project-anatomy.zip','/figures/cablescope.svg','/figures/privacy-pi-dark.svg','/figures/slipper-zero.svg'])assert.equal((await fetch(base+file)).status,404);
 console.log('Ten Made pages x four widths; on-request PCBs, static technical explanations, navigation, reduced motion, no-JS/failure fallback, static index, Sound and retired downloads passed.');
}finally{await browser.close();}
