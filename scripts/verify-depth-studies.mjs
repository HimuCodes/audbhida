import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {browserOptions} from './browser-options.mjs';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4327';
const browser=await chromium.launch(browserOptions),errors=[];
try{
 for(const width of [1440,768,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});page.on('pageerror',e=>errors.push(e.message));
  for(const [slug,selector] of [['cablescope','[data-bench]'],['slipper-zero','[data-capture]'],['privacy-pi','[data-pi]']]){
   await page.goto(base+'/made/'+slug+'/');await page.evaluate(()=>document.fonts.ready);
   const study=page.locator(selector);assert(await study.isVisible());
   assert.equal(await page.locator('details.technical-study').count(),0);
   assert(await page.evaluate(()=>document.querySelector('#project-model').compareDocumentPosition(document.querySelector('#project-technical'))&Node.DOCUMENT_POSITION_FOLLOWING));
   assert(await page.evaluate(()=>document.querySelector('#project-technical').compareDocumentPosition(document.querySelector('#project-story'))&Node.DOCUMENT_POSITION_FOLLOWING));
   const model=page.locator('[data-hardware]');await model.locator('[data-model-state=principle]').click();await page.waitForSelector('[data-hardware-ready]');
   if(slug==='cablescope'){await study.locator('[data-term=short]').click();assert.match(await study.locator('[data-r-rho]').textContent(),/−1|-1/);}
   if(slug==='slipper-zero'){await study.locator('[data-omit]').check();await study.locator('[data-observe]').click();}
   if(slug==='privacy-pi'){await study.locator('[data-mode]').nth(1).click();assert.equal(await study.locator('[data-mode]').nth(1).getAttribute('aria-pressed'),'true');}
   assert.equal(await model.getAttribute('data-model-playing'),'false','2D interaction releases hardware owner');
   await page.waitForFunction(s=>document.querySelector(s).dataset.animation==='settled',selector);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),slug+' fits '+width);
  }
  await page.goto(base+'/made/nirvanagni/');assert.match(await page.locator('.project-name-note').textContent(),/निर्वाण.*अग्नि/);
  await page.goto(base+'/made/samsara/');assert.equal(await page.locator('.project-name-note [lang=sa]').textContent(),'संसार');
  console.log('PASS studies, ownership, order, names and fit at '+width);await page.close();
 }
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'/made/cablescope/');assert(await plain.locator('[data-bench] svg').first().isVisible());assert.equal(await plain.locator('[data-term]:enabled').count(),0);await plain.close();
 const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(base+'/made/cablescope/');await reduced.locator('[data-term=short]').click();assert.equal(await reduced.locator('[data-bench]').getAttribute('data-animation'),'settled');await reduced.close();
 assert.deepEqual(errors,[]);console.log('PASS no-JS and reduced-motion study fallbacks; no browser exceptions');
}finally{await browser.close();}
