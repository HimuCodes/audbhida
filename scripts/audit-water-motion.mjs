import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.env.AUDIT_OUT||'.verification/motion-stage1-performance';
await mkdir(out,{recursive:true});
const servers=[spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4390'],{stdio:'ignore'}),spawn(process.execPath,['node_modules/astro/astro.js','preview','--root',process.env.AUDIT_BASELINE_ROOT||'.verification/baseline-source','--host','127.0.0.1','--port','4391'],{stdio:'ignore'})];
let browser;
try{
  for(const port of[4390,4391])for(let i=0;i<80;i++){try{if((await fetch(`http://127.0.0.1:${port}`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const rows=[];
  for(const width of[1440,390])for(let run=0;run<3;run++)for(const [variant,port]of(run%2?[['candidate',4390],['baseline',4391]]:[['baseline',4391],['candidate',4390]])){
    const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
    await context.addInitScript(()=>{window.waterFrames=[];const draw=WebGL2RenderingContext.prototype.drawArrays;WebGL2RenderingContext.prototype.drawArrays=function(...args){if(this.canvas.closest('[data-hero-water]'))window.waterFrames.push(performance.now());return draw.apply(this,args);};});
    const page=await context.newPage();await page.goto(`http://127.0.0.1:${port}/`);await page.waitForSelector('[data-water-ready]');await page.waitForTimeout(300);
    await page.evaluate(()=>{window.waterFrames=[];});
    for(let i=0;i<3;i++)await page.locator('[data-hero-water]').click({position:{x:50+i*35,y:60}});
    await page.waitForTimeout(1600);
    rows.push({width,run,variant,...await page.evaluate(()=>{const t=window.waterFrames,intervals=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b);return {frames:t.length,fps:(t.length-1)*1000/(t.at(-1)-t[0]),p95:intervals[Math.floor(intervals.length*.95)]};})});
    await context.close();
  }
  await writeFile(out+'/water.json',JSON.stringify({browser:browser.version(),note:'Actual WebGL draw-call cadence under three activations; not GPU presentation timestamps or physical mobile performance.',rows},null,2));console.log(JSON.stringify(rows));
}finally{await browser?.close();servers.forEach(s=>s.kill());}
