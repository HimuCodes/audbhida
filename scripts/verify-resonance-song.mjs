import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4330';
const out = '.verification/resonance-song'; await mkdir(out, {recursive:true});
// Original synthetic fixture: bass, air, transients, then silence. No personal media.
const rate = 48000, duration = 16, wav = Buffer.alloc(44 + rate * duration * 2);
wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(wav.length - 44, 40);
for (let i = 0; i < rate * duration; i++) {
  const t = i / rate, hz = t < 5 ? 80 : t < 10 ? 6400 : 500;
  const amplitude = t < 10 ? .26 : t < 12 ? .3 * Math.exp(-(t * 4 % 1) * 8) : 0;
  wav.writeInt16LE(Math.round(Math.sin(t * hz * Math.PI * 2) * amplitude * 32767), 44 + i * 2);
}
const fixture = out + '/frequency-passages.wav'; await writeFile(fixture, wav);
const browser = await chromium.launch({headless:true,args:['--mute-audio'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
const errors = [], network = [];
async function instrument(context) {
  await context.addInitScript(() => {
    window.songAudit = { contexts:0,closed:0,urls:0,revoked:0 };
    const Original = window.AudioContext;
    if (Original) window.AudioContext = new Proxy(Original, {construct(target,args) {
      window.songAudit.contexts++; const ctx = new target(...args), close=ctx.close.bind(ctx);
      ctx.close = (...args) => {window.songAudit.closed++;return close(...args);}; return ctx;
    }});
    const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
    URL.createObjectURL = (...args) => {window.songAudit.urls++;return create(...args);};
    URL.revokeObjectURL = (...args) => {window.songAudit.revoked++;return revoke(...args);};
  });
  const page = await context.newPage(); page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>network.push({method:r.method(),url:r.url()}));
  await page.goto(origin+'/lab/resonance/'); await page.locator('#plate').waitFor({state:'visible'});
  return page;
}
const state = page => page.evaluate(() => ({paused:document.querySelector('#song-audio').paused,time:document.querySelector('#song-audio').currentTime,renders:document.querySelector('#plate').dataset.renders,running:document.querySelector('#plate').dataset.running,...window.songAudit}));
const pattern = page => page.locator('#plate').evaluate(c=>c.toDataURL());
try {
  for (const mobile of [false,true]) {
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:900},deviceScaleFactor:2}), page=await instrument(context);
    assert.equal((await state(page)).contexts,0); assert.equal(await page.locator('#save').isVisible(),false);
    assert.match(await page.locator('#grain-count').textContent(),mobile?/4,000/:/7,000/);
    assert.ok(await page.locator('#plate').evaluate(c=>c.width===Math.round(c.clientWidth*Math.min(devicePixelRatio||1,2))), 'Live resolution must match screen density up to 2x');
    await page.locator('#song-file').setInputFiles(fixture); await page.locator('#song-play').waitFor({state:'visible'});
    await page.waitForFunction(()=>!document.querySelector('#song-play').disabled);
    const loaded=await state(page); assert.equal(loaded.contexts,0); assert.equal(loaded.paused,true); assert.equal(loaded.time,0);
    await page.locator('#song-play').click(); await page.waitForFunction(()=>document.querySelector('#song-audio').currentTime>2);
    assert.equal((await state(page)).contexts,1); assert.match(await page.locator('#song-band').textContent(),/deep bass/);
    const bass=await pattern(page); await page.locator('#song-play').click();
    const pause=await state(page); await page.waitForTimeout(250); assert.equal((await state(page)).renders,pause.renders); assert.equal((await state(page)).time,pause.time);
    await page.locator('#song-seek').press('Home'); for(let i=0;i<62;i++)await page.locator('#song-seek').press('ArrowRight');
    await page.locator('#song-play').click(); await page.waitForFunction(()=>document.querySelector('#song-audio').currentTime>8);
    assert.match(await page.locator('#song-band').textContent(),/air/); assert.notEqual(await pattern(page),bass);
    await page.locator('#song-mute').click(); const muted=await state(page); await page.waitForTimeout(150); assert.ok((await state(page)).time>muted.time); assert.equal(await page.locator('#song-mute').getAttribute('aria-pressed'),'true');
    await page.screenshot({path:out+`/${mobile?'mobile':'desktop'}-song.png`,fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#source-tone').click(); assert.equal((await state(page)).paused,true); assert.equal((await state(page)).running,'false');
    await page.locator('#sound').click(); assert.equal((await state(page)).contexts,1);
    await page.locator('#source-song').click(); assert.equal((await state(page)).running,'false');
    await page.locator('#song-play').click(); await page.waitForFunction(()=>!document.querySelector('#song-audio').paused);
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
    assert.equal((await state(page)).paused,true);
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});
    assert.equal((await state(page)).running,'false');
    await page.locator('#song-file').setInputFiles(fixture); await page.waitForFunction(()=>!document.querySelector('#song-play').disabled);
    assert.equal((await state(page)).revoked,1); assert.equal((await state(page)).paused,true);
    await page.locator('#remove-song').click(); assert.equal((await state(page)).revoked,2); assert.equal(await page.locator('#song-audio').getAttribute('src'),null);
    await page.locator('#song-file').setInputFiles({name:'broken.wav',mimeType:'audio/wav',buffer:Buffer.from('not an audio file')});
    await page.locator('#song-error').waitFor({state:'visible'}); assert.equal((await state(page)).paused,true);
    await page.locator('#song-file').setInputFiles(fixture); await page.waitForFunction(()=>!document.querySelector('#song-play').disabled);await page.locator('#song-play').click();
    await page.setViewportSize({width:mobile?390:1280,height:300});await page.locator('footer').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#song-audio').paused);assert.equal((await state(page)).running,'false');
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false})));
    const disposed=await state(page);assert.equal(disposed.closed,1);assert.equal(disposed.revoked,disposed.urls);assert.equal(disposed.paused,true);
    await context.close();
  }
  const reduced=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}), page=await instrument(reduced);
  await page.locator('#song-file').setInputFiles(fixture);await page.waitForFunction(()=>!document.querySelector('#song-play').disabled);await page.locator('#song-play').click();
  await page.waitForFunction(()=>document.querySelector('#song-audio').currentTime>1);
  const before=await state(page);await page.waitForTimeout(250);assert.equal((await state(page)).renders,before.renders);
  await page.locator('#update-pattern').click();assert.ok(Number((await state(page)).renders)>Number(before.renders));
  await page.locator('#song-seek').press('End');await page.waitForFunction(()=>document.querySelector('#song-audio').ended || document.querySelector('#song-audio').paused);assert.equal((await state(page)).running,'false');
  await page.screenshot({path:out+'/reduced-motion.png',fullPage:true});await reduced.close();
  // Same dominant band throughout: changing rhythm must still yield distinct forms.
  const rhythmic=Buffer.alloc(44+rate*24*2);wav.copy(rhythmic,0,0,44);
  rhythmic.writeUInt32LE(rhythmic.length-8,4);rhythmic.writeUInt32LE(rhythmic.length-44,40);
  for(let i=0;i<rate*24;i++){
    const t=i/rate, amplitude=.025+.3*Math.exp(-(t*2%1)*7);
    rhythmic.writeInt16LE(Math.round(Math.sin(t*500*Math.PI*2)*amplitude*32767),44+i*2);
  }
  const journeyContext=await browser.newContext({viewport:{width:1280,height:900}}),journey=await instrument(journeyContext);
  await journey.locator('#song-file').setInputFiles({name:'rhythmic-study.wav',mimeType:'audio/wav',buffer:rhythmic});
  await journey.waitForFunction(()=>!document.querySelector('#song-play').disabled);await journey.locator('#song-play').click();
  const forms=new Set(), captures=[];
  await journey.evaluate(()=>{window.seenForms=new Set();new MutationObserver(()=>window.seenForms.add(document.querySelector('#plate').dataset.form)).observe(document.querySelector('#plate'),{attributes:true,attributeFilter:['data-form']});});
  for(const seconds of [3,7,11,15,19,23]){
    await journey.waitForFunction(t=>document.querySelector('#song-audio').currentTime>=t,seconds);
    const form=await journey.locator('#plate').getAttribute('data-form');forms.add(form);
    await journey.locator('#plate').screenshot({path:out+`/journey-${seconds}s.png`});
    captures.push({seconds,form});
  }
  const seen=await journey.evaluate(()=>Array.from(window.seenForms));
  assert.ok(seen.length>=4,`Only ${seen.length} distinct forms during rhythmic playback`);
  await writeFile(out+'/journey.json',JSON.stringify(captures,null,2));
  await journeyContext.close();
  const stereo=Buffer.alloc(44+48000*2*4);wav.copy(stereo,0,0,44);
  stereo.writeUInt32LE(stereo.length-8,4);stereo.writeUInt16LE(2,22);stereo.writeUInt32LE(48000*4,28);stereo.writeUInt16LE(4,32);stereo.writeUInt32LE(stereo.length-44,40);
  for(let i=0;i<96000;i++){const v=Math.round(Math.sin(i/48000*500*Math.PI*2)*.26*32767);stereo.writeInt16LE(v,44+i*4);stereo.writeInt16LE(-v,46+i*4);}
  const stereoContext=await browser.newContext({viewport:{width:1280,height:900}}),stereoPage=await instrument(stereoContext);
  await stereoPage.locator('#song-file').setInputFiles({name:'opposite-phase.wav',mimeType:'audio/wav',buffer:stereo});await stereoPage.waitForFunction(()=>!document.querySelector('#song-play').disabled);
  await stereoPage.locator('#song-play').click();await stereoPage.waitForFunction(()=>document.querySelector('#song-audio').currentTime>1);
  assert.match(await stereoPage.locator('#song-band').textContent(),/low mids/);await stereoContext.close();
  assert.deepEqual(errors,[]);assert.equal(network.filter(r=>r.method!=='GET').length,0);assert.equal(network.filter(r=>!r.url.startsWith(origin)&&!r.url.startsWith('blob:')).length,0);
  await writeFile(out+'/checks.json',JSON.stringify({passed:true,networkRequests:network.length,fileUploads:0,errors},null,2));
  console.log('PASS Resonance song: local selection, six-band response, playback/pause/seek, muted visuals, one context, source switching, replacement/revocation, invalid files, visibility, offscreen pause, reduced motion, no uploads and desktop/mobile layout.');
} finally {await browser.close();}
