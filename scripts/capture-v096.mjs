import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const stage=process.argv[2]??'after',out=`.verification/v096/${stage}`,origin='http://127.0.0.1:4380';
if(stage!=='after')throw Error('The v0.9.5 before gallery is retained evidence; capture only the current after build.');
await mkdir(out,{recursive:true});let browser;
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4380'],{stdio:'ignore'});
const sizes=[[320,568],[360,800],[390,844],[430,932],[768,1024],[1280,800],[1440,900],[1920,1080]];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await sleep(250);}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const report={stage,seeds:[],profiles:[],responsive:[],errors:[]};
  const page=async(viewport={width:1280,height:900},options={})=>{const p=await browser.newPage({viewport,...options});p.on('pageerror',e=>report.errors.push(e.message));return p;};
  const shot=(p,name,fullPage=false)=>p.screenshot({path:`${out}/${name}.png`,fullPage});
  const open=p=>p.waitForSelector('[data-audbhida][data-stage="open"]');
  // Equivalent ordinary-site before/after captures.
  for(const[size,viewport]of[['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]]){
    for(const[name,route]of[['home','/'],['made','/made/'],['notes','/notes/'],['sound','/sound/'],['lab','/lab/'],['drawer','/drawer/'],['about','/about/'],['signal','/signal/?seed=73F2']]){
      const p=await page(viewport,{isMobile:size==='mobile',hasTouch:size==='mobile'});await p.goto(origin+route);await p.evaluate(()=>document.fonts.ready);if(name==='signal')await open(p);
      if(name==='home'){await p.locator('.home-lab').scrollIntoViewIfNeeded();await p.waitForSelector('[data-portal-ready]');await p.waitForFunction(()=>Number(document.querySelector('[data-afterimage]').dataset.layers)>0);await p.evaluate(()=>scrollTo(0,0));}
      if(name==='lab')await p.waitForFunction(()=>Number(document.querySelector('[data-afterimage]').dataset.layers)>0);
      await shot(p,`${name}-${size}`,true);await p.close();
    }
  }
  const home=await page();await home.goto(origin);await shot(home,'hero');await home.locator('.home-lab').scrollIntoViewIfNeeded();await home.waitForSelector('[data-portal-ready]');await shot(home,'home-lab');await home.close();
  const sound=await page();await sound.goto(origin+'/sound/');await sound.waitForSelector('.player-ready');await shot(sound,'track-stopped',true);await sound.locator('[data-player-play]').first().click();await sound.waitForTimeout(1000);await shot(sound,'track-playing',true);await sound.close();
  const drawer=await page();await drawer.goto(origin+'/drawer/#grain-freeze');await shot(drawer,'drawer-deeplink',true);await drawer.close();
  const memory=await page();await memory.goto(origin+'/lab/afterimage/');await memory.waitForSelector('[data-afterimage] canvas:not([hidden])');await shot(memory,'afterimage-initial',true);const field=memory.locator('[data-afterimage] canvas'),box=await field.boundingBox();
  for(let i=0;i<9;i++){await memory.mouse.move(box.x+box.width*(.15+(i%3)*.3),box.y+box.height*(.2+(i%3)*.25));await sleep(190);}await field.focus();await memory.keyboard.press('ArrowRight');await memory.keyboard.press('Enter');await shot(memory,'afterimage-interaction',true);await memory.close();
  // Actual portal handoff, approximate times measured from activation.
  const entry=await page();await entry.goto(origin);const portal=entry.locator('[data-audbhida-portal]');await portal.scrollIntoViewIfNeeded();await entry.waitForSelector('[data-portal-ready]');await shot(entry,'portal');const start=Date.now();await portal.click();
  for(const ms of[150,500,900,1800,10000,60000]){await sleep(Math.max(0,ms-(Date.now()-start)));await shot(entry,`entry-${ms}ms`);}
  report.seeds.push({kind:'Home portal',seed:new URL(entry.url()).searchParams.get('seed'),stats:await entry.locator('[data-audbhida] [data-instrument]').evaluate(r=>({...r.dataset}))});
  await entry.locator('[data-audbhida-tune]>summary').click();await shot(entry,'tune');await entry.locator('.audbhida-about>summary').click();await shot(entry,'info');await entry.close();
  // Four uncensored fresh route seeds plus deliberately dense/sparse settings.
  await Promise.all([['random-1',''],['random-2',''],['random-3',''],['random-4',''],['dense','?seed=8C31&density=5&growth=3&entropy=0.85'],['sparse','?seed=A19C&density=1&growth=1&entropy=0.15']].map(async([name,query])=>{
    const p=await page();await p.goto(origin+'/signal/'+query);await open(p);await sleep(10000);await shot(p,`${name}-10s`);await sleep(50000);await shot(p,`${name}-60s`);report.seeds.push({kind:name,seed:new URL(p.url()).searchParams.get('seed'),stats:await p.locator('[data-audbhida] [data-instrument]').evaluate(r=>({...r.dataset}))});await p.close();
  }));
  const authored=await page();await authored.goto(origin+'/sound/');const fixed=authored.locator('[data-audbhida-portal]');await fixed.scrollIntoViewIfNeeded();await authored.waitForSelector('[data-portal-ready]');await shot(authored,'sound-73F2-portal');await fixed.click();await open(authored);await sleep(10000);await shot(authored,'sound-73F2-10s');await authored.close();
  const mobile=await page({width:390,height:844},{isMobile:true,hasTouch:true});await mobile.goto(origin+'/signal/?seed=73F2');await open(mobile);await shot(mobile,'mobile-initial');await sleep(30000);await shot(mobile,'mobile-30s');await mobile.close();
  const reduced=await page({width:390,height:844},{reducedMotion:'reduce'});await reduced.goto(origin);const rp=reduced.locator('[data-audbhida-portal]');await rp.scrollIntoViewIfNeeded();await reduced.waitForSelector('[data-portal-ready]');await rp.click();await open(reduced);await sleep(2200);await shot(reduced,'reduced-motion');await reduced.close();
  // Viewport gallery for review; overflow and control checks are in test:ui.
  for(const[width,height]of sizes){const p=await page({width,height});for(const[name,route]of[['responsive-home','/'],['responsive-sound','/sound/'],['responsive-lab','/lab/'],['responsive-drawer','/drawer/'],['responsive-art','/signal/?seed=73F2']]){await p.goto(origin+route);if(name==='responsive-art'){await open(p);await sleep(2200);}await shot(p,`${name}-${width}`);report.responsive.push({name,width,height,overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});}await p.close();}
  // Isolated frame profiles match the baseline's 10-second method/seed/settings.
  for(const[size,viewport]of[['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]]){
    const p=await page(viewport,{isMobile:size==='mobile',hasTouch:size==='mobile'});await p.goto(origin+'/signal/?seed=73F2');await open(p);
    const sample=()=>p.evaluate(()=>new Promise(resolve=>{const start=performance.now();let last=start;const times=[];function tick(now){times.push(now-last);last=now;if(now-start<10000)requestAnimationFrame(tick);else{times.sort((a,b)=>a-b);resolve({frames:times.length,p95:times[Math.floor(times.length*.95)],max:times.at(-1),heap:performance.memory?.usedJSHeapSize});}}requestAnimationFrame(tick);}));
    report.profiles.push({size,age:'first 10s',metrics:await sample(),stats:await p.locator('[data-instrument]').evaluate(r=>({...r.dataset}))});await sleep(50000);
    report.profiles.push({size,age:'60–70s',metrics:await sample(),stats:await p.locator('[data-instrument]').evaluate(r=>({...r.dataset}))});await p.close();
  }
  await writeFile(`${out}/metrics.json`,JSON.stringify(report,null,2)+'\n');console.log('Captured normal pages, transition, 4 fresh seeds, authored 73F2, dense/sparse, eight widths and isolated early/mature profiles.');
}finally{await browser?.close();server.kill();}
