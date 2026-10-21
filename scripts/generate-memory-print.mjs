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
  // Both widths come from the same renderer and the same time-zero frame, so
  // the small print cannot drift from the large one.
  const sizes=[[1000,746],[640,478]];
  const frames=await page.evaluate(async list=>{
    const {createMemoryRenderer}=await import('/src/lib/memory/renderer.ts');
    const out=[];
    for(const [width,height] of list){
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const renderer=await createMemoryRenderer(canvas,false);renderer.render(0);
      out.push(canvas.toDataURL('image/webp',.88).split(',')[1]);renderer.dispose();
    }
    return out;
  },sizes);
  const written=[];
  for(const [index,[width,height]] of sizes.entries()){
    const bytes=Buffer.from(frames[index],'base64');
    const file=width===1000?'public/images/memory-study.webp':'public/images/memory-study-640.webp';
    await writeFile(file,bytes);written.push(`${file} ${width}x${height} ${bytes.length} bytes`);
  }
  console.log(`Generated the canonical time-zero WebGL print: ${written.join('; ')}.`);
}finally{await browser?.close();server.kill();}
