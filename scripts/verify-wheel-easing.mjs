import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const origin='http://127.0.0.1:4398',out='.verification/wheel';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4398'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const go=async(path='/notes/')=>{await page.goto(origin+path);await page.waitForTimeout(500);};
  const wheel=options=>page.evaluate(options=>{
    const e=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100,...options});
    document.querySelector('main').dispatchEvent(e);return e.defaultPrevented;
  },options);
  await go();
  const movement=await page.evaluate(async()=>{
    scrollTo(0,0);const steps=[];
    const event=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100});
    document.querySelector('main').dispatchEvent(event);
    const immediate=scrollY,started=performance.now();
    await new Promise(resolve=>{const sample=now=>{steps.push({t:now-started,y:scrollY});if(now-started<350)requestAnimationFrame(sample);else resolve();};requestAnimationFrame(sample);});
    return {accepted:event.defaultPrevented,immediate,steps};
  });
  assert.equal(movement.accepted,true);assert.ok(movement.immediate>0&&movement.immediate<100);
  assert.ok(movement.steps.some(s=>s.y>movement.immediate&&s.y<100));
  assert.equal(movement.steps.at(-1).y,100);assert.ok(movement.steps.every((s,i)=>!i||s.y>=movement.steps[i-1].y));
  for(const options of [{deltaY:8},{deltaY:12.5},{deltaY:100,deltaX:1},{ctrlKey:true},{shiftKey:true},{deltaMode:2},{cancelable:false}])assert.equal(await wheel(options),false,JSON.stringify(options));
  assert.equal(await wheel({deltaY:3,deltaMode:1}),true);await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>scrollY),172);
  // Keyboard/scrollbar intent cancels the remaining eased movement immediately.
  await wheel({});await page.keyboard.press('Shift');const stopped=await page.evaluate(()=>scrollY);await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>scrollY),stopped);
  // Programmatic jumps cannot be dragged back toward a stale wheel target.
  await wheel({});await page.evaluate(()=>scrollTo(0,650));await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>scrollY),650);
  assert.equal(await wheel({deltaY:-100}),true);await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>scrollY),550);
  await page.evaluate(()=>{
    const box=document.createElement('div');box.id='nested';box.style.cssText='height:80px;overflow:auto';box.innerHTML='<div style="height:500px">nested content</div>';document.querySelector('main').prepend(box);
  });
  assert.equal(await page.locator('#nested div').evaluate(el=>{const e=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100});el.dispatchEvent(e);return e.defaultPrevented;}),false);
  for(const attr of ['data-audbhida-open','data-memory-open']){await page.evaluate(attr=>document.body.setAttribute(attr,''),attr);assert.equal(await wheel({}),false);await page.evaluate(attr=>document.body.removeAttribute(attr),attr);}
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await wheel({}),false);
  await page.emulateMedia({reducedMotion:'no-preference'});assert.equal(await wheel({}),true);await page.waitForTimeout(350);
  // Route mount/cleanup, direct immersive route, Back and a repeated mount.
  await page.locator('.nav-links>a[href="/made/"]').click();await page.waitForTimeout(700);await page.goBack();await page.waitForTimeout(700);assert.equal(await wheel({}),true);await page.waitForTimeout(350);
  await go('/signal/');assert.equal(await wheel({}),false);
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await mobile.goto(origin+'/notes/');await mobile.waitForTimeout(500);
  assert.equal(await mobile.evaluate(()=>{const e=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100});document.querySelector('main').dispatchEvent(e);return e.defaultPrevented;}),false);await mobile.close();
  await go('/');await page.mouse.move(700,750);
  const frames=await page.evaluate(()=>{window.wheelFrames=[];window.wheelPrevious=performance.now();window.wheelProbe=true;const f=now=>{window.wheelFrames.push(now-window.wheelPrevious);window.wheelPrevious=now;if(window.wheelProbe)requestAnimationFrame(f);};requestAnimationFrame(f);});
  for(const delta of [100,100,100,100,100,-100,-100,100,100]){await page.mouse.wheel(0,delta);await page.waitForTimeout(60);}await page.waitForTimeout(350);
  const profile=await page.evaluate(()=>{window.wheelProbe=false;const a=window.wheelFrames.slice(1).sort((a,b)=>a-b);return {frames:a.length,p95:a[Math.floor(a.length*.95)]};});
  await go();
  // At rest no controller rAF is scheduled; includes lens settling.
  await page.waitForTimeout(800);
  const idle=await page.evaluate(async()=>{let calls=0;const original=requestAnimationFrame;window.requestAnimationFrame=callback=>{calls++;return original(callback);};await new Promise(r=>setTimeout(r,300));window.requestAnimationFrame=original;return calls;});
  assert.equal(idle,0);
  const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(origin+'/notes/');await plain.mouse.move(700,700);await plain.mouse.wheel(0,100);await plain.waitForTimeout(350);assert.ok(await plain.evaluate(()=>scrollY)>0);await plain.close();
  assert.deepEqual(errors,[]);
  await writeFile(out+'/results.json',JSON.stringify({movement,profile,idle,pageErrors:errors},null,2));
  console.log('PASS: short detent easing, native fine/modifier/nested/mobile input, interruption, lifecycle, reduced motion, no-JS and idle cleanup.',JSON.stringify(profile));
}finally{await browser?.close();server.kill();}
