import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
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
    await page.locator('[data-audbhida-tune]>summary').click();assert.notEqual(await page.locator('[data-audbhida-tune]').getAttribute('open'),null);await page.locator('[data-audbhida-tune]>summary').click();
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);
    assert.equal(new URL(page.url()).pathname,'/');assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scroll)<3);assert.ok(await source.evaluate(element=>document.activeElement===element));
    await source.click();await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.locator('[data-audbhida-exit]').click();await page.waitForFunction(()=>!document.body.dataset.audbhidaOpen);assert.equal(new URL(page.url()).pathname,'/');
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
