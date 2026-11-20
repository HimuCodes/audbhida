import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ANATOMY_URL||'http://127.0.0.1:4330',out=new URL('../../.verification/slipper-upgrade/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
const errors=[],context=await browser.newContext({viewport:{width:1100,height:1000}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
const shot=name=>page.screenshot({path:new URL(name+'.png',out).pathname.slice(1),fullPage:true});
try{
  await page.goto(base+'/slipper-zero.html');await page.waitForFunction(()=>window.anatomyFigure);
  assert.equal(await page.locator('.component-label').count(),5);
  await page.emulateMedia({reducedMotion:'reduce'});
  for(let i=0;i<4;i++){
    await page.locator(`[data-packet-row="${i}"] summary`).click();await page.waitForFunction(i=>anatomyFigure.state.selected===i,i);
    assert.equal(await page.locator('.packet-record[open]').count(),1);assert.equal(await page.locator('[data-part=role-observer].is-selected').count(),1);assert.equal(await page.locator('[data-part=role-client].is-selected').count(),2);
    await page.locator(`[data-replay-packet="${i}"]`).click();assert.equal(await page.evaluate(()=>anatomyFigure.state.playing),false);
    assert.equal(await page.locator(`[data-packet-row="${i}"]`).getAttribute('data-state'),'captured');assert.equal(await page.locator('[data-ready]').getAttribute('opacity'),'0.1');
  }
  await shot('selected-m2');
  await page.locator('[data-setting=omit]').check();await page.locator('[data-packet-row="3"] summary').click();await page.waitForFunction(()=>anatomyFigure.state.selected===3);
  assert.equal(await page.locator('[data-replay-packet="3"]').isDisabled(),true);assert.equal(await page.locator('[data-ready]').getAttribute('opacity'),'0.1');assert.match(await page.locator('[data-selection]').textContent(),/not received/);
  await page.locator('[data-setting=omit]').uncheck();await page.locator('[data-replay]').click();assert.equal(await page.evaluate(()=>anatomyFigure.state.selected),null);assert.equal(await page.locator('.packet-record[open]').count(),0);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-replay]').click();await page.waitForTimeout(100);
  await page.locator('[data-packet-row="3"] summary').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>anatomyFigure.state.selected===3);
  const frozen=await page.evaluate(()=>anatomyFigure.state.time);assert.ok(frozen<1.2);assert.equal(await page.locator('[data-packet-row="3"]').getAttribute('data-state'),'pending');await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>anatomyFigure.state.time),frozen);
  assert.match(await page.locator('[data-paper-ghost]').textContent(),/PREVIEW.*PENDING/);assert.equal(await page.locator('[data-ready]').getAttribute('opacity'),'0.1');
  await shot('pending-m2');
  for(const [index,sender,receiver]of [[0,'ap','client'],[1,'client','ap'],[2,'ap','client'],[3,'client','ap']]){
    await page.locator(`[data-packet-row="${index}"] summary`).click();await page.waitForFunction(index=>anatomyFigure.state.selected===index,index);
    await page.locator(`[data-replay-packet="${index}"]`).click();await page.waitForTimeout(120);
    assert.equal(await page.evaluate(()=>anatomyFigure.state.playing),true);assert.ok(Number(await page.locator(`[data-radio-ring="${sender}"]`).getAttribute('opacity'))>0);
    assert.equal(await page.locator(`[data-radio-ring="${receiver}"]`).getAttribute('opacity'),'0');assert.equal(await page.locator(`[data-dot="radio-${sender}-${receiver}"]`).getAttribute('opacity'),'1');
    await page.locator('svg').screenshot({path:new URL(`packet-${index}-radio.png`,out).pathname.slice(1)});
    await page.waitForFunction(()=>!anatomyFigure.state.playing);assert.equal(await page.locator(`[data-packet-row="${index}"]`).getAttribute('data-state'),'captured');
  }
  await page.locator('[data-loop]').check();await page.locator('[data-replay-packet="3"]').click();await page.waitForFunction(()=>!anatomyFigure.state.playing);assert.ok(await page.evaluate(()=>anatomyFigure.state.time<8));await page.locator('[data-loop]').uncheck();
  await page.locator('[data-replay-packet="3"]').click();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!anatomyFigure.state.playing);assert.equal(await page.evaluate(()=>anatomyFigure.state.time),5.7);assert.equal(await page.locator('[data-ready]').getAttribute('opacity'),'0.1');await page.emulateMedia({reducedMotion:'no-preference'});
  // Full replay must clear inspection and complete the output only at its own arrival.
  await page.locator('[data-replay]').click();assert.equal(await page.evaluate(()=>anatomyFigure.state.selected),null);await page.waitForFunction(()=>anatomyFigure.state.time===8,{},{timeout:12000});assert.equal(await page.locator('[data-ready]').getAttribute('opacity'),'1');
  // Zoom keeps one live SVG: no duplicate clip IDs and no second renderer.
  await page.locator('[data-inspect]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('dialog').evaluate(d=>d.open),true);assert.equal(await page.locator('svg').count(),1);
  await page.locator('[data-zoom-in]').focus();await page.keyboard.press('Enter');await page.keyboard.press('Enter');assert.equal(await page.locator('[data-zoom-readout]').textContent(),'200%');
  const beforePan=await page.locator('svg').getAttribute('viewBox');await page.locator('[data-pan-stage]').focus();await page.keyboard.press('ArrowLeft');assert.notEqual(await page.locator('svg').getAttribute('viewBox'),beforePan);
  await page.screenshot({path:new URL('inspect-desktop.png',out).pathname.slice(1)});await page.keyboard.press('Escape');await page.locator('.drawing>svg').waitFor();assert.equal(await page.locator('[data-inspect]').evaluate(el=>el===document.activeElement),true);
  await page.locator('[data-inspect]').click();await page.locator('[data-zoom-in]').click();await page.locator('[data-zoom-reset]').click();assert.equal(await page.locator('[data-zoom-readout]').textContent(),'100%');await page.locator('[data-inspect-close]').click();
  for(const width of [1440,768,390,320]){await page.setViewportSize({width,height:1000});await page.goto(base+'/slipper-zero.html');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot('page-'+width);}
  const touchContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),touch=await touchContext.newPage();await touch.goto(base+'/slipper-zero.html');
  // Real touch swipes pan only inside the dialog; the normal page still scrolls.
  const cdp=await touchContext.newCDPSession(touch);const swipe=async(x,y,dx,dy)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
  await swipe(200,600,0,-250);assert.ok(await touch.evaluate(()=>scrollY>0));await touch.locator('[data-inspect]').tap();await touch.locator('[data-zoom-in]').tap();const box=await touch.locator('[data-pan-stage]').boundingBox();const touchView=await touch.locator('svg').getAttribute('viewBox');await swipe(box.x+box.width/2,box.y+box.height/2,60,-50);assert.notEqual(await touch.locator('svg').getAttribute('viewBox'),touchView);await touch.screenshot({path:new URL('inspect-touch.png',out).pathname.slice(1)});await touch.locator('[data-inspect-close]').tap();await touchContext.close();
  // Disposal restores the inline SVG and cancels both animation and dialog listeners.
  await page.goto(base+'/slipper-zero.html');await page.locator('[data-inspect]').click();await page.evaluate(()=>anatomyFigure.destroy());assert.equal(await page.locator('dialog').evaluate(d=>d.open),false);assert.equal(await page.locator('.drawing>svg').count(),1);
  assert.deepEqual(errors,[]);console.log('Slipper selection, four packet directions/replays, missing M2, output timing, zoom/pan, touch scrolling and disposal passed.');
}finally{await browser.close();}
