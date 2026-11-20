import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const origin=process.env.INK_INTEGRATION_ORIGIN||'http://127.0.0.1:4355';
const target='public/lab-assets';await mkdir(target,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio']});
try {
 const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1});
 await page.goto(origin+'/lab/');
 const captures=await page.evaluate(async()=>{
  const {Exposure}=await import('/src/lib/lab/sunprint/model.ts');
  const {Renderer}=await import('/src/lib/lab/sunprint/renderer.ts');
  const {Sand}=await import('/src/lib/lab/resonance/model.ts');
  const {PlateRenderer}=await import('/src/lib/lab/resonance/renderer.ts');
  const paper=document.createElement('canvas');paper.width=768;paper.height=1024;
  const painter=new Renderer(paper);await painter.load();
  const plants=[{id:1,kind:0,x:280,y:620,angle:-28,scale:.9,lift:0},
   {id:2,kind:2,x:520,y:290,angle:20,scale:.68,lift:0},
   {id:3,kind:3,x:540,y:610,angle:-12,scale:.65,lift:0},
   {id:4,kind:1,x:250,y:270,angle:20,scale:.62,lift:0}];
  painter.setPlants(plants);const exposure=new Exposure();
  exposure.advance(23,1,plants[0],plants[0],painter.maskAt);
  plants[0]={...plants[0],x:350,y:585,angle:-18};painter.setPlants(plants);
  exposure.advance(5,1,plants[0],plants[0],painter.maskAt);
  painter.paint(exposure.dose,1,1);painter.draw(null);
  const plate=document.createElement('canvas');plate.width=plate.height=900;
  const sand=new Sand(7000,1947),metal=new PlateRenderer(plate);
  for(let i=0;i<180;i++)sand.step(510,.65);
  metal.draw(sand);
  return {sunprint:paper.toDataURL('image/webp',.9),resonance:plate.toDataURL('image/webp',.88)};
 });
 for(const [name,data]of Object.entries(captures))await writeFile(`${target}/${name}-preview.webp`,Buffer.from(data.split(',')[1],'base64'));
 // This is the actual 180-second, seed-73F2 score replay from garden verification.
 const ink=await readFile('docs/verification/botanical-flowers/garden-desktop.png');
 const data=await page.evaluate(async base64=>{
   const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode();
   const c=document.createElement('canvas');c.width=900;c.height=675;c.getContext('2d').drawImage(image,0,0,900,675);
   return c.toDataURL('image/webp',.9);
 },ink.toString('base64'));
 await writeFile(`${target}/audbhida-preview.webp`,Buffer.from(data.split(',')[1],'base64'));
 const home=await page.evaluate(async base64=>{const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode();const c=document.createElement('canvas');c.width=600;c.height=450;c.getContext('2d').drawImage(image,0,0,600,450);return c.toDataURL('image/webp',.9);},ink.toString('base64'));
 await writeFile('public/images/audbhida-ink.webp',Buffer.from(home.split(',')[1],'base64'));
 console.log('Captured actual renderers: Sunprint 28s with fern movement, Resonance 510Hz / 7000 grains, Audbhida seed73F2 / 180s.');
}finally{await browser.close();}
