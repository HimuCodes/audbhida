import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless:true, ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH}:{}) });
try {
 const page=await browser.newPage({viewport:{width:1200,height:900}});
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('http://127.0.0.1:4385/experiments/sunwashed/index.html');
 await page.waitForFunction(()=>window.sunwashedStudy);
 const runningAt=await page.evaluate(()=>window.sunwashedStudy.state.at);
 await page.waitForFunction(start=>window.sunwashedStudy.state.at>start+.6,runningAt,{timeout:5000});
 await page.evaluate(()=>{window.sunwashedStudy.pause();window.sunwashedStudy.seek(20);});
 const before=await page.locator('canvas').screenshot();
 await page.evaluate(()=>window.sunwashedStudy.seek(22));
 assert.notDeepEqual(await page.locator('canvas').screenshot(),before,'Wind must alter the visible shadow field');
 const untouched=await page.locator('canvas').screenshot();
 const box=await page.locator('canvas').boundingBox();
 await page.mouse.move(box.x+box.width*.45,box.y+box.height*.55);await page.mouse.down();
 await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter');await page.keyboard.press('Space');await page.mouse.up();
 assert.deepEqual(await page.locator('canvas').screenshot(),untouched,'Pointer and keyboard must not affect the passive scene');
 assert.equal(await page.locator('canvas').getAttribute('tabindex'),null);
 assert.equal(await page.locator('button,input,select').count(),0);
 assert.equal(await page.locator('canvas').evaluate(c=>c.getContext('webgl').getError()),0);
 await page.locator('canvas').evaluate(c=>c.getContext('webgl').getExtension('WEBGL_lose_context').loseContext());
 await page.waitForFunction(()=>document.querySelector('canvas').hidden);
 assert.equal(await page.locator('.poster').isVisible(),true);
 console.log('PASS: changing shadows, no pointer or keyboard response, no GL errors, context-loss poster fallback, offline.');
} finally {await browser.close();}
