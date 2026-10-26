import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {browserOptions} from './browser-options.mjs';
const origin=process.env.PREVIEW_URL||'http://127.0.0.1:4329';
const poem=(await readFile('src/content/notes/we-live-in-time.md','utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/,'').split(/\r?\n/).slice(0,4).join('\n');
const results=[],errors=[];
await mkdir('.verification/home-discovery/site',{recursive:true});
const server=process.env.PREVIEW_URL?undefined:spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4329'],{stdio:'ignore'});
let browser;
try{
 if(server)for(let attempt=0;attempt<80;attempt++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
 browser=await chromium.launch({...browserOptions,args:['--enable-unsafe-swiftshader']});
 const cold=await browser.newPage({viewport:{width:1440,height:900}});await cold.goto(origin);
 const mountedDuringTravel=await cold.evaluate(async()=>{
   const root=document.querySelector('[data-hardware-project=cablescope]');
   const y=root.getBoundingClientRect().top+scrollY-150;
   window.dispatchEvent(new WheelEvent('wheel',{deltaY:120}));scrollTo(0,y);
   root.querySelector('[data-model-state=structure]').click();
   await new Promise(resolve=>{
     const busy=setInterval(()=>window.dispatchEvent(new WheelEvent('wheel',{deltaY:1})),40);
     setTimeout(()=>{clearInterval(busy);resolve();},400);
   });
   return Boolean(root.querySelector('svg'));
 });
 assert.equal(mountedDuringTravel,false,'cold geometry waits while the page is travelling');
 await cold.waitForSelector('[data-hardware-ready]',{timeout:5000});await cold.close();
 results.push('Requested geometry stays a print during travel and mounts after scroll idle');
 for(const width of [1440,768,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const now=performance.now.bind(performance);window.boxTimeOffset=0;performance.now=()=>now()+window.boxTimeOffset;});
  const requests=[];page.on('request',request=>requests.push(request.url()));
  await page.goto(origin);await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('.poem-excerpt').textContent(),poem);
  assert.equal(await page.locator('.home-made [data-hardware]').count(),2);
  assert.equal(await page.locator('.home-music-box [data-ia-root][data-events]').count(),0,'box engine remains unmounted at the top');
  assert.ok(!requests.some(url=>url.includes('/models/')),'the opening viewport fetches no offscreen PCB geometry');
  assert.ok(!requests.some(url=>/\.(mp3|wav)(?:[?#]|$)/.test(url)),'the opening viewport fetches no audio');
  const sections=await page.locator('#main>header,#main>section,#main>aside').evaluateAll(els=>els.map(e=>e.className));
  assert.deepEqual(sections,['home-intro','home-poem','home-made','home-lab','writing-interruption','home-music-box','home-drawer','about-fragment']);
  const model=page.locator('[data-hardware-project=cablescope]');await model.scrollIntoViewIfNeeded();
  assert.equal(await model.locator('svg').count(),0,'scrolling to the model does not load interactive geometry');
  await model.locator('[data-model-state=principle]').click();
  await page.waitForFunction(()=>{
    const root=document.querySelector('[data-hardware-project=cablescope]');
    return Number(root?.getAttribute('data-model-clock'))>0&&root?.querySelector('.cable-fx')?.getAttribute('opacity')==='1.000';
  },null,{timeout:5000});
  assert.ok(Number(await model.getAttribute('data-model-clock'))>0);
  assert.equal(await model.locator('.cable-fx').getAttribute('opacity'),'1.000');
  const box=page.locator('.home-music-box [data-ia-root]');await box.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>!document.querySelector('.home-music-box [data-ia-run]').disabled);
  const stopped=await model.getAttribute('data-model-clock');await page.waitForTimeout(120);assert.equal(await model.getAttribute('data-model-clock'),stopped);
  await page.waitForFunction(()=>document.querySelector('.home-music-box [data-ia-root]').dataset.iaState==='running');
  await page.evaluate(()=>window.boxTimeOffset+=180000);await page.waitForTimeout(400);
  assert.equal(await box.getAttribute('data-ia-state'),'running','completed score loops');
  assert.ok(Number(await box.getAttribute('data-run-seconds'))<3,'loop restarts its clock');
  await box.locator('[data-ia-run]').press('Escape');assert.equal(await box.getAttribute('data-ia-state'),'paused');
  assert.equal(await box.getAttribute('data-ia-audio'),'off');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Home fits ${width}`);
  const ids=await page.locator('[id]').evaluateAll(els=>els.map(e=>e.id));assert.equal(new Set(ids).size,ids.length);
  results.push(`Home ${width}: exact poem, two models, lazy box, silent wind/Escape, offscreen pause, unique IDs, viewport fit`);
  await page.close();
 }
 const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await plain.goto(origin);
 assert.equal(await plain.locator('.poem-excerpt').textContent(),poem);
 assert.equal(await plain.locator('[data-hardware] .hardware-stage img').count(),2);
 assert.equal(await plain.locator('.home-music-box .ia-print').count(),1);
 assert.equal(await plain.locator('[data-model-state]:enabled').count(),0);
 await plain.close();
 const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(origin);
 const model=reduced.locator('[data-hardware-project=slipper-zero]');await model.scrollIntoViewIfNeeded();await model.locator('[data-model-state=principle]').click();assert.equal(await model.getAttribute('data-model-animating'),'false');await reduced.close();
 assert.deepEqual(errors,[]);results.push('No-JS content, reduced-motion model state, no browser exceptions');
 await writeFile('.verification/home-discovery/site/results.json',JSON.stringify(results,null,2));console.log(results.join('\n'));
}finally{await browser?.close();server?.kill();}
