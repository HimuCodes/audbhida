import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';import {browserOptions} from './browser-options.mjs';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4327',browser=await chromium.launch(browserOptions),errors=[];
await mkdir('.verification/discovery-depth',{recursive:true});
try{for(const width of [1440,768,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}});page.on('pageerror',e=>errors.push(e.message));const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto(base+'/made/');await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.locator('[data-made-preview]').count(),6);assert.equal(await page.locator('[data-hardware],canvas,audio,[data-figure-owner]').count(),0);
 assert.equal(await page.locator('.terminal-preview dl>div').count(),3);assert.equal(await page.locator('.terminal-preview pre').textContent(),'I build systems, write things down,\nand make a little noise.');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(!requests.some(u=>/\/models\/|\.(mp3|wav)(?:\?|$)/.test(u)));
 await page.goto(base+'/lab/');await page.evaluate(()=>document.fonts.ready);
 const boxes=await page.locator('.specimen').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,bottom:b.bottom};}));
 assert.equal(boxes.length,3);assert(boxes[1].y>boxes[0].bottom);assert(boxes[2].y>boxes[1].bottom);
 if(width===1440){assert(boxes[1].x>boxes[0].x+100);assert.equal(Math.round(boxes[2].x-boxes[0].x),48);assert(Math.round(boxes[0].width)===720&&Math.round(boxes[1].width)===640);}
 if(width<=650)assert(boxes.every(b=>Math.abs(b.x-boxes[0].x)<1&&Math.abs(b.width-boxes[0].width)<1));
 assert.equal(await page.locator('.ia-preview [data-ia-run],.ia-preview svg').count(),0);assert.equal(await page.locator('.ia-preview img').count(),1);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(width===1440||width===390){for(const frame of await page.locator('.specimen-frame').all()){await frame.scrollIntoViewIfNeeded();await page.waitForTimeout(350);await frame.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode().catch(()=>{}))));}await page.evaluate(()=>scrollTo(0,0));await page.addStyleTag({content:'.viewport-focus{display:none!important}'});await page.screenshot({path:'.verification/discovery-depth/lab-'+width+'.png',fullPage:true});}
 console.log('PASS six static previews, zero instrument controllers, Lab offsets and fit '+width);await page.close();
}
const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'/made/');assert.equal(await plain.locator('[data-made-preview]').count(),6);assert.equal(await plain.locator('.terminal-preview dd').nth(1).textContent(),'2');await plain.close();assert.deepEqual(errors,[]);console.log('PASS server-rendered previews and no browser errors');
}finally{await browser.close();}
