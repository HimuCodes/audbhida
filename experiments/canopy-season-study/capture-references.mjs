// Research captures only; no reference bitmap is loaded by the artwork.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const review=new URL('review/paper-v1/references/',import.meta.url);await mkdir(review,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.AUDBHIDA_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const observations=[];
try{
  const page=await browser.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1});
  for(const project of ['garden','dappled','sparkles']){
    try{
      const response=await page.goto('https://farayan.me/'+project,{waitUntil:'domcontentloaded',timeout:30000});
      await page.waitForTimeout(1600);
      const canvas=page.locator('canvas').first();
      if(await canvas.count()){await canvas.scrollIntoViewIfNeeded();await page.waitForTimeout(600);await canvas.screenshot({path:fileURLToPath(new URL(project+'.png',review))});}
      else await page.screenshot({path:fileURLToPath(new URL(project+'.png',review)),fullPage:true});
      observations.push({project,url:page.url(),status:response.status(),canvases:await page.locator('canvas').count()});
    }catch(error){observations.push({project,error:error.message});}
  }
}finally{await browser.close();}
await writeFile(new URL('sources.json',review),JSON.stringify({captured:'2026-10-21',purpose:'Visual research only; not runtime assets',observations},null,2)+'\n');
console.log(JSON.stringify(observations));
