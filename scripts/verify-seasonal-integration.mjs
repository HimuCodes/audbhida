#!/usr/bin/env node
import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {mkdir,readdir,readFile,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'docs/verification/seasonal-integration/production-v1');
const origin=process.env.SEASONAL_INTEGRATION_ORIGIN||'http://127.0.0.1:4350';
const browserPath=process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
await mkdir(output,{recursive:true});
for(const name of await readdir(output))if(/^seed-[A-F0-9]{4}-(?:desktop|mobile)\.png$/i.test(name))await unlink(path.join(output,name));
const report={origin,startedAt:new Date().toISOString(),checks:[],errors:[],consoleErrors:[],warnings:[],seeds:[],trace:null,lifecycle:{},requests:[],console404:[]};
const check=(name,condition,details)=>{report.checks.push({name,passed:Boolean(condition),...(details===undefined?{}:{details})});assert.ok(condition,name);};
const browser=await chromium.launch({headless:true,executablePath:browserPath,args:['--disable-crashpad']});
const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});
const page=await context.newPage();
page.on('pageerror',error=>report.errors.push(error.message));
page.on('request',request=>report.requests.push(request.url()));
page.on('response',response=>{if(response.status()===404)report.console404.push(response.url());});
page.on('console',message=>{if(message.type()==='error')report.consoleErrors.push({text:message.text(),url:message.location().url});});
page.on('requestfailed',request=>report.warnings.push({requestFailed:request.url(),failure:request.failure()?.errorText}));
await page.addInitScript(()=>{
  window.__audioContextsCreated=0;
  const Native=window.AudioContext;
  if(Native)window.AudioContext=new Proxy(Native,{construct(target,args,newTarget){window.__audioContextsCreated++;return Reflect.construct(target,args,newTarget);}});
});

async function open(seed,extra=''){
  const suffix=extra?`&${extra}`:'';
  await page.goto(`${origin}/signal/?seed=${seed}&inspect=1${suffix}`);
  await page.waitForFunction(()=>{
    const shell=document.querySelector('[data-audbhida]'),instrument=shell?.querySelector('[data-instrument]');
    return shell?.dataset.stage==='open'&&instrument?.signalInspection;
  },{timeout:30000});
}
async function inspection(){return page.evaluate(()=>{
  const inst=document.querySelector('[data-audbhida] [data-instrument]'),i=inst.signalInspection;
  return{seed:i.controller.state.seed,playing:i.controller.state.playing,audioEnabled:i.controller.state.audioEnabled,
    sheet:i.artwork.inspect().sheet,frames:i.artwork.inspect().frames,at:i.artwork.inspect().at,
    shoots:i.artwork.inspect().shoots,blooms:i.artwork.inspect().blooms,events:i.artwork.inspect().growth.events,
    attachmentError:i.artwork.inspect().attachmentError,resources:i.artwork.inspect().resources};
});}
function randomSeed(used){let value;do{value=randomInt(0,0x10000).toString(16).toUpperCase().padStart(4,'0');}while(used.has(value));used.add(value);return value;}

try{
  assert.equal((await fetch(origin)).status,200,'the supplied development server must be available');

  // Capture six independently chosen, reproducible roots at both target sizes.
  const used=new Set();
  for(let index=0;index<6;index++){
    const seed=randomSeed(used);await page.setViewportSize({width:1280,height:900});await open(seed);
    const desk=await inspection();
    check(`seed ${seed} mounted seasonal artwork`,desk.seed===seed&&!!desk.sheet&&desk.attachmentError<.001,{sheet:desk.sheet,attachmentError:desk.attachmentError});
    check(`seed ${seed} starts silent`,desk.audioEnabled===false&&await page.locator('[data-sound-toggle]').getAttribute('aria-pressed')==='false',{audioContexts:await page.evaluate(()=>window.__audioContextsCreated)});
    await page.screenshot({path:path.join(output,`seed-${seed}-desktop.png`)});
    await page.setViewportSize({width:390,height:844});
    // Remount at the mobile viewport so its canvas cap is chosen from the real layout.
    await open(seed);
    await page.waitForFunction(()=>{const canvas=document.querySelector('[data-audbhida] [data-instrument] canvas');return canvas?.width>0&&canvas.width<=600&&canvas.height>0;});
    const mobile=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,width:document.querySelector('[data-instrument] canvas').width,height:document.querySelector('[data-instrument] canvas').height,seed:document.querySelector('[data-instrument]').signalInspection.controller.state.seed}));
    check(`seed ${seed} mobile freshly mounts at 390×844 without horizontal overflow`,!mobile.overflow&&mobile.seed===seed,mobile);
    await page.screenshot({path:path.join(output,`seed-${seed}-mobile.png`)});
    report.seeds.push({seed,sheet:desk.sheet,desktop:{width:1280,height:900},mobile:{width:390,height:844,...mobile},desktopState:desk});
  }

  // Exercise the real composer and event schedule, not a hand-authored mock.
  const traceSeed='C7A2';await page.setViewportSize({width:1280,height:900});await open(traceSeed);
  const replay=await page.evaluate(async(seed)=>{
    const instrument=document.querySelector('[data-audbhida] [data-instrument]'),inspection=instrument.signalInspection;
    const {generatePhrase}=await import('/src/lib/signal/generator.ts');
    inspection.controller.suspend();
    const state=structuredClone(inspection.controller.state);state.seed=seed;state.audioEnabled=false;state.playing=true;
    const duration=600,stepDuration=60/state.bpm/4,cycleDuration=64*stepDuration,cycleCount=Math.ceil(duration/cycleDuration);
    const events=[];let variation=0;
    for(let cycle=0;cycle<cycleCount;cycle++){
      if(cycle>0&&state.mutation>0&&cycle%Math.max(1,5-state.mutation)===0)variation++;
      for(const event of generatePhrase(state,variation,cycle))events.push({event,at:cycle*cycleDuration+event.step*stepDuration+(event.microtiming??0)});
    }
    events.sort((a,b)=>a.at-b.at);
    const checkpoints=[60,180,300,600];
    function summarize(time){const i=inspection.artwork.inspect(),g=i.growth;
      return{time,events:g.events,shoots:g.shoots.length,blooms:g.shoots.filter(s=>s.bloomAt!==undefined).length,
        maturity:g.maturity,sites:g.sites.length,shootCap:g.cap,attachmentError:i.attachmentError,
        sheet:i.sheet,seed:i.seed,resources:i.resources};}
    function runCadence(fps,seconds=30){
      inspection.artwork.reset(seed);let cursor=0,eventCount=0,checkpointIndex=0;const snapshots=[],images={};
      const canvas=instrument.querySelector('canvas'),garden=inspection.controller.garden;
      const cadenceCheckpoints=[10,seconds];
      for(let frame=0;frame<=seconds*fps;frame++){
        const time=frame/fps;
        while(cursor<events.length&&events[cursor].at<=time+1e-9){const item=events[cursor++];inspection.artwork.feed(item.event,garden,item.at,state);eventCount++;}
        inspection.artwork.draw(canvas,garden,time,false);
        if(checkpointIndex<cadenceCheckpoints.length&&Math.abs(time-cadenceCheckpoints[checkpointIndex])<1e-9){
          const checkpoint=cadenceCheckpoints[checkpointIndex++];snapshots.push(summarize(checkpoint));images[checkpoint]=canvas.toDataURL('image/png');
        }
      }
      return{fps,eventCount,frames:inspection.artwork.inspect().frames,snapshots,images};
    }
    function runAccelerated(){
      inspection.artwork.reset(seed);let cursor=0,eventCount=0;const snapshots=[],images={};
      const canvas=instrument.querySelector('canvas'),garden=inspection.controller.garden;
      for(const time of checkpoints){
        while(cursor<events.length&&events[cursor].at<=time+1e-9){const item=events[cursor++];inspection.artwork.feed(item.event,garden,item.at,state);eventCount++;}
        inspection.artwork.draw(canvas,garden,time,false);snapshots.push(summarize(time));images[time]=canvas.toDataURL('image/png');
      }
      return{eventCount,frames:inspection.artwork.inspect().frames,snapshots,images};
    }
    const start=performance.now(),slow=runCadence(15),fast=runCadence(30),cadenceMS=performance.now()-start;
    const accelerated=runAccelerated(),elapsedMS=performance.now()-start;
    return{seed,duration,bpm:state.bpm,stepDuration,scheduledEvents:events.length,elapsedMS,cadenceMS,slow,fast,accelerated,
      equalAtCadence:Object.fromEntries([10,30].map(t=>[t,slow.images[t]===fast.images[t]])),
      finalPNG:accelerated.images[600],snapshots:accelerated.snapshots,checkpointPNGs:accelerated.images};
  },traceSeed);
  for(const [time,equal] of Object.entries(replay.equalAtCadence))check(`real composer incremental replay identical at ${time}s across 15/30 FPS`,equal,{time:Number(time),slow:replay.slow.snapshots.find(x=>x.time===Number(time)),fast:replay.fast.snapshots.find(x=>x.time===Number(time))});
  const end=replay.snapshots.at(-1);
  check('600-second scheduled replay grows attached shoots',end.events>0&&end.shoots>0&&end.attachmentError<.001,{events:end.events,shoots:end.shoots,blooms:end.blooms,attachmentError:end.attachmentError});
  check('600-second replay remains within seasonal growth caps',end.shoots<=end.shootCap&&end.blooms<=3,{shoots:end.shoots,shootCap:end.shootCap,blooms:end.blooms});
  await page.setViewportSize({width:1280,height:900});await open(traceSeed);
  await page.waitForFunction(()=>document.querySelector('[data-instrument]').signalInspection.artwork.inspect().frames>0);
  const printCapture=await page.evaluate(()=>{const artwork=document.querySelector('[data-instrument]').signalInspection.artwork;return{exported:artwork.exportPrint(),resources:artwork.inspect().resources};});
  const exported=printCapture.exported,png=Buffer.from(exported.dataURL.split(',')[1],'base64');
  const pngWidth=png.readUInt32BE(16),pngHeight=png.readUInt32BE(20);
  check('print export is a portrait PNG matching the renderer backing, without UI overlays',exported.extension==='png'&&exported.dataURL.startsWith('data:image/png;')&&pngWidth===printCapture.resources.width&&pngHeight===printCapture.resources.height&&pngHeight/pngWidth===4/3&&pngWidth<1280,{extension:exported.extension,width:pngWidth,height:pngHeight,rendererWidth:printCapture.resources.width,rendererHeight:printCapture.resources.height,aspect:pngHeight/pngWidth,bytes:png.length});
  const runtimeSource=await readFile(path.join(root,'src/lib/signal/runtime.ts'),'utf8');
  check('Sound workbench retains its SVG export fallback',runtimeSource.includes("options.artwork?.exportSVG?.(garden, age()) ?? gardenSVG(garden, reduced.matches ? Infinity : age())"),{legacySVGFallback:runtimeSource.includes('exportSVG?.(garden, age()) ?? gardenSVG')});
  await writeFile(path.join(output,'fixed-seed-600s.png'),Buffer.from(replay.finalPNG.split(',')[1],'base64'));
  for(const time of [60,180,300,600])await writeFile(path.join(output,`fixed-seed-${time}s.png`),Buffer.from(replay.checkpointPNGs[time].split(',')[1],'base64'));
  replay.slow.images=undefined;replay.fast.images=undefined;replay.accelerated.images=undefined;replay.checkpointPNGs=undefined;replay.finalPNG=undefined;report.trace=replay;

  // Reduced motion remains event-responsive without starting a continuous loop.
  await open('A631');await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('[data-instrument]').signalInspection.artwork.inspect().reduced===true);
  const reducedStart=await inspection();await page.waitForTimeout(300);const reducedAfter=await inspection();
  check('reduced-motion scene settles without a RAF loop',reducedStart.frames===reducedAfter.frames,{before:reducedStart.frames,after:reducedAfter.frames});
  const reducedEvent=await page.evaluate(async()=>{
    const inst=document.querySelector('[data-instrument]'),i=inst.signalInspection;
    const {generatePhrase}=await import('/src/lib/signal/generator.ts');
    const event=generatePhrase(i.controller.state,0,0)[0],before=i.artwork.inspect();i.controller.dispatch(event);const after=i.artwork.inspect();
    return{before:{frames:before.frames,events:before.growth.events},after:{frames:after.frames,events:after.growth.events,reduced:after.reduced},event:event.id};
  });
  await page.waitForTimeout(250);const settled=await inspection();
  check('reduced-motion event causes one discrete redraw',reducedEvent.after.frames===reducedEvent.before.frames+1&&settled.frames===reducedEvent.after.frames&&reducedEvent.after.events===reducedEvent.before.events+1,{reducedEvent,settled:{frames:settled.frames,events:settled.events}});

  // Pausing, keyboard sound consent, seed change, reset and disposal use the production controls.
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(150);
  const cdp=await context.newCDPSession(page);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  const hiddenBefore=await inspection();
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
  await page.waitForTimeout(300);await cdp.send('Page.setWebLifecycleState',{state:'active'});
  const hiddenAfter=await inspection();
  check('hidden page stops its clock and renderer through CDP lifecycle freeze',hiddenBefore.frames===hiddenAfter.frames&&hiddenBefore.at===hiddenAfter.at,{before:hiddenBefore,after:hiddenAfter});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});await page.waitForTimeout(180);
  const visibleAgain=await inspection();check('visible page resumes its live scene',visibleAgain.frames>hiddenAfter.frames,{hidden:hiddenAfter.frames,visible:visibleAgain.frames});
  await cdp.detach();report.lifecycle.hidden={framesBefore:hiddenBefore.frames,framesAfter:hiddenAfter.frames,framesAfterResume:visibleAgain.frames};
  await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelector('[data-instrument]').signalInspection.controller.state.playing===false);
  const paused=await inspection();await page.waitForTimeout(300);const pausedLater=await inspection();
  check('pause holds seasonal frame count and event time',paused.frames===pausedLater.frames&&paused.at===pausedLater.at,{before:paused,after:pausedLater});
  const audioBefore=await page.evaluate(()=>window.__audioContextsCreated);
  check('direct entry did not create an audio context',audioBefore===0,{audioContexts:audioBefore});
  await page.keyboard.press('m');await page.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true',{timeout:10000});
  check('M keyboard consent enables sound only after explicit input',await page.evaluate(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true'&&window.__audioContextsCreated>0),{audioContexts:await page.evaluate(()=>window.__audioContextsCreated)});
  await page.keyboard.press('m');await page.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='false');
  check('M keyboard control returns to mute',await page.evaluate(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='false'));

  await page.locator('[data-audbhida-tune]>summary').click();
  const beforeNew=await inspection();await page.locator('[data-new]').click();
  await page.waitForFunction(seed=>document.querySelector('[data-instrument]').signalInspection.controller.state.seed!==seed,beforeNew.seed);
  const afterNew=await inspection();check('New chooses and mounts a fresh seasonal seed',afterNew.seed!==beforeNew.seed&&!!afterNew.sheet,{before:beforeNew.seed,after:afterNew.seed,sheet:afterNew.sheet});
  await page.locator('[data-reset]').click();
  const reset=await inspection();await page.waitForTimeout(350);const delayedReset=await inspection();
  check('Reset preserves the selected seed and clears growth while paused',reset.seed===afterNew.seed&&reset.events===0&&reset.shoots===0&&reset.playing===false,{seed:reset.seed,events:reset.events,shoots:reset.shoots,playing:reset.playing});
  check('paused reset stays empty after 350 ms',delayedReset.events===0&&delayedReset.shoots===0&&delayedReset.at===reset.at,{before:reset,after:delayedReset});
  await page.evaluate(()=>document.querySelector('[data-instrument]').signalInspection.controller.dispose());
  const disposed=await inspection();await page.waitForTimeout(300);const disposedLater=await inspection();
  check('dispose stops rendering and releases renderer resources',disposed.frames===disposedLater.frames&&disposed.resources.totalRasterBytes===0,{frames:disposed.frames,after:disposedLater.frames,resources:disposed.resources});

  // The static route remains useful with scripts disabled and never creates audio.
  const noJS=await context.browser().newContext({viewport:{width:1280,height:900},javaScriptEnabled:false});
  const staticPage=await noJS.newPage();
  await staticPage.goto(`${origin}/signal/?seed=73F2`);
  const fallback=await staticPage.evaluate(()=>({image:document.querySelector('.static-print img'),visible:!!document.querySelector('.static-print img')&&getComputedStyle(document.querySelector('.static-print img')).display!=='none',width:document.querySelector('.static-print img')?.naturalWidth,noscript:document.querySelector('.audbhida-fallback')?.textContent||''}));
  check('no-JS route shows the useful seasonal poster fallback',fallback.visible&&fallback.width>0&&fallback.noscript.includes('still'),fallback);
  await staticPage.screenshot({path:path.join(output,'no-js-fallback.png')});await noJS.close();

  const external=report.requests.filter(url=>!url.startsWith(origin));
  const audioRequests=report.requests.filter(url=>/\.(?:wav|mp3|ogg|m4a)(?:[?#]|$)|\/audio\//i.test(url));
  check('production route makes no third-party asset requests',external.length===0,{external});
  check('no audio asset request occurs without an enabled audio session',audioRequests.length===0,{audioRequests});
  check('mounted page has no JavaScript errors',report.errors.length===0,{errors:report.errors});
  const unexpected404=report.console404.filter(url=>new URL(url).pathname!=='/favicon.ico');
  const unexpectedConsoleErrors=report.consoleErrors.filter(item=>!item.url||new URL(item.url).pathname!=='/favicon.ico');
  check('only the optional favicon emits a console resource error',unexpected404.length===0&&unexpectedConsoleErrors.length===0,{notFound:report.console404,consoleErrors:report.consoleErrors});
  report.finishedAt=new Date().toISOString();
  await writeFile(path.join(output,'checks.json'),JSON.stringify(report,null,2)+'\n');
  console.log(`Seasonal integration verification passed: ${report.checks.length} checks; seeds ${report.seeds.map(x=>x.seed).join(', ')}; 600s replay ${replay.elapsedMS.toFixed(0)} ms.`);
}catch(error){
  report.errors.push(error?.stack||String(error));report.finishedAt=new Date().toISOString();
  await writeFile(path.join(output,'checks.json'),JSON.stringify(report,null,2)+'\n');
  throw error;
}finally{await context.close();await browser.close();}
