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
  for(const [name,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],['reduced',{viewport:{width:1280,height:900},reducedMotion:'reduce'}]]){
    console.log(`Checking ${name} entry and return.`);
    const page=await browser.newPage(options);page.on('pageerror',error=>errors.push(error.message));const requests=[];page.on('request',request=>requests.push(request.url()));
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
    await page.locator('[data-audbhida-tune]>summary').click();assert.notEqual(await page.locator('[data-audbhida-tune]').getAttribute('open'),null);
    if(name==='desktop'){const downloaded=page.waitForEvent('download');await root.locator('[data-export]').click();const drawing=await downloaded;await drawing.saveAs('.verification/audbhida/artwork.svg');assert.ok((await readFile('.verification/audbhida/artwork.svg','utf8')).includes('Audbhida, seed 73F2'));}
    await page.locator('[data-audbhida-tune]>summary').click();
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);
    await page.waitForURL(origin+'/');
    assert.equal(new URL(page.url()).pathname,'/');assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scroll)<3);assert.ok(await source.evaluate(element=>document.activeElement===element));
    await source.click();await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.locator('[data-audbhida-exit]').click();await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);await page.waitForURL(origin+'/');
    await source.click();await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.goBack();await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);
    assert.equal(await root.getAttribute('data-mounts'),'1','reopening reuses one engine');assert.equal(await root.getAttribute('data-active'),'false');
    await source.click();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);assert.equal(await page.locator('.audbhida-surface').count(),0,'interrupted transition cleans its surface');
    await page.close();
  }
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await plain.goto(origin+'/about/');
  assert.equal(await plain.locator('.about-more').getAttribute('open'),null);await plain.locator('.about-more summary').click();assert.ok(await plain.getByText(/Himanshu is what's on paper/).isVisible());
  await plain.goto(origin+'/made/ginti/');assert.equal(await plain.locator('h1').textContent(),'Ginti / गिनती');
  await plain.goto(origin+'/signal/');assert.ok(await plain.locator('[data-audbhida] h1').isVisible());assert.ok(await plain.getByText(/A still from seed 73F2/).isVisible());
  assert.deepEqual(errors,[]);await writeFile('.verification/audbhida/experience.json',JSON.stringify({status:'pass',errors},null,2));console.log('PASS: entry, native Tune, Esc, ×, Back, scroll/focus, interrupted/repeated entry, mobile, reduced motion and no-JS identity.');
}finally{await browser?.close();server.kill();}
