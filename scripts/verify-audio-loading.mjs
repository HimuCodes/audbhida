import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';
const selectedIds=[...new Set(generatePhrase(initialState()).flatMap(event=>event.sampleId?[event.sampleId]:[]))];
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
  await page.goto('http://127.0.0.1:4335/sound/');
  const entry=page.locator('[data-audbhida-portal]');await entry.scrollIntoViewIfNeeded();await page.waitForSelector('[data-portal-ready]');
  await page.evaluate(async()=>{const{audio}=await import('/src/lib/signal/audio.ts');const schedule=audio.schedule.bind(audio);window.entrySchedules=[];audio.schedule=(event,at)=>{window.entrySchedules.push({id:event.id,velocity:event.velocity,stage:document.querySelector('[data-audbhida]')?.getAttribute('data-stage')});schedule(event,at);};});
  await entry.click();
  await page.waitForSelector('[data-audbhida][data-stage="open"]');
  assert.ok(await page.evaluate(()=>window.entrySchedules.some(event=>event.id==='portal:0'&&event.velocity===.35&&event.stage==='entering')),'the original quiet portal Pulse is audible during the frozen handoff');
  await page.waitForSelector('[data-sound-toggle]:enabled');
  // Join after the initial sample onset has passed, as a visitor normally would.
  await page.waitForTimeout(1600);
  await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true', null, {timeout:2000});
  assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'true','Sound must enable without waiting for held sample requests');
  assert.equal(await page.evaluate(()=>window.sampleRequests),selectedIds.length,'only the selected set starts in parallel before any response is released');
  assert.ok(selectedIds.length<=4);
  release();
  await page.waitForFunction(()=>window.wholeSources.length>0,null,{timeout:3000});
  assert.ok(await page.evaluate(()=>window.wholeSources.every(source=>source.at-source.now<.8)),'late samples enter at the next beat, not the next form');
  await page.locator('[data-audbhida-tune]>summary').click();
  await page.locator('[data-audbhida] [data-setting=density]').fill('5');
  assert.equal(await page.evaluate(()=>window.wholeStops.length),0,'changing density must let sustained recordings breathe');
  await page.locator('[data-audbhida] [data-layer=grain]').click();
  assert.ok(await page.evaluate(()=>window.wholeStops.length)>0,'disabling Grain must stop its recordings');
  await page.locator('[data-sound-toggle]').click();
  // A second cold load must not start sounds after consent has been revoked.
  const muted=await browser.newPage();let releaseMuted;
  const pendingMuted=new Promise(resolve=>releaseMuted=resolve);
  let started=0;
  muted.on('console',message=>{if(message.text()==='whole recording started')started++;});
  await muted.addInitScript(()=>{const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.duration>6)console.log('whole recording started');return start.apply(this,args);};});
  await muted.route('**/audio/**',async route=>{await pendingMuted;await route.continue().catch(()=>{});});
  await muted.goto('http://127.0.0.1:4335/signal/?seed=73F2');
  await muted.waitForSelector('[data-audbhida][data-stage="open"]');
  await muted.locator('[data-sound-toggle]:enabled').click();
  await muted.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true');
  await muted.locator('[data-sound-toggle]').click();releaseMuted();
  await muted.waitForTimeout(1500);assert.equal(started,0,'late decoding must respect mute');
  const failed=await browser.newPage();
  await failed.route('**/audio/**',route=>route.fulfill({status:404,body:'unavailable'}));
  await failed.goto('http://127.0.0.1:4335/signal/?seed=73F2');await failed.waitForSelector('[data-audbhida][data-stage="open"]');
  await failed.locator('[data-sound-toggle]').click();
  await failed.waitForFunction(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');const stats=audio.diagnostics();return stats.failed.length>0&&stats.pending===0;});
  const fallback=await failed.evaluate(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');return audio.diagnostics();});
  assert.equal(fallback.ids.length,0);assert.equal(fallback.failed.length,selectedIds.length);
  await failed.waitForFunction(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');return audio.diagnostics().voices>0;});
  assert.equal(await failed.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'true','missing recordings do not prevent generated playback');
  // Repeated seed changes must evict unused decodes, retain one listener and release on exit.
  const banks=[];
  await page.locator('[data-audbhida] [data-layer=grain]').click();await page.locator('[data-sound-toggle]').click();
  for(let i=0;i<6;i++){
    await page.locator('[data-audbhida] [data-new]').click();
    await page.waitForFunction(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');return audio.diagnostics().pending===0;});
    const stats=await page.evaluate(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');return audio.diagnostics();});
    assert.ok(stats.ids.length<=4&&stats.selected.length<=4&&stats.decodedBytes<24*1024*1024,'decoded bank stays bounded');
    assert.equal(stats.listeners,1,'one active sample-ready listener');banks.push(stats.decodedBytes);
  }
  await page.locator('[data-audbhida-exit]').click();await page.waitForURL('http://127.0.0.1:4335/sound/');
  const clean=await page.evaluate(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');return audio.diagnostics();});
  assert.equal(clean.decodedBytes??0,0);assert.equal(clean.pending,0);assert.equal(clean.listeners,0);
  console.log('Decoded bank bytes across six seeds:',banks.join(', '));
  console.log('PASS: immediate enable, selected parallel fetches, delayed entry, sustained settings, layer stop, mute during loading and missing-sample fallback');
}finally{release();await browser?.close();server.kill();}
