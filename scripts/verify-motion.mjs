import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
const origin='http://127.0.0.1:4398';
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4398'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<80;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(origin+'/notes/');
  const wheel=options=>page.evaluate(options=>{
    const event=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120,...options});
    document.querySelector('.inner-header').dispatchEvent(event);return event.defaultPrevented;
  },options);
  assert.equal(await wheel({}),true,'coarse detents ease');
  await page.waitForTimeout(350);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-120)<2);
  assert.equal(await wheel({deltaY:-120}),true);await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>scrollY),0,'direction reversal returns without overshoot');
  for(const options of [{deltaY:7.25},{deltaY:120,deltaX:1},{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{deltaMode:2}])assert.equal(await wheel(options),false,'ambiguous, horizontal and modified input stays native');
  await wheel({});await page.keyboard.press('Escape');const stopped=await page.evaluate(()=>scrollY);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>scrollY),stopped,'keyboard cancels inertia');
  await wheel({});await page.evaluate(()=>scrollTo(0,600));await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>scrollY),600,'external scrolling cancels inertia');
  const nested=await page.evaluate(()=>{
    const box=document.createElement('div');box.style.cssText='height:40px;overflow:auto';box.innerHTML='<div style="height:200px">nested</div>';document.body.append(box);
    const event=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120});box.firstChild.dispatchEvent(event);box.remove();return event.defaultPrevented;
  });assert.equal(nested,false,'nested scrollers keep native ownership');
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await wheel({}),false);
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(let i=0;i<3;i++){
    await page.locator('.nav-links>a[href="/made/"]').click();await page.waitForURL('**/made/');
    await page.goBack();await page.waitForURL('**/notes/');await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-page-transition'));
  }
  await page.evaluate(()=>scrollTo(0,0));assert.equal(await wheel({}),true);await page.waitForTimeout(350);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-120)<2,'repeated navigation installs one wheel owner');
  console.log('PASS: coarse wheel, reversal, ambiguous/native input, modifiers, cancellation, nested scrolling, reduced motion and repeated navigation.');
}finally{await browser?.close();server.kill();}
