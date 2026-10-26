import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import ts from 'typescript';
import {browserOptions} from './browser-options.mjs';
import {renderHardware} from '../packages/hardware-models/models.mjs';
const source=(await readFile('src/lib/figure-activity.ts','utf8'))+'\n'+(await readFile('src/lib/hardware-model.ts','utf8')).replace(/^import .*;\r?\n/,'');
const code=ts.transpileModule(source.replaceAll('export function','function')+'\nwindow.Hardware={mountHardwareModel};',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
const html=['cablescope','slipper-zero','privacy-pi'].map(project=>{
 const {svg,css,model}=renderHardware(project,'test-'+project);
 return `<style>${css}</style><figure data-hardware data-hardware-project="${project}" data-config='${JSON.stringify(model.motion)}' data-descriptions='${JSON.stringify(model.descriptions)}'><div>${svg}</div><div>${['object','structure','principle'].map(state=>`<button data-model-state="${state}">${state}</button>`).join('')}<button data-model-play>play</button><button data-model-replay>replay</button></div><p data-hardware-description></p><p data-hardware-readout>${model.readout}</p><p data-model-status></p></figure>`;
}).join('');
const browser=await chromium.launch(browserOptions);
const results=[];
await mkdir('.verification/home-discovery/hardware',{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent(`<style>body{margin:0;background:#fbfbfb;color:#171714;font:14px Arial}figure{width:700px;margin:30px auto}svg{width:100%;height:auto}button{min-height:44px}[hidden]{display:none!important}</style>${html}`);
 await page.addScriptTag({content:code});
 await page.evaluate(()=>{window.controllers=Array.from(document.querySelectorAll('[data-hardware]')).map(root=>Hardware.mountHardwareModel(root));});
 for(const project of ['cablescope','slipper-zero','privacy-pi']){
  const root=page.locator(`[data-hardware-project="${project}"]`);await root.scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);assert.equal(await root.getAttribute('data-model-animating'),'false');
  await root.locator('[data-model-state=structure]').click();await page.waitForTimeout(500);
  assert.equal(await root.locator('[data-model-state=structure]').getAttribute('aria-pressed'),'true');
  assert.ok((await root.locator('[data-assembly]').evaluateAll(elements=>elements.map(e=>e.getAttribute('transform')))).some(t=>!t.includes(' 0.00)')));
  await root.locator('[data-model-state=structure]').press('ArrowRight');await page.waitForTimeout(600);
  assert.equal(await root.getAttribute('data-hardware-state'),'principle');
  const clock=Number(await root.getAttribute('data-model-clock'));assert.ok(clock>0);
  await root.locator('[data-model-play]').click();const paused=await root.getAttribute('data-model-clock');await page.waitForTimeout(150);assert.equal(await root.getAttribute('data-model-clock'),paused);
  await root.locator('[data-model-replay]').click();await page.waitForTimeout(100);assert.ok(Number(await root.getAttribute('data-model-clock'))<clock);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('memory:visibility',{detail:true})));
  const suspended=await root.getAttribute('data-model-clock');await page.waitForTimeout(150);assert.equal(await root.getAttribute('data-model-clock'),suspended);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('memory:visibility',{detail:false})));
  await page.waitForTimeout(80);assert.ok(Number(await root.getAttribute('data-model-clock'))>Number(suspended));
  await root.locator('[data-model-state=object]').click();await page.waitForTimeout(500);assert.equal(await root.getAttribute('data-model-animating'),'false');
  results.push(`${project}: states, keyboard, signal clock, pause/replay, immersive suspension, idle`);
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const root of await page.locator('[data-hardware]').all()){
  await root.scrollIntoViewIfNeeded();await root.locator('[data-model-state=principle]').click();
  assert.equal(await root.getAttribute('data-model-animating'),'false');assert.equal(await root.locator('.cable-fx').getAttribute('opacity'),'1.000');
 }
 await page.setViewportSize({width:390,height:844});
 await page.addStyleTag({content:'figure{width:calc(100% - 32px);margin:16px}'});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.evaluate(()=>window.controllers.forEach(c=>c.dispose()));
 assert.equal(await page.locator('[data-figure-owner]').count(),0);
 assert.deepEqual(errors,[]);
 results.push('reduced motion, 390px layout, owner disposal, no browser exceptions');
 await writeFile('.verification/home-discovery/hardware/results.json',JSON.stringify(results,null,2));
 console.log(results.join('\n'));
}finally{await browser.close();}
