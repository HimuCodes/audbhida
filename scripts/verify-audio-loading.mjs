import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/astro/astro.js','dev','--host','127.0.0.1','--port','4335'],{stdio:'ignore'});
let browser,release;
const held=new Promise(resolve=>release=resolve);
try {
  for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4335')).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH});
  const page=await browser.newPage();
  await page.addInitScript(()=>{
    const original=window.fetch;window.sampleRequests=0;window.wholeSources=[];window.wholeStops=[];
    window.fetch=(input,init)=>{if(String(input).includes('/audio/'))window.sampleRequests++;return original(input,init);};
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.duration>6)window.wholeSources.push({seconds:this.buffer.duration,at:args[0],now:this.context.currentTime});return start.apply(this,args);};
    const stop=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop=function(...args){if(this.buffer?.duration>6&&args[0]-this.context.currentTime<.1)window.wholeStops.push(this.buffer.duration);return stop.apply(this,args);};
  });
  await page.route('**/audio/**',async route=>{await held;await route.continue().catch(()=>{});});
  await page.goto('http://127.0.0.1:4335/signal/');
  await page.waitForSelector('[data-sound-toggle]:enabled');
  // Join after the initial sample onset has passed, as a visitor normally would.
  await page.waitForTimeout(1600);
  await page.locator('[data-sound-toggle]').click();
  await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true', null, {timeout:2000});
  assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'true','Sound must enable without waiting for held sample requests');
  assert.equal(await page.evaluate(()=>window.sampleRequests),10,'all ten fetches start before any response is released');
  release();
  await page.waitForFunction(()=>window.wholeSources.length>0,null,{timeout:3000});
  assert.ok(await page.evaluate(()=>window.wholeSources.every(source=>source.at-source.now<.8)),'late samples enter at the next beat, not the next form');
  await page.locator('summary').filter({hasText:'tune /'}).click();
  await page.locator('[data-setting=density]').fill('5');
  assert.equal(await page.evaluate(()=>window.wholeStops.length),0,'changing density must let sustained recordings breathe');
  await page.locator('[data-layer=grain]').click();
  assert.ok(await page.evaluate(()=>window.wholeStops.length)>0,'disabling Grain must stop its recordings');
  await page.locator('[data-sound-toggle]').click();
  // A second cold load must not start sounds after consent has been revoked.
  const muted=await browser.newPage();let releaseMuted;
  const pendingMuted=new Promise(resolve=>releaseMuted=resolve);
  let started=0;
  muted.on('console',message=>{if(message.text()==='whole recording started')started++;});
  await muted.addInitScript(()=>{const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.duration>6)console.log('whole recording started');return start.apply(this,args);};});
  await muted.route('**/audio/**',async route=>{await pendingMuted;await route.continue().catch(()=>{});});
  await muted.goto('http://127.0.0.1:4335/signal/');
  await muted.locator('[data-sound-toggle]:enabled').click();
  await muted.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true');
  await muted.locator('[data-sound-toggle]').click();releaseMuted();
  await muted.waitForTimeout(1500);assert.equal(started,0,'late decoding must respect mute');
  console.log('PASS: immediate enable, ten parallel fetches, delayed entry, sustained settings, layer stop, and mute during loading');
}finally{release();await browser?.close();server.kill();}
