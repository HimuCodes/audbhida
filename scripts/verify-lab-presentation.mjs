import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const origin=process.env.PREVIEW_URL||'http://127.0.0.1:4355',out='.verification/lab-presentation';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio']});
const errors=[];
try{
 for(const [mode,viewport] of [['desktop',{width:1280,height:1000}],['mobile',{width:390,height:844}]]){
  const context=await browser.newContext({viewport});
  await context.addInitScript(()=>{window.labAudioContexts=0;const Native=window.AudioContext;if(Native)window.AudioContext=new Proxy(Native,{construct(target,args){window.labAudioContexts++;return new target(...args);}});});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/lab/');
  assert.equal(await page.locator('.specimen').count(),5);assert.equal(await page.locator('.specimens canvas').count(),0);
  assert.deepEqual(await page.locator('.specimen-open').allTextContents(),Array(5).fill('open study →'));
  for(const image of await page.locator('.specimen-frame img').all()){
   await image.scrollIntoViewIfNeeded();await image.evaluate(img=>img.decode());
  }
  const frames=await page.locator('.specimen-frame').evaluateAll(els=>els.map(el=>({w:el.clientWidth,h:el.clientHeight})));
  assert.ok(frames.every(f=>Math.abs(f.w/f.h-4/3)<.015));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await page.evaluate(()=>window.labAudioContexts),0);
  assert.match(await page.locator('.specimen-instrument img').evaluate(i=>i.currentSrc),mode==='mobile'?/4c2a-compact/:/4c2a-wide/);
  const link=page.locator('.specimen-open').first();await link.focus();assert.equal(await link.evaluate(el=>el===document.activeElement),true);
  await page.screenshot({path:out+`/lab-${mode}.png`,fullPage:true});
  await page.getByRole('link',{name:'Memory Study',exact:true}).click();
  await page.locator('[data-memory-study]').waitFor();
  await page.getByRole('complementary',{name:'Related studies'}).getByRole('link',{name:/Sunprint/}).click();
  await page.locator('#paper').waitFor({state:'visible'});
  const related=page.getByRole('complementary',{name:'Related studies'});
  assert.equal(await related.getByRole('link').count(),2);await related.scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(origin+'/lab/resonance/');await page.locator('#plate').waitFor({state:'visible'});
  assert.equal(await page.locator('#song-audio').evaluate(a=>a.paused),true);
  await page.getByRole('complementary',{name:'Related studies'}).getByRole('link',{name:/Recordings/}).click();
  assert.ok(page.url().endsWith('/sound/'));assert.ok(await page.getByRole('link',{name:/Resonance/}).isVisible());
  await context.close();
 }
 for(const options of [{javaScriptEnabled:false},{reducedMotion:'reduce'}]){
  const context=await browser.newContext({viewport:{width:390,height:844},...options}),page=await context.newPage();
  await page.goto(origin+'/lab/');assert.equal(await page.locator('.specimen h2 a').count(),5);
  for(const image of await page.locator('.specimen-frame img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(i=>i.decode());}
  assert.equal(await page.locator('.specimens canvas').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await context.close();
 }
 assert.deepEqual(errors,[]);await writeFile(out+'/checks.json',JSON.stringify({passed:true,errors},null,2));
 console.log('PASS Lab presentation: real static previews, matching proportions, consistent actions, keyboard focus, desktop/mobile, no-JS/reduced motion, related-page navigation and silent entry.');
}finally{await browser.close();}
