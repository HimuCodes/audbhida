import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:4396';
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4396'],{stdio:'ignore'});
let browser;
await mkdir('.verification/hero-water',{recursive:true});
try{
  for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,200));}
  browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const errors=[],requests=[];
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>requests.push(request.url()));
  await page.addInitScript(()=>{
    window.waterDraws=0;window.waterImageUploads=0;
    const draw=WebGL2RenderingContext.prototype.drawArrays,upload=WebGL2RenderingContext.prototype.texImage2D;
    WebGL2RenderingContext.prototype.drawArrays=function(...args){if(this.canvas.closest('[data-hero-water]'))window.waterDraws++;return draw.apply(this,args);};
    WebGL2RenderingContext.prototype.texImage2D=function(...args){if(this.canvas.closest('[data-hero-water]')&&args.some(value=>value instanceof HTMLImageElement))window.waterImageUploads++;return upload.apply(this,args);};
  });
  await page.goto(origin);await page.waitForSelector('[data-water-ready]');
  const water=page.locator('[data-hero-water]'),canvas=water.locator('canvas'),image=water.locator('[data-water-still]');
  const frame=()=>canvas.evaluate(c=>c.toDataURL());
  const before=await frame();await page.waitForTimeout(250);assert.notEqual(await frame(),before,'actual water geometry moves');
  assert.equal(await page.evaluate(()=>window.waterImageUploads),0,'no photograph or print is uploaded to the renderer');
  await page.screenshot({path:'.verification/hero-water/desktop.png'});
  await page.mouse.move(1400,700);await page.mouse.wheel(0,20);await page.waitForTimeout(45);
  const scrollingDraws=await page.evaluate(()=>window.waterDraws);await page.waitForTimeout(65);assert.equal(await page.evaluate(()=>window.waterDraws),scrollingDraws,'water holds its current bitmap during page scrolling');
  // A scaled physical notch can glide even at 20px; wait for actual settling.
  await page.waitForFunction(draws=>window.waterDraws>draws,scrollingDraws,{timeout:3000});
  await water.focus();await page.keyboard.press('Space');await page.waitForTimeout(200);
  await water.screenshot({path:'.verification/hero-water/light.png'});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  const hidden=await page.evaluate(()=>window.waterDraws);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.waterDraws),hidden,'hidden tabs stop water');
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForTimeout(150);assert.ok(await page.evaluate(()=>window.waterDraws)>hidden,'water resumes on return');
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:true})));
  const immersive=await page.evaluate(()=>window.waterDraws);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.waterDraws),immersive,'Audbhida suspends the hero');
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('audbhida:visibility',{detail:false})));
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(200);
  const offscreen=await page.evaluate(()=>window.waterDraws);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.waterDraws),offscreen,'offscreen water stops');
  await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);await page.emulateMedia({reducedMotion:'reduce'});
  await water.focus();await page.keyboard.press('Enter');const still=await frame();await page.waitForTimeout(200);
  assert.equal(await frame(),still,'reduced motion has no continuous rendering');
  await page.keyboard.press('Space');assert.notEqual(await frame(),still,'keyboard moves the sun in reduced motion');
  const moduleUrl=requests.find(url=>url.includes('hero-water-renderer'));
  const physics=await page.evaluate(async moduleUrl=>{
    const {createWaterSurface}=await import(moduleUrl),c=document.createElement('canvas'),renderer=createWaterSurface(c);
    const pixels=()=>{const copy=document.createElement('canvas');copy.width=c.width;copy.height=c.height;const ctx=copy.getContext('2d');ctx.drawImage(c,0,0);return ctx.getImageData(0,0,c.width,c.height).data;};
    renderer.render(4,0,0,1);const normal=c.toDataURL();renderer.render(4,1,1,1);const sameNormals=normal===c.toDataURL();
    renderer.render(5,0,0,1);const movingNormals=normal!==c.toDataURL();
    renderer.render(4,-1,0,2);const left=c.toDataURL();renderer.render(4,1,0,2);const movingSun=left!==c.toDataURL();
    renderer.render(4,-1,0,2);const repeatable=left===c.toDataURL();
    renderer.render(0);const actual=pixels();
    const print=document.querySelector('[data-water-still]');await print.decode();
    const copy=document.createElement('canvas');copy.width=c.width;copy.height=c.height;const ctx=copy.getContext('2d');ctx.drawImage(print,0,0,c.width,c.height);
    const fallback=ctx.getImageData(0,0,c.width,c.height).data;
    let error=0;for(let i=0;i<actual.length;i++)error+=Math.abs(actual[i]-fallback[i]);
    renderer.dispose();return {sameNormals,movingNormals,movingSun,repeatable,printError:error/actual.length};
  },moduleUrl);
  assert.ok(physics.sameNormals,'changing the sun cannot change geometry');assert.ok(physics.movingNormals,'wave time changes computed normals');
  assert.ok(physics.movingSun,'sun movement changes computed specular reflections');assert.ok(physics.repeatable,'same time and light reproduce the same surface');
  assert.ok(physics.printError<6,'fallback is a real frame of this water renderer');
  await writeFile('.verification/hero-water/physics.json',JSON.stringify(physics,null,2)+'\n');
  assert.ok(!requests.some(url=>/\.(?:mp3|wav)(?:[?#]|$)/.test(url)),'hero never fetches audio');
  assert.notEqual(await page.evaluate(()=>sessionStorage.getItem('himu:sound')),'on','hero grants no sound consent');
  await page.evaluate(()=>{window.waterLoss=document.querySelector('[data-hero-water] canvas').getContext('webgl2').getExtension('WEBGL_lose_context');window.waterLoss.loseContext();});
  await page.waitForFunction(()=>!document.querySelector('[data-hero-water]').dataset.waterReady);assert.ok(await image.isVisible(),'context loss restores the print');
  await page.waitForTimeout(150);await page.evaluate(()=>window.waterLoss.restoreContext());await page.waitForSelector('[data-water-ready]');
  for(const width of[320,390,768,1280,1920]){await page.setViewportSize({width,height:900});await page.waitForTimeout(50);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`hero fits ${width}`);}
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await plain.goto(origin);
  assert.ok(await plain.locator('[data-water-still]').isVisible());assert.ok(await plain.locator('[data-hero-water]').isDisabled());assert.ok(await plain.getByRole('heading',{level:1}).isVisible());
  await plain.screenshot({path:'.verification/hero-water/no-js.png'});await plain.close();
  const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(origin);await reduced.waitForTimeout(200);
  assert.equal(await reduced.locator('[data-water-ready]').count(),0,'fresh reduced motion does not create a GPU loop');
  await reduced.locator('[data-hero-water]').focus();await reduced.keyboard.press('Enter');await reduced.waitForSelector('[data-water-ready]');await reduced.close();
  const noGL=await browser.newPage();await noGL.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args);};});
  await noGL.goto(origin);await noGL.waitForFunction(()=>document.querySelector('[data-hero-water]').disabled);assert.ok(await noGL.locator('[data-water-still]').isVisible());await noGL.close();
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});touch.on('pageerror',error=>errors.push(error.message));
  await touch.goto(origin);await touch.waitForSelector('[data-water-ready]');await touch.locator('[data-hero-water]').tap({position:{x:30,y:60}});await touch.screenshot({path:'.verification/hero-water/mobile.png'});
  const box=await touch.locator('[data-hero-water]').boundingBox(),cdp=await touch.context().newCDPSession(touch),scroll=await touch.evaluate(()=>scrollY),x=box.x+box.width/2,y=box.y+box.height*.8;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*18}]});await touch.waitForTimeout(25);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(150);assert.ok(await touch.evaluate(()=>scrollY)>scroll,'touch panning stays native');await cdp.detach();await touch.close();
  assert.deepEqual(errors,[]);console.log('PASS: raymarched water, evolving normals, physical sun steering, deterministic canonical print, no photo texture/audio, lifecycle, keyboard, reduced motion, mobile and fallbacks.');
}finally{await browser?.close();server.kill();}
