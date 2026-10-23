import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const origin='http://127.0.0.1:4397',out='.verification/projects';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4397'],{stdio:'ignore'});
let browser;
try{
  for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage(),errors=[],audio=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/\.(mp3|wav)(?:[?#]|$)/.test(r.url()))audio.push(r.url());});
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:900});
    for(const id of ['cablescope','nirvanagni','lorapwn','slipper-zero','ginti']){
      await page.goto(origin+'/made/'+id+'/');await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' fits '+width);
      if(id==='cablescope'||id==='nirvanagni'){
        const diagram=page.locator('.project-flow');
        assert.ok(await diagram.isVisible());assert.equal(await diagram.locator('li').count(),5);
        assert.equal(await diagram.locator('strong').first().evaluate(el=>getComputedStyle(el).color),'rgb(23, 23, 20)');
        if(width===1440)await diagram.screenshot({path:out+'/'+id+'-diagram.png'});
      }
      if(width===390||width===1440){
        const artifact=page.locator('.artifact').first();
        await artifact.scrollIntoViewIfNeeded();await page.waitForTimeout(350);
        await artifact.screenshot({path:out+'/'+id+'-artifact-'+width+'.png'});
      }
    }
  }
  await page.goto(origin+'/made/cablescope/');await page.waitForSelector('[data-termination]:enabled');
  const select=page.locator('[data-termination]'),path=page.locator('[data-reflection]');
  const open=await path.getAttribute('d');await select.focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
  assert.equal(await select.inputValue(),'short');assert.notEqual(await path.getAttribute('d'),open);assert.match(await page.locator('[data-trace-description]').textContent(),/opposite polarity/);
  for(const value of ['resistance','matched','open']){await select.selectOption(value);assert.match(await page.locator('[data-trace-view]').getAttribute('aria-label'),value==='matched'?/flat/:/positive/);}
  const stable=await path.getAttribute('d');await page.waitForTimeout(400);assert.equal(await path.getAttribute('d'),stable,'trace has no idle motion');
  for(const [id,selector]of[['lorapwn','.radio-layers'],['slipper-zero','.capture-formats']]){
    await page.goto(origin+'/made/'+id+'/');const summary=page.locator(selector+' details').nth(1).locator('summary');await summary.focus();await page.keyboard.press('Enter');assert.equal(await summary.locator('..').evaluate(el=>el.open),true);
  }
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  for(const [id,selector]of[['cablescope','[data-trace-view]'],['lorapwn','.radio-layers'],['slipper-zero','.capture-formats']]){
    await plain.goto(origin+'/made/'+id+'/');assert.ok(await plain.locator(selector).isVisible());
    if(id!=='cablescope'){const details=plain.locator(selector+' details').nth(1);await details.locator('summary').click();assert.ok(await details.evaluate(el=>el.open));}
  }
  await plain.close();assert.deepEqual(audio,[]);assert.deepEqual(errors,[]);
  console.log('PASS: readable diagrams, three project-specific artifacts, responsive layouts, keyboard controls, native no-JS disclosures and no audio.');
}finally{await browser?.close();server.kill();}
