import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const origin='http://127.0.0.1:4398';
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4398'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<80;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.addInitScript(()=>{window.motionRafs=0;const request=window.requestAnimationFrame;window.requestAnimationFrame=function(callback){window.motionRafs++;return request.call(window,callback);};});
  await page.goto(origin+'/notes/');await page.waitForSelector('html.lenis');
  const wheel=options=>page.evaluate(options=>{
    const {notch,...input}=options;
    const event=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120,...input});
    if(notch!==undefined)Object.defineProperty(event,'wheelDeltaY',{value:notch});
    document.querySelector('.inner-header').dispatchEvent(event);return event.defaultPrevented;
  },options);
  for(const deltaY of[40,53.3333333333,80]){
    assert.equal(await wheel({deltaY,notch:-120}),true,'scaled mouse-wheel pixels retain their physical notch signal');
    await page.waitForTimeout(1100);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-Math.round(deltaY*.95))<2,'scaled wheel glides to its real distance');
    await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(50);
  }
  const display=await page.context().newCDPSession(page);
  await display.send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1.5,mobile:false});
  assert.equal(await wheel({deltaY:53.3333333333,notch:-80}),true,'display-scaled physical ticks remain mouse input');
  await page.waitForTimeout(1100);await display.send('Emulation.clearDeviceMetricsOverride');await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(50);
  // Native/compositor scrolling can be visible before its scroll event reaches Lenis.
  const handoff=await page.evaluate(async()=>{
    scrollTo(0,600);
    const event=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120});
    document.querySelector('.inner-header').dispatchEvent(event);
    const frames=[scrollY];let sampling=true;
    const record=()=>{frames.push(scrollY);if(sampling)requestAnimationFrame(record);};requestAnimationFrame(record);
    await new Promise(resolve=>setTimeout(resolve,1100));sampling=false;
    return {start:frames[0],end:scrollY,minimum:Math.min(...frames),prevented:event.defaultPrevented};
  });
  console.log("Native-to-wheel handoff:",handoff);
  assert.equal(handoff.prevented,true);
  assert.ok(handoff.minimum>=handoff.start,'downward wheel never jumps upward after native scrolling before scroll-event delivery');
  assert.ok(Math.abs(handoff.end-handoff.start-114)<2,'glide starts from the actual visible position');
  // A frame timestamp can predate the wall clock used to prime a new gesture.
  const clockBoundary=await page.evaluate(async()=>{
    const request=window.requestAnimationFrame;
    window.requestAnimationFrame=callback=>request.call(window,time=>callback(time-20));
    const start=scrollY,frames=[start];let sampling=true;
    const record=()=>{frames.push(scrollY);if(sampling)request.call(window,record);};request.call(window,record);
    document.querySelector('.inner-header').dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120}));
    await new Promise(resolve=>setTimeout(resolve,1100));sampling=false;window.requestAnimationFrame=request;
    return {start,minimum:Math.min(...frames),end:scrollY};
  });
  assert.ok(clockBoundary.minimum>=clockBoundary.start,'a first frame older than the primed clock never reverses a downward glide');
  assert.ok(Math.abs(clockBoundary.end-clockBoundary.start-114)<2);
  await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(80);
  assert.equal(await wheel({}),true,'desktop wheel glides');
  await page.waitForTimeout(100);const early=await page.evaluate(()=>scrollY);
  await page.waitForTimeout(250);const tail=await page.evaluate(()=>scrollY);
  assert.ok(early>0&&early<100,'wheel starts moving without jumping to its target');
  assert.ok(tail>early&&tail<114,'glide has a perceptible settling tail after 350ms');
  await page.waitForTimeout(850);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-114)<2);
  await mkdir('.verification',{recursive:true});await writeFile('.verification/motion-glide.json',JSON.stringify({reference:{lerp:.09,wheelMultiplier:.95},delta:120,at100ms:early,at350ms:tail,settled:await page.evaluate(()=>scrollY)},null,2));
  assert.equal(await wheel({deltaY:-120}),true);await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>scrollY),0,'direction reversal returns without overshoot');
  for(const options of [{deltaY:120,deltaX:200},{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{deltaMode:2}])assert.equal(await wheel(options),false,'ambiguous, horizontal and modified input stays native');
  assert.equal(await wheel({deltaY:7.25}),false,'fine trackpad deltas stay native');
  assert.equal(await wheel({deltaY:53.3333333333,notch:-120}),false,'precision gestures remain native even if a later event resembles a notch');
  assert.equal(await wheel({deltaY:120}),false,'the rest of a precision gesture stays native even at a detent-sized delta');await page.waitForTimeout(1100);
  await page.evaluate(()=>scrollTo(0,600));await page.waitForTimeout(80);
  await wheel({});await page.waitForTimeout(80);const turning=await page.evaluate(()=>scrollY);await wheel({deltaY:-120});await page.waitForTimeout(70);assert.ok(await page.evaluate(()=>scrollY)<turning,'reversal immediately follows the new direction');await page.waitForTimeout(1100);
  await wheel({});await page.keyboard.press('Escape');const stopped=await page.evaluate(()=>scrollY);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>scrollY),stopped,'keyboard cancels inertia');
  await wheel({});await page.evaluate(()=>scrollTo(0,600));await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>scrollY),600,'external scrolling cancels inertia');
  const nested=await page.evaluate(()=>{
    const box=document.createElement('div');box.style.cssText='height:40px;overflow:auto';box.innerHTML='<div style="height:200px">nested</div>';document.body.append(box);
    const event=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120});box.firstChild.dispatchEvent(event);box.remove();return event.defaultPrevented;
  });assert.equal(nested,false,'nested scrollers keep native ownership');
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await wheel({}),false);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForSelector('html.lenis');
  for(let i=0;i<3;i++){
    await page.locator('.nav-links>a[href="/made/"]').click();await page.waitForURL('**/made/');
    await page.goBack();await page.waitForURL('**/notes/');await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-page-transition'));await page.waitForSelector('html.lenis');
  }
  await page.evaluate(()=>scrollTo(0,0));assert.equal(await wheel({}),true);await page.waitForTimeout(1200);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-114)<2,'repeated navigation installs one wheel owner');
  await page.waitForTimeout(200);const idle=await page.evaluate(()=>window.motionRafs);await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.motionRafs),idle,'the glide controller schedules no frames at rest');
  await page.goto(origin+'/');await page.waitForSelector('html.lenis');
  await page.evaluate(()=>{
    const portal=document.querySelector('[data-audbhida-portal]');
    scrollTo(0,portal.getBoundingClientRect().top+scrollY-300);
    document.body.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120}));
  });
  await page.mouse.move(1400,450);
  for(let i=0;i<8;i++){await page.mouse.wheel(0,120);await page.waitForTimeout(60);}
  assert.equal(await page.locator('[data-audbhida-portal]').getAttribute('data-portal-ready'),null,'cold artwork initialization yields while scrolling');
  await page.waitForSelector('[data-portal-ready="true"]');
  await page.goto(origin+'/about/');await page.waitForSelector('html.lenis');
  await page.locator('.about-more summary').click();const entry=page.locator('.about-more a[href="/signal/"]');await entry.scrollIntoViewIfNeeded();const reading=await page.evaluate(()=>scrollY);await entry.focus();assert.ok(Math.abs(await page.evaluate(()=>scrollY)-reading)<3,'idle cancellation cannot clamp newly expanded content to stale dimensions');
  console.log('PASS: Oyin mouse-wheel glide and settling tail, native trackpad input, immediate reversal, modifiers/native input, cancellation, nested scrolling, reduced motion, repeated navigation and idle frame budget.');
}finally{await browser?.close();server.kill();}
