import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';import {browserOptions} from './browser-options.mjs';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4327',browser=await chromium.launch(browserOptions),errors=[];
await mkdir('.verification/discovery-depth',{recursive:true});
try{for(const width of [1440,768,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}});page.on('pageerror',e=>errors.push(e.message));const requests=[];page.on('request',r=>requests.push(r.url()));
 await page.goto(base+'/made/');await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.locator('[data-made-preview]').count(),6);assert.equal(await page.locator('[data-hardware],canvas,audio,[data-figure-owner]').count(),0);
 assert.equal(await page.locator('.terminal-preview dl>div').count(),3);assert.equal(await page.locator('.terminal-preview pre').textContent(),'I build systems, write things down,\nand make a little noise.');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(!requests.some(u=>/\/models\/|\.(mp3|wav)(?:\?|$)/.test(u)));
 const printBounds=await page.locator('[data-preview-kind=hardware] img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{
 img.loading='eager';await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const p=ctx.getImageData(0,0,c.width,c.height).data;let left=c.width,top=c.height,right=0,bottom=0;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(Math.max(Math.abs(p[i]-p[0]),Math.abs(p[i+1]-p[1]),Math.abs(p[i+2]-p[2]))>40){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}}
 const box=img.getBoundingClientRect(),stage=img.closest('[data-made-preview]').getBoundingClientRect(),sx=box.width/c.width,sy=box.height/c.height;return {src:img.src,contained:box.x+left*sx>=stage.x-1&&box.y+top*sy>=stage.y-1&&box.x+right*sx<=stage.right+1&&box.y+bottom*sy<=stage.bottom+1};
})));assert(printBounds.every(p=>p.contained),'whole board remains visible: '+JSON.stringify(printBounds));
 await page.goto(base+'/lab/');await page.evaluate(()=>document.fonts.ready);
 const boxes=await page.locator('.specimen').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,bottom:b.bottom};}));
 assert.equal(boxes.length,3);assert(boxes[2].y>Math.max(boxes[0].bottom,boxes[1].bottom));
 if(width>650){assert(boxes[1].x>boxes[0].x+100);assert(Math.abs(boxes[0].y-boxes[1].y)<1);assert(Math.abs(boxes[0].width-boxes[1].width)<1);assert.equal(boxes[2].x,boxes[0].x);}
 if(width<=650){assert(boxes.every(b=>Math.abs(b.x-boxes[0].x)<1&&Math.abs(b.width-boxes[0].width)<1));assert(boxes[1].y>boxes[0].bottom);}
 assert.equal(await page.locator('[data-audbhida-portal],[data-instrument]').count(),0,'Lab does not initialize a live garden');assert.equal(await page.locator('.audbhida-still img').getAttribute('src'),'/images/audbhida-ink.webp');await page.locator('.audbhida-still img').evaluate(img=>img.decode());assert.equal(await page.locator('.audbhida-still img').evaluate(img=>img.naturalWidth),600);
 assert.equal(await page.locator('.ia-preview [data-ia-run],.ia-preview svg').count(),0);assert.equal(await page.locator('.ia-preview img').count(),1);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(width===1440||width===390){for(const frame of await page.locator('.specimen-frame').all()){await frame.scrollIntoViewIfNeeded();await page.waitForTimeout(350);await frame.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode().catch(()=>{}))));}await page.evaluate(()=>scrollTo(0,0));await page.addStyleTag({content:'.viewport-focus{display:none!important}'});await page.screenshot({path:'.verification/discovery-depth/lab-'+width+'.png',fullPage:true});}
 console.log('PASS six balanced static previews, inactive Audbhida print, Lab grid and fit '+width);await page.close();
}
const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'/made/');assert.equal(await plain.locator('[data-made-preview]').count(),6);assert.equal(await plain.locator('.terminal-preview dd').nth(1).textContent(),'2');assert.deepEqual(errors,[]);await plain.goto(base+'/lab/');assert(await plain.locator('.audbhida-still img').isVisible());assert.equal(await plain.locator('.audbhida-still').getAttribute('href'),'/signal/');await plain.close();
const entry=await browser.newPage({reducedMotion:'reduce'});entry.on('pageerror',e=>errors.push(e.message));await entry.goto(base+'/lab/');await entry.locator('.audbhida-still').focus();assert.notEqual(await entry.locator('.audbhida-still').evaluate(el=>getComputedStyle(el).outlineStyle),'none');await entry.keyboard.press('Enter');await entry.waitForSelector('[data-audbhida][data-stage="open"]');await entry.keyboard.press('Escape');await entry.waitForSelector('[data-audbhida]',{state:'hidden'});assert.equal(new URL(entry.url()).pathname,'/lab/');assert(await entry.locator('.audbhida-still img').isVisible());await entry.close();assert.deepEqual(errors,[]);console.log('PASS keyboard entry/return, server-rendered previews and no browser errors');
}finally{await browser.close();}
