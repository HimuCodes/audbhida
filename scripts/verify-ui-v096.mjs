import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const origin=(process.env.PREVIEW_URL||'http://127.0.0.1:4382').replace(/\/$/,'');let browser;
const homeSections=['home-intro','transmissions','home-lab','writing-interruption','home-made','home-drawer','about-fragment'];
async function verifyHomeOrder(page){
  assert.deepEqual(await page.locator('#main > header, #main > section, #main > aside').evaluateAll(elements=>elements.map(element=>element.className)),homeSections,'rendered homepage keeps its editorial section order');
  assert.equal(await page.locator('.continue').getAttribute('href'),'#transmissions','the hero points to the next section');
  assert.deepEqual(await page.locator('.home-lab .specimen h2 a').allTextContents(),['Audbhida','Memory Study']);
  assert.deepEqual(await page.locator('.home-made .project h2 a').allTextContents(),['Nirvanagni','Ginti']);
  for(const id of['transmissions','lab'])assert.equal(await page.locator(`#${id}`).count(),1,`unique ${id} anchor`);
  assert.equal(await page.locator('[data-memory-about]').count(),0,'the personal note stays off the homepage specimen');
  const closing=await page.evaluate(()=>{
    const box=selector=>{const b=document.querySelector(selector).getBoundingClientRect();return{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width};};
    return{width:innerWidth,made:box('.home-made'),drawer:box('.home-drawer'),label:box('.home-drawer>div'),list:box('.drawer-list'),about:box('.about-fragment'),files:[...document.querySelectorAll('.drawer-list a')].map(link=>{const b=link.getBoundingClientRect();return{top:b.top,bottom:b.bottom};})};
  });
  assert.ok(closing.drawer.top-closing.made.bottom>=50,'Drawer keeps breathing room after Made');
  assert.ok(closing.about.top-closing.drawer.bottom>=50,'About keeps breathing room after Drawer');
  assert.ok(closing.drawer.width<=951&&closing.about.width<=621,'closing sections retain their authored reading widths');
  for(let i=1;i<closing.files.length;i++)assert.ok(closing.files[i].top-closing.files[i-1].bottom>=8,'Drawer files remain separate, spaced rows');
  if(closing.width>760)assert.ok(closing.list.left-closing.label.right>=25,'desktop Drawer places its label beside the file list');
  else assert.ok(closing.list.top-closing.label.bottom>=20,'mobile Drawer stacks the file list below its label');
}
await mkdir('.verification/v096',{recursive:true});
const server=process.env.PREVIEW_URL?undefined:spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4382'],{stdio:'ignore'});
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,200));}
  browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const errors=[];
  const page=await browser.newPage({viewport:{width:1280,height:900}});page.on('pageerror',error=>errors.push(error.message));const audioRequests=[];page.on('request',request=>{if(/\.(mp3|wav)(?:[?#]|$)/.test(request.url()))audioRequests.push(request.url());});
  await page.goto(origin);await verifyHomeOrder(page);
  await page.locator('.continue').focus();await page.keyboard.press('Enter');assert.equal(new URL(page.url()).hash,'#transmissions','keyboard continuation reaches Transmissions');
  const meaning=page.locator('[data-water-meaning]');await meaning.focus();await page.keyboard.press('Enter');assert.equal(await meaning.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('#water-gloss').textContent(),'one whose rays are cool like snow.');await page.keyboard.press('Space');await page.locator('#water-gloss').waitFor({state:'hidden'});assert.ok(await page.locator('#water-gloss').isHidden());
  assert.ok(!/hima\s*\(snow\)|anshu\s*\(ray\)|Fara Yan/.test(await page.locator('.hero-water-study').textContent()),'hero keeps the meaning without decomposition or visible reference');
  assert.equal(await page.locator('.site-nav .brand-dot').evaluate(dot=>getComputedStyle(dot).color),'rgb(49, 91, 214)','the wordmark dot uses signal blue');
  const textLink=page.locator('.text-link').first();await textLink.hover();assert.deepEqual(await textLink.evaluate(link=>({decoration:getComputedStyle(link).textDecorationLine,border:getComputedStyle(link).borderBottomStyle})),{decoration:'none',border:'solid'},'text-link hover draws one border and no second underline');await textLink.focus();assert.notEqual(await textLink.evaluate(link=>getComputedStyle(link).outlineStyle),'none','links keep a visible keyboard focus');
  const heart=page.locator('.heart');await heart.focus();await page.keyboard.press('Enter');assert.equal(await heart.getAttribute('aria-pressed'),'true');
  // The pressed colour settles over the shared 140ms transition.
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.heart')).color==='rgb(210, 69, 63)');
  assert.equal(await heart.evaluate(button=>getComputedStyle(button).color),'rgb(210, 69, 63)');await heart.click();assert.equal(await heart.getAttribute('aria-pressed'),'false');
  await page.goto(origin+'/sound/');await page.waitForSelector('.player-ready');
  assert.deepEqual(await page.locator('.release h2').allTextContents(),['Me and the fantabulous emancipation of one J','avasab'],'release titles keep their supplied casing');
  assert.deepEqual(await page.locator('.release-heading>a').evaluateAll(links=>links.map(link=>link.href)),['https://soundcloud.com/himumusic/sets/j','https://soundcloud.com/himumusic/sets/avasab'],'release links retain their destinations');
  assert.equal(await page.locator('.catalog>a').getAttribute('href'),'https://soundcloud.com/himumusic/tracks');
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
  const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(origin);await verifyHomeOrder(plain);await plain.locator('.continue').click();assert.equal(new URL(plain.url()).hash,'#transmissions','the next-section link works without JavaScript');await plain.goto(origin+'/sound/');assert.equal(await plain.locator('.releases audio[controls]').count(),5,'native no-JS fallback');await plain.close();
  const normal=await browser.newPage();normal.on('pageerror',error=>errors.push(error.message));
  for(const[width,height]of[[320,568],[360,800],[390,844],[430,932],[768,1024],[1280,800],[1440,900],[1920,1080]]){
    await normal.setViewportSize({width,height});
    for(const route of['/','/sound/','/drawer/','/lab/','/lab/memory-study/','/about/']){await normal.goto(origin+route);if(route==='/')await verifyHomeOrder(normal);assert.ok(await normal.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${route} fits ${width}`);assert.equal(await normal.locator('.utility>summary').getAttribute('aria-current'),['/drawer/','/about/'].includes(route)?'page':null);}
    await normal.goto(origin+'/signal/?seed=73F2');await normal.waitForSelector('[data-audbhida][data-stage="open"]');
    for(const selector of['[data-audbhida-exit]','.audbhida-about>summary','[data-sound-toggle]','[data-audbhida-tune]>summary']){const box=await normal.locator(selector).boundingBox();assert.ok(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height,`${selector} has a usable target at ${width}`);}
    await normal.locator('[data-audbhida-tune]>summary').click();const panel=await normal.locator('.audbhida-tune>div').boundingBox();assert.ok(panel.x>=0&&panel.x+panel.width<=width&&panel.y>=0,`Tune fits ${width}`);
  }
  await normal.goto(origin);await normal.keyboard.press('m');assert.notEqual(await normal.evaluate(()=>sessionStorage.getItem('himu:sound')),'on','M is not a global sound shortcut');await normal.setViewportSize({width:320,height:568});await normal.screenshot({path:'.verification/v096/home-320-top.png'});
  // Retained from the former polish suite: text zoom and missing fonts are
  // different accessibility failures from a narrow viewport.
  const scaled=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  await scaled.goto(origin);await scaled.addStyleTag({content:'html{font-size:200%!important}'});
  assert.ok(await scaled.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Home fits at 200% text size');
  await scaled.close();
  const unstyledFont=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await unstyledFont.route(/\.woff2(?:[?#]|$)/,route=>route.abort());await unstyledFont.goto(origin);await unstyledFont.evaluate(()=>document.fonts.ready);
  assert.ok(await unstyledFont.locator('.home-intro h1').isVisible(),'font fallback keeps the headline readable');
  assert.ok(await unstyledFont.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Home fits with unavailable fonts');await unstyledFont.close();
  const memoryRequests=[];normal.on('request',request=>memoryRequests.push(request.url()));
  await normal.goto(origin+'/lab/memory-study/');await normal.waitForSelector('[data-memory-study][data-ready="1"]');await normal.waitForSelector('[data-memory-study] canvas:not([hidden])');
  const about=normal.locator('[data-memory-about]');await about.locator('summary').focus();await normal.keyboard.press('Enter');
  assert.ok(await about.evaluate(details=>details.open),'Memory Study about opens by keyboard');
  assert.equal(await about.locator('.memory-note').textContent(),'A small study in gratitude to Fara Yan, whose work helped me find its starting point. It also carries the feeling of a quiet lunch in a park in the south of France, on 17 July 2025 — a soft afternoon I wanted to keep.');
  assert.deepEqual(await about.locator('.memory-reference a').evaluateAll(links=>links.map(link=>link.href)),['https://farayan.me/garden','https://farayan.me/','https://farayan.me/dappled'],'factual credit remains separate from the personal note');
  const memory=normal.locator('[data-memory-study]'),field=memory.locator('canvas');assert.equal(await memory.getAttribute('data-mode'),null,'the study drifts under normal motion');
  assert.equal(await field.evaluate(canvas=>getComputedStyle(canvas).pointerEvents),'none','the passive study takes no pointer at all');
  assert.equal(await memory.getAttribute('data-renderer'),'webgl2-pcss');
  assert.ok(await field.evaluate(canvas=>Boolean(canvas.getContext('webgl2'))),'the study runs WebGL2');
  assert.ok(!memoryRequests.some(url=>/\/(?:runtime|audio|composition|audbhida-visual)\.[^/]+\.js|\.(?:mp3|wav)(?:[?#]|$)/.test(url)),'Memory Study loads no Signal engine or audio');
  const frame=()=>field.screenshot();
  const drifting=await frame();await normal.waitForTimeout(350);assert.notDeepEqual(await frame(),drifting,'live lighting and blades move in normal mode');
  await normal.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  const hiddenFrame=await frame();await normal.waitForTimeout(350);assert.deepEqual(await frame(),hiddenFrame,'hidden tabs stop GPU rendering');
  await normal.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:true}));});
  const immersiveFrame=await frame();await normal.waitForTimeout(350);assert.deepEqual(await frame(),immersiveFrame,'Audbhida entry stops the memory preview');
  await normal.evaluate(()=>document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:false})));
  await normal.screenshot({path:'.verification/v096/memory-study.png',fullPage:true});
  await normal.emulateMedia({reducedMotion:'reduce'});await normal.waitForFunction(()=>document.querySelector('[data-memory-study]').dataset.mode==='still');assert.ok(await memory.locator('[data-memory-still]').isHidden());
  const stillFrame=await frame();await normal.waitForTimeout(350);assert.deepEqual(await frame(),stillFrame,'reduced motion holds the WebGL frame');
  await normal.screenshot({path:'.verification/v096/memory-study-still.png',fullPage:true});
  await normal.emulateMedia({reducedMotion:'no-preference'});
  const memoryPlain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await memoryPlain.goto(origin+'/lab/memory-study/');
  await memoryPlain.locator('[data-memory-still]').scrollIntoViewIfNeeded();await memoryPlain.waitForFunction(()=>{const image=document.querySelector('[data-memory-still]');return image?.complete&&image.naturalWidth>0&&image.naturalHeight>0;});
  assert.ok(await memoryPlain.locator('[data-memory-still]').isVisible(),'no-JS keeps the printed artwork');assert.ok(await memoryPlain.locator('[data-memory-scene]').isHidden());
  await memoryPlain.screenshot({path:'.verification/v096/memory-study-no-js.png',fullPage:true});await memoryPlain.close();
  const missingTexture=await browser.newPage();await missingTexture.route('**/images/memory-grass.webp',route=>route.abort());await missingTexture.goto(origin+'/lab/memory-study/');
  await missingTexture.waitForSelector('[data-memory-study][data-ready="0"]');assert.ok(await missingTexture.locator('[data-memory-still]').isVisible(),'a failed texture keeps the print');await missingTexture.close();
  const lost=await browser.newPage();lost.on('pageerror',error=>errors.push(error.message));await lost.goto(origin+'/lab/memory-study/');await lost.waitForSelector('[data-memory-study][data-ready="1"]');
  await lost.evaluate(()=>{window.memoryContext=document.querySelector('[data-memory-scene]').getContext('webgl2');window.memoryContextLoss=window.memoryContext.getExtension('WEBGL_lose_context');window.memoryContextLoss.loseContext();});
  await lost.waitForSelector('[data-memory-study][data-ready="0"]');assert.ok(await lost.locator('[data-memory-still]').isVisible(),'context loss reveals the still');
  await lost.waitForTimeout(150);await lost.evaluate(()=>window.memoryContextLoss.restoreContext());
  await lost.waitForSelector('[data-memory-study][data-ready="1"]');assert.ok(await lost.locator('[data-memory-still]').isHidden(),'restoration rebuilds the live renderer');await lost.close();
  const noGL=await browser.newPage();await noGL.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args);};});
  await noGL.goto(origin+'/lab/memory-study/');await noGL.waitForSelector('[data-memory-study][data-ready="0"]');assert.ok(await noGL.locator('[data-memory-still]').isVisible(),'unavailable WebGL2 retains the print');await noGL.close();
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});touch.on('pageerror',error=>errors.push(error.message));await touch.goto(origin);await touch.locator('[data-water-meaning]').tap();
  // The meaning reveals itself over its own short transition.
  await touch.locator('#water-gloss').waitFor({state:'visible',timeout:4000});
  assert.ok(await touch.locator('#water-gloss').isVisible(),'the name meaning opens by touch');await touch.locator('[data-water-meaning]').tap();await touch.locator('#water-gloss').waitFor({state:'hidden'});assert.ok(await touch.locator('#water-gloss').isHidden());await touch.locator('.heart').tap();assert.equal(await touch.locator('.heart').getAttribute('aria-pressed'),'true','the footer heart works by touch');await touch.goto(origin+'/lab/memory-study/');await touch.waitForSelector('[data-memory-study][data-ready="1"]');assert.equal(await touch.locator('[data-memory-study] canvas').evaluate(canvas=>canvas.getAttribute('tabindex')),null,'the still field takes no focus');
  await touch.goto(origin+'/lab/');const previewStill=touch.locator('[data-memory-study][data-preview="true"] [data-memory-still]');const previewCanvas=touch.locator('[data-memory-study][data-preview="true"] canvas');assert.ok(await previewStill.isVisible(),'linked memory preview keeps its still visible');assert.ok(await previewCanvas.isHidden(),'linked memory preview does not mount a canvas');await previewStill.scrollIntoViewIfNeeded();const pb=await previewStill.boundingBox(),beforeScroll=await touch.evaluate(()=>scrollY),pan=await touch.context().newCDPSession(touch);await pan.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pb.x+pb.width/2,y:pb.y+pb.height/2}]});for(let i=1;i<=5;i++){await pan.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pb.x+pb.width/2,y:pb.y+pb.height/2+i*20}]});await touch.waitForTimeout(25);}await pan.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(150);assert.ok(await touch.evaluate(()=>scrollY)<beforeScroll,'linked memory preview preserves ordinary touch scrolling');await pan.detach();await touch.close();
  assert.deepEqual(errors,[]);console.log('PASS: waveform playback/seek/ownership, hidden-tab stop, no prefetch, native fallback, Drawer deep links, Memory Study motion/stills/fallbacks/touch and eight responsive widths.');
}finally{await browser?.close();server?.kill();}
