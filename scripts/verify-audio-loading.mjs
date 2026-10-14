import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/astro/astro.js','dev','--host','127.0.0.1','--port','4335'],{stdio:'ignore'});
let browser,release;
const held=new Promise(resolve=>release=resolve);
try {
  for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4335')).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH});
  const page=await browser.newPage();
  await page.route('**/audio/**',async route=>{await held;await route.continue().catch(()=>{});});
  await page.goto('http://127.0.0.1:4335/signal/');
  await page.waitForSelector('[data-sound-toggle]:enabled');
  await page.locator('[data-sound-toggle]').click();
  await page.waitForFunction(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'true', null, {timeout:2000});
  assert.equal(await page.locator('[data-sound-toggle]').getAttribute('aria-pressed'),'true','Sound must enable without waiting for held sample requests');
  console.log('PASS: sound enables while every sample response is held');
}finally{release();await browser?.close();server.kill();}
