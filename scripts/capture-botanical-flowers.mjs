import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const origin=process.env.INK_INTEGRATION_ORIGIN||'http://127.0.0.1:4355';
const out='.verification/botanical-flowers';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
try {
const page=await browser.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1});
await page.goto(origin+'/lab/');
await page.evaluate(async()=>{
 const {paintMark}=await import('/src/lib/signal/ink/pigment.js');
 const {blueSpring}=await import('/src/lib/signal/ink/palettes.js');
 document.body.innerHTML='<main style="max-width:1200px;margin:0 auto;padding:48px 32px;font-family:Inter, sans-serif;color:#42443c;background:#f8f7f5"><p style="font-size:11px;letter-spacing:2px">AUDBHIDA / BOTANICAL INK / PHASE 02</p><h1 style="font-weight:400;font-size:38px;margin:18px 0 12px">Four ways to flower.</h1><p style="font-size:14px;color:#77796e">Sunprint-inspired structure, with the original diffuse washes and pooled pigment.</p><canvas id="flowers" width="1120" height="690" style="width:100%;height:auto"></canvas><p style="font-size:12px;color:#77796e">Top: enlarged for structure. Middle: normal 96px heads. Bottom: opening → settled → remembered.</p></main>';
 document.body.style.background='#f8f7f5';
 const c=document.querySelector('#flowers'),ctx=c.getContext('2d');
 ctx.fillStyle=blueSpring.paper;ctx.fillRect(0,0,c.width,c.height);
 const families=['open','cup','cluster','spray'],names=['COSMOS / OPEN HEAD','POPPY / CUP','SMALL BLOSSOMS / CLUSTER','FLOWERING SPRAY'];
 families.forEach((family,i)=>{
   const x=140+i*280,color=['#c67e8e','#c77c70','#7896b2','#a78ca8'][i];
   ctx.fillStyle='#74766f';ctx.font='10px monospace';ctx.textAlign='center';ctx.fillText(names[i],x,40);
   const mark={id:'review-'+family,sourceId:'73F2:review-'+family,kind:'flower',flowerKind:family,botanical:true,opening:family==='cup'?.65:1,opacity:.82,exposure:'current',color,detail:1,angle:-Math.PI/2};
   paintMark(ctx,{...mark,x,y:205,length:220,width:220},1,blueSpring);
   paintMark(ctx,{...mark,x,y:420,length:96,width:96},1,blueSpring);
   [.35,1,1].forEach((progress,j)=>paintMark(ctx,{...mark,x:x-80+j*80,y:590,length:72,width:72,exposure:j===2?'ghost':'current'},progress,blueSpring));
 });
});
await page.screenshot({path:out+'/families.png',fullPage:true});
await page.setViewportSize({width:390,height:844});await page.screenshot({path:out+'/families-mobile.png',fullPage:true});
}finally{await browser.close();}
