import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {renderHardware} from '../packages/hardware-models/models.mjs';
import {browserOptions} from './browser-options.mjs';
const browser=await chromium.launch(browserOptions);
await mkdir('public/images/hardware',{recursive:true});
await mkdir('public/models',{recursive:true});
try{for(const project of ['cablescope','slipper-zero','privacy-pi']){
 const {svg,css}=renderHardware(project,'print-'+project),page=await browser.newPage({viewport:{width:960,height:660},deviceScaleFactor:1});
 const asset=renderHardware(project,'asset-'+project);
 await writeFile('public/models/'+project+'.svg',asset.svg.replace(/(<svg\b[^>]*>)/,'$1<style>'+asset.css+'</style>'));
 await page.setContent(`<style>html,body{margin:0;background:#fbfbfb}svg{display:block;width:960px;height:660px}${css}</style><div data-hardware-project="${project}">${svg}</div>`);
 const png=await page.screenshot();
 const webp=await page.evaluate(async data=>{
   const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=960;canvas.height=660;
   canvas.getContext('2d').drawImage(image,0,0);
   return canvas.toDataURL('image/webp',.9).split(',')[1];
 },png.toString('base64'));
 await writeFile(`public/images/hardware/${project}.webp`,Buffer.from(webp,'base64'));
 await page.close();console.log(`Printed ${project} from pinned donor geometry.`);
}}finally{await browser.close();}
