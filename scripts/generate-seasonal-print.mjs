import {spawn} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:4395';
const seed=process.env.SEASSEED||'4C2A';
const server=spawn(process.execPath,['node_modules/astro/astro.js','dev','--host','127.0.0.1','--port','4395'],{stdio:'ignore'});
let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,200));}
  browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto(origin);
  const result=await page.evaluate(async seedValue=>{
    const {createRenderer}=await import('/src/lib/seasonal/renderer.js');
    const SeasonalSheets=await import('/src/lib/seasonal/seasons.js');
    const canvas=document.createElement('canvas');
    const sheet=SeasonalSheets.choose(seedValue) ?? SeasonalSheets.byId('blue-spring');
    const renderer=createRenderer(canvas,seedValue,sheet);
    if(!renderer)throw new Error('The seasonal renderer is required for the poster');
    renderer.resize(600,1);
    renderer.render(0,0,undefined,false);
    const data=canvas.toDataURL('image/webp',.92).split(',')[1];
    const info=renderer.info();
    renderer.dispose();
    return {data,note:`${info.seed} / sheet ${info.sheet} @ ${info.width}x${info.height}`};
  },seed);
  const bytes=Buffer.from(result.data,'base64');
  await writeFile('public/images/audbhida-seasonal.webp',bytes);
  console.log(`Generated seasonal poster for ${result.note}: ${bytes.length} bytes.`);
}catch(error){console.error(error.message);throw error;}finally{await browser?.close();server.kill();}
