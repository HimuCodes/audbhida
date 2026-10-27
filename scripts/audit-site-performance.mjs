import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';

const out=process.env.AUDIT_OUT||'.verification/performance',baseline='http://127.0.0.1:4391',candidate='http://127.0.0.1:4390';
await mkdir(out,{recursive:true});
const servers=[
  spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4390'],{stdio:'ignore'}),
  spawn(process.execPath,['node_modules/astro/astro.js','preview','--root',process.env.AUDIT_BASELINE_ROOT||'.verification/baseline-source','--host','127.0.0.1','--port','4391'],{stdio:'ignore'})
];
let browser;
const results=[];
const scrollOnly=process.argv.includes('--scroll-only');
const loadOnly=process.argv.includes('--load-only');
const auditRoutes=process.env.AUDIT_ROUTES?JSON.parse(process.env.AUDIT_ROUTES):['/','/notes/','/made/cablescope/'];
try{
  for(const origin of [baseline,candidate])for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  if(!scrollOnly)for(const device of ['desktop','mobile']){
    for(const route of auditRoutes){
      for(let run=0;run<3;run++)for(const [variant,origin]of (run%2?[['candidate',candidate],['baseline',baseline]]:[['baseline',baseline],['candidate',candidate]])){
        const context=await browser.newContext({viewport:device==='mobile'?{width:390,height:844}:{width:1440,height:900},isMobile:device==='mobile',hasTouch:device==='mobile'});
        const page=await context.newPage(),cdp=await context.newCDPSession(page);
        await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
        if(device==='mobile'){
          await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
          await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:93750});
        }
        await page.addInitScript(()=>{
          window.perfAudit={lcp:0,cls:0,longTasks:[],interactions:[]};
          for(const type of ['largest-contentful-paint','layout-shift','longtask','event']){
            if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;
            const observer=new PerformanceObserver(list=>{
              for(const e of list.getEntries()){
                if(type==='largest-contentful-paint')window.perfAudit.lcp=e.startTime;
                if(type==='layout-shift'&&!e.hadRecentInput)window.perfAudit.cls+=e.value;
                if(type==='longtask')window.perfAudit.longTasks.push(e.duration);
                if(type==='event'&&e.interactionId)window.perfAudit.interactions.push(e.duration);
              }
            });
            observer.observe(type==='event'?{type,buffered:true,durationThreshold:16}:{type,buffered:true});
          }
        });
        await page.goto(origin+route,{waitUntil:'load'});await page.waitForTimeout(2000);
        const load=await page.evaluate(()=>{
          const resources=performance.getEntriesByType('resource');
          return {...window.perfAudit,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null,dcl:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,jsBytes:resources.filter(r=>/\.m?js(?:[?#]|$)/.test(r.name)).reduce((s,r)=>s+r.encodedBodySize,0),totalBytes:performance.getEntriesByType('navigation')[0].encodedBodySize+resources.reduce((s,r)=>s+r.encodedBodySize,0),requests:resources.length,audioRequests:resources.filter(r=>/\.(mp3|wav)(?:[?#]|$)/.test(r.name)).length};
        });
        if(route==='/made/cablescope/'&&variant==='candidate'){
          await page.locator('[data-hardware]').scrollIntoViewIfNeeded();await page.locator('[data-model-state=principle]').click();
        }else{await page.locator('.utility>summary').click();}
        await page.waitForTimeout(150);
        const interactions=await page.evaluate(()=>window.perfAudit.interactions);
        results.push({device,route,variant,run,...load,interactionMax:interactions.length?Math.max(...interactions):null});
        console.log(device,route,variant,run,JSON.stringify({lcp:load.lcp,cls:load.cls,js:load.jsBytes,interactionMax:results.at(-1).interactionMax}));
        await context.close();
      }
    }
  }
  // Isolated scrolling: no network throttle, screenshots or concurrent tests.
  // Mobile retains 4x CPU throttling; desktop is unthrottled.
  const scrolling=[];
  if(!loadOnly)for(const device of ['desktop','mobile'])for(const [variant,origin]of [['baseline',baseline],['candidate',candidate]]){
    const page=await browser.newPage({viewport:device==='mobile'?{width:390,height:844}:{width:1440,height:900},isMobile:device==='mobile',hasTouch:device==='mobile'});
    if(device==='mobile'){const session=await page.context().newCDPSession(page);await session.send('Emulation.setCPUThrottlingRate',{rate:4});}
    for(const route of ['/notes/','/']){
      await page.goto(origin+route);await page.waitForTimeout(1500);
      const result=await page.evaluate(async()=>{
        scrollTo(0,0);await new Promise(r=>setTimeout(r,500));
        const intervals=[],tasks=[];let start=performance.now(),previous=start;
        const observer=new PerformanceObserver(list=>tasks.push(...list.getEntries().map(e=>e.duration)));observer.observe({type:'longtask'});
        await new Promise(resolve=>{const frame=now=>{intervals.push(now-previous);previous=now;scrollTo(0,(now-start)*.35);if(now-start<3500)requestAnimationFrame(frame);else resolve();};requestAnimationFrame(frame);});
        observer.disconnect();intervals.sort((a,b)=>a-b);
        return {frames:intervals.length,p50:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)],tasks};
      });
      const liveWater=await page.locator('[data-hero-water]').count()?await page.locator('[data-hero-water]').getAttribute('data-water-ready'):null;
      scrolling.push({device,variant,route,liveWater,...result});console.log('scroll',device,variant,route,JSON.stringify(result));
    }await page.close();
  }
  // Raw DevTools trace for independent inspection of the actual runtime.
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const cdp=await page.context().newCDPSession(page);
  await page.goto(candidate+'/notes/');await page.waitForTimeout(800);
  await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,loading,v8',transferMode:'ReturnAsStream'});
  for(const delta of [160,400,400,-300,-400]){await page.mouse.wheel(0,delta);await page.waitForTimeout(200);}
  const complete=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
  await cdp.send('Tracing.end');const {stream}=await complete;
  let trace='';for(;;){const chunk=await cdp.send('IO.read',{handle:stream});trace+=chunk.data;if(chunk.eof)break;}await cdp.send('IO.close',{handle:stream});
  await writeFile(out+'/notes-scroll-trace.json',trace);
  const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
  const summary=[];
  for(const device of ['desktop','mobile'])for(const route of auditRoutes)for(const variant of ['baseline','candidate']){
    const runs=results.filter(r=>r.device===device&&r.route===route&&r.variant===variant);
    if(!runs.length)continue;
    summary.push({device,route,variant,lcp:median(runs.map(r=>r.lcp)),cls:Math.max(...runs.map(r=>r.cls)),jsBytes:median(runs.map(r=>r.jsBytes)),totalBytes:median(runs.map(r=>r.totalBytes)),loadBlockingMs:median(runs.map(r=>r.longTasks.reduce((s,t)=>s+Math.max(0,t-50),0))),interactionMax:Math.max(0,...runs.map(r=>r.interactionMax??0)),audioRequests:Math.max(...runs.map(r=>r.audioRequests))});
  }
  const report={browser:browser.version(),conditions:{runs:scrollOnly?0:3,mode:scrollOnly?'scroll-only':loadOnly?'load-only':'full',desktop:'1440x900, unthrottled',mobile:'390x844, 4x CPU, 100ms latency, 1.6Mbps down, 750kbps up',cache:'disabled; fresh browser context for every load',baseline:process.env.AUDIT_BASELINE||'6d3590b5f55d824cd27b0ff2536b2f04bceca22f; built locally',notes:'Lab measurements, not field Core Web Vitals or Lighthouse scores. Event durations below the observer threshold may be absent.'},summary,scrolling,results};
  await writeFile(out+'/report.json',JSON.stringify(report,null,2));console.log('SUMMARY',JSON.stringify(summary));await page.close();
}finally{await browser?.close();servers.forEach(server=>server.kill());}
