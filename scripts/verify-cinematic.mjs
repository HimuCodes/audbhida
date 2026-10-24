import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
const origin = 'http://127.0.0.1:4392', baseline = 'http://127.0.0.1:4393';
const out = '.verification/cinematic';
await mkdir(out, {recursive:true});
const servers = [spawn(process.execPath, ['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4392'], {stdio:'ignore'})];
const captureBaseline = process.argv.includes('--capture');
if (captureBaseline) servers.push(spawn(process.execPath, ['node_modules/astro/astro.js','preview','--root','.verification/baseline-source','--host','127.0.0.1','--port','4393'], {stdio:'ignore'}));
let browser;
try {
  for (const url of [origin, ...(captureBaseline ? [baseline] : [])]) {
    for (let i=0;i<100;i++) { try { if((await fetch(url)).ok) break; } catch {} await new Promise(r=>setTimeout(r,200)); }
  }
  browser = await chromium.launch({headless:true, args:['--enable-unsafe-swiftshader'], ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH}: {})});
  const errors = [], audio = [];
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror', e=>errors.push(e.message));
  page.on('request', r=>{if(/\.(mp3|wav)(?:[?#]|$)/.test(r.url())) audio.push(r.url());});
  const ready = async p => { await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-page-transition')); await p.waitForTimeout(180); };
  const goto = async (path,p=page,base=origin) => { await p.goto(base+path); await ready(p); };
  const lens = page.locator('[data-viewport-focus]');
  const geometry = () => page.locator('.viewport-lens-strip').evaluateAll(strips=>strips.map(el=>({top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,filter:getComputedStyle(el).backdropFilter,transform:getComputedStyle(el).transform})));
  await goto('/notes/');
  assert.match(await page.locator('.inner-header').innerText(),/Thoughts, fragments, and poems, kept before they got away\./);
  const poems = await page.locator('.poem-entry a').evaluateAll(links=>links.map(a=>({href:a.getAttribute('href'),title:a.textContent.trim()})));
  assert.equal(await page.locator('#poems-title').textContent(), 'poems / '+String(poems.length).padStart(2,'0'));
  assert.equal(await page.locator('.viewport-lens-strip').count(),6);
  const bands = await page.locator('.viewport-lens-strip').evaluateAll(strips=>strips.map(el=>({edge:el.dataset.edge,depth:el.dataset.depth,h:Math.min(innerHeight,el.getBoundingClientRect().bottom)-Math.max(0,el.getBoundingClientRect().top),filter:getComputedStyle(el).backdropFilter})));
  assert.equal(bands.find(b=>b.edge==='top'&&b.depth==='outer').h,144);
  assert.equal(bands.find(b=>b.edge==='bottom'&&b.depth==='outer').h,108);
  assert.ok(bands.every(b=>b.filter.includes('blur(')));
  const restingGeometry=await geometry();
  await page.mouse.move(1100,450);
  await page.mouse.wheel(0,340);
  await page.waitForTimeout(60);
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.scrollDirection),'down');
  const down=await geometry();
  assert.deepEqual(down,restingGeometry,'scrolling leaves actual blur kernels and bounds fixed');
  await page.waitForTimeout(800);
  await page.mouse.wheel(0,-180); await page.waitForTimeout(60);
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.scrollDirection),'up');
  const up=await geometry();
  assert.deepEqual(up,restingGeometry,'reversing changes paper opacity, not blur geometry');
  await page.waitForTimeout(800);
  assert.deepEqual(await lens.evaluate(el=>({top:getComputedStyle(el,'::after').opacity,bottom:getComputedStyle(el,'::before').opacity})),{top:'0',bottom:'1'},'upward travel selects the bottom exit');
  await page.evaluate(()=>scrollBy(0,2));await page.waitForTimeout(60);
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.scrollDirection),'up','rounding/bounce cannot flip the veil');
  const bottomClip={x:8,y:888,width:32,height:12};
  await page.evaluate(()=>{
    const marker=document.createElement('div');marker.id='bottom-paper-fixture';
    marker.style.cssText='position:fixed;left:0;bottom:0;width:80px;height:220px;background:var(--paper);z-index:21';document.body.append(marker);
  });
  const bottomPaper=await page.screenshot({clip:bottomClip});
  await page.evaluate(()=>{const marker=document.getElementById('bottom-paper-fixture');marker.style.background='#171714';marker.style.zIndex='19';});
  assert.deepEqual(await page.screenshot({clip:bottomClip}),bottomPaper,'upward exit fully conceals ink into unfiltered paper');
  await page.evaluate(()=>document.getElementById('bottom-paper-fixture').remove());
  await page.evaluate(()=>scrollTo(0,420)); await page.waitForTimeout(850);
  const exitClip={x:8,y:0,width:32,height:12};
  const paperEdge=await page.screenshot({clip:exitClip});
  await page.evaluate(()=>{
    const marker=document.createElement('div');marker.id='exit-veil-fixture';
    marker.style.cssText='position:fixed;left:0;top:0;width:80px;height:220px;background:#171714;z-index:19;pointer-events:none';
    document.body.append(marker);
  });
  assert.deepEqual(await page.screenshot({clip:exitClip}),paperEdge,'exiting ink is fully concealed at the physical top edge, with no smudge');
  await page.evaluate(()=>document.getElementById('exit-veil-fixture').remove());
  const clearClip={x:0,y:164,width:1440,height:608};
  const clearWithLens=await page.screenshot({clip:clearClip});
  const edgeWithLens=await page.screenshot({clip:{x:0,y:792,width:1440,height:108}});
  await lens.evaluate(el=>el.style.display='none');
  assert.deepEqual(await page.screenshot({clip:clearClip}),clearWithLens,'the middle field is pixel-identical with the lens disabled');
  assert.notDeepEqual(await page.screenshot({clip:{x:0,y:792,width:1440,height:108}}),edgeWithLens,'the edge genuinely changes pixels');
  await lens.evaluate(el=>el.style.removeProperty('display'));
  await page.keyboard.press('Tab');
  assert.equal(await lens.evaluate(el=>getComputedStyle(el).visibility),'hidden');
  await page.locator('.inner-header h1').click();
  await page.evaluate(()=>document.activeElement?.blur());
  await page.evaluate(()=>{location.hash='poems';}); await page.waitForTimeout(180);
  assert.ok((await geometry()).every(strip=>strip.transform==='none'));
  for (let i=0;i<poems.length;i++) {
    await goto(poems[i].href);
    const nav = page.getByRole('navigation',{name:'Poem navigation'});
    assert.equal(await nav.locator('a[href="/notes/#poems"]').count(),1);
    assert.equal(await nav.getByRole('link',{name:/Previous poem:/}).count(),i>0?1:0);
    assert.equal(await nav.getByRole('link',{name:/Next poem:/}).count(),i+1<poems.length?1:0);
    if(i>0) assert.equal(await nav.getByRole('link',{name:/Previous poem:/}).getAttribute('href'),poems[i-1].href);
    if(i+1<poems.length) assert.equal(await nav.getByRole('link',{name:/Next poem:/}).getAttribute('href'),poems[i+1].href);
  }
  const projects=['cablescope','nirvanagni','lorapwn','ginti','slipper-zero'];
  for(let i=0;i<projects.length;i++) {
    await goto('/made/'+projects[i]+'/');
    const nav=page.getByRole('navigation',{name:'Made projects'});
    assert.equal(await nav.getByRole('link',{name:/Previous project:/}).count(),i?1:0);
    assert.equal(await nav.getByRole('link',{name:/Next project:/}).count(),i<4?1:0);
    if(i<4) assert.equal(await nav.getByRole('link',{name:/Next project:/}).getAttribute('href'),'/made/'+projects[i+1]+'/');
  }
  await goto('/sound/');
  await page.locator('.inner-header a[href="#releases"]').click(); await page.waitForTimeout(200);
  assert.equal(await page.locator('.releases audio').count(),5);
  assert.equal(audio.length,0,'wayfinding never fetches audio');
  await goto('/drawer/');
  assert.equal(await page.locator('.files>details[open]').count(),1);
  await page.locator('#himu-bench>summary').click();
  await page.locator('#grain-freeze>summary').click();
  await page.evaluate(()=>scrollTo(0,600)); await page.waitForTimeout(250);
  const drawerState = await page.evaluate(()=>({ids:[...document.querySelectorAll('.files details[open]')].map(el=>el.id),y:scrollY}));
  await page.evaluate(()=>document.querySelector('.nav-links>a[href="/notes/"]').click());
  await page.waitForURL('**/notes/'); await ready(page);
  await page.goBack(); await ready(page);
  assert.deepEqual(await page.locator('.files details[open]').evaluateAll(els=>els.map(el=>el.id)),drawerState.ids);
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-drawerState.y)<3,'Drawer Back restores exact scroll');
  await goto('/drawer/');
  if(!await page.locator('#grain-freeze').evaluate(el=>el.open)) await page.locator('#grain-freeze>summary').click();
  const beforeFile=await page.locator('.files details[open]').evaluateAll(els=>els.map(el=>el.id));
  await page.locator('#grain-freeze .drawer-action').click();
  await page.waitForURL('**/grain-freeze.mp3');
  await page.goBack(); await ready(page);
  assert.deepEqual(await page.locator('.files details[open]').evaluateAll(els=>els.map(el=>el.id)),beforeFile,'raw media traversal restores Drawer state');
  await goto('/drawer/#grain-freeze');
  assert.equal(await page.locator('#grain-freeze').evaluate(el=>el.open),true);
  for(const width of [320,360,390,430,768,1440]) {
    await page.setViewportSize({width,height:width<500?844:900});
    for(const route of ['/','/notes/','/notes/a-cosmic-day/','/made/cablescope/','/sound/','/drawer/']) {
      await goto(route);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' fits '+width);
      if(width===390||width===1440) {
        const name=route==='/'?'home':route.replaceAll('/','-').replace(/^-|-$/g,'');
        await page.screenshot({path:out+'/after-'+name+'-'+width+'.png',fullPage:true});
      }
    }
  }
  await page.setViewportSize({width:390,height:844}); await goto('/notes/');
  await page.mouse.move(250,420); await page.mouse.wheel(0,300); await page.waitForTimeout(60);
  assert.ok((await geometry()).every(strip=>strip.transform==='none'));
  await page.emulateMedia({reducedMotion:'reduce'}); await page.waitForTimeout(80);
  assert.ok((await geometry()).every(strip=>strip.transform==='none'));
  assert.notEqual(await lens.evaluate(el=>getComputedStyle(el).display),'none','reduced motion retains static optics');
  await page.emulateMedia({forcedColors:'active'});
  assert.equal(await lens.evaluate(el=>getComputedStyle(el).display),'none');
  await page.emulateMedia({forcedColors:'none',reducedMotion:'no-preference'});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  assert.ok((await geometry()).every(strip=>strip.transform==='none'));
  await goto('/signal/?seed=73F2'); assert.equal(await lens.count(),0);
  await goto('/lab/memory-study/'); assert.equal(await lens.count(),0);
  await page.setViewportSize({width:1440,height:900}); await goto('/');
  const beforePortal = await page.locator('[data-audbhida-portal] canvas').elementHandle();
  await page.locator('[data-audbhida-portal]').click();
  await page.waitForSelector('body[data-audbhida-open]');
  assert.equal(await lens.evaluate(el=>getComputedStyle(el).visibility),'hidden');
  await page.waitForTimeout(900); await page.keyboard.press('Escape'); await page.waitForTimeout(750);
  assert.ok(await beforePortal.evaluate(el=>el.isConnected),'same portal canvas survives');
  // No-JavaScript content and static optics.
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await plain.goto(origin+'/notes/');
  assert.equal(await plain.locator('.viewport-lens-strip').count(),6);
  await plain.locator('.inner-header a').click();
  assert.ok(plain.url().endsWith('#poems'));
  await plain.close();
  // Short viewport and 200% equivalent CSS viewport reflow.
  for(const [width,height] of [[1440,480],[720,450]]) {
    await page.setViewportSize({width,height}); await goto('/notes/');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  if(captureBaseline) {
    const p=await browser.newPage();
    for(const width of [390,1440]) {
      await p.setViewportSize({width,height:width===390?844:900});
      for(const route of ['/','/notes/','/notes/a-cosmic-day/','/made/cablescope/','/sound/','/drawer/']) {
        await goto(route,p,baseline);
        const name=route==='/'?'home':route.replaceAll('/','-').replace(/^-|-$/g,'');
        await p.screenshot({path:out+'/before-'+name+'-'+width+'.png',fullPage:true});
      }
    }
    await p.close();
  }
  const videoContext = await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:out,size:{width:1440,height:900}}});
  const movie=await videoContext.newPage();
  await goto('/',movie); await movie.mouse.move(1100,450);
  for(const delta of [100,100,100,100,180,350,400,500,-250,-400,-500]) {await movie.mouse.wheel(0,delta);await movie.waitForTimeout(300);}
  await movie.waitForTimeout(900);
  await movie.locator('[data-audbhida-portal]').scrollIntoViewIfNeeded();
  await movie.waitForTimeout(700);
  await movie.screenshot({path:out+'/portal-before-entry.png'});
  await movie.locator('[data-audbhida-portal]').click();
  await movie.waitForSelector('body[data-audbhida-open="true"]');
  await movie.waitForTimeout(1000);
  await movie.screenshot({path:out+'/immersive-open.png'});
  await movie.keyboard.press('Escape'); await movie.waitForTimeout(800);
  await movie.screenshot({path:out+'/portal-after-return.png'});
  await goto('/notes/',movie);
  for(const delta of [140,220,400,-200,-300]) {await movie.mouse.wheel(0,delta);await movie.waitForTimeout(300);}
  await movie.waitForTimeout(900);
  await movie.screenshot({path:out+'/notes-viewport.png'});
  const videoPath=await movie.video().path();
  await videoContext.close();
  const finalVideoPath=resolve(out,'scroll-focus.webm');
  await rename(videoPath,finalVideoPath);
  await writeFile(out+'/recording-path.txt',finalVideoPath);

  // Same route/scroll sequence with and without compositor strips.
  await page.setViewportSize({width:1440,height:900}); await goto('/notes/');
  const profiles=[];
  for(const enabled of [false,true]) {
    profiles.push(await page.evaluate(async enabled=>{
      const root=document.querySelector('[data-viewport-focus]');root.style.display=enabled?'':'none';
      scrollTo(0,0);await new Promise(r=>setTimeout(r,200));
      const intervals=[],longTasks=[];let previous=performance.now(),started=previous;
      const observer=new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>e.duration)));
      observer.observe({type:'longtask',buffered:false});
      await new Promise(resolve=>{
        const step=now=>{intervals.push(now-previous);previous=now;scrollTo(0,(now-started)*.35);if(now-started<1800)requestAnimationFrame(step);else resolve();};
        requestAnimationFrame(step);
      });
      observer.disconnect();intervals.sort((a,b)=>a-b);
      return {enabled,frames:intervals.length,p95:intervals[Math.floor(intervals.length*.95)],longTasks};
    },enabled));
  }
  await writeFile(out+'/results.json',JSON.stringify({down,up,profiles,pageErrors:errors},null,2));
  assert.deepEqual(errors,[]);
  console.log('Cinematic depth, navigation, history, responsive and accessibility checks passed.',JSON.stringify(profiles));
} finally {await browser?.close();servers.forEach(server=>server.kill());}
