#!/usr/bin/env node
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

// This suite imports the real composer through Vite: supply a running dev server.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const origin=process.env.INK_INTEGRATION_ORIGIN||'http://127.0.0.1:4350';
const output=path.join(root,'.verification/ink-garden/integration');
const evidence=path.join(root,'docs/verification/ink-integration/checks.json');
const browserPath=process.env.BROWSER_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined);
await mkdir(output,{recursive:true});await mkdir(path.dirname(evidence),{recursive:true});
const report={origin,startedAt:new Date().toISOString(),checks:[],errors:[],consoleErrors:[],requests:[],seeds:[],traces:[],lifecycle:{}};
const check=(name,condition,details)=>{report.checks.push({name,passed:Boolean(condition),...(details===undefined?{}:{details})});assert.ok(condition,name);};
const browser=await chromium.launch({headless:true,...(browserPath?{executablePath:browserPath}:{}),args:['--disable-crashpad','--mute-audio']});
report.browserVersion=browser.version();report.nodeVersion=process.version;report.platform=process.platform;
const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});
const page=await context.newPage();
page.on('pageerror',error=>report.errors.push(error.message));
page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('favicon.ico'))report.consoleErrors.push({text:message.text(),url:message.location().url});});
page.on('request',request=>report.requests.push(request.url()));
await page.addInitScript(()=>{
  window.__inkContexts=0;window.__inkVoiceStarts=0;
  const Native=window.AudioContext;
  if(Native)window.AudioContext=new Proxy(Native,{construct(target,args,newTarget){window.__inkContexts++;return Reflect.construct(target,args,newTarget);}});
  for(const Constructor of [window.AudioBufferSourceNode,window.OscillatorNode])if(Constructor){const start=Constructor.prototype.start;Constructor.prototype.start=function(...args){window.__inkVoiceStarts++;return Reflect.apply(start,this,args);};}
});
async function open(seed){
  await page.goto(`${origin}/signal/?seed=${seed}&inspect=1`);
  await page.waitForFunction(()=>{const root=document.querySelector('[data-audbhida] [data-instrument]');return document.querySelector('[data-audbhida]')?.dataset.stage==='open'&&root?.signalInspection?.artwork?.inspect().inkStats;},null,{timeout:30000});
}
async function inspection(){return page.evaluate(()=>{
  const root=document.querySelector('[data-audbhida] [data-instrument]'),i=root.signalInspection,a=i.artwork.inspect();
  return{seed:i.controller.state.seed,playing:i.controller.state.playing,audioEnabled:i.controller.state.audioEnabled,scene:a.scene,
    frames:a.frames,at:a.at,reduced:a.reduced,segments:a.segments,displayBytes:a.displayBytes,rasterBytes:a.rasterBytes,stats:a.inkStats};
});}
const isAudio=url=>/\.(?:wav|mp3|ogg|m4a)(?:[?#]|$)|\/audio\//i.test(url);
try{
  assert.equal((await fetch(origin)).status,200,'INK_INTEGRATION_ORIGIN must serve the development site');
  for(const seed of ['73F2','19BD','A104','C8E3','4F09','E621']){
    await page.setViewportSize({width:1280,height:900});await open(seed);
    const desktop=await inspection();
    check(`${seed}: direct entry mounts an attached living-ink specimen`,desktop.seed===seed&&desktop.scene==='living-ink'&&desktop.segments>0&&desktop.stats.attachmentError<.001,desktop);
    check(`${seed}: fresh direct entry is silent without an AudioContext`,!desktop.audioEnabled&&await page.evaluate(()=>window.__inkContexts===0),{audioEnabled:desktop.audioEnabled});
    await page.screenshot({path:path.join(output,`seed-${seed}-desktop.png`)});
    await page.setViewportSize({width:390,height:844});await open(seed);
    await page.waitForFunction(()=>{const c=document.querySelector('[data-audbhida] canvas');return c?.width>0&&c.width<=720;});
    const mobile=await inspection(),layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,width:document.querySelector('[data-audbhida] canvas').width,height:document.querySelector('[data-audbhida] canvas').height}));
    check(`${seed}: mobile specimen fits its real backing and graph budgets`,!layout.overflow&&mobile.seed===seed&&mobile.stats.nodes<=420&&layout.width<=720,{...layout,stats:mobile.stats});
    await page.screenshot({path:path.join(output,`seed-${seed}-mobile.png`)});
    report.seeds.push({seed,desktop,mobile,layout});
  }
  const silentAudio=report.requests.filter(isAudio);
  check('all fresh seeded entries request no audio assets',silentAudio.length===0,{requests:silentAudio});

  // Replay real composer envelopes with explicit delivery identity. Drawing never drives growth.
  for(const [mode,viewport] of [['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]]){
    await page.setViewportSize(viewport);await open('73F2');
    const trace=await page.evaluate(async({mode})=>{
      const root=document.querySelector('[data-audbhida] [data-instrument]'),i=root.signalInspection,art=i.artwork,canvas=root.querySelector('canvas');
      i.controller.suspend();
      const {generatePhrase}=await import('/src/lib/signal/generator.ts');
      const state=structuredClone(i.controller.state);state.audioEnabled=false;state.playing=true;
      const step=60/state.bpm/4,cycleDuration=64*step,rows=[];let variation=0;
      for(let cycle=0;cycle<=Math.ceil(300/cycleDuration);cycle++){
        if(cycle>0&&state.mutation>0&&cycle%Math.max(1,5-state.mutation)===0)variation++;
        for(const event of generatePhrase(state,variation,cycle))rows.push({event,at:cycle*cycleDuration+event.step*step+(event.microtiming??0),id:`verify:${cycle}:${event.id}`});
      }
      rows.sort((a,b)=>a.at-b.at);
      const historical=generatePhrase(state,0,0),garden=i.controller.garden;
      const snapshot=()=>{const info=art.inspect();return{graph:info.graph,ecology:info.ecology,runs:info.runs,organs:info.organs,afterimages:info.afterimages,echoes:info.echoes,stats:info.inkStats,renderer:info.renderer,segments:info.segments};};
      const geometry=()=>{const s=snapshot();return JSON.stringify({graph:s.graph,runs:s.runs,organs:s.organs,ecology:s.ecology});};
      function reset(reduced=false){art.reset(state.seed);art.prefeed?.(historical,event=>(event.step-64)*step,state);art.draw(canvas,garden,0,reduced);return snapshot();}
      const normal=reset(false),normalGeometry=geometry(),reduced=reset(true),sameAuthored=normalGeometry===geometry();
      reset();const probe=rows[0];art.feed(probe.event,garden,probe.at,state,'verify:duplicate');
      const first=snapshot(),beforeDuplicate=geometry();
      art.feed(probe.event,garden,probe.at,state,'verify:duplicate');
      const duplicate=snapshot(),duplicateUnchanged=beforeDuplicate===geometry()&&first.stats.eventCount===duplicate.stats.eventCount&&first.stats.seenCount===duplicate.stats.seenCount;
      const secondId='verify:distinct-delivery';art.feed(probe.event,garden,probe.at+step,state,secondId);const distinct=snapshot();
      function cadence(fps){
        reset();let cursor=0;const checkpoints={},costs=[];
        for(let frame=0;frame<=30*fps;frame++){
          const at=frame/fps;
          while(cursor<rows.length&&rows[cursor].at<=at+1e-9){const row=rows[cursor++];art.feed(row.event,garden,row.at,state,row.id);}
          const drawStart=performance.now();art.draw(canvas,garden,at,false);costs.push(performance.now()-drawStart);
          if(frame===10*fps||frame===30*fps)checkpoints[at]={geometry:geometry(),stats:snapshot().stats};
        }
        art.draw(canvas,garden,34,true);const settled=art.exportPrint();
        const sorted=costs.slice().sort((a,b)=>a-b);return{fps,checkpoints,settled:settled.dataURL,cpu:{samples:costs.length,p50:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)],max:sorted.at(-1)}};
      }
      const start=performance.now(),slow=cadence(15),fast=cadence(30),baseline=reset(),snapshots=[],images={};let cursor=0;
      for(const at of [10,20,30,60,180,300]){
        while(cursor<rows.length&&rows[cursor].at<=at+1e-9){const row=rows[cursor++];art.feed(row.event,garden,row.at,state,row.id);}
        art.draw(canvas,garden,at,false);const s=snapshot();snapshots.push({at,segments:s.segments,stats:s.stats,renderer:s.renderer,afterimages:s.afterimages,echoes:s.echoes,
          flowers:s.organs.filter(organ=>organ.kind==='flower').map(({role,color,flowerKind,opening,born,life})=>({role,color,flowerKind,opening,born,life}))});images[at]=art.exportPrint().dataURL;
      }
      const beforeResize=JSON.stringify({nodes:art.inspect().graph.nodes,runs:art.inspect().runs,organs:art.inspect().organs});
      return{mode,bpm:state.bpm,baseline:{segments:baseline.segments,stats:baseline.stats},sameAuthored,normal:{segments:normal.segments,stats:normal.stats},reduced:{segments:reduced.segments,stats:reduced.stats},duplicateUnchanged,
        duplicate:{first:first.stats,after:duplicate.stats,distinct:distinct.stats},cpu:{slow:slow.cpu,fast:fast.cpu,renderer:art.inspect().renderer,limitations:"Synchronous Canvas submission in headless desktop Edge; excludes GPU completion and physical-device performance."},cadence:{same10:slow.checkpoints[10].geometry===fast.checkpoints[10].geometry,same30:slow.checkpoints[30].geometry===fast.checkpoints[30].geometry,settledPixels:slow.settled===fast.settled},snapshots,images,beforeResize,elapsedMS:performance.now()-start};
    },{mode});
    check(`${mode}: normal and reduced motion share the authored seed specimen`,trace.sameAuthored&&trace.normal.segments>0,{normal:trace.normal,reduced:trace.reduced});
    check(`${mode}: exact duplicate envelopes change no topology, ecology or seen count`,trace.duplicateUnchanged,trace.duplicate);
    check(`${mode}: a distinct later delivery still enters the shared model`,trace.duplicate.distinct.eventCount===trace.duplicate.first.eventCount+1,trace.duplicate);
    check(`${mode}: 15/30 FPS produces identical graph and ecology at 10/30s`,trace.cadence.same10&&trace.cadence.same30,trace.cadence);
    check(`${mode}: settled print pixels match across drawing cadence`,trace.cadence.settledPixels,trace.cadence);
    const thirty=trace.snapshots.find(s=>s.at===30),end=trace.snapshots.at(-1);
    const at60=trace.snapshots.find(s=>s.at===60),at180=trace.snapshots.find(s=>s.at===180);
    check(`${mode}: initial specimen starts without flowers`,trace.baseline.stats.flowerCount===0,{baseline:trace.baseline.stats});
    check(`${mode}: first 30 seconds add modest connected growth and an early anchor bloom`,thirty.stats.nodes>=trace.baseline.stats.nodes+2&&thirty.stats.nodes<=trace.baseline.stats.nodes+8&&thirty.stats.runCount>trace.baseline.stats.runCount&&thirty.stats.flowerCount>=1&&thirty.stats.flowerCount<=2&&thirty.stats.attachmentError<.001,{baseline:trace.baseline.stats,at30:thirty.stats,flowers:thirty.flowers});
    const allFlowers=trace.snapshots.flatMap(s=>s.flowers),roles=new Set(allFlowers.map(flower=>flower.role)),colours=new Set(allFlowers.map(flower=>flower.color));
    check(`${mode}: later phrases renew anchor and companion blooms, then add smaller satellites`,at60.flowers.some(flower=>flower.role==='anchor')&&at60.flowers.some(flower=>flower.role==='companion')&&roles.has('satellite'),{at60:at60.flowers,at180:at180.flowers,roles:[...roles]});
    check(`${mode}: flower stages use varied palette colours while foliage remains the larger layer`,colours.size>=3&&end.stats.leafCount>end.stats.flowerCount,{colours:[...colours],at300:end.stats});
    check(`${mode}: 300s trace keeps graph, glyph, echo and memory counts within bounds`,end.stats.nodes<=(mode==='mobile'?420:1000)&&end.stats.glyphCount<=(mode==='mobile'?10:16)&&end.afterimages.length<=4&&end.echoes.length<=3&&end.stats.attachmentError<.001,{stats:end.stats,afterimages:end.afterimages.length,echoes:end.echoes.length});
    for(const at of [30,180,300]){const material=trace.snapshots.find(s=>s.at===at).renderer;check(`${mode}: ${at}s pigment cache stays inside its explicit byte budget`,material.cachedPigmentBytes>0&&material.cachedPigmentBytes<=material.cacheBudgetBytes,{...material});}
    check(`${mode}: later phrases continue to enter the living system`,end.stats.eventCount>thirty.stats.eventCount&&end.stats.runCount>=thirty.stats.runCount,{at30:thirty.stats,at300:end.stats});
    for(const [at,data]of Object.entries(trace.images))await writeFile(path.join(output,`${mode}-73F2-${at}s.png`),Buffer.from(data.split(',')[1],'base64'));
    await page.setViewportSize(mode==='desktop'?{width:390,height:844}:{width:1280,height:900});
    const resize=await page.evaluate(()=>{const root=document.querySelector('[data-audbhida] [data-instrument]'),i=root.signalInspection,a=i.artwork;a.draw(root.querySelector('canvas'),i.controller.garden,300,false);const s=a.inspect();return{geometry:JSON.stringify({nodes:s.graph.nodes,runs:s.runs,organs:s.organs}),projection:s.projection,displayBytes:s.displayBytes,rasterBytes:s.rasterBytes};});
    check(`${mode}: orientation reprojects without replacing the living graph or organs`,resize.geometry===trace.beforeResize,{projection:resize.projection,displayBytes:resize.displayBytes,rasterBytes:resize.rasterBytes});
    delete trace.images;delete trace.beforeResize;report.traces.push(trace);
  }

  await page.setViewportSize({width:1280,height:900});await page.emulateMedia({reducedMotion:'reduce'});await open('A631');
  const reduced=await inspection();await page.waitForTimeout(350);const settled=await inspection();
  check('silent reduced-motion entry settles without a continuous render loop',reduced.reduced&&reduced.frames===settled.frames,{before:reduced,after:settled});
  await page.keyboard.press('Space');await page.waitForFunction(()=>!document.querySelector('[data-audbhida] [data-instrument]').signalInspection.controller.state.playing);
  const discrete=await page.evaluate(()=>{
    const i=document.querySelector('[data-audbhida] [data-instrument]').signalInspection,before=i.artwork.inspect();
    i.controller.dispatch({id:'verify:plant',step:24,layer:'pulse',midi:67,velocity:.48,duration:.55,pan:0,entropy:i.controller.state.entropy,bend:0,offsets:Array(18).fill(0),plant:true,anchor:{x:500,y:250},intent:'anchor',gesture:'start'});
    const after=i.artwork.inspect(),tipOrgans=after.organs.filter(organ=>organ.node>=before.graph.nodes.length);return{paused:!i.controller.state.playing,before:{frames:before.frames,stats:before.inkStats},after:{frames:after.frames,stats:after.inkStats,renderer:after.renderer},tipOrgans:tipOrgans.map(organ=>({id:organ.id,node:organ.node,born:organ.born,nodeBorn:after.graph.nodes[organ.node].born})),at:after.at};
  });
  await page.waitForTimeout(250);const afterDiscrete=await inspection();
  check('a reduced-motion plant enters one event and paints one discrete frame',discrete.after.frames===discrete.before.frames+1&&afterDiscrete.frames===discrete.after.frames&&discrete.after.stats.eventCount===discrete.before.stats.eventCount+1,discrete);

  check('a paused reduced-motion plant settles visible new tip organs in its single frame',discrete.paused&&discrete.tipOrgans.length>0&&discrete.tipOrgans.some(organ=>organ.nodeBorn>discrete.at)&&discrete.after.renderer.activeMarks===0&&discrete.after.renderer.settledMarks===discrete.after.renderer.visibleMarks,discrete);

  await page.emulateMedia({reducedMotion:'no-preference'});await open('A631');await page.waitForTimeout(200);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  const hidden=await inspection();await page.waitForTimeout(350);const hiddenLater=await inspection();
  check('hidden tabs stop both event time and rendered frames',hidden.at===hiddenLater.at&&hidden.frames===hiddenLater.frames,{before:hidden,after:hiddenLater});
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await page.waitForTimeout(200);
  const visible=await inspection();check('visible tabs resume living-ink rendering',visible.frames>hiddenLater.frames,{hidden:hiddenLater.frames,visible:visible.frames});
  await page.keyboard.press('Space');await page.waitForFunction(()=>!document.querySelector('[data-audbhida] [data-instrument]').signalInspection.controller.state.playing);
  const paused=await inspection();await page.waitForTimeout(300);const pausedLater=await inspection();
  check('Space pauses time and drawing',paused.at===pausedLater.at&&paused.frames===pausedLater.frames,{before:paused,after:pausedLater});
  check('all prior silent lifecycle checks created no AudioContext',await page.evaluate(()=>window.__inkContexts===0));
  await page.keyboard.press('m');await page.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true');
  check('M explicitly enables sound in the trusted key gesture',await page.evaluate(()=>window.__inkContexts===1));
  const gestureBefore=await inspection(),voiceBefore=await page.evaluate(()=>window.__inkVoiceStarts),canvas=page.locator('[data-audbhida] canvas'),box=await canvas.boundingBox();
  await page.mouse.click(box.x+box.width*.5,box.y+box.height*.55);
  const tap=await inspection();
  check('a paused tap immediately changes the same event-fed ink garden',tap.stats.eventCount>gestureBefore.stats.eventCount&&(tap.stats.nodes>gestureBefore.stats.nodes||tap.stats.accentCount>gestureBefore.stats.accentCount),{before:gestureBefore.stats,after:tap.stats});
  await page.mouse.move(box.x+box.width*.45,box.y+box.height*.5);await page.mouse.down();await page.waitForTimeout(420);
  const held=await inspection();await page.mouse.move(box.x+box.width*.65,box.y+box.height*.4,{steps:8});await page.mouse.up();
  const drag=await inspection();
  check('hold and drag continue feeding distinct semantic events',held.stats.eventCount>tap.stats.eventCount&&drag.stats.eventCount>held.stats.eventCount,{tap:tap.stats,held:held.stats,drag:drag.stats});
  await canvas.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await page.keyboard.press('Shift+Enter');
  const keyboard=await inspection();
  check('keyboard planting and texture enter the same event model',keyboard.stats.eventCount>=drag.stats.eventCount+2,{before:drag.stats,after:keyboard.stats});
  check('consented gestures schedule actual Web Audio voices',await page.evaluate(count=>window.__inkVoiceStarts>count,voiceBefore),{before:voiceBefore,after:await page.evaluate(()=>window.__inkVoiceStarts)});
  check('gesture release clears held state',keyboard.stats.heldCount===0,keyboard.stats);
  await page.keyboard.press('m');await page.waitForFunction(()=>document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='false');

  await page.locator('[data-audbhida-tune]>summary').click();
  const beforeNew=await inspection();await page.locator('[data-audbhida] [data-new]').click();
  await page.waitForFunction(seed=>document.querySelector('[data-audbhida] [data-instrument]').signalInspection.controller.state.seed!==seed,beforeNew.seed);
  const fresh=await inspection();check('New reseeds the living-ink artwork',fresh.seed!==beforeNew.seed&&fresh.scene==='living-ink',fresh);
  await page.locator('[data-audbhida] [data-reset]').click();const reset=await inspection();await page.waitForTimeout(350);const resetLater=await inspection();
  check('paused Reset restores a stable authored seed graph',!reset.playing&&reset.seed===fresh.seed&&reset.segments>0&&reset.stats.eventCount===resetLater.stats.eventCount&&reset.segments===resetLater.segments,{before:reset,after:resetLater});
  const print=await page.evaluate(()=>{const i=document.querySelector('[data-audbhida] [data-instrument]').signalInspection;return{exported:i.artwork.exportPrint(),stats:i.artwork.inspect().inkStats};});
  const png=Buffer.from(print.exported.dataURL.split(',')[1],'base64'),width=png.readUInt32BE(16),height=png.readUInt32BE(20);
  check('native ink export is a real landscape PNG without controls',print.exported.extension==='png'&&png.subarray(1,4).toString()==='PNG'&&width>0&&width<=1200&&Math.abs(width/height-4/3)<.01,{width,height,bytes:png.length});
  await page.evaluate(()=>document.querySelector('[data-audbhida] [data-instrument]').signalInspection.controller.dispose());
  const disposed=await inspection();await page.waitForTimeout(250);const disposedLater=await inspection();
  check('dispose stops frames and releases every canvas backing',disposed.frames===disposedLater.frames&&disposed.displayBytes===0&&disposed.rasterBytes===0,{before:disposed,after:disposedLater});
  report.lifecycle={reduced,discrete,hidden,visible,paused,reset,disposed};

  const noJS=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false}),plain=await noJS.newPage();
  await plain.goto(`${origin}/signal/?seed=73F2`);await plain.locator('.static-print img').scrollIntoViewIfNeeded();
  await plain.waitForFunction(()=>{const image=document.querySelector('.static-print img');return image?.complete&&image.naturalWidth>0;});
  const fallback=await plain.evaluate(()=>{const image=document.querySelector('.static-print img');return{width:image.naturalWidth,src:image.currentSrc,visible:getComputedStyle(image).display!=='none',text:document.querySelector('.audbhida-fallback')?.textContent||''};});
  check('no-JS direct entry retains the real ink poster and readable fallback',fallback.visible&&fallback.src.includes('audbhida-ink.webp')&&fallback.text.includes('still'),fallback);
  await plain.screenshot({path:path.join(output,'no-js-mobile.png')});await noJS.close();
  const external=report.requests.filter(url=>!url.startsWith(origin));check('the integrated scene requests no third-party assets',external.length===0,{external});
  check('browser verification has no uncaught application errors',report.errors.length===0,{errors:report.errors});
  const consoleErrors=report.consoleErrors.filter(item=>!item.url||new URL(item.url).pathname!=='/favicon.ico');
  check('browser verification has no unexpected console errors',consoleErrors.length===0,{errors:consoleErrors});
  report.finishedAt=new Date().toISOString();await writeFile(evidence,JSON.stringify(report,null,2)+'\n');
  console.log(`Ink integration passed: ${report.checks.length} checks; ${report.seeds.length} seeds; desktop/mobile 300s real-score traces.`);
}catch(error){report.errors.push(error?.stack||String(error));report.finishedAt=new Date().toISOString();await writeFile(evidence,JSON.stringify(report,null,2)+'\n');throw error;
}finally{await context.close();await browser.close();}
