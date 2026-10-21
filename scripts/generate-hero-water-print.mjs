import {spawn} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:4397';
const server=spawn(process.execPath,['node_modules/astro/astro.js','dev','--host','127.0.0.1','--port','4397'],{stdio:'ignore'});
let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,200));}
  browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({reducedMotion:'reduce'});await page.goto(origin);
  const encoded=await page.evaluate(async()=>{
    const {createWaterSurface}=await import('/src/lib/hero-water-renderer.ts');
    const canvas=document.createElement('canvas'),renderer=createWaterSurface(canvas);
    if(!renderer)throw new Error('A working WebGL2 renderer is required to generate the water print');
    renderer.render(0);const data=canvas.toDataURL('image/webp',.92).split(',')[1];renderer.dispose();return data;
  });
  const bytes=Buffer.from(encoded,'base64');await writeFile('public/images/hero-water.webp',bytes);
  console.log(`Generated canonical procedural water print: ${bytes.length} bytes.`);
}finally{await browser?.close();server.kill();}
