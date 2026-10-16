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
    for(const route of['/','/sound/','/drawer/','/lab/','/about/']){await normal.goto(origin+route);assert.ok(await normal.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${route} fits ${width}`);}
  }
  await normal.goto(origin);await normal.setViewportSize({width:320,height:568});await normal.screenshot({path:'.verification/v096/home-320-top.png'});
  await normal.goto(origin+'/lab/afterimage/');await normal.waitForSelector('[data-afterimage] canvas:not([hidden])');
  const memory=normal.locator('[data-afterimage]'),field=memory.locator('canvas');await normal.screenshot({path:'.verification/v096/afterimage-initial.png',fullPage:true});
  const box=await field.boundingBox();for(let i=0;i<12;i++){await normal.mouse.move(box.x+30+(i%3)*65,box.y+50+(i%4)*60);await normal.waitForTimeout(190);}
  await field.focus();await normal.keyboard.press('ArrowRight');await normal.keyboard.press('Enter');assert.ok(Number(await memory.getAttribute('data-layers'))<=8);await normal.screenshot({path:'.verification/v096/afterimage-interacted.png',fullPage:true});
  await normal.emulateMedia({reducedMotion:'reduce'});await normal.waitForFunction(()=>getComputedStyle(document.querySelector('[data-afterimage] canvas')).display==='none');assert.ok(await memory.locator('[data-memory-still]').isVisible());
  assert.deepEqual(errors,[]);console.log('PASS: actual waveform playback/seek/ownership, hidden-tab stop, no prefetch, native fallback, Drawer deep links and eight responsive widths.');
}finally{await browser?.close();server.kill();}
