import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),ffmpeg=require('ffmpeg-static');
const out=new URL('./review/wind-v1/',import.meta.url),fps=24,seconds=6;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
function encode(args){
  const process=spawn(ffmpeg,['-hide_banner','-loglevel','error',...args],{windowsHide:true});
  let stderr='';process.stderr.on('data',chunk=>stderr+=chunk);
  const completed=new Promise((resolve,reject)=>{process.on('error',reject);process.on('close',code=>code===0?resolve():reject(new Error(stderr||`ffmpeg exit ${code}`)));});
  return{process,completed};
}
try{
  const page=await browser.newPage({viewport:{width:950,height:1000}});
  await page.goto('http://127.0.0.1:4397/?inspect=1&seed=73F2');
  await page.waitForFunction(()=>window.canopyArt);
  await page.evaluate(()=>{window.canopyArt.seek(3.4);window.canopyArt.setWind(.85);});
  const {process,completed}=encode(['-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',fileURLToPath(new URL('breeze.mp4',out))]);
  let first,last;
  for(let frame=0;frame<fps*seconds;frame++){
    await page.evaluate(at=>window.canopyArt.advance(at),3.4+frame/fps);
    const png=await page.locator('#c').screenshot();
    if(frame===0)first=png;if(frame===fps*seconds-1)last=png;
    if(!process.stdin.write(png))await once(process.stdin,'drain');
  }
  process.stdin.end();await completed;assert.ok(!first.equals(last),'breeze video contains different poses');
  await encode(['-y','-i',fileURLToPath(new URL('breeze.mp4',out)),'-vf','fps=1/2,scale=342:456,tile=3x1','-frames:v','1',fileURLToPath(new URL('breeze-contact.png',out))]).completed;
  await writeFile(new URL('capture.json',out),JSON.stringify({seed:'73F2',wind:.85,from:3.4,seconds,fps,frames:fps*seconds,source:'deterministic paused scene sampled at fixed times; no audio; not a real-time performance benchmark'},null,2)+'\n');
  console.log('Captured six-second breeze.mp4 and three-frame contact sheet.');
}finally{await browser.close();}
