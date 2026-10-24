import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const origin='http://127.0.0.1:4397';
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4397'],{stdio:'ignore'});
let browser;await mkdir('.verification/ripples',{recursive:true});
const instrumentation=()=>{
  window.waterState={count:0,ripples:[],time:0,draws:0};const names=new WeakMap();
  const proto=WebGL2RenderingContext.prototype,location=proto.getUniformLocation,integer=proto.uniform1i,scalar=proto.uniform1f,vector=proto.uniform3fv,draw=proto.drawArrays;
  proto.getUniformLocation=function(...args){const value=location.apply(this,args);if(value)names.set(value,args[1]);return value;};
  proto.uniform1i=function(...args){if(this.canvas.closest('[data-hero-water]')&&names.get(args[0])==='rippleCount')window.waterState.count=args[1];return integer.apply(this,args);};
  proto.uniform1f=function(...args){if(this.canvas.closest('[data-hero-water]')&&names.get(args[0])==='time')window.waterState.time=args[1];return scalar.apply(this,args);};
  proto.uniform3fv=function(...args){if(this.canvas.closest('[data-hero-water]')&&names.get(args[0])==='ripples[0]')window.waterState.ripples=Array.from(args[1]);return vector.apply(this,args);};
  proto.drawArrays=function(...args){if(this.canvas.closest('[data-hero-water]'))window.waterState.draws++;return draw.apply(this,args);};
};
try{
  for(let i=0;i<80;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.addInitScript(instrumentation);
  const requests=[],errors=[];page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);await page.waitForSelector('[data-water-ready]');
  const water=page.locator('[data-hero-water]'),state=()=>page.evaluate(()=>window.waterState);
  assert.equal((await state()).count,0);
  await water.click({position:{x:70,y:90}});await page.waitForTimeout(180);assert.equal((await state()).count,1);
  const left=(await state()).ripples.slice(0,2);await water.screenshot({path:'.verification/ripples/click.png'});
  await water.click({position:{x:280,y:90}});await page.waitForTimeout(80);assert.equal((await state()).count,2);assert.notDeepEqual((await state()).ripples.slice(3,5),left,'contact points project to different water coordinates');
  for(let i=0;i<5;i++)await water.click({position:{x:160,y:100}});await page.waitForTimeout(80);assert.equal((await state()).count,3);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  const hidden=await state();await page.waitForTimeout(400);assert.deepEqual(await state(),hidden,'hidden tabs freeze water and ripple time');
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await page.waitForTimeout(80);
  assert.ok((await state()).ripples[2]-hidden.ripples[2]<.25,'resume does not jump by hidden wall time');
  await page.waitForTimeout(2300);assert.equal((await state()).count,0,'ripples expire');
  const box=await water.boundingBox();await page.mouse.move(box.x+35,box.y+70);await page.mouse.down();await page.mouse.move(box.x+150,box.y+80,{steps:6});await page.mouse.up();await page.waitForTimeout(120);assert.equal((await state()).count,0,'dragging makes no ripple');
  await water.focus();await page.keyboard.press('Enter');await page.waitForTimeout(80);assert.equal((await state()).count,1,'keyboard makes a centred ripple');
  const point=(await state()).ripples.slice(0,2);await page.setViewportSize({width:1050,height:900});await page.waitForTimeout(100);assert.deepEqual((await state()).ripples.slice(0,2),point,'resizing preserves world-space disturbances');
  const url=requests.find(url=>url.includes('hero-water-renderer'));
  const physics=await page.evaluate(async url=>{
    const {createWaterSurface}=await import(url),aCanvas=document.createElement('canvas'),bCanvas=document.createElement('canvas'),a=createWaterSurface(aCanvas),b=createWaterSurface(bCanvas);
    a.disturb(.2,.3,4);a.render(4.12,0,0,1);b.render(4.12,0,0,1);const normals=aCanvas.toDataURL()!==bCanvas.toDataURL();
    a.render(5,0,0,1);b.render(5,0,0,1);const expired=aCanvas.toDataURL()===bCanvas.toDataURL();
    a.disturb(.1,.1,5);for(const p of[[.3,.3],[.5,.5],[.7,.7]]){a.disturb(...p,5);b.disturb(...p,5);}a.render(5.1);b.render(5.1);const capped=aCanvas.toDataURL()===bCanvas.toDataURL();
    const repeat=aCanvas.toDataURL();a.render(5.1);const stable=repeat===aCanvas.toDataURL();a.dispose();b.dispose();return {normals,expired,capped,stable};
  },url);
  assert.ok(Object.values(physics).every(Boolean),JSON.stringify(physics));await writeFile('.verification/ripples/physics.json',JSON.stringify(physics,null,2));
  const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.addInitScript(instrumentation);await reduced.goto(origin);await reduced.locator('[data-hero-water]').focus();await reduced.keyboard.press('Space');await reduced.waitForSelector('[data-water-ready]');
  const still=await reduced.locator('[data-hero-water] canvas').evaluate(c=>c.toDataURL()),draws=await reduced.evaluate(()=>window.waterState.draws);await reduced.waitForTimeout(400);assert.equal(await reduced.evaluate(()=>window.waterState.draws),draws);assert.equal(await reduced.locator('[data-hero-water] canvas').evaluate(c=>c.toDataURL()),still);assert.equal(await reduced.evaluate(()=>window.waterState.count),1);await reduced.close();
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await touch.addInitScript(instrumentation);await touch.goto(origin);await touch.waitForSelector('[data-water-ready]');await touch.locator('[data-hero-water]').tap({position:{x:70,y:60}});await touch.waitForTimeout(100);assert.equal(await touch.evaluate(()=>window.waterState.count),1,'tap makes a ripple');
  await touch.waitForTimeout(2300);const cdp=await touch.context().newCDPSession(touch),bounds=await touch.locator('[data-hero-water]').boundingBox(),y=bounds.y+bounds.height*.8,x=bounds.x+bounds.width/2,scroll=await touch.evaluate(()=>scrollY);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*18}]});await touch.waitForTimeout(25);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(150);assert.ok(await touch.evaluate(()=>scrollY)>scroll);assert.equal(await touch.evaluate(()=>window.waterState.count),0,'touch scrolling makes no ripple');await touch.close();
  assert.ok(!requests.some(url=>/\.(mp3|wav)(?:[?#]|$)/.test(url)));assert.deepEqual(errors,[]);
  console.log('PASS: camera-projected click/tap ripples, normal-field response, bounded count/expiry, repeatability, drag/pan cancellation, keyboard, resize, hidden-time freeze and reduced-motion still.');
}finally{await browser?.close();server.kill();}
