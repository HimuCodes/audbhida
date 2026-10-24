import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
const out=process.env.AUDIT_OUT||'.verification/effects-audit';await mkdir(out,{recursive:true});
const origins={baseline:process.env.AUDIT_BASELINE_URL||'http://127.0.0.1:4411',candidate:'http://127.0.0.1:4400'};
const server=process.env.AUDIT_BASELINE_URL?undefined:spawn(process.execPath,['node_modules/astro/astro.js','preview','--root','.verification/baseline-source','--host','127.0.0.1','--port','4411'],{stdio:'ignore'});
let browser;const report={conditions:'Edge/AMD ANGLE D3D11. Three alternating fresh-context loads; desktop 1440x900, mobile emulation 390x844 and 4x CPU. No network throttle. Body gzip sizes are estimates, not server compression. Post-GC JS heap excludes GPU/driver memory. Memory cycles stay in one SPA document.',loads:[],memory:[],ablation:[],scroll:[]};
const memoryOnly=process.argv.includes('--memory-only'),loadOnly=process.argv.includes('--loads-only');
if(memoryOnly||loadOnly){Object.assign(report,JSON.parse(await readFile(out+'/report.json','utf8')));if(memoryOnly)report.memory=[];if(loadOnly)report.loads=[];}
const save=()=>writeFile(out+'/report.json',JSON.stringify(report,null,2));
const instrument=()=>{
 window.audit={rafs:0,timers:0,tasks:[]};const raf=requestAnimationFrame;window.requestAnimationFrame=callback=>raf.call(window,time=>{window.audit.rafs++;callback(time);});
 const interval=setInterval;window.setInterval=(callback,delay,...args)=>interval.call(window,(...rest)=>{window.audit.timers++;callback(...rest);},delay,...args);
 new PerformanceObserver(list=>window.audit.tasks.push(...list.getEntries().map(e=>({at:e.startTime,duration:e.duration})))).observe({type:'longtask'});
};
try{
 for(let i=0;i<60;i++){try{if((await fetch(origins.baseline)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH});
 report.gpu=(await(await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')).gpu.auxAttributes.glRenderer;
 for(const mobile of(memoryOnly?[]:[false,true]))for(const route of['/','/notes/'])for(let run=0;run<(memoryOnly?0:3);run++)for(const variant of(run%2?['candidate','baseline']:['baseline','candidate'])){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});await context.addInitScript(instrument);
  const page=await context.newPage(),cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});if(mobile)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  const files=[],pending=[];page.on('response',response=>{if(/\.(?:js|css)(?:\?|$)/.test(response.url()))pending.push(response.body().then(body=>files.push({name:new URL(response.url()).pathname,bytes:body.length,gzip:gzipSync(body).length})).catch(()=>{}));});
  await page.goto(origins[variant]+route);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(900);await Promise.all(pending);
  await cdp.send('HeapProfiler.collectGarbage');const heap=await cdp.send('Runtime.getHeapUsage'),dom=await cdp.send('Memory.getDOMCounters');const a=await page.evaluate(()=>({...window.audit}));await page.waitForTimeout(500);const b=await page.evaluate(()=>({...window.audit}));
  const row={mobile,route,run,variant,jsRaw:files.filter(f=>f.name.endsWith('.js')).reduce((n,f)=>n+f.bytes,0),jsGzip:files.filter(f=>f.name.endsWith('.js')).reduce((n,f)=>n+f.gzip,0),cssGzip:files.filter(f=>f.name.endsWith('.css')).reduce((n,f)=>n+f.gzip,0),heap:heap.usedSize,backingStorage:heap.backingStorageSize,dom,idleRafs:b.rafs-a.rafs,idleIntervals:b.timers-a.timers,longTasks:a.tasks,files};report.loads.push(row);console.log('load',variant,mobile,route,row.jsGzip,row.heap);await context.close();await save();
 }
 // Warm imports first, then sample heap and DOM/listener plateaus in the same document.
 for(const variant of(loadOnly?[]:['baseline','candidate'])){
  const context=await browser.newContext({viewport:{width:1440,height:900}});await context.addInitScript(instrument);const page=await context.newPage(),cdp=await context.newCDPSession(page);
  await page.goto(origins[variant]+'/notes/');
  for(let cycle=0;cycle<9;cycle++){
   await page.locator('.site-nav a[href="/"]').click();await page.waitForURL(origins[variant]+'/');await page.locator('[data-water-ready]').waitFor(); // Locator waits release handles; retained ElementHandles skew heap/DOM audits.
   await page.locator('.nav-links>a[href="/notes/"]').click();await page.waitForURL('**/notes/');await page.waitForTimeout(350);await cdp.send('HeapProfiler.collectGarbage');
   const heap=await cdp.send('Runtime.getHeapUsage'),dom=await cdp.send('Memory.getDOMCounters');const row={variant,cycle,warm:cycle>=3,heap:heap.usedSize,backingStorage:heap.backingStorageSize,...dom};report.memory.push(row);console.log('memory',JSON.stringify(row));
  }await context.close();await save();
 }
 // Real-content visual ablation. Save every screenshot; compare decoded pixels separately.
 const styles={original:'',grain:'body[data-optics]::before{display:none!important}',outer:'.viewport-lens-strip[data-depth=outer]{display:none!important}',tone:'.viewport-lens-strip{backdrop-filter:blur(var(--lens-blur))!important;-webkit-backdrop-filter:blur(var(--lens-blur))!important}',halo:'.media-halo__copy{display:none!important}'};
 for(const mobile of(memoryOnly||loadOnly?[]:[false,true]))for(const route of['/notes/','/']){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900}});await page.goto(origins.candidate+route);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(700);
  if(route==='/')await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  for(const position of(route==='/'?[850]:[480,560])){
   await page.evaluate(y=>scrollTo(0,y),position);await page.waitForTimeout(400);
   for(const[variant,css]of Object.entries(styles)){
    const tag=css?await page.addStyleTag({content:css}):null;await page.waitForTimeout(30);const file=`${mobile?'mobile':'desktop'}-${route==='/'?'home':'notes'}-${position}-${variant}.png`;await page.screenshot({path:out+'/'+file});if(tag)await tag.evaluate(el=>el.remove());
    report.ablation.push({mobile,route,position,variant,file});
   }
  }await page.close();
 }await save();
 // Paired filter-cost checks on a quiet page. Instrumented rAF is not GPU presentation timing.
 for(let run=0;run<(memoryOnly||loadOnly?0:3);run++)for(const variant of(run%2?['none','all']:['all','none'])){
  const page=await browser.newPage({viewport:{width:1440,height:900}}),cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await page.goto(origins.candidate+'/notes/');await page.waitForTimeout(600);if(variant==='none')await page.addStyleTag({content:'.viewport-focus{display:none!important}body[data-optics]::before{display:none!important}'});await page.mouse.move(1400,450);
  await page.evaluate(()=>{window.probe={times:[],ys:[],tasks:[],active:true};const sample=t=>{const p=window.probe;p.times.push(t);p.ys.push(scrollY);if(p.active)requestAnimationFrame(sample);};requestAnimationFrame(sample);window.probe.observer=new PerformanceObserver(list=>window.probe.tasks.push(...list.getEntries().map(e=>e.duration)));window.probe.observer.observe({type:'longtask'});});
  for(let i=0;i<12;i++){await page.mouse.wheel(0,i<7?120:-120);await page.waitForTimeout(65);}await page.waitForTimeout(800);
  const data=await page.evaluate(()=>{const p=window.probe;p.active=false;p.observer.disconnect();const dt=p.times.slice(1).map((t,i)=>t-p.times[i]).sort((a,b)=>a-b);return{p95:dt[Math.floor(dt.length*.95)],max:Math.max(...dt),over33:dt.filter(t=>t>33).length,longTasks:p.tasks};});report.scroll.push({run,variant,...data});console.log('scroll',JSON.stringify(report.scroll.at(-1)));await page.close();
 }await save();console.log('Saved',out+'/report.json');
}finally{await browser?.close();server?.kill();}
