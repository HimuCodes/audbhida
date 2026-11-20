import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {browserOptions} from './browser-options.mjs';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4327';
const browser=await chromium.launch(browserOptions);
await mkdir('public/images/project-previews',{recursive:true});
try{
for(const [slug,selector] of [['nirvanagni','.vision-and-head'],['lorapwn','.cutaway']]){
 const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:1200,height:1000},deviceScaleFactor:2});
 await page.goto(base+'/made/'+slug+'/');await page.evaluate(()=>document.fonts.ready);
 if(slug==='nirvanagni')await page.evaluate(css=>{const style=document.createElement('style');style.textContent=css;document.head.append(style);},'.vision-and-head{width:540px;grid-template-columns:1fr 1fr;gap:20px;align-items:start}.nlm-field{height:190px}.head-view{height:170px!important}.drawing-title{font-size:10px}');
 const png=await page.locator(selector).screenshot({timeout:15000});
 const bytes=await page.evaluate(async data=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);return {image:c.toDataURL('image/webp',.92).split(',')[1],width:c.width,height:c.height};},png.toString('base64'));
 const image=Buffer.from(bytes.image,'base64');await writeFile('public/images/project-previews/'+slug+'.webp',image);console.log(slug,bytes.width,bytes.height,image.length);await page.close();
}
}finally{await browser.close();}
