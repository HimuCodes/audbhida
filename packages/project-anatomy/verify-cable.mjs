import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ANATOMY_URL||'http://127.0.0.1:4330',out=new URL('../../.verification/cable-upgrade/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
const page=await browser.newPage({viewport:{width:1100,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto(base+'/cablescope.html');await page.waitForFunction(()=>window.anatomyFigure);
  for(const load of ['0','1','2','3']){
    await page.selectOption('[data-setting=load]',load);
    for(const distance of load==='3'?['1']:['0.3','0.65','0.9']){
      if(load!=='3')await page.selectOption('[data-setting=distance]',distance);
      const visible=await page.locator('[data-cable-variant]').evaluateAll(nodes=>[...new Set(nodes.filter(n=>n.getAttribute('opacity')==='1').map(n=>n.dataset.cableVariant))]);assert.deepEqual(visible,[distance]);
      const geometry=await page.evaluate(()=>{const path=document.querySelector('[data-path=outgoing]'),end=path.getPointAtLength(path.getTotalLength()),start=path.getPointAtLength(0),b=document.querySelector('[data-cable-basis]');return {dx:end.x-start.x,dy:end.y-start.y,ux:Number(b.dataset.unitX),uy:Number(b.dataset.unitY)};});assert.ok(Math.abs(geometry.dx-geometry.ux*228*Number(distance))<.01);assert.ok(Math.abs(geometry.dy-geometry.uy*228*Number(distance))<.01);
      assert.equal(await page.locator('[data-wave]').count(),3);assert.equal(await page.locator('[data-voltage]').textContent(),['+2.00','+0.00','+1.50','+1.00'][Number(load)]);
      await page.locator('.drawing>svg').screenshot({path:new URL(`load-${load}-distance-${distance}.png`,out).pathname.slice(1)});
    }
  }
  assert.equal(await page.locator('[data-setting=distance]').isDisabled(),true);assert.match(await page.locator('[data-cable-location]').textContent(),/no fault/);
  await page.selectOption('[data-setting=load]','1');assert.equal(await page.locator('[data-setting=distance]').isDisabled(),false);assert.match(await page.locator('[data-wave=reflected]').getAttribute('d'),/62.00$/);assert.equal(await page.locator('[data-wave=reflected]').evaluate(el=>el.ownerSVGElement.viewBox.baseVal.height),80);
  await page.locator('.wave-grid').screenshot({path:new URL('short-decomposition.png',out).pathname.slice(1)});
  await page.selectOption('[data-setting=load]','0');await page.selectOption('[data-setting=distance]','0.65');await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-replay]').focus();await page.keyboard.press('Enter');
  await page.waitForTimeout(1100);assert.equal(await page.locator('[data-cable-stage="1"]').getAttribute('aria-current'),'step');await page.locator('.drawing>svg').screenshot({path:new URL('incident-active.png',out).pathname.slice(1)});
  await page.waitForFunction(()=>anatomyFigure.state.time>1.6&&anatomyFigure.state.time<2.3);assert.match(await page.locator('[data-flight=outgoing]').textContent(),/RETURN/);await page.locator('.drawing>svg').screenshot({path:new URL('return-active.png',out).pathname.slice(1)});
  await page.waitForFunction(()=>anatomyFigure.state.time>3.5);assert.equal(await page.locator('[data-cable-stage="2"]').getAttribute('aria-current'),'step');assert.match(await page.locator('[data-flight=uart]').textContent(),/UART/);
  await page.waitForFunction(()=>anatomyFigure.state.time===6);assert.equal(await page.locator('[data-cable-result]').textContent(),'open circuit');
  for(const value of ['1','2','0','3','0'])await page.selectOption('[data-setting=load]',value);await page.locator('[data-replay]').click();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!anatomyFigure.state.playing);assert.equal(await page.evaluate(()=>anatomyFigure.state.time),6);
  await page.locator('[data-inspect]').click();await page.locator('[data-zoom-in]').click();assert.equal(await page.locator('[data-zoom-readout]').textContent(),'150%');await page.keyboard.press('Escape');await page.locator('.drawing>svg').waitFor();assert.equal(await page.locator('[data-inspect]').evaluate(el=>el===document.activeElement),true);
  assert.deepEqual(errors,[]);console.log('Cable loads/distances, cable/termination agreement, three traces, ordered acquisition path, keyboard replay, rapid input, reduced motion and inspection passed.');
}finally{await browser.close();}
