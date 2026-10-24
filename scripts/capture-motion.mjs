import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,copyFile} from 'node:fs/promises';
const out=process.env.CAPTURE_OUT||'.verification/motion-stage1';
await mkdir(out,{recursive:true});
const servers=[spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4390'],{stdio:'ignore'}),spawn(process.execPath,['node_modules/astro/astro.js','preview','--root',process.env.AUDIT_BASELINE_ROOT||'.verification/baseline-source','--host','127.0.0.1','--port','4391'],{stdio:'ignore'})];
let browser;
try{
  for(const port of[4390,4391])for(let i=0;i<80;i++){try{if((await fetch(`http://127.0.0.1:${port}`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const cdp=await browser.newBrowserCDPSession();
  await writeFile(out+'/gpu.json',JSON.stringify(await cdp.send('SystemInfo.getInfo'),null,2));
  for(const [variant,port]of[['baseline',4391],['candidate',4390]])for(const width of[1440,390]){
    const context=await browser.newContext({viewport:{width,height:width===390?844:900},recordVideo:{dir:out,size:{width,height:width===390?844:900}}});
    const page=await context.newPage();await page.goto(`http://127.0.0.1:${port}/`);await page.waitForSelector('[data-water-ready]');
    await page.screenshot({path:`${out}/${variant}-home-${width}.png`,fullPage:true});
    const water=page.locator('[data-hero-water]');await water.click({position:{x:80,y:70}});await page.waitForTimeout(300);await water.screenshot({path:`${out}/${variant}-water-${width}.png`});
    await page.waitForTimeout(1800);await page.mouse.move(width-30,400);
    for(const delta of[120,120,120,240,360,-240,-120]){await page.mouse.wheel(0,delta);await page.waitForTimeout(160);}
    await page.goto(`http://127.0.0.1:${port}/notes/`);await page.waitForTimeout(300);await page.mouse.wheel(0,360);await page.waitForTimeout(350);await page.screenshot({path:`${out}/${variant}-notes-${width}.png`});
    const video=await page.video().path();await context.close();await copyFile(video,`${out}/${variant}-${width}.webm`);
  }
  console.log('Captured desktop/mobile baseline and candidate, water activation and scroll recordings, plus actual GPU status.');
}finally{await browser?.close();servers.forEach(s=>s.kill());}
