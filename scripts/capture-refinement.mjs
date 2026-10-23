import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const stage=process.argv[2]||'before',out=`.verification/refinement/${stage}`;await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4340'],{stdio:'ignore'});
let browser;
try {
for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4340')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const results=[];
for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:844}])for(const [name,route] of [['home','/'],['made','/made/'],['cablescope','/made/cablescope/'],['nirvanagni','/made/nirvanagni/'],['notes','/notes/'],['poem','/notes/familiar-ghost/'],['sound','/sound/'],['lab','/lab/'],['drawer','/drawer/'],['about','/about/'],['signal','/signal/?seed=73F2']]){
const page=await browser.newPage({viewport,reducedMotion:'reduce'});await page.goto('http://127.0.0.1:4340'+route);await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:`${out}/${name}-${viewport.width}.png`,fullPage:true});results.push({name,width:viewport.width,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});await page.close();}
await writeFile(`${out}/report.json`,JSON.stringify(results,null,2));console.log(results);
}finally{await browser?.close();server.kill();}
