import {chromium,webkit} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
const origin='http://127.0.0.1:4347',out='.verification/audbhida/after';
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4347'],{stdio:'ignore'});
await mkdir(out,{recursive:true});let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const mobileOnly=process.argv.includes('--mobile-only');
  const reports=mobileOnly?JSON.parse(await readFile('.verification/audbhida/performance.json','utf8')).reports.filter(report=>report.name!=='mobile'):[];
  for(const[name,viewport]of[['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]].filter(([name])=>!mobileOnly||name==='mobile')){
    const page=await browser.newPage({viewport,isMobile:name==='mobile',hasTouch:name==='mobile'});const requests=[];page.on('request',request=>requests.push(request.url()));
    await page.goto(origin);await page.waitForSelector('[data-sound-toggle]:enabled');await page.screenshot({path:`${out}/home-${name}.png`,fullPage:true});
    const homeFonts=requests.filter(url=>url.includes('noto-devanagari'));
    await page.goto(origin+'/about/');await page.screenshot({path:`${out}/about-closed-${name}.png`,fullPage:true});
    await page.locator('.about-more summary').click();await page.screenshot({path:`${out}/about-open-${name}.png`,fullPage:true});
    await page.goto(origin+'/made/ginti/');await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:`${out}/ginti-${name}.png`,fullPage:true});
    await page.goto(origin);const source=page.locator('.specimen-signal');await source.scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/entry-object-${name}.png`});
    await source.click();await page.waitForSelector('[data-audbhida][data-stage="entering"]');const start=Date.now();
    await page.screenshot({path:`${out}/entry-expanding-${name}.png`});await page.waitForTimeout(180);await page.screenshot({path:`${out}/entry-room-${name}.png`});
    await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:`${out}/initial-${name}.png`});
    await page.waitForTimeout(Math.max(0,10000-(Date.now()-start)));await page.screenshot({path:`${out}/10s-${name}.png`});
    // Observe a real live minute; no accelerated clock or forced bloom.
    await page.waitForTimeout(Math.max(0,60000-(Date.now()-start)));await page.screenshot({path:`${out}/60s-${name}.png`});
    const stats=await page.locator('[data-instrument]').evaluate(root=>({...root.dataset}));
    const frames=await page.evaluate(()=>new Promise(resolve=>{const values=[];let last=performance.now(),start=last;function tick(now){values.push(now-last);last=now;if(now-start<10000)requestAnimationFrame(tick);else{values.sort((a,b)=>a-b);resolve({frames:values.length,p95:values[Math.floor(values.length*.95)],max:Math.max(...values),heap:performance.memory?.usedJSHeapSize});}}requestAnimationFrame(tick);}));
    await page.locator('[data-audbhida-tune]>summary').click();await page.screenshot({path:`${out}/tune-${name}.png`});
    reports.push({name,viewport,homeDevanagariRequests:homeFonts.length,frames,stats});console.log(name,JSON.stringify(reports.at(-1)));await page.close();
  }
  const reduced=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});await reduced.goto(origin+'/signal/?seed=73F2');await reduced.waitForSelector('[data-audbhida][data-stage="open"]');await reduced.screenshot({path:`${out}/reduced-initial.png`});await reduced.waitForTimeout(10000);await reduced.screenshot({path:`${out}/reduced-10s.png`});await reduced.close();
  for(const seed of['A19C','0B77']){const page=await browser.newPage({viewport:{width:1280,height:900}});await page.goto(origin+`/signal/?seed=${seed}`);await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.waitForTimeout(10000);await page.screenshot({path:`${out}/seed-${seed}.png`});await page.close();}
  const webkitAvailable=existsSync(webkit.executablePath());let webkitResult='Not installed on this Windows host; Safari/WebKit review remains manual.';
  if(webkitAvailable){let wk;try{wk=await webkit.launch();const page=await wk.newPage({viewport:{width:390,height:844}});await page.goto(origin+'/signal/');await page.waitForSelector('[data-audbhida][data-stage="open"]');await page.screenshot({path:`${out}/webkit.png`});webkitResult='Passed mobile entry smoke check.';}catch(error){webkitResult=String(error);}finally{await wk?.close();}}
  await writeFile('.verification/audbhida/performance.json',JSON.stringify({reports,webkit:webkitResult},null,2)+'\n');
  console.log(webkitResult);
}finally{await browser?.close();server.kill();}
