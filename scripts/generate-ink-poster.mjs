// Renders the canonical living-ink no-JS print from the real site composer.
// Five scores cycles run through the ported ink artwork (the same adapter
// /signal uses), then the settled software print is re-encoded to the exact
// 600 x 450 artifact that Instrument.astro embeds as audbhida-ink.webp.
// Evidence PNG stays under .verification/ (git-ignored); only the webp lands
// in public/images/.
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const port=process.env.INK_POSTER_PORT||4475;
const seed=process.env.INK_POSTER_SEED||'73F2';
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

async function waitFor(url,timeoutMs){
  const deadline=Date.now()+timeoutMs;
  while(Date.now()<deadline){
    try{const response=await fetch(url);if(response.ok)return true;}catch{/* not up yet */}
    await new Promise(resolve=>setTimeout(resolve,400));
  }
  return false;
}

async function playwright(){
  try{return await import('playwright');}
  catch{return import(pathToFileURL('C:/Users/himan/Downloads/himu-signal-garden-docs-v0.3/node_modules/playwright/index.mjs').href);}
}

const child=spawn(process.execPath,[path.join(root,'node_modules','astro','astro.js'),'dev','--host','127.0.0.1','--port',String(port)],{cwd:root,stdio:'pipe'});
let settled=false;
try{
  if(!await waitFor(`http://127.0.0.1:${port}/`,60000))throw new Error('astro dev never came up');
  const {chromium}=await playwright();
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const page=await browser.newPage({viewport:{width:1440,height:1080},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/signal/?seed=${seed}`, {waitUntil:'networkidle'});
  const result=await page.evaluate(async seedValue=>{
    const artworkModule=await import('/src/lib/signal/ink/artwork.ts');
    const generatorModule=await import('/src/lib/signal/generator.ts');
    const storeModule=await import('/src/lib/signal/store.ts');
    const host=document.createElement('div');
    host.style.cssText='position:fixed;left:-10000px;top:0;width:1000px;height:750px;';
    document.body.append(host);
    const canvas=document.createElement('canvas');
    canvas.style.cssText='width:1000px;height:750px;display:block;';
    host.append(canvas);
    const artwork=artworkModule.createInkArtwork(seedValue,host);
    artwork.reset(seedValue);
    const state=storeModule.initialState(seedValue);
    state.entropy=.75; // Match fresh immersive /signal, without changing its music.
    const stepDuration=60/state.bpm/4,mutationPeriod=Math.max(1,5-state.mutation);
    let variation=0,last=0;
    artwork.prefeed(generatorModule.generatePhrase(state),event=>(event.step-64)*stepDuration,state);
    const phraseRows=[];
    for(let cycle=0;cycle<5;cycle++){
      if(cycle>0&&cycle%mutationPeriod===0)variation++;
      const events=generatorModule.generatePhrase(state,variation,cycle);
      for(const event of events){
        const at=(cycle*64+event.step)*stepDuration;
        artwork.feed(event,null,at,state,`score:${cycle*64+event.step}:${event.id}`);
        last=Math.max(last,at);
      }
      phraseRows.push({cycle,variation,events:events.length});
    }
    artwork.draw(canvas,null,last+4,true);   // Absolute settled print, independent of prior draw cadence.
    const print=artwork.exportPrint();
    const image=new Image();
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=print.dataURL;});
    const out=document.createElement('canvas');out.width=600;out.height=450;
    out.getContext('2d').drawImage(image,0,0,600,450);
    const stats=artwork.statistics(),inspection=artwork.inspect();
    artwork.dispose();
    return{png:print.dataURL,webp:out.toDataURL('image/webp',.7),stats,inspection,phraseRows,bpm:state.bpm};
  },seed);
  const png=Buffer.from(result.png.split(',')[1],'base64');
  const webp=Buffer.from(result.webp.split(',')[1],'base64');
  await mkdir(path.join(root,'public','images'),{recursive:true});
  const evidence=path.join(root,'.verification','ink-garden','ink-poster');
  await mkdir(evidence,{recursive:true});
  await writeFile(path.join(evidence,'ink-print-1200x900.png'),png);
  await writeFile(path.join(evidence,'poster-meta.json'),JSON.stringify({
    seed,engine:'createInkArtwork',cycles:result.phraseRows,bpm:result.bpm,
    stats:result.stats,inspection:result.inspection,
    pngBytes:png.length,webpBytes:webp.length,
    pngSha256:sha256(png),webpSha256:sha256(webp),
    consoleErrors:errors,
  },null,2)+'\n');
  await writeFile(path.join(root,'public','images','audbhida-ink.webp'),webp);
  await browser.close();
  settled=true;
  console.log(JSON.stringify({seed,bpm:result.bpm,webpBytes:webp.length,pngBytes:png.length,stats:result.stats,errors},null,2));
}catch(error){
  console.error(error);process.exitCode=1;
}finally{
  child.kill();
  await new Promise(resolve=>child.once('exit',resolve).once('error',resolve));
  void settled;
}
