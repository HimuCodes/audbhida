import {spawn} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:4389';
const server=spawn(process.execPath,['node_modules/astro/astro.js','dev','--host','127.0.0.1','--port','4389'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({reducedMotion:'reduce'});await page.goto(origin+'/lab/memory-study/');
  const frame=await page.evaluate(async()=>{
    const {createMemoryRenderer}=await import('/src/lib/memory/renderer.ts');
    const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=746;
    const renderer=await createMemoryRenderer(canvas,false);renderer.render(0);
    const data=canvas.toDataURL('image/webp',.88).split(',')[1];renderer.dispose();return data;
  });
  const bytes=Buffer.from(frame,'base64');await writeFile('public/images/memory-study.webp',bytes);
  console.log(`Generated the canonical time-zero WebGL print, 1000×746, ${bytes.length} bytes.`);
}finally{await browser?.close();server.kill();}
