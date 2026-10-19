import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),ffmpeg=require('ffmpeg-static');
const out=new URL('./review/transmission-v1/',import.meta.url),fps=24,seconds=4;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
let encoder;
try{
  const page=await browser.newPage({viewport:{width:1440,height:1080}});
  await page.goto('http://127.0.0.1:4398/?inspect=1');await page.waitForFunction(()=>window.canopyReference);
  await page.evaluate(()=>window.canopyReference.seek(3.4));
  encoder=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0','-an','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',fileURLToPath(new URL('breeze.mp4',out))],{windowsHide:true});
  let error='';encoder.stderr.on('data',chunk=>error+=chunk);
  const complete=new Promise((resolve,reject)=>{encoder.on('error',reject);encoder.on('close',code=>code===0?resolve():reject(new Error(error)));});
  let first,last;
  for(let i=0;i<seconds*fps;i++){
    const png=Buffer.from(await page.evaluate(time=>{window.canopyReference.seek(time);return window.canopyReference.snapshot().split(',')[1];},3.4+i/fps),'base64');
    if(!i)first=png;if(i===seconds*fps-1)last=png;
    if(!encoder.stdin.write(png))await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();await complete;assert.ok(!first.equals(last),'moving foliage changes the fixed-composition image');
  // A short live sample measures observed cap behavior in this headless browser.
  const start=await page.evaluate(()=>{window.canopyReference.play();return{...window.canopyReference.state,now:performance.now()};});
  await page.waitForTimeout(4000);
  const end=await page.evaluate(()=>{window.canopyReference.pause();return{...window.canopyReference.state,now:performance.now(),stats:window.canopyReference.stats};});
  await writeFile(new URL('capture.json',out),JSON.stringify({fps,seconds,frames:fps*seconds,from:3.4,wind:.7,branchHash:end.stats.branchHash,
    source:'deterministic held snapshots; silent; offline video is not a real-time benchmark',
    liveSample:{browser:'headless Edge',viewport:[1440,1080],dpr:1,elapsedMs:end.now-start.now,renders:end.frames-start.frames,observedHz:(end.frames-start.frames)*1000/(end.now-start.now),glError:end.stats.glError,
      limitation:'Short desktop browser sample; no GPU timing, physical-phone or thermal claim.'}},null,2)+'\n');
  console.log('Captured a four-second breeze reference and bounded desktop live sample.');
}finally{encoder?.stdin.destroy();await browser.close();}
