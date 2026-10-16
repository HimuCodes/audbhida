import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
const origin='http://127.0.0.1:4346';
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4346'],{stdio:'ignore'});
let browser;await mkdir('.verification/audbhida',{recursive:true});
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const errors=[];
  const cold=await browser.newPage();let releaseCold;const waiting=new Promise(resolve=>releaseCold=resolve);
  cold.on('pageerror',error=>errors.push(error.message));
  await cold.route('**/runtime.*.js',async route=>{await waiting;await route.continue().catch(()=>{});});
  await cold.goto(origin);const delayed=cold.waitForRequest(request=>/\/runtime\.[^/]+\.js$/.test(request.url()));
  await cold.locator('.specimen-signal').click();await delayed;
  assert.equal(await cold.locator('.audbhida-surface svg').count(),1,'visual specimen entry retains its SVG morph source');
  await cold.keyboard.press('Escape');releaseCold();
  await cold.waitForTimeout(350);assert.equal(await cold.locator('.audbhida-surface').count(),0);
  await cold.locator('.specimen-signal').click();await cold.waitForSelector('[data-audbhida][data-stage="open"]');
  assert.equal(await cold.locator('[data-audbhida-tune]').count(),1,'cold-load interruption must not duplicate controls');await cold.close();
  for(const [name,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],['reduced',{viewport:{width:1280,height:900},reducedMotion:'reduce'}]]){
    console.log(`Checking ${name} entry and return.`);
    const page=await browser.newPage(options);page.on('pageerror',error=>errors.push(error.message));const requests=[];page.on('request',request=>requests.push(request.url()));
    await page.addInitScript(()=>{
      window.createdContexts=0;const Context=window.AudioContext;window.AudioContext=new Proxy(Context,{construct(target,args){window.createdContexts++;return Reflect.construct(target,args);}});
      const add=EventTarget.prototype.addEventListener,remove=EventTarget.prototype.removeEventListener,records=[];
      window.globalListeners=()=>records.length;
      EventTarget.prototype.addEventListener=function(type,listener,options){if(this===document||this===window){if(!records.some(item=>item.target===this&&item.type===type&&item.listener===listener)){const item={target:this,type,listener};records.push(item);if(options?.signal)add.call(options.signal,'abort',()=>{const i=records.indexOf(item);if(i>=0)records.splice(i,1);},{once:true});}}return add.call(this,type,listener,options);};
      EventTarget.prototype.removeEventListener=function(type,listener,options){const i=records.findIndex(item=>item.target===this&&item.type===type&&item.listener===listener);if(i>=0)records.splice(i,1);return remove.call(this,type,listener,options);};
    });
    await page.goto(origin);await page.waitForSelector('[data-sound-toggle]:enabled');
    assert.ok(!requests.some(url=>/runtime\.|\.(mp3|wav)(?:[?#]|$)/.test(url)),'ordinary Home does not initialize the full engine or recordings');
    const source=page.locator('.specimen-signal');await source.scrollIntoViewIfNeeded();const scroll=await page.evaluate(()=>scrollY);
    await source.click();await page.waitForSelector('[data-audbhida][data-stage="open"]');
    assert.equal(new URL(page.url()).pathname,'/signal/');assert.ok(await page.locator('[data-audbhida] h1').isVisible());
    assert.equal(await page.locator('[data-audbhida-tune]').getAttribute('open'),null,'Tune starts closed');
    assert.equal(await page.locator('[data-sound-toggle]').count(),1,'one shared sound control');
    assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'false');
    assert.ok(!requests.some(url=>/\.(mp3|wav)(?:[?#]|$)/.test(url)),'sound-off entry fetches no recordings');
    const root=page.locator('[data-audbhida] [data-instrument]');assert.equal(await root.getAttribute('data-active'),'true');
    assert.equal(await page.locator(name==='mobile'?'.touch-hint':'.pointer-hint').isVisible(),true,'input hint fits the current screen');
    assert.ok(await page.evaluate(()=>document.fonts.check('16px "Noto Sans Devanagari"','औद्भिद')),'the local name font is available');
    const canvas=root.locator('canvas'),box=await canvas.boundingBox();
    assert.ok(Math.abs(box.width-options.viewport.width)<2&&Math.abs(box.height-options.viewport.height)<2,`field fills the viewport: ${JSON.stringify(box)}`);
    const point={x:box.x+box.width*.5,y:box.y+box.height*.6};
    if(name==='mobile')await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
    await page.waitForFunction(()=>Number(document.querySelector('[data-audbhida] [data-instrument]').dataset.gestures)>0);
    assert.ok(Number(await root.getAttribute('data-glyphs'))<=40,'glyphs stay bounded');
    await canvas.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await page.keyboard.press('Shift+Enter');
    if(name==='desktop'){
      await page.mouse.move(point.x,point.y);await page.mouse.down();await page.waitForTimeout(450);
      assert.ok(Number(await root.getAttribute('data-holding'))>0,'hold joins the event stream');
      await page.mouse.move(point.x+80,point.y-50,{steps:8});await page.mouse.up();
      assert.equal(await root.getAttribute('data-holding'),'0','release/drag terminates local holds');
    }
    if(name==='mobile'){
      const touch=await page.context().newCDPSession(page);
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await page.waitForTimeout(450);
      assert.ok(Number(await root.getAttribute('data-holding'))>0,'touch hold joins the shared event stream');
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+55,y:point.y-60}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.equal(await root.getAttribute('data-holding'),'0','touch release leaves no held glyph');await touch.detach();
    }
    await page.locator('[data-audbhida-tune]>summary').click();assert.notEqual(await page.locator('[data-audbhida-tune]').getAttribute('open'),null);
    if(name==='desktop'){const downloaded=page.waitForEvent('download');await root.locator('[data-export]').click();const drawing=await downloaded;await drawing.saveAs('.verification/audbhida/artwork.svg');assert.ok((await readFile('.verification/audbhida/artwork.svg','utf8')).includes('Audbhida, seed 73F2'));}
    await page.locator('[data-audbhida-tune]>summary').click();
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);
    await page.waitForURL(origin+'/');
    assert.equal(new URL(page.url()).pathname,'/');assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scroll)<3);assert.ok(await source.evaluate(element=>document.activeElement===element));
    await source.click();await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.locator('[data-audbhida-exit]').click();await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);await page.waitForURL(origin+'/');
    await source.click();await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.goBack();await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);
    assert.equal(await root.getAttribute('data-mounts'),'1','reopening reuses one engine');assert.equal(await root.getAttribute('data-active'),'false');
    await page.goForward();await page.waitForSelector('[data-audbhida][data-stage="open"]');
    await page.keyboard.press('Escape');await page.waitForURL(origin+'/');
    const rendered=await root.getAttribute('data-render-count');await page.waitForTimeout(300);assert.equal(await root.getAttribute('data-render-count'),rendered,'exit stops the artwork frame loop');
    // Consent already on when entering: keep the same global control and AudioContext.
    await page.locator('[data-sound-toggle]').click();await page.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true');
    const listeners=await page.evaluate(()=>window.globalListeners());
    for(let cycle=0;cycle<4;cycle++){
      await source.click();await page.waitForSelector('[data-audbhida][data-stage="open"]');
      assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'true','sound-on entry retains consent');
      await page.keyboard.press('Escape');await page.waitForURL(origin+'/');
      assert.equal(await page.evaluate(()=>window.globalListeners()),listeners,'repeated entry does not accumulate global listeners');
      assert.equal(await page.evaluate(()=>window.createdContexts),1,'one shared AudioContext');
    }
    await page.locator('[data-sound-toggle]').click();
    await source.click();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);assert.equal(await page.locator('.audbhida-surface').count(),0,'interrupted transition cleans its surface');
    await page.close();
  }
  for(const [route,selector]of [['/','.utility-menu a[href="/signal/"]'],['/sound/','.workbench>p a[href="/signal/"]']]){
    const text=await browser.newPage({viewport:{width:1280,height:900}});text.on('pageerror',error=>errors.push(error.message));
    await text.goto(origin+route);await text.waitForSelector('[data-sound-toggle]:enabled');
    if(route==='/')await text.locator('.utility>summary').click();
    const link=text.locator(selector);await link.scrollIntoViewIfNeeded();const scroll=await text.evaluate(()=>scrollY);
    await text.evaluate(()=>{
      window.plainEntryDocument=true;window.plainEntrySurfaces=0;
      new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node instanceof Element&&node.matches('.audbhida-surface'))window.plainEntrySurfaces++;}).observe(document.body,{childList:true});
    });
    for(const exit of ['Escape','×','Back']){
      await link.click();await text.waitForSelector('[data-audbhida][data-stage="open"]');
      assert.equal(await text.evaluate(()=>window.plainEntryDocument),true,'plain text entry stays in the same document');
      assert.equal(await text.evaluate(()=>window.plainEntrySurfaces),0,'plain text entry never creates a blank morph surface');
      assert.equal(new URL(text.url()).pathname,'/signal/');
      await text.locator('[data-audbhida-tune]>summary').click();await text.locator('[data-audbhida-tune]>summary').click();
      if(exit==='Escape')await text.keyboard.press('Escape');else if(exit==='×')await text.locator('[data-audbhida-exit]').click();else await text.goBack();
      await text.waitForURL(origin+route);await text.waitForFunction(()=>!document.body.dataset.audbhidaOpen);
      assert.ok(Math.abs(await text.evaluate(()=>scrollY)-scroll)<3,'plain text entry restores scroll');
      assert.ok(await link.evaluate(element=>document.activeElement===element),'plain text entry restores link focus');
    }
    await text.goForward();await text.waitForSelector('[data-audbhida][data-stage="open"]');
    assert.equal(await text.evaluate(()=>window.plainEntrySurfaces),0,'Forward also skips the text-link morph');
    await text.keyboard.press('Escape');await text.waitForURL(origin+route);await text.close();
  }
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await plain.goto(origin+'/about/');
  assert.equal(await plain.locator('.about-more').getAttribute('open'),null);await plain.locator('.about-more summary').click();assert.ok(await plain.getByText(/Himanshu is what's on paper/).isVisible());
  await plain.goto(origin+'/made/ginti/');assert.equal(await plain.locator('h1').textContent(),'Ginti / गिनती');
  await plain.goto(origin+'/signal/');assert.ok(await plain.locator('[data-audbhida] h1').isVisible());assert.ok(await plain.getByText(/A still from seed 73F2/).isVisible());
  assert.deepEqual(errors,[]);await writeFile('.verification/audbhida/experience.json',JSON.stringify({status:'pass',errors},null,2));console.log('PASS: entry, native Tune, Esc, ×, Back, scroll/focus, interrupted/repeated entry, mobile, reduced motion and no-JS identity.');
}finally{await browser?.close();server.kill();}
