import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const origin='http://127.0.0.1:4382';let browser;
await mkdir('.verification/v096',{recursive:true});
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4382'],{stdio:'ignore'});
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const errors=[];
  const page=await browser.newPage({viewport:{width:1280,height:900}});page.on('pageerror',error=>errors.push(error.message));const audioRequests=[];page.on('request',request=>{if(/\.(mp3|wav)(?:[?#]|$)/.test(request.url()))audioRequests.push(request.url());});
  await page.goto(origin+'/sound/');await page.waitForSelector('.player-ready');
  assert.ok(!(await page.locator('meta[property="og:image:alt"]').getAttribute('content')).includes('warm paper'),'OG alt has no stale surface description');
  assert.equal(await page.locator('.workbench>p a[href="/signal/"]').count(),0,'the authored field is the Sound entry action');
  assert.equal(await page.locator('[data-sound-toggle]').count(),0,'no ordinary-page global sound control');
  assert.equal(await page.locator('audio[controls]').count(),0,'enhanced player has no native controls');
  assert.equal(audioRequests.length,0,'no audio downloads for waveform or duration');
  const first=page.locator('[data-player]').first(),second=page.locator('[data-player]').nth(1);
  await page.screenshot({path:'.verification/v096/player-stopped.png',fullPage:true});
  await first.locator('[data-player-play]').click();await page.waitForFunction(()=>!document.querySelector('[data-player] audio').paused);
  await first.locator('[data-player-seek]').fill('12');await page.waitForFunction(()=>document.querySelector('[data-player] audio').currentTime>=11);
  await first.locator('[data-player-seek]').focus();await page.keyboard.press('ArrowRight');assert.ok(await first.locator('audio').evaluate(audio=>audio.currentTime>=12));
  await page.screenshot({path:'.verification/v096/player-playing.png',fullPage:true});
  await second.locator('[data-player-play]').click();assert.ok(await first.locator('audio').evaluate(audio=>audio.paused),'one audible owner');
  await second.locator('[data-player-play]').click();assert.ok(await second.locator('audio').evaluate(audio=>audio.paused));
  assert.equal(await second.locator('[data-player-status]').textContent(),'','intentional pause does not report a playback failure');
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:'.verification/v096/sound-mobile.png',fullPage:true});
  await page.goto(origin+'/drawer/');assert.equal(await page.locator('.files>details[open]').count(),1,'Drawer starts with one current object open');
  await page.goto(origin+'/drawer/#grain-freeze');assert.notEqual(await page.locator('#grain-freeze').getAttribute('open'),null,'hash opens its object');
  await page.locator('#grain-freeze [data-player-play]').click();assert.ok(await page.locator('#grain-freeze audio').evaluate(audio=>!audio.paused));
  await page.screenshot({path:'.verification/v096/drawer-open.png',fullPage:true});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  assert.ok(await page.locator('#grain-freeze audio').evaluate(audio=>audio.paused),'hidden tabs stop tracks');
  const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(origin+'/sound/');assert.equal(await plain.locator('.releases audio[controls]').count(),5,'native no-JS fallback');await plain.close();
  const normal=await browser.newPage();normal.on('pageerror',error=>errors.push(error.message));
  for(const[width,height]of[[320,568],[360,800],[390,844],[430,932],[768,1024],[1280,800],[1440,900],[1920,1080]]){
    await normal.setViewportSize({width,height});
    for(const route of['/','/sound/','/drawer/','/lab/','/about/']){await normal.goto(origin+route);assert.ok(await normal.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${route} fits ${width}`);assert.equal(await normal.locator('.utility>summary').getAttribute('aria-current'),['/drawer/','/about/'].includes(route)?'page':null);}
    await normal.goto(origin+'/signal/?seed=73F2');await normal.waitForSelector('[data-audbhida][data-stage="open"]');
    for(const selector of['[data-audbhida-exit]','.audbhida-about>summary','[data-sound-toggle]','[data-audbhida-tune]>summary']){const box=await normal.locator(selector).boundingBox();assert.ok(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height,`${selector} has a usable target at ${width}`);}
    await normal.locator('[data-audbhida-tune]>summary').click();const panel=await normal.locator('.audbhida-tune>div').boundingBox();assert.ok(panel.x>=0&&panel.x+panel.width<=width&&panel.y>=0,`Tune fits ${width}`);
  }
  await normal.goto(origin);await normal.keyboard.press('m');assert.notEqual(await normal.evaluate(()=>sessionStorage.getItem('himu:sound')),'on','M is not a global sound shortcut');await normal.setViewportSize({width:320,height:568});await normal.screenshot({path:'.verification/v096/home-320-top.png'});
  await normal.goto(origin+'/lab/afterimage/');await normal.waitForSelector('[data-afterimage] canvas:not([hidden])');
  const memory=normal.locator('[data-afterimage]'),field=memory.locator('canvas');await normal.screenshot({path:'.verification/v096/afterimage-initial.png',fullPage:true});
  const box=await field.boundingBox();for(let i=0;i<12;i++){await normal.mouse.move(box.x+30+(i%3)*65,box.y+50+(i%4)*60);await normal.waitForTimeout(190);}
  await field.focus();await normal.keyboard.press('ArrowRight');await normal.keyboard.press('Enter');assert.ok(Number(await memory.getAttribute('data-layers'))<=8);await normal.screenshot({path:'.verification/v096/afterimage-interacted.png',fullPage:true});
  await normal.emulateMedia({reducedMotion:'reduce'});await normal.waitForFunction(()=>getComputedStyle(document.querySelector('[data-afterimage] canvas')).display==='none');assert.ok(await memory.locator('[data-memory-still]').isVisible());
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});touch.on('pageerror',error=>errors.push(error.message));await touch.goto(origin+'/lab/afterimage/');await touch.waitForSelector('[data-afterimage] canvas:not([hidden])');
  const fieldBox=await touch.locator('[data-afterimage] canvas').boundingBox(),cdp=await touch.context().newCDPSession(touch);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fieldBox.x+80,y:fieldBox.y+80}]});
  for(let i=0;i<5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:fieldBox.x+80+i*30,y:fieldBox.y+80+i*15}]});await touch.waitForTimeout(190);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.ok(Number(await touch.locator('[data-afterimage]').getAttribute('data-layers'))<=8);assert.ok(Number(await touch.locator('[data-afterimage]').getAttribute('data-layers'))>1);await cdp.detach();
  await touch.goto(origin+'/lab/');const preview=touch.locator('[data-afterimage] canvas');await preview.scrollIntoViewIfNeeded();const pb=await preview.boundingBox(),beforeScroll=await touch.evaluate(()=>scrollY),pan=await touch.context().newCDPSession(touch);await pan.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pb.x+pb.width/2,y:pb.y+pb.height/2}]});for(let i=1;i<=5;i++){await pan.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pb.x+pb.width/2,y:pb.y+pb.height/2+i*20}]});await touch.waitForTimeout(25);}await pan.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(150);assert.ok(await touch.evaluate(()=>scrollY)<beforeScroll,'linked Afterimage preview preserves ordinary touch scrolling');await pan.detach();await touch.close();
  assert.deepEqual(errors,[]);console.log('PASS: actual waveform playback/seek/ownership, hidden-tab stop, no prefetch, native fallback, Drawer deep links and eight responsive widths.');
}finally{await browser?.close();server.kill();}
