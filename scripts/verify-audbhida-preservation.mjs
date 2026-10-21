#!/usr/bin/env node
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const evidence=path.join(root,'docs/verification/ink-integration/preservation.json');
const origin=process.env.INK_INTEGRATION_ORIGIN||'http://127.0.0.1:4350';
const browserPath=process.env.BROWSER_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined);
await mkdir(path.dirname(evidence),{recursive:true});
const report={origin,startedAt:new Date().toISOString(),checks:[],pageErrors:[],consoleErrors:[],exports:{}};
const check=(name,condition,details)=>{report.checks.push({name,passed:Boolean(condition),...(details===undefined?{}:{details})});assert.ok(condition,name);};
const browser=await chromium.launch({headless:true,...(browserPath?{executablePath:browserPath}:{}),args:['--disable-crashpad','--mute-audio']});
const context=await browser.newContext({viewport:{width:1360,height:1000},deviceScaleFactor:1,acceptDownloads:true});
function observe(page,label){
  page.on('pageerror',error=>report.pageErrors.push({page:label,message:error.message}));
  page.on('console',message=>{if(message.type()==='error')report.consoleErrors.push({page:label,text:message.text(),url:message.location().url});});
}
async function waitPortal(page,selector){
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.waitForFunction(sel=>document.querySelector(sel)?.dataset.portalReady==='true',selector,{timeout:30000});
}
async function openDirect(page,url){
  await page.goto(`${origin}${url}`);
  await page.waitForFunction(()=>document.querySelector('[data-audbhida]')?.dataset.stage==='open'&&document.querySelector('[data-audbhida] [data-instrument]'),{timeout:30000});
}

try{
  // Sound workbench preview mounts the legacy SVG-backed visual, not the living-ink renderer.
  const sound=await context.newPage();observe(sound,'sound-workbench');
  await sound.goto(`${origin}/sound/`);
  const workbenchSelector='[data-audbhida-portal][data-workbench="true"]';
  await waitPortal(sound,workbenchSelector);
  const preview=await sound.evaluate(sel=>{
    const portal=document.querySelector(sel),root=portal.querySelector('[data-instrument]');
    window.__preservedPreviewRoot=root;window.__preservedPreviewCanvas=root.querySelector('canvas');
    return{ready:portal.dataset.portalReady,workbench:portal.dataset.workbench,scene:root.dataset.scene,
      hasSVG:!!root.querySelector('.static-print svg'),hasPosterImage:!!root.querySelector('.static-print img'),
      fallbackHidden:portal.querySelector('[data-portal-fallback]').hidden,seed:portal.dataset.seed};
  },workbenchSelector);
  check('Sound-page Audbhida preview stays on the legacy SVG-backed renderer',preview.ready==='true'&&preview.workbench==='true'&&preview.scene!=='living-ink'&&preview.hasSVG&&!preview.hasPosterImage,preview);
  check('Sound workbench keeps its portal fallback hidden only after mounting',preview.fallbackHidden===true,{fallbackHidden:preview.fallbackHidden});

  // Enter the Sound portal, prove it hands off the same instrument/canvas, and test URL and print.
  await sound.locator(workbenchSelector).click({position:{x:70,y:70}});
  await sound.waitForFunction(()=>document.querySelector('[data-audbhida]')?.dataset.stage==='open'&&location.pathname==='/signal/'&&new URL(location.href).searchParams.get('view')==='workbench',{timeout:30000});
  const handoff=await sound.evaluate(()=>({sameRoot:document.querySelector('[data-audbhida] [data-instrument]')===window.__preservedPreviewRoot,
    sameCanvas:document.querySelector('[data-audbhida] [data-instrument] canvas')===window.__preservedPreviewCanvas,
    workbench:document.querySelector('[data-audbhida] [data-instrument]').dataset.workbench,
    svg:!!document.querySelector('[data-audbhida] [data-instrument] .static-print svg'),image:!!document.querySelector('[data-audbhida] [data-instrument] .static-print img'),url:location.href}));
  check('Sound portal entry preserves its exact canvas and legacy artwork',handoff.sameRoot&&handoff.sameCanvas&&handoff.workbench==='true'&&handoff.svg&&!handoff.image,handoff);
  const parsedURL=new URL(handoff.url);
  check('Sound portal entry carries the workbench view in its shared URL',parsedURL.searchParams.get('view')==='workbench'&&parsedURL.searchParams.has('seed'),{url:handoff.url});
  await sound.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>window.__copiedURL=value}}));
  await sound.locator('[data-audbhida] .audbhida-about>summary').click();
  await sound.locator('[data-copy-seeded]').click();
  const copied=await sound.evaluate(()=>window.__copiedURL);
  check('copy URL retains the legacy workbench view',new URL(copied).searchParams.get('view')==='workbench'&&copied===sound.url(),{copied,current:sound.url()});
  await sound.locator('[data-audbhida] .audbhida-about>summary').click();
  await sound.locator('[data-audbhida-tune]>summary').click();
  const downloadPromise=sound.waitForEvent('download',{timeout:15000});
  await sound.locator('[data-audbhida] [data-export]').click();
  const download=await downloadPromise,svg=await readFile(await download.path(),'utf8');
  report.exports.sound={filename:download.suggestedFilename(),prefix:svg.slice(0,160),bytes:Buffer.byteLength(svg)};
  check('Sound workbench print still downloads a semantic SVG',download.suggestedFilename().endsWith('.svg')&&svg.trimStart().startsWith('<svg')&&svg.includes('viewBox="0 0 1000 500"'),report.exports.sound);
  await sound.close();

  // Direct routes explicitly distinguish the legacy Sound renderer from living-ink Audbhida.
  const direct=await context.newPage();observe(direct,'direct-route');
  await openDirect(direct,'/signal/?seed=9A31&view=workbench&inspect=1');
  const legacy=await direct.evaluate(()=>{const root=document.querySelector('[data-audbhida] [data-instrument]'),art=root.signalInspection.artwork;return{
    seed:root.signalInspection.controller.state.seed,workbench:root.dataset.workbench,
    svg:!!root.querySelector('.static-print svg'),image:!!root.querySelector('.static-print img'),
    exportSVG:typeof art.exportSVG,exportPrint:typeof art.exportPrint,scene:root.dataset.scene};});
  check('direct view=workbench selects the legacy scene and SVG export API',legacy.workbench==='true'&&legacy.scene==='botanical-blueprint'&&legacy.exportSVG==='function'&&legacy.exportPrint==='undefined',legacy);
  await direct.goto(`${origin}/signal/?seed=9A31&inspect=1`);
  await direct.waitForFunction(()=>document.querySelector('[data-audbhida]')?.dataset.stage==='open',{timeout:30000});
  const ink=await direct.evaluate(()=>{const root=document.querySelector('[data-audbhida] [data-instrument]'),art=root.signalInspection.artwork;return{
    workbench:root.dataset.workbench,scene:root.dataset.scene,image:!!root.querySelector('.static-print img'),svg:!!root.querySelector('.static-print svg'),
    exportSVG:typeof art.exportSVG,exportPrint:typeof art.exportPrint};});
  check('ordinary direct entry continues to select the living-ink artwork',ink.workbench!=='true'&&ink.scene==='living-ink'&&ink.image&&!ink.svg&&ink.exportPrint==='function'&&ink.exportSVG==='undefined',ink);
  await direct.keyboard.press('m');
  await direct.waitForFunction(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');return document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')==='true'&&(audio.diagnostics().voices??0)>0;});
  const audioBank=await direct.evaluate(async()=>{const {audio}=await import('/src/lib/signal/audio.ts');return audio.diagnostics();});
  report.audioBank=audioBank;
  await direct.keyboard.press('Space');
  await direct.locator('[data-audbhida-tune]>summary').click();
  await direct.locator('[data-audbhida] [data-reset]').click();await direct.waitForTimeout(350);
  const resetAudio=await direct.evaluate(async()=>{const {audio}=await import('/src/lib/signal/audio.ts'),i=document.querySelector('[data-instrument]').signalInspection;return{voices:audio.diagnostics().voices,events:i.artwork.inspect().inkStats.eventCount,segments:i.artwork.inspect().segments,playing:i.controller.state.playing};});
  check('paused reset cancels lookahead audio and restores the authored seed graph',resetAudio.voices===0&&resetAudio.segments>0&&!resetAudio.playing,resetAudio);
  await direct.waitForTimeout(300);
  const resetLater=await direct.evaluate(()=>{const i=document.querySelector('[data-instrument]').signalInspection;return{events:i.artwork.inspect().inkStats.eventCount,segments:i.artwork.inspect().segments};});
  check('paused reset stays at the authored specimen without scheduled growth',resetLater.events===resetAudio.events&&resetLater.segments===resetAudio.segments,resetLater);
  const released=await direct.evaluate(()=>{const i=document.querySelector('[data-instrument]').signalInspection;i.controller.dispose();const info=i.artwork.inspect();return{displayBytes:info.displayBytes,rasterBytes:info.rasterBytes};});
  check('disposal releases the display backing as well as all painting buffers',released.displayBytes===0&&released.rasterBytes===0,released);
  await direct.close();

  // Home and Lab portals deliberately use the living-ink renderer.
  for(const route of ['/','/lab/']){
    const page=await context.newPage();observe(page,route);
    await page.goto(`${origin}${route}`);
    const selector='[data-audbhida-portal]:not([data-workbench="true"])';
    await waitPortal(page,selector);
    const state=await page.evaluate(sel=>{const portal=document.querySelector(sel),root=portal.querySelector('[data-instrument]');return{
      seed:portal.dataset.seed,workbench:portal.dataset.workbench??'',scene:root.dataset.scene,
      image:!!root.querySelector('.static-print img'),svg:!!root.querySelector('.static-print svg'),
      ready:portal.dataset.portalReady};},selector);
    check(`${route} portal mounts the living-ink artwork`,state.ready==='true'&&state.workbench===''&&state.scene==='living-ink'&&state.image&&!state.svg,state);
    await page.close();
  }

  // With Canvas2D unavailable, direct entry and the home portal must retain a useful real poster fallback.
  const blocked=await context.browser().newContext({viewport:{width:1360,height:1000},deviceScaleFactor:1});
  await blocked.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='2d'?null:Reflect.apply(original,this,[type,...args]);};
  });
  const noCanvasDirect=await blocked.newPage();observe(noCanvasDirect,'no-canvas-direct');
  await noCanvasDirect.goto(`${origin}/signal/?seed=8B42`);
  await noCanvasDirect.waitForFunction(()=>{const shell=document.querySelector('[data-audbhida]'),image=shell?.querySelector('[data-instrument] .static-print img');return shell&&!shell.hidden&&['open','closed'].includes(shell.dataset.stage)&&image?.complete&&image.naturalWidth>0;},{timeout:30000});
  const fallback=await noCanvasDirect.evaluate(()=>{const shell=document.querySelector('[data-audbhida]'),root=shell.querySelector('[data-instrument]'),image=root.querySelector('.static-print img');return{
    visible:!shell.hidden&&getComputedStyle(image).display!=='none'&&image.naturalWidth>0,
    readableTitle:shell.querySelector('h1')?.textContent.trim(),readableInfo:shell.querySelector('.audbhida-about summary')?.textContent.trim(),
    pageErrors:window.__pageErrors??[],scene:root.dataset.scene};});
  check('direct no-Canvas2D entry retains the visible poster and readable Audbhida information',fallback.visible&&fallback.readableTitle==='Audbhida'&&fallback.readableInfo==='info',fallback);
  check('direct no-Canvas2D entry has no uncaught page errors',!report.pageErrors.some(item=>item.page==='no-canvas-direct'),report.pageErrors.filter(item=>item.page==='no-canvas-direct'));
  await noCanvasDirect.close();

  const noCanvasHome=await blocked.newPage();observe(noCanvasHome,'no-canvas-home');
  await noCanvasHome.goto(`${origin}/`);
  const homeSelector='[data-audbhida-portal]:not([data-workbench="true"])';
  await noCanvasHome.locator(homeSelector).scrollIntoViewIfNeeded();
  await noCanvasHome.waitForFunction(sel=>{const root=document.querySelector(sel)?.querySelector('[data-instrument]');return !!root?.querySelector('.static-print img')?.complete;},homeSelector,{timeout:30000});
  const link=await noCanvasHome.locator(`${homeSelector} [data-portal-fallback]`).getAttribute('href');
  check('home no-Canvas2D portal keeps its static route fallback link',!!link&&new URL(link,origin).pathname==='/signal/',{href:link});
  await noCanvasHome.locator(`${homeSelector} [data-portal-fallback]`).click({timeout:15000});
  await noCanvasHome.waitForFunction(()=>location.pathname==='/signal/'&&(()=>{const shell=document.querySelector('[data-audbhida]'),image=shell?.querySelector('[data-instrument] .static-print img');return shell&&!shell.hidden&&['open','closed'].includes(shell.dataset.stage)&&image?.complete&&image.naturalWidth>0;})(),{timeout:30000});
  const enteredFallback=await noCanvasHome.evaluate(()=>{const shell=document.querySelector('[data-audbhida]'),root=shell.querySelector('[data-instrument]');return{
    url:location.href,visible:!shell.hidden&&getComputedStyle(root.querySelector('.static-print img')).display!=='none',
    title:shell.querySelector('h1')?.textContent.trim(),seed:new URL(location.href).searchParams.get('seed')};});
  check('home fallback entry reaches the static signal route when Canvas2D is unavailable',enteredFallback.visible&&enteredFallback.title==='Audbhida'&&enteredFallback.url.includes('/signal/'),enteredFallback);
  check('Canvas2D fallback handling has no uncaught page errors',!report.pageErrors.some(item=>item.page.startsWith('no-canvas-')),report.pageErrors.filter(item=>item.page.startsWith('no-canvas-')));
  await blocked.close();

  const unexpectedConsole=report.consoleErrors.filter(item=>!item.url||new URL(item.url).pathname!=='/favicon.ico');
  check('preserved and unavailable-Canvas routes report no unexpected console errors',unexpectedConsole.length===0,unexpectedConsole);
  report.finishedAt=new Date().toISOString();
  await writeFile(evidence,JSON.stringify(report,null,2)+'\n');
  console.log(`Audbhida preservation verification passed: ${report.checks.length} checks.`);
}catch(error){
  report.pageErrors.push({page:'verification',message:error?.stack||String(error)});report.finishedAt=new Date().toISOString();
  await writeFile(evidence,JSON.stringify(report,null,2)+'\n');throw error;
}finally{await context.close();await browser.close();}
