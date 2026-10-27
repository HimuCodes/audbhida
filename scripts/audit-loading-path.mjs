import {chromium} from 'playwright';
import {mkdir,writeFile,stat} from 'node:fs/promises';
import {gzipSync,brotliCompressSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {browserOptions} from './browser-options.mjs';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4327';
const out=process.env.AUDIT_OUT||'.verification/home-discovery/loading-path';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({...browserOptions,args:['--enable-unsafe-swiftshader']});
const reports=[];
const routes=process.env.AUDIT_ROUTES?JSON.parse(process.env.AUDIT_ROUTES):['/','/made/cablescope/'];
try{for(const route of routes){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),cdp=await context.newCDPSession(page),responses=[];
 await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:93750});
 cdp.on('Network.responseReceived',({type,response:r})=>responses.push({type,url:new URL(r.url).pathname,status:r.status,cache:r.headers['Cache-Control']||r.headers['cache-control'],mime:r.mimeType}));
 await page.addInitScript(()=>{
  window.loadingAudit={lcp:[],shifts:[],tasks:[]};
  for(const type of ['largest-contentful-paint','layout-shift','longtask'])new PerformanceObserver(list=>{
   for(const e of list.getEntries()){
    if(type==='largest-contentful-paint')window.loadingAudit.lcp.push({time:e.startTime,tag:e.element?.tagName,text:e.element?.textContent?.slice(0,100),url:e.url});
    if(type==='layout-shift'&&!e.hadRecentInput)window.loadingAudit.shifts.push({value:e.value,time:e.startTime,sources:e.sources.map(s=>({tag:s.node?.tagName,class:s.node?.className}))});
    if(type==='longtask')window.loadingAudit.tasks.push({time:e.startTime,duration:e.duration});
   }
  }).observe({type,buffered:true});
 });
 await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,loading,v8',transferMode:'ReturnAsStream'});
 await page.goto(base+route);await page.waitForTimeout(1800);
 const measures=await page.evaluate(()=>({...window.loadingAudit,navigation:performance.getEntriesByType('navigation').map(n=>({ttfb:n.responseStart,start:n.startTime,dom:n.domContentLoadedEventEnd,bytes:n.encodedBodySize})),resources:performance.getEntriesByType('resource').map(r=>({url:new URL(r.name).pathname,start:r.startTime,end:r.responseEnd,bytes:r.encodedBodySize,duration:r.duration,initiator:r.initiatorType}))}));
 const ax=await cdp.send('Accessibility.getFullAXTree');
 const controls=ax.nodes.filter(n=>['button','link'].includes(n.role?.value));
 const unnamed=controls.filter(n=>!n.ignored&&!n.name?.value).map(n=>({role:n.role.value,node:n.backendDOMNodeId}));
 const ended=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));await cdp.send('Tracing.end');const {stream}=await ended;
 let trace='';for(;;){const chunk=await cdp.send('IO.read',{handle:stream});trace+=chunk.data;if(chunk.eof)break;}await cdp.send('IO.close',{handle:stream});
 const slug=route==='/'?'home':route.split('/').filter(Boolean).join('-');await writeFile(out+'/'+slug+'-trace.json',trace);
 reports.push({route,...measures,responses,accessibility:{namedControls:controls.length-unnamed.length,unnamed}});
 console.log(slug,JSON.stringify({lcp:measures.lcp,resources:measures.resources.filter(r=>/woff|hero-water|models/.test(r.url)),unnamed}));
 await context.close();
}
const assets=[];for(const project of ['cablescope','slipper-zero','privacy-pi']){
 const bytes=await readFile('public/models/'+project+'.svg');assets.push({project,raw:bytes.length,gzip:gzipSync(bytes).length,brotli:brotliCompressSync(bytes).length,print:(await stat('public/images/hardware/'+project+'.webp')).size});
}
await writeFile(out+'/report.json',JSON.stringify({conditions:'390x844; 4x CPU; cold cache; 100ms latency; 1.6Mbps download; local preview, not field data',reports,assets},null,2));console.log('ASSETS',JSON.stringify(assets));
}finally{await browser.close();}
