import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {staticSpecimen} from '../src/lib/inside-audbhida/model.ts';
import {buildFigure} from '../src/lib/inside-audbhida/figure.ts';
import {browserOptions} from './browser-options.mjs';
const still=staticSpecimen('4C2A');
const browser=await chromium.launch(browserOptions);
await mkdir('public/images/music-box',{recursive:true});
try{for(const profile of ['wide','compact']){
 const width=profile==='wide'?900:650,height=profile==='wide'?660:650;
 const page=await browser.newPage({viewport:{width,height}});
 await page.setContent('<style>html,body{margin:0;background:#fbfbfb}svg{display:block;width:100%;height:auto}</style>'+buildFigure(still.specimen,profile,still.garden));
 const png=await page.screenshot();
 const webp=await page.evaluate(async({data,width,height})=>{
  const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(image,0,0);
  return canvas.toDataURL('image/webp',.9).split(',')[1];
 },{data:png.toString('base64'),width,height});
 await writeFile('public/images/music-box/4c2a-'+profile+'.webp',Buffer.from(webp,'base64'));
 await page.close();console.log('Printed the canonical tactile specimen: '+profile);
}}finally{await browser.close();}
