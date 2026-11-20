import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {browserOptions} from './browser-options.mjs';
const origin=process.env.PREVIEW_URL||'http://127.0.0.1:4327';
const out=process.env.CAPTURE_OUT||'.verification/home-discovery/captures';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({...browserOptions,args:['--enable-unsafe-swiftshader']});
async function saveWebp(page,png,file,width){
 const data=await page.evaluate(async({data,width})=>{
  const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=width||image.width;canvas.height=Math.round(image.height*canvas.width/image.width);
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/webp',.88).split(',')[1];
 },{data:png.toString('base64'),width});
 await writeFile(out+'/'+file,Buffer.from(data,'base64'));
}
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:width===390?844:1000},reducedMotion:'reduce'});
  await page.goto(origin);await page.evaluate(()=>document.fonts.ready);
  // A fixed viewport veil would become a misleading band in a full-page print.
  // This affects captures only; the public optical treatment is unchanged.
  await page.addStyleTag({content:'[data-viewport-focus]{visibility:hidden!important}'});
  await page.evaluate(()=>Promise.all(Array.from(document.images).map(async image=>{image.loading='eager';try{await image.decode();}catch{}})));
  if(await page.locator('#lab').count()){
   await page.locator('#lab').scrollIntoViewIfNeeded();await page.waitForSelector('[data-portal-ready]',{timeout:15000});
  }
  if(await page.locator('.home-music-box').count()){
   await page.locator('.home-music-box').scrollIntoViewIfNeeded();await page.waitForFunction(()=>!document.querySelector('.home-music-box [data-ia-run]').disabled);
   await saveWebp(page,await page.locator('.home-music-box').screenshot(),'music-box-'+width+'.webp');
  }
  await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(180);
  await saveWebp(page,await page.screenshot({fullPage:true}),'home-'+width+'.webp',width===1440?1080:390);
  await page.close();
 }
 if(process.argv.includes('--models')){
  const page=await browser.newPage({viewport:{width:1200,height:1100},reducedMotion:'reduce'}),cells=[];
  for(const project of ['cablescope','slipper-zero','privacy-pi']){
   await page.goto(origin+'/made/'+project+'/');await page.addStyleTag({content:'[data-viewport-focus]{visibility:hidden!important}'});
   const root=page.locator('[data-hardware]');await root.scrollIntoViewIfNeeded();await root.locator('[data-model-state=structure]').click();await page.waitForSelector('[data-hardware-ready]');
   for(const state of ['object','structure','principle']){
    await root.locator('[data-model-state='+state+']').click();
    cells.push({label:project+' / '+state,png:(await root.locator('svg').screenshot()).toString('base64')});
   }
  }
  const sheet=await page.evaluate(async cells=>{
   const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=900;const ctx=canvas.getContext('2d');ctx.fillStyle='#fbfbfb';ctx.fillRect(0,0,1200,900);
   for(const [i,cell] of cells.entries()){
    const image=new Image();image.src='data:image/png;base64,'+cell.png;await image.decode();const x=i%3*400,y=Math.floor(i/3)*300;
    ctx.fillStyle='#5f5d56';ctx.font='14px Arial';ctx.fillText(cell.label,x+16,y+24);ctx.drawImage(image,x,y+30,400,275);
   }return canvas.toDataURL('image/webp',.9).split(',')[1];
  },cells);
  await writeFile(out+'/hardware-states.webp',Buffer.from(sheet,'base64'));await page.close();
 }
 console.log('Captured warm homepage assets and exact model states at '+out);
}finally{await browser.close();}
