import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir, writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {verifyMemoryExpansion} from './verify-memory-expansion.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mode = process.argv.includes('--dev') ? 'development' : 'production';
const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4325';
const started = performance.now(), errors = [], requests = [];
const server = process.env.PREVIEW_URL ? undefined : spawn(process.execPath, [
  'node_modules/astro/astro.js', mode === 'production' ? 'preview' : 'dev',
  '--host', '127.0.0.1', '--port', '4325',
], {stdio: 'ignore', env: {...process.env, ASTRO_TELEMETRY_DISABLED: '1'}});
let browser;
const audioFile = url => /\.(?:mp3|wav)(?:[?#]|$)/.test(url);
const fits = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${new URL(page.url()).pathname} fits the viewport`);
const watch = page => {
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(request.url()));
};

async function home(page) {
  await page.goto(origin);
  await page.evaluate(async () => { await document.fonts.ready; });
  assert.deepEqual(await page.locator('#main > header, #main > section, #main > aside').evaluateAll(elements => elements.map(element => element.className)), [
    'home-intro', 'home-poem', 'home-made', 'home-lab', 'writing-interruption', 'home-drawer', 'about-fragment',
  ], 'homepage keeps its section order');
  assert.equal(await page.locator('.continue').getAttribute('href'), '#poem');
  assert.deepEqual(await page.locator('.home-lab .specimen h2 a').allTextContents(), ['Audbhida', 'Memory Study']);
  assert.deepEqual(await page.locator('.home-made .project h2 a').allTextContents(), ['CableScope', 'Slipper Zero']);
  const layout = await page.evaluate(() => {
    const box = selector => {
      const b = document.querySelector(selector).getBoundingClientRect();
      return {left:b.left, right:b.right, top:b.top, bottom:b.bottom, width:b.width};
    };
    return {width:innerWidth, made:box('.home-made'), drawer:box('.home-drawer'), label:box('.home-drawer>div'), list:box('.drawer-list'), about:box('.about-fragment'),
      files:[...document.querySelectorAll('.drawer-list a')].map(link => { const b=link.getBoundingClientRect(); return {top:b.top,bottom:b.bottom}; })};
  });
  assert.ok(layout.drawer.top-layout.made.bottom>=50 && layout.about.top-layout.drawer.bottom>=50, 'Drawer and About retain section spacing');
  assert.ok(layout.drawer.width<=951 && layout.about.width<=621, 'closing sections retain their reading widths');
  for (let i=1;i<layout.files.length;i++) assert.ok(layout.files[i].top-layout.files[i-1].bottom>=8, 'Drawer files are separate, spaced rows');
  if (layout.width>760) assert.ok(layout.list.left-layout.label.right>=25, 'desktop Drawer has two columns');
  else assert.ok(layout.list.top-layout.label.bottom>=20, 'mobile Drawer stacks its label and files');
  await fits(page);
}

try {
  let reachable = false;
  for (let attempt=0;attempt<60;attempt++) {
    try { reachable=(await fetch(origin, {signal:AbortSignal.timeout(1000)})).ok; } catch {}
    if (reachable || server && server.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(reachable, 'local Astro server started');
  const unpublished = [
    '/to%20be%20published%20as%20is/Antimatter.md', '/local-sources/writing/Antimatter.md',
    ...['local-sources/writing/Antimatter.md', '00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md', '.verification/audio.json']
      .map(file => encodeURI('/@fs/'+process.cwd().replaceAll('\\','/')+'/'+file)),
  ];
  for (const route of unpublished) assert.ok([403,404].includes((await fetch(origin+route)).status), `unpublished source is unavailable: ${route}`);
  browser = await chromium.launch({headless:true, args:['--enable-unsafe-swiftshader'], ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} : {})});
  const desktop = await browser.newContext({viewport:{width:1280,height:900}});
  await desktop.addInitScript(() => {
    window.smokeAudioGestures=[];
    const Context=window.AudioContext;
    window.AudioContext=new Proxy(Context,{construct(target,args){window.smokeAudioGestures.push(navigator.userActivation.isActive);return Reflect.construct(target,args);}});
  });
  const page=await desktop.newPage();watch(page);
  await home(page);
  const focusBackdrop=page.locator('[data-viewport-focus]');
  assert.equal(await focusBackdrop.count(),1,'homepage has one viewport focus backdrop');
  assert.deepEqual(await focusBackdrop.evaluate(element=>({hidden:element.getAttribute('aria-hidden'),pointerEvents:getComputedStyle(element).pointerEvents,opacity:getComputedStyle(element).opacity,mainFilter:getComputedStyle(document.querySelector('#main')).filter})),{hidden:'true',pointerEvents:'none',opacity:'1',mainFilter:'none'},'desktop focus backdrop is hidden from assistive tech, passive and does not filter page content');
  await page.locator('.continue').focus();
  assert.equal(await focusBackdrop.evaluate(element=>getComputedStyle(element).visibility),'hidden','keyboard focus immediately clears the homepage backdrop');
  await page.keyboard.press('Enter');
  assert.equal(new URL(page.url()).hash,'#poem');
  const meaning=page.locator('[data-water-meaning]');await meaning.focus();await page.keyboard.press('Enter');
  assert.equal(await meaning.getAttribute('aria-expanded'),'true');
  assert.equal(await page.locator('#water-gloss').textContent(),'one whose rays are cool like snow.');
  await page.keyboard.press('Space');assert.ok(await page.locator('#water-gloss').isHidden());
  const heart=page.locator('.heart');await heart.focus();await page.keyboard.press('Enter');
  assert.equal(await heart.getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.heart')).color==='rgb(216, 91, 139)');
  await heart.click();assert.equal(await heart.getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('.site-nav .brand-dot').evaluate(dot=>getComputedStyle(dot).color),'rgb(49, 91, 214)');
  assert.match(await page.locator('[data-ist-clock]').textContent(),/^IST · \d{2}:\d{2}$/,'footer shows compact IST time');
  assert.equal(await page.locator('.site-footer a[href="https://himu.me"]').count(),0,'footer has one home mark');
  assert.deepEqual(await page.locator('.site-footer a').evaluateAll(links=>links.map(link=>link.getAttribute('href'))),['/','mailto:tiwari.himanshu@proton.me'],'footer keeps a compact home mark and contact link');
  const utility=page.locator('.utility>summary');await utility.focus();await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('.utility-menu a').first().evaluate(link=>link===document.activeElement),'menu links are immediately reachable by keyboard');
  await page.keyboard.press('Escape');
  assert.ok(await utility.evaluate(summary=>summary===document.activeElement&&!summary.parentElement.open),'Escape closes utility menu and returns focus');
  const link=page.locator('.text-link').first();await link.hover();
  assert.deepEqual(await link.evaluate(a=>({decoration:getComputedStyle(a).textDecorationLine,border:getComputedStyle(a).borderBottomStyle})),{decoration:'none',border:'solid'},'text links have one underline treatment');

  await page.locator('.site-nav a[href="/made/"]').click();await page.waitForURL('**/made/');await page.waitForSelector('.list-entry h2 a[href="/made/ginti/"]');
  await page.locator('.list-entry h2 a[href="/made/ginti/"]').click();await page.waitForURL('**/made/ginti/');await page.waitForSelector('[data-ginti] textarea');
  assert.equal(await page.locator('[data-ginti] textarea').count(),1,'Ginti mounts after client navigation');
  await page.goBack();await page.waitForURL('**/made/');await page.waitForSelector('.list-entry h2 a[href="/made/ginti/"]');
  await page.goForward();await page.waitForURL('**/made/ginti/');await page.waitForSelector('[data-ginti] textarea');
  assert.equal(await page.locator('[data-ginti] textarea').count(),1,'Ginti survives browser Forward');
  await page.locator('.site-nav .brand').click();await page.waitForURL(origin+'/');
  await page.locator('[data-water-meaning]').click();
  assert.equal(await page.locator('[data-water-meaning]').getAttribute('aria-expanded'),'true','homepage hero controls rebind after client navigation');
  const routeMenu=page.locator('.utility>summary');await routeMenu.click();
  await page.locator('.utility-menu a[href="/drawer/"]').click();await page.waitForURL('**/drawer/');
  assert.ok(await page.locator('h1').isVisible(),'utility menu navigates to Drawer');

  await page.locator('.site-nav a[href="/sound/"]').click();await page.waitForURL('**/sound/');await page.waitForSelector('.player-ready');
  assert.deepEqual(await page.locator('.release h2').allTextContents(),['Me and the fantabulous emancipation of one J','avasab']);
  assert.deepEqual(await page.locator('.release-heading>a').evaluateAll(links=>links.map(link=>link.href)),['https://soundcloud.com/himumusic/sets/j','https://soundcloud.com/himumusic/sets/avasab']);
  assert.equal(await page.locator('.catalog>a').getAttribute('href'),'https://soundcloud.com/himumusic/tracks');
  assert.equal(await page.locator('.releases audio').count(),5);
  assert.ok(!requests.some(audioFile),'Home and Sound fetch no recording before consent');
  const first=page.locator('[data-player]').first(), second=page.locator('[data-player]').nth(1);
  await first.locator('[data-player-play]').click();await page.waitForFunction(()=>!document.querySelector('[data-player] audio').paused);
  await second.locator('[data-player-play]').click();await page.waitForFunction(()=>!document.querySelectorAll('[data-player] audio')[1].paused);
  assert.ok(await first.locator('audio').evaluate(audio=>audio.paused),'only one player is audible');
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  assert.ok(await second.locator('audio').evaluate(audio=>audio.paused),'hidden tabs stop playback');
  await page.locator('.utility>summary').click();await page.locator('.utility-menu a[href="/drawer/"]').click();await page.waitForURL('**/drawer/');
  await page.goto(origin+'/drawer/#afters');
  assert.notEqual(await page.locator('#afters').getAttribute('open'),null,'Drawer deep links open their object');
  assert.ok(await page.locator('#afters audio').evaluate(audio=>audio.paused),'Drawer does not autoplay');

  await page.goto(origin);
  const portal=page.locator('[data-audbhida-portal]');await portal.scrollIntoViewIfNeeded();await page.waitForSelector('[data-portal-ready]');await portal.focus();
  let releaseSamples;
  const sampleResponses = new Promise(resolve => { releaseSamples=resolve; }), heldSamples=[];
  await page.route('**/audio/oddity/*.mp3',async route=>{
    heldSamples.push(route.request().url());
    await sampleResponses;
    await route.continue().catch(()=>{});
  });
  const original=await portal.evaluate(source=>{
    window.smokeCanvas=source.querySelector('canvas');
    return {scroll:scrollY,title:document.title,seed:source.dataset.seed};
  });
  await portal.press('Enter');await page.waitForSelector('[data-audbhida][data-stage="open"]');
  const instrument=page.locator('[data-audbhida] [data-instrument]');
  assert.ok(await instrument.locator('canvas').evaluate(canvas=>canvas===window.smokeCanvas),'portal keeps the same Canvas');
  assert.equal(await instrument.getAttribute('data-seed'),original.seed,'portal keeps its seed');
  assert.ok(await page.evaluate(()=>window.smokeAudioGestures.length===1&&window.smokeAudioGestures.every(Boolean)),'audio unlock occurs in a trusted gesture');
  await page.waitForFunction(()=>document.querySelector('[data-sound-toggle]')?.getAttribute('aria-pressed')==='true');
  assert.ok(heldSamples.length>0&&heldSamples.length<=4,'sound enables while the bounded selected recordings are still loading');
  releaseSamples();await page.unroute('**/audio/oddity/*.mp3');
  await instrument.locator('canvas').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
  assert.match(await instrument.locator('[data-status]').textContent(),/Planted/,'keyboard input plants in the garden');
  await page.keyboard.press('Escape');await page.waitForURL(origin+'/');
  assert.equal(await page.title(),original.title);
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-original.scroll)<3,'Audbhida restores scroll');
  assert.ok(await portal.evaluate(source=>source===document.activeElement),'Audbhida restores focus');
  assert.equal(await page.locator('[inert]').count(),0,'Audbhida restores the background');
  await page.goForward();await page.waitForSelector('[data-audbhida][data-stage="open"]');
  assert.ok(await page.locator('[data-audbhida] [data-instrument] canvas').evaluate(canvas=>canvas===window.smokeCanvas),'Audbhida browser Forward restores its original Canvas');
  await page.goBack();await page.waitForURL(origin+'/');
  assert.ok(await portal.evaluate(source=>source===document.activeElement),'Audbhida browser Back restores the source focus');
  await desktop.close();

  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const phone=await mobile.newPage();watch(phone);const phoneAudio=[];phone.on('request',request=>{if(audioFile(request.url()))phoneAudio.push(request.url());});
  await home(phone);
  assert.ok(await phone.locator('.viewport-lens-strip').evaluateAll(strips=>strips.every(el=>getComputedStyle(el).transform==='none')),'reduced motion keeps actual lens surfaces static');
  await phone.locator('[data-water-meaning]').tap();assert.ok(await phone.locator('#water-gloss').isVisible(),'name meaning supports touch');
  await phone.goto(origin+'/signal/?seed=A19C&entropy=0.85');await phone.waitForSelector('[data-audbhida][data-stage="open"]');
  assert.equal(await phone.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'false','fresh direct entry remains silent');
  assert.deepEqual(phoneAudio,[],'direct entry fetches no recording');
  assert.equal(await phone.locator('[data-instrument]').getAttribute('data-seed'),'A19C');
  assert.match(await phone.locator('[data-status]').textContent(),/static growth updates/,'reduced motion uses discrete growth');
  const reducedFrames=Number(await phone.locator('[data-instrument]').getAttribute('data-render-count'));
  await phone.waitForTimeout(500);
  assert.ok(Number(await phone.locator('[data-instrument]').getAttribute('data-render-count'))-reducedFrames<15,'reduced motion has no continuous rendering loop');
  await fits(phone);
  for(const selector of ['[data-audbhida-exit]','.audbhida-about>summary','[data-sound-toggle]','[data-audbhida-tune]>summary']){
    const b=await phone.locator(selector).boundingBox();assert.ok(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.x+b.width<=390&&b.y>=0&&b.y+b.height<=844,`${selector} fits mobile with a usable target`);
  }
  await mobile.close();

  const plain=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const fallback=await plain.newPage();watch(fallback);
  for(const route of ['/','/made/','/notes/','/about/','/lab/','/drawer/','/sound/','/lab/memory-study/','/signal/']){
    const response=await fallback.goto(origin+route);assert.equal(response.status(),200,`${route} is available`);
    assert.ok(await fallback.locator('h1').isVisible(),`${route} has its content without JavaScript`);await fits(fallback);
    if(route==='/sound/')assert.equal(await fallback.locator('.releases audio[controls]').count(),5,'native recording controls remain usable without JavaScript');
    if(route==='/lab/memory-study/')assert.ok(await fallback.locator('[data-memory-still]').isVisible(),'Memory keeps its fallback artwork');
    if(route==='/signal/')assert.ok(await fallback.locator('.static-print img').isVisible(),'Audbhida keeps its fallback artwork');
  }
  await plain.close();
  await verifyMemoryExpansion(browser,origin);
  assert.deepEqual(errors,[],'no uncaught page errors');
  if(mode==='production')assert.ok(!requests.some(url=>url.includes('/@vite/client')||url.includes('/src/')),'shipping checks use built production assets');
  console.log(`PASS: ${mode} browser smoke — homepage/layout, music consent, Audbhida, Memory, mobile and no-JS (${((performance.now()-started)/1000).toFixed(1)}s).`);
} catch(error) {
  await mkdir('.verification',{recursive:true});
  const page=browser?.contexts().flatMap(context=>context.pages()).filter(page=>!page.isClosed()).at(-1);
  await page?.screenshot({path:'.verification/browser-failure.png',fullPage:true}).catch(()=>{});
  await writeFile('.verification/browser-failure.txt',`${error.stack}\n${errors.join('\n')}\n`);
  throw error;
} finally {await browser?.close();server?.kill();}
