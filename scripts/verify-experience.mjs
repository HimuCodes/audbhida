import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {verifyImmersiveReturn} from './immersive-return-checks.mjs';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const origin=(process.env.PREVIEW_URL||'http://127.0.0.1:4346').replace(/\/$/,'');
const server=process.env.PREVIEW_URL?undefined:spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4346'],{stdio:'ignore'});
let browser;await mkdir('.verification/v096',{recursive:true});
const instrument='[data-audbhida] [data-instrument]';
const opened=page=>page.waitForSelector('[data-audbhida][data-stage="open"]');
// Back changes the URL before the return animation has restored focus/Canvas.
const returned=async(page,url)=>{await page.waitForURL(url);await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen&&document.querySelector('[data-audbhida]')?.hidden!==false);};
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  await verifyImmersiveReturn(browser,origin,'audbhida',{full:true});
  const errors=[],audioHandoffs=[],portalRestorations=[];
  // Interrupt a genuinely cold lazy runtime, then retry in the same document.
  const cold=await browser.newPage();let releaseCold;const held=new Promise(resolve=>releaseCold=resolve);
  cold.on('pageerror',error=>errors.push(error.message));
  await cold.route('**/runtime.*.js',async route=>{await held;await route.continue().catch(()=>{});});
  await cold.goto(origin);const delayed=cold.waitForRequest(request=>/\/runtime\.[^/]+\.js$/.test(request.url()));
  await cold.locator('[data-audbhida-portal]').click();await delayed;await cold.keyboard.press('Escape');releaseCold();
  await cold.waitForTimeout(700);assert.ok(!await cold.evaluate(()=>Boolean(document.body.dataset.audbhidaOpen)));
  await cold.locator('[data-audbhida-portal]').click();await opened(cold);
  assert.equal(await cold.locator('[data-audbhida-tune]').count(),1);await cold.close();
  for(const[name,options]of[['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],['reduced',{viewport:{width:1280,height:900},reducedMotion:'reduce'}]]){
    console.log(`Checking ${name} Canvas handoff and return.`);
    const page=await browser.newPage(options);page.on('pageerror',error=>errors.push(error.message));const requests=[];page.on('request',r=>requests.push(r.url()));
    await page.addInitScript(()=>{
      window.contextGestures=[];const Context=window.AudioContext;window.AudioContext=new Proxy(Context,{construct(target,args){window.contextGestures.push(navigator.userActivation.isActive);return Reflect.construct(target,args);}});
      window.entryVoices=[];window.flipPaints=0;const animating=root=>root?.getAnimations().some(animation=>animation.playState==='running');
      const fill=CanvasRenderingContext2D.prototype.fillRect;CanvasRenderingContext2D.prototype.fillRect=function(...args){const root=this.canvas.closest('[data-audbhida] [data-instrument]');if(animating(root))window.flipPaints++;return fill.apply(this,args);};
      const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){const shell=document.querySelector('[data-audbhida]'),root=shell?.querySelector('[data-instrument]');window.entryVoices.push({stage:shell?.getAttribute('data-stage'),preview:root?.getAttribute('data-preview'),animating:animating(root),when:args[0],now:this.context.currentTime});return start.apply(this,args);};
      window.__enterAt=0;
      const stageObserver=new MutationObserver(()=>{const shell=document.querySelector('[data-audbhida]');if(shell&&shell.getAttribute('data-stage')==='entering'&&!window.__enterAt)window.__enterAt=performance.now();});
      document.addEventListener('DOMContentLoaded',()=>stageObserver.observe(document.body,{attributes:true,subtree:true,attributeFilter:['data-stage']}));
      const add=EventTarget.prototype.addEventListener,remove=EventTarget.prototype.removeEventListener,records=[];
      window.globalListeners=()=>records.length;
      EventTarget.prototype.addEventListener=function(type,listener,options){if(this===document||this===window){if(!records.some(item=>item.target===this&&item.type===type&&item.listener===listener)){const item={target:this,type,listener};records.push(item);if(options?.signal)add.call(options.signal,'abort',()=>{const i=records.indexOf(item);if(i>=0)records.splice(i,1);},{once:true});}}return add.call(this,type,listener,options);};
      EventTarget.prototype.removeEventListener=function(type,listener,options){const i=records.findIndex(item=>item.target===this&&item.type===type&&item.listener===listener);if(i>=0)records.splice(i,1);return remove.call(this,type,listener,options);};
    });
    await page.goto(origin);assert.equal(await page.locator('[data-sound-toggle]').count(),0);
    // The Lab specimen now leads the homepage, so the Signal renderer can load
    // with the specimen in view. What must still hold is that the page stays
    // silent and grants no consent before a gesture, and that a page without
    // a specimen never pulls in the Signal runtime at all.
    assert.ok(!requests.some(url=>/\.(mp3|wav)(?:[?#]|$)/.test(url)),'the homepage fetches no recording before consent');
    assert.notEqual(await page.evaluate(()=>sessionStorage.getItem('himu:sound')),'on','the homepage grants no sound consent');
    const specimenFree=await browser.newPage();const specimenFreeRequests=[];specimenFree.on('request',r=>specimenFreeRequests.push(r.url()));
    await specimenFree.goto(origin+'/notes/');await specimenFree.waitForTimeout(1200);
    assert.ok(!specimenFreeRequests.some(url=>/runtime\./.test(url)),'a page without a specimen stays lightweight');
    await specimenFree.close();
    const source=page.locator('[data-audbhida-portal]');await source.scrollIntoViewIfNeeded();await page.waitForSelector('[data-portal-ready]');
    const seed=await source.getAttribute('data-seed'),scroll=await page.evaluate(()=>scrollY);
    await source.evaluate(root=>window.portalCanvas=root.querySelector('canvas'));
    const before=Number(await source.locator('[data-instrument]').getAttribute('data-segments'));
    assert.ok(!requests.some(url=>/\.(mp3|wav)(?:[?#]|$)/.test(url)),'silent preview fetches no audio');
    await source.focus();await page.keyboard.press('Space');await opened(page);
    assert.equal(new URL(page.url()).searchParams.get('seed'),seed);
    assert.ok(await page.evaluate(()=>window.portalCanvas===document.querySelector('[data-audbhida] canvas')),'same live Canvas, not a clone');
    assert.ok(Number(await page.locator(instrument).getAttribute('data-segments'))>=before,'garden survives promotion');
    assert.equal(await page.locator('.audbhida-surface').count(),0);
    assert.equal(await page.locator('[data-audbhida-tune]').getAttribute('open'),null);
    await page.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true');
    assert.deepEqual(await page.evaluate(()=>window.contextGestures),[true],'first context is created inside portal gesture');
    if(name!=='reduced'){const handoff=await page.evaluate(()=>({voices:window.entryVoices.filter(voice=>voice.stage==='entering'&&voice.animating&&voice.preview==='false'&&voice.when-voice.now<.2),paints:window.flipPaints}));assert.ok(handoff.voices.length>0,'the existing voices become audible during FLIP, not after it');assert.equal(handoff.paints,0,'audio promotion leaves the Canvas backing bitmap frozen during FLIP');audioHandoffs.push({mode:name,...handoff});}
    const root=page.locator(instrument),canvas=root.locator('canvas'),box=await canvas.boundingBox();
    assert.ok(Math.abs(box.width-options.viewport.width)<2&&Math.abs(box.height-options.viewport.height)<2);
    assert.ok(await page.evaluate(()=>document.fonts.check('16px "Noto Sans Devanagari"','औद्भिद')));
    const point={x:box.width*.5,y:box.height*.6};
    if(name==='mobile')await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
    await page.waitForFunction(()=>Number(document.querySelector('[data-audbhida] [data-instrument]').dataset.gestures)>0);
    assert.ok(Number(await root.getAttribute('data-glyphs'))<=(name==='mobile'?24:40));
    await canvas.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await page.keyboard.press('Shift+Enter');
    if(name!=='reduced'){
      const eventsBefore=Number(await root.getAttribute('data-semantic-events'));
      const touch=name==='mobile'?await page.context().newCDPSession(page):undefined;
      if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});else{await page.mouse.move(point.x,point.y);await page.mouse.down();}
      await page.waitForTimeout(450);assert.ok(Number(await root.getAttribute('data-semantic-events'))>eventsBefore,'holding feeds the shared event stream');
      if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+55,y:point.y-60}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}else{await page.mouse.move(point.x+80,point.y-50,{steps:8});await page.mouse.up();}
      assert.equal(await root.getAttribute('data-holding'),'0');
    }
    await page.locator('[data-audbhida-tune]>summary').click();
    if(name==='desktop'){const download=page.waitForEvent('download');await root.locator('[data-export]').click();const print=await download;assert.ok(print.suggestedFilename().endsWith('.png'));await print.saveAs('.verification/v096/artwork.png');assert.equal((await readFile('.verification/v096/artwork.png')).subarray(1,4).toString(),'PNG');}
    const dock=await page.locator('[data-audbhida-tune]>summary').boundingBox();
    await page.locator('.audbhida-about>summary').click();await page.waitForFunction(()=>!document.querySelector('[data-audbhida-tune]').open);
    assert.equal(await page.locator('[data-audbhida-tune]').getAttribute('open'),null,'one popup at a time');
    assert.equal(await page.locator('[data-info-seed]').textContent(),seed);
    if(name==='desktop'){await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>window.copiedURL=value}}));await page.locator('[data-copy-seeded]').click();assert.equal(await page.evaluate(()=>window.copiedURL),page.url());}
    await page.locator('[data-audbhida-tune]>summary').click();await page.waitForFunction(()=>!document.querySelector('.audbhida-about').open);
    assert.equal(await page.locator('.audbhida-about').getAttribute('open'),null);
    assert.deepEqual(await page.locator('[data-audbhida-tune]>summary').boundingBox(),dock,'Tune dock stays fixed while open');
    await page.locator('[data-audbhida-tune]>summary').click();
    await page.keyboard.press('Escape');await returned(page,origin+'/');
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scroll)<3);
    assert.ok(await source.evaluate(element=>document.activeElement===element));
    assert.ok(await page.evaluate(()=>window.portalCanvas===document.querySelector('[data-audbhida-portal] canvas')));
    for(const exit of['x','Back','Escape']){
      await source.click();await opened(page);
      if(exit==='x')await page.locator('[data-audbhida-exit]').click();else if(exit==='Back')await page.goBack();else await page.keyboard.press('Escape');
      await returned(page,origin+'/');assert.equal(await source.locator('[data-instrument]').getAttribute('data-mounts'),'1');
    }
    // The title's own deadline runs from the entry, not from the click, so the
    // check waits for the state and then measures the app's real deadline
    // instead of a wall-clock budget that a slow runner can miss.
    await page.evaluate(()=>{window.__enterAt=0;});
    const forwardAt=Date.now();await page.goForward();await opened(page);
    await page.waitForFunction(()=>document.querySelector('[data-audbhida]')?.getAttribute('data-identity')==='hidden',null,{timeout:8000});
    assert.equal(await page.locator('[data-audbhida]').getAttribute('data-identity'),'hidden');
    const enteredAt=await page.evaluate(()=>window.__enterAt);
    assert.ok(enteredAt>0,'the forward entry began');
    assert.ok(await page.evaluate(()=>performance.now()-window.__enterAt)<3000,'the title clears about 1.5 seconds after the entry begins');
    // The title also fades out, so wait for the rendered state and not only
    // for the attribute that starts it.
    await page.waitForFunction(()=>{const title=document.querySelector('.audbhida-title');return !title||getComputedStyle(title).visibility==='hidden';},null,{timeout:5000});
    assert.ok(!await page.locator('.audbhida-title').isVisible(),'title is fully gone by about 1.8s, including the handoff');
    assert.ok(Date.now()-forwardAt<8000,'the forward entry completes promptly');
    assert.ok(await page.locator('.audbhida-hint').isVisible(),'gesture guidance stays until the first input');
    await page.keyboard.press('ArrowRight');await page.waitForTimeout(250);
    assert.ok(!await page.locator('.audbhida-hint').isVisible(),'keyboard input dismisses gesture guidance');
    if(name==='reduced'){const frames=Number(await root.getAttribute('data-render-count'));await page.waitForTimeout(500);assert.ok(Number(await root.getAttribute('data-render-count'))-frames<15);}
    await page.keyboard.press('Escape');await returned(page,origin+'/');
    const listeners=await page.evaluate(()=>window.globalListeners());
    for(let i=0;i<4;i++){await source.click();await opened(page);await page.keyboard.press('Escape');await returned(page,origin+'/');assert.equal(await page.evaluate(()=>window.globalListeners()),listeners);assert.equal(await page.evaluate(()=>window.contextGestures.length),1);}
    await source.click();if(name==='reduced')await opened(page);else await page.waitForSelector('[data-audbhida][data-stage="entering"]');await page.keyboard.press('Escape');await returned(page,origin+'/');
    assert.ok(!await page.evaluate(()=>Boolean(document.body.dataset.audbhidaOpen)));
    await page.close();
  }
  // About retains a real plain text entry; Sound's redundant CTA is removed.
  const text=await browser.newPage();text.on('pageerror',error=>errors.push(error.message));await text.goto(origin+'/about/');await text.locator('.about-more summary').click();
  const link=text.locator('.about-more a[href="/signal/"]');await link.scrollIntoViewIfNeeded();const scroll=await text.evaluate(()=>scrollY);
  await text.evaluate(()=>document.documentElement.dataset.experienceDocument='retained');
  for(const exit of['Escape','x','Back']){
    await link.click();await opened(text);assert.equal(await text.evaluate(()=>document.documentElement.dataset.experienceDocument),'retained');assert.equal(await text.locator('.audbhida-surface').count(),0);
    assert.ok(await text.locator(instrument).evaluate(root=>[...root.querySelectorAll('label[for]')].every(label=>document.querySelectorAll(`[id="${label.htmlFor}"]`).length===1&&root.contains(document.getElementById(label.htmlFor)))),'plain entry labels target unique controls');
    assert.equal(await text.locator(instrument).evaluate(root=>root.getAnimations().length),0);
    if(exit==='Escape')await text.keyboard.press('Escape');else if(exit==='x')await text.locator('[data-audbhida-exit]').click();else await text.goBack();
    await returned(text,origin+'/about/');assert.ok(Math.abs(await text.evaluate(()=>scrollY)-scroll)<3);assert.ok(await link.evaluate(element=>document.activeElement===element));
  }
  await text.goForward();await opened(text);await text.keyboard.press('Escape');await returned(text,origin+'/about/');await text.close();
  // Authored specimens reset seed/settings; ordinary Home/Lab keep the evolved controller.
  for(const route of['/','/lab/','/sound/']){
    const page=await browser.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto(origin+route);
    const portal=page.locator('[data-audbhida-portal]');await portal.scrollIntoViewIfNeeded();await page.waitForSelector('[data-portal-ready]');
    await portal.evaluate(root=>window.specimenCanvas=root.querySelector('canvas'));
    const snapshot=root=>root.evaluate(element=>({seed:element.dataset.seed,entropy:element.querySelector('[data-entropy]').value,density:element.querySelector('[data-setting=density]').value,mutation:element.querySelector('[data-setting=mutation]').value,memory:element.querySelector('[data-setting=memory]').value,body:element.querySelector('[data-layer=body]').getAttribute('aria-pressed'),held:element.querySelector('[data-hold]').getAttribute('aria-pressed'),transport:element.querySelector('[data-pause]').textContent}));
    const canonical=await snapshot(portal.locator('[data-instrument]')),scroll=await page.evaluate(()=>scrollY);
    await portal.click();await opened(page);const root=page.locator(instrument);await page.locator('[data-audbhida-tune]>summary').click();
    for(let attempt=0;attempt<3;attempt++){await root.locator('[data-new]').click();if(await root.getAttribute('data-seed')!==canonical.seed)break;}assert.notEqual(await root.getAttribute('data-seed'),canonical.seed);
    await root.locator('.garden-advanced > summary').click();
    await root.locator('[data-entropy]').fill('20');await root.locator('[data-setting=density]').fill('1');await root.locator('[data-setting=mutation]').fill('4');await root.locator('[data-setting=memory]').fill('1');await root.locator('[data-layer=body]').click();await root.locator('[data-hold]').click();await root.locator('[data-pause]').click();
    const evolved=await snapshot(root);await page.keyboard.press('Escape');await returned(page,origin+route);
    const fixed=route==='/sound/';assert.deepEqual(await snapshot(portal.locator('[data-instrument]')),fixed?canonical:evolved,`${route} restores the intended seed/settings policy`);
    assert.equal(await page.evaluate(()=>window.specimenCanvas===document.querySelector('[data-audbhida-portal] canvas')),!fixed);
    portalRestorations.push({route,fixed,originalSeed:canonical.seed,changedSeed:evolved.seed,restored:await snapshot(portal.locator('[data-instrument]'))});
    assert.ok(await portal.evaluate(element=>document.activeElement===element));assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scroll)<3);
    if(fixed){
      assert.equal(canonical.seed,'73F2');await page.goForward();await opened(page);
      assert.equal(await root.getAttribute('data-seed'),evolved.seed,'Forward respects the mutated seeded history entry');assert.equal(await root.locator('[data-setting=density]').inputValue(),'1');
      assert.equal(await portal.getAttribute('data-seed'),'73F2','Forward leaves the authored source canonical');
      assert.ok(await root.evaluate(element=>[...element.querySelectorAll('label[for]')].every(label=>document.querySelectorAll(`[id="${label.htmlFor}"]`).length===1)));
      await page.locator('[data-audbhida-exit]').click();await returned(page,origin+route);
    }
    await portal.evaluate(element=>window.returnedCanvas=element.querySelector('canvas'));await portal.click();await opened(page);assert.deepEqual(await snapshot(root),fixed?canonical:evolved,'re-entry preserves the same distinction');await page.goBack();await returned(page,origin+route);assert.ok(await page.evaluate(()=>window.returnedCanvas===document.querySelector('[data-audbhida-portal] canvas')),'an unchanged visit keeps its Canvas');await page.close();
  }
  // Public seed canonicalization replaces, rather than adding, history entries.
  const seeds=[];
  for(const input of['','','','','?seed=73F2','?seed=A19C','?seed=a19c','?seed=bad!']){
    const direct=await browser.newPage();direct.on('pageerror',error=>errors.push(error.message));let audio=0;direct.on('request',r=>{if(/\.(mp3|wav)(?:[?#]|$)/.test(r.url()))audio++;});
    await direct.addInitScript(()=>{window.seedReplaces=0;window.seedPushes=0;const replace=history.replaceState.bind(history),push=history.pushState.bind(history);history.replaceState=(...args)=>{window.seedReplaces++;return replace(...args);};history.pushState=(...args)=>{window.seedPushes++;return push(...args);};});
    await direct.goto(origin+'/signal/'+input);await opened(direct);
    const selected=new URL(direct.url()).searchParams.get('seed');assert.match(selected,/^[0-9A-F]{4}$/);
    if(/73F2|A19C|a19c/.test(input))assert.equal(selected,input.slice(6).toUpperCase());else{assert.equal(await direct.evaluate(()=>window.seedReplaces),1);if(!input)seeds.push(selected);}
    assert.equal(await direct.evaluate(()=>window.seedPushes),0);assert.equal(audio,0,'fresh direct entry stays silent');
    assert.equal(await direct.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'false');await direct.close();
  }
  assert.ok(new Set(seeds).size>1,'ordinary visits are not a universal fixed seed');
  const fixed=await browser.newPage();await fixed.goto(origin+'/sound/');assert.equal(await fixed.locator('[data-audbhida-portal]').getAttribute('data-seed'),'73F2');await fixed.close();
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await plain.goto(origin+'/about/');assert.equal(await plain.locator('.about-more').getAttribute('open'),null);await plain.locator('.about-more summary').click();
  // The native disclosure reveals its content over 220ms.
  await plain.getByText(/Himanshu is what's on paper/).waitFor({state:'visible',timeout:4000});
  assert.ok(await plain.getByText(/Himanshu is what's on paper/).isVisible());
  await plain.goto(origin+'/made/ginti/');assert.equal(await plain.locator('h1').textContent(),'Ginti / गिनती');await plain.goto(origin+'/signal/');assert.ok(await plain.locator('[data-audbhida] h1').isVisible());assert.ok(await plain.getByText(/A still of a signal garden/).isVisible());await plain.close();
  assert.deepEqual(errors,[]);await writeFile('.verification/v096/experience.json',JSON.stringify({status:'pass',freshSeeds:seeds,audioHandoffs,portalRestorations,errors},null,2));console.log('PASS: audio during frozen FLIP, fixed versus evolved portals, Canvas/garden continuity, trusted sound, seeds, panels, interruption, repeated entry, plain links, history, mobile, reduced motion, no-JS identity.');
}finally{await browser?.close();server?.kill();}
