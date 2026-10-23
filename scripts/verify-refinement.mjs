import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4341'],{stdio:'ignore'});let browser;
try{
for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4341')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});let audio=[];page.on('request',r=>{if(/\/audio\//.test(r.url()))audio.push(r.url());});
await page.goto('http://127.0.0.1:4341/');await page.locator('[data-audbhida-portal]').waitFor();
assert.ok(await page.locator('.home-lab .specimen-frame').first().evaluate(e=>e.getBoundingClientRect().top+scrollY<1688),'Lab within two mobile viewports');
const contrast=await page.goto('http://127.0.0.1:4341/made/cablescope/');assert.ok(contrast.ok());
assert.equal(await page.locator('pre code').first().evaluate(e=>getComputedStyle(e).color),'rgb(23, 23, 20)');
await page.goto('http://127.0.0.1:4341/signal/?seed=73F2');await page.locator('[data-stage="open"]').waitFor();
assert.equal(audio.length,0,'direct entry fetches no audio');assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'false');
await page.locator('canvas').first().press('Enter');await page.getByRole('button',{name:'Enable Audbhida sound'}).click();await page.getByRole('button',{name:'Mute Audbhida'}).waitFor();await page.getByRole('button',{name:'Mute Audbhida'}).click();
await page.goto('http://127.0.0.1:4341/lab/');await page.locator('[data-audbhida-portal]').waitFor();await page.evaluate(()=>sessionStorage.setItem('himu:sound','on'));audio=[];await page.locator('[data-audbhida-portal]').click();await page.locator('[data-stage="open"]').waitFor();assert.equal(audio.length,0,'portal stays silent after consent');assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'false');await page.locator('canvas').first().press('Escape');await page.waitForURL('**/lab/');assert.equal(await page.locator('[data-audbhida-portal]').evaluate(e=>e===document.activeElement),true);
console.log('PASS: mobile pacing, code colors, silent direct/portal, explicit sound, Escape/focus');
}finally{await browser?.close();server.kill();}
