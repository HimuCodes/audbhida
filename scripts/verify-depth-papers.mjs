import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {readFile} from 'node:fs/promises';import {browserOptions} from './browser-options.mjs';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4327',papers=JSON.parse(await readFile('src/data/papers.json','utf8')),browser=await chromium.launch(browserOptions),errors=[];
try{for(const width of [1440,768,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}});page.on('pageerror',e=>errors.push(e.message));const pdfRequests=[];page.on('request',r=>{if(/\.pdf(?:[?#]|$)/.test(r.url()))pdfRequests.push(r.url());});
 for(const paper of papers){
  await page.goto(base+'/made/'+paper.project+'/');const section=page.locator('#project-paper');assert(await section.isVisible());await section.scrollIntoViewIfNeeded();await section.locator('a[href$=".pdf"]').hover();await page.waitForTimeout(150);assert.equal(pdfRequests.length,0,'PDF remains unrequested even at the paper link');
  assert.equal(await section.locator('a[href$=".pdf"]').getAttribute('href'),paper.file);assert.match(await section.textContent(),new RegExp(paper.pages+' pages'));assert(await page.locator('.project-jumps a[href="#project-paper"]').isVisible());assert.equal(await page.locator('iframe,embed,object').count(),0);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 console.log('PASS truthful paper sections, direct links, no PDF prefetch and fit '+width);await page.close();
}
const context=await browser.newContext();for(const paper of papers){const response=await context.request.get(base+paper.file);assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/application\/pdf/);const bytes=await response.body();assert.equal(bytes.length,paper.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),paper.sha256);}await context.close();
const nojs=await browser.newPage({javaScriptEnabled:false});await nojs.goto(base+'/made/slipper-zero/');assert(await nojs.locator('#project-paper a').isVisible());assert.equal(await nojs.locator('a[href^="https://doi.org/"]').count(),1);await nojs.close();assert.deepEqual(errors,[]);console.log('PASS delivered PDF MIME/hash/size, no-JS paper and retained DOI');
}finally{await browser.close();}
