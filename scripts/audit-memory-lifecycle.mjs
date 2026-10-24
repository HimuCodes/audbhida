import {chromium} from 'playwright';import{mkdir,readFile,writeFile}from'node:fs/promises';import assert from'node:assert/strict';
const out=process.env.AUDIT_OUT||'.verification/effects-audit';await mkdir(out,{recursive:true});
const origin=process.env.PREVIEW_URL||'http://127.0.0.1:4400',control=process.argv.includes('--suspended-control');
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH});
try{
 const context=await browser.newContext({viewport:{width:1440,height:900}});await context.addInitScript(()=>{
  window.resources={memory:{},water:{}};
  for(const name of['createTexture','deleteTexture','createBuffer','deleteBuffer','createProgram','deleteProgram']){
   const original=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...args){const kind=this.canvas.closest('[data-memory-study]')?'memory':'water';window.resources[kind][name]=(window.resources[kind][name]||0)+1;return original.apply(this,args);};
  }
 });
 const page=await context.newPage(),cdp=await context.newCDPSession(page),rows=[],audio=[];page.on('request',r=>{if(/\.(mp3|wav)(\?|$)/.test(r.url()))audio.push(r.url());});await page.goto(origin);
 if(control){
  await page.locator('[data-audbhida-portal]').scrollIntoViewIfNeeded();await page.locator('[data-portal-ready="true"]').waitFor();
  const moduleUrl=await page.evaluate(()=>performance.getEntriesByType('resource').find(e=>/\/preview\.[^/]+\.js$/.test(e.name)).name);
  await page.evaluate(async url=>{const module=await import(url);module.mountPortal(document.querySelector('[data-audbhida-portal]')).controller.suspend();},moduleUrl);
 }

 for(let cycle=0;cycle<9;cycle++){
  await page.locator('[data-memory-preview]').click();await page.locator('.memory-overlay [data-ready="1"]').waitFor({timeout:30000});await page.waitForTimeout(350);
  const open=await cdp.send('Runtime.getHeapUsage');await page.keyboard.press('Escape');await page.locator('body[data-memory-open]').waitFor({state:'detached'});await page.waitForTimeout(800);await cdp.send('HeapProfiler.collectGarbage');
  const after=await cdp.send('Runtime.getHeapUsage'),dom=await cdp.send('Memory.getDOMCounters'),resources=await page.evaluate(()=>window.resources);
  for(const type of['Texture','Buffer','Program'])assert.equal(resources.memory['create'+type],resources.memory['delete'+type],'Memory releases its '+type+' objects on every return');
  rows.push({cycle,openHeap:open.usedSize,afterHeap:after.usedSize,backingStorage:after.backingStorageSize,dom,resources});console.log(JSON.stringify(rows.at(-1)));
 }assert.equal(audio.length,0);const path=out+'/report.json',report=JSON.parse(await readFile(path,'utf8').catch(()=>'{}'));report[control?'immersiveMemoryControl':'immersiveMemory']=rows;report.immersiveAudioRequests=audio.length;await writeFile(path,JSON.stringify(report,null,2));await context.close();
}finally{await browser.close();}

