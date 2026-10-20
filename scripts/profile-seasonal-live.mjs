import {chromium} from 'playwright';
import {mkdir,writeFile,readdir,unlink} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const dir='docs/verification/seasonal-integration/live-v1';await mkdir(dir,{recursive:true});
const duration=Number(process.env.SEASONAL_PROFILE_SECONDS||600),origin=process.env.SEASONAL_PROFILE_ORIGIN||'http://127.0.0.1:4351';
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const bundles=(await readdir('dist/_astro')).filter(f=>/^artwork\..*\.js$/.test(f));
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{window.audioProbe={contexts:[],gestures:[],starts:0};const AC=window.AudioContext;window.AudioContext=new Proxy(AC,{construct(t,a){window.audioProbe.gestures.push(navigator.userActivation.isActive);const c=Reflect.construct(t,a);window.audioProbe.contexts.push(c);return c;}});const start=AudioScheduledSourceNode.prototype.start;AudioScheduledSourceNode.prototype.start=function(...args){window.audioProbe.starts++;return start.apply(this,args);};});
const state=()=>page.evaluate(()=>{const i=document.querySelector('[data-audbhida] [data-instrument]').signalInspection;return{...i.artwork.inspect(),playing:i.controller.state.playing,audioEnabled:i.controller.state.audioEnabled,contexts:window.audioProbe.contexts.map(c=>c.state),contextGestures:window.audioProbe.gestures,audioStarts:window.audioProbe.starts};});
const scope='Actual 10-minute headless Edge production build. First 120 seconds isolated from other browser/test work; sound enabled by explicit click at 60s. Later samples may overlap regression tests. Canvas CPU submission excludes compositor/GPU completion. Logical raster accounting excludes browser overhead/JS heap. Not a physical-phone test.';
try{
 await page.goto(origin+'/signal/?seed=73F2&inspect=1');await page.waitForSelector('[data-audbhida][data-stage=open]');
 const began=Date.now(),samples=[];let enabled=false,lastFrame=(await state()).frames,lastAt=Date.now();
 if((await state()).contexts.length)throw Error('Direct entry created audio before consent');
 await page.screenshot({path:dir+'/start.png'});
 for(let seconds=0;seconds<=duration;seconds+=5){
  if(seconds)await page.waitForTimeout(Math.max(1,began+seconds*1000-Date.now()));
  if(seconds>=60&&!enabled){await page.locator('[data-sound-toggle]').click();enabled=true;}
  const current=await state(),{growth,...compact}=current,wall=Date.now(),elapsed=(wall-lastAt)/1000;
  samples.push({wallSeconds:(wall-began)/1000,fps:elapsed?(current.frames-lastFrame)/elapsed:0,...compact,growth: growth.stats});lastFrame=current.frames;lastAt=wall;
  if(seconds%60===0){console.log(JSON.stringify({seconds,at:current.at,events:growth.events,shoots:current.shoots,blooms:current.blooms,fps:samples.at(-1).fps,cpuP95:current.cpuP95,sound:current.audioEnabled,audioStarts:current.audioStarts}));await writeFile(dir+'/progress.json',JSON.stringify({revision,scope,samples,errors},null,2));}
  if([60,120,300,600].includes(seconds))await page.screenshot({path:dir+`/${seconds}s.png`});
 }
 const final=await state();await writeFile(dir+'/final-state.json',JSON.stringify(final,null,2));
 const phase=(from,to)=>{const a=samples.filter(s=>s.wallSeconds>=from&&s.wallSeconds<to);return{samples:a.length,meanFPS:a.reduce((n,s)=>n+s.fps,0)/a.length,minFPS:Math.min(...a.map(s=>s.fps)),cpuP95Range:[Math.min(...a.map(s=>s.cpuP95)),Math.max(...a.map(s=>s.cpuP95))],rasterBytes:Math.max(...a.map(s=>s.resources.totalRasterBytes))};};
 await writeFile(dir+'/performance.json',JSON.stringify({revision,browser:browser.version(),durationSeconds:(Date.now()-began)/1000,scope,phases:{soundOff:phase(5,60),soundOn:phase(65,120)},bundles,samples,errors},null,2));
 if(errors.length)throw Error(errors.join('\n'));if(!final.audioEnabled||!final.audioStarts||final.contextGestures.some(g=>!g))throw Error('Trusted audio did not start');
 if(final.growth.shoots.length>96||final.blooms>3||final.attachmentError>.001)throw Error('Growth bounds/attachments failed');
 await unlink(dir+'/progress.json');
}finally{await browser.close();}
