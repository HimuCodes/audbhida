import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = 'http://127.0.0.1:4398';
const outputDir = new URL('./review/transmission-v1/', import.meta.url);
const output = name => fileURLToPath(new URL(name, outputDir));
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const errors = [], externalRequests = [];
const baselineRevision = 'b2c391d';
let baselineFiles = null;
try {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  baselineFiles = Object.fromEntries(['index.html', 'main.js', 'geometry.js', 'renderer.js'].map(name => [
    `/${name}`, execFileSync('git', ['show', `${baselineRevision}:experiments/memory-canopy-reference/${name}`], { cwd: root, encoding: 'utf8' }),
  ]));
} catch { /* A baseline image is supplemental; GPU checks remain authoritative. */ }

await mkdir(outputDir, { recursive: true });
assert.ok((await fetch(origin)).ok, `start the local preview first: ${origin}`);
const browser = await chromium.launch({ headless: true, executablePath: edge });

function monitor(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => { if (!request.url().startsWith(origin)) externalRequests.push(request.url()); });
}

async function openStudy(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, ...options });
  monitor(page);
  await page.goto(`${origin}/?inspect=1`);
  await page.waitForFunction(() => window.canopyReference && document.querySelector('#stage.live'));
  return page;
}

async function capture(page, key, time, options, pageShot = true) {
  const frame = await page.evaluate(({ key, time, options }) => {
    const study = window.canopyReference;
    study.pause(); study.setOptions({sunRadius:.018,direction:[.35,.45],thicknessScale:1,halo:true,...options}); study.seek(time);
    const canvas = document.querySelector('#canopy'), gl = canvas.getContext('webgl2');
    const rgba = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    const png = study.snapshot();
    window.__transmissionFrames ??= {};
    window.__transmissionFrames[key] = rgba;
    return { png, state: study.state, stats: study.stats, width: canvas.width, height: canvas.height };
  }, { key, time, options });
  const bytes = Buffer.from(frame.png.slice('data:image/png;base64,'.length), 'base64');
  await writeFile(output(`${key}.png`), bytes);
  if (pageShot) await page.locator('#stage').screenshot({ path: output(`${key}-page.png`) });
  return { sha256: hash(bytes), state: frame.state, stats: frame.stats, width: frame.width, height: frame.height };
}

async function compareFrames(page, a, b) {
  return page.evaluate(([a, b]) => {
    const first = window.__transmissionFrames[a], second = window.__transmissionFrames[b];
    if (!first || !second || first.length !== second.length) throw new Error('frame buffers unavailable');
    let changed = 0, sum = 0, max = 0;
    const histogram = new Array(8).fill(0), pixels = first.length / 4;
    for (let i = 0; i < first.length; i += 4) {
      const delta = Math.abs(first[i] - second[i]) + Math.abs(first[i + 1] - second[i + 1]) + Math.abs(first[i + 2] - second[i + 2]);
      sum += delta; max = Math.max(max, delta); if (delta > 3) changed++;
      histogram[Math.min(7, Math.floor(second[i] / 32))]++;
    }
    const canvas = document.querySelector('#canopy');
    const samples = [[430,1125],[500,770],[700,580],[120,255]].map(([x,y]) => {
      const px=Math.round(x*canvas.width/736),py=Math.round(y*canvas.height/1308),i=((canvas.height-1-py)*canvas.width+px)*4;
      return { at:[x,y], before:Array.from(first.slice(i,i+3)), after:Array.from(second.slice(i,i+3)) };
    });
    return { changedPixels: changed, changedFraction: changed / pixels, meanAbsoluteChannelDelta: sum / (pixels * 3), maxChannelDelta: max, secondLuminanceHistogram: histogram, skyDiagnostics: samples };
  }, [a, b]);
}

async function transmissionViewMetrics(page, key) {
  return page.evaluate(key => {
    const data=window.__transmissionFrames[key],canvas=document.querySelector('#canopy');
    let maxChannelSpread=0,nearBlack=0;
    for(let i=0;i<data.length;i+=4){maxChannelSpread=Math.max(maxChannelSpread,Math.abs(data[i]-data[i+1]),Math.abs(data[i+1]-data[i+2]));if(data[i]<3)nearBlack++;}
    const sample=(x,y)=>{const px=Math.round(x*canvas.width/736),py=Math.round(y*canvas.height/1308),i=((canvas.height-1-py)*canvas.width+px)*4;return Array.from(data.slice(i,i+3));};
    return {maxChannelSpread,nearBlackFraction:nearBlack/(data.length/4),openSkyCandidates:[[430,1125],[500,770],[700,580],[120,255]].map(([x,y])=>({at:[x,y],rgb:sample(x,y)})),woodCandidates:[[40,726],[48,578],[75,482],[129,314]].map(([x,y])=>({at:[x,y],rgb:sample(x,y)}))};
  }, key);
}

async function renderFixture(page, key, layerHeights, options = {}, opaque = false) {
  const frame = await page.evaluate(async ({ key, layerHeights, options, opaque }) => {
    const { createRenderer } = await import('./renderer.js');
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=1138;
    canvas.style.cssText='position:fixed;left:-10000px;top:0;width:640px;height:1138px';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
    const vertices=[];
    const quad=(x0,y0,x1,y1,z,color=[.12,.18,.07])=>{
      const p=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],uv=[[0,0],[1,0],[1,1],[0,1]],normal=[0,0,-1],bend=[0,0,0,0];
      for(const i of [0,1,2,0,2,3])vertices.push(...p[i],...normal,...uv[i],...bend,...color,0);
    };
    if(opaque)quad(-.67,-.34,.24,.34,3,[.12,.16,.07]);
    const leafInstances=[];
    const addLeaf=(z,phase)=>leafInstances.push(-.25,0,z,0,230,.22,.025,phase,.19,.43,.075,0);
    addLeaf(1.7,0);layerHeights.forEach((z,i)=>addLeaf(z,.31*i));
    const mesh={vertices:new Float32Array(vertices),leafInstances:new Float32Array(leafInstances),stride:16,leaves:leafInstances.length/12,stems:opaque?1:0};
    const renderer=await createRenderer(canvas,mesh,true);
    const opts={wind:0,shadows:true,view:'transmission',transmission:true,thicknessScale:1,direction:[0,0],...options};
    renderer.render(3.4,opts);
    const gl=canvas.getContext('webgl2'),rgba=new Uint8Array(canvas.width*canvas.height*4);
    gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    const png=canvas.toDataURL('image/png');
    // The receiver leaf is centered near pixel (240,569). Measure its central
    // interior, excluding shape edges where multisampling changes coverage.
    const x0=Math.round(canvas.width*.42),x1=Math.round(canvas.width*.55),y0=Math.round(canvas.height*.48),y1=Math.round(canvas.height*.52);
    let sum=0,nonzero=0,min=255,max=0,hist=new Array(8).fill(0);
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const i=((canvas.height-1-y)*canvas.width+x)*4,v=rgba[i];sum+=v;if(v>2)nonzero++;min=Math.min(min,v);max=Math.max(max,v);hist[Math.min(7,Math.floor(v/32))]++;
    }
    const glError=renderer.stats.glError;renderer.dispose();canvas.remove();
    return {key,png,width:640,height:1138,roi:{x0,x1,y0,y1},mean:sum/((x1-x0)*(y1-y0)),nonzeroFraction:nonzero/((x1-x0)*(y1-y0)),min,max,hist,glError};
  }, { key, layerHeights, options, opaque });
  const bytes=Buffer.from(frame.png.slice('data:image/png;base64,'.length),'base64');
  await writeFile(output(`${key}.png`),bytes);
  return { ...frame, sha256:hash(bytes),png:undefined };
}

async function routeBaseline(page) {
  if (!baselineFiles) return false;
  await page.route('**/*', async route => {
    const url=new URL(route.request().url()),path=url.pathname==='/'?'/index.html':url.pathname,body=baselineFiles[path];
    if (body===undefined) return route.continue();
    const type=path.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8';
    await route.fulfill({status:200,contentType:type,body});
  });
  await page.goto(`${origin}/?inspect=1`);
  await page.waitForFunction(() => window.canopyReference && document.querySelector('#stage.live'));
  await page.evaluate(() => { window.canopyReference.pause();window.canopyReference.setOptions({wind:.7,shadows:true,paper:true});window.canopyReference.seek(3.4); });
  const png=await page.evaluate(() => window.canopyReference.snapshot());
  await writeFile(output('baseline-b2c391d-paper.png'),Buffer.from(png.slice('data:image/png;base64,'.length),'base64'));
  return true;
}

try {
  const page=await openStudy();
  await page.evaluate(()=>window.canopyReference.seek(3.4));
  const initial=await page.evaluate(() => ({state:window.canopyReference.state,stats:window.canopyReference.stats}));
  assert.equal(initial.state.time,3.4);
  assert.equal(initial.state.options.transmission,true,'transmission is enabled in the canonical state');
  assert.ok(initial.stats.paperBytes==null||initial.stats.paperBytes===0,'renderer has no paper grain texture allocation');
  assert.ok(initial.stats.opticalSize>0&&initial.stats.transportBytes>0,'leaf transport fields are allocated at reported bounds');
  assert.equal(await page.locator('#paper').count(),0,'paper control has been removed');
  assert.equal(await page.locator('#transmission').isChecked(),true,'leaf transmission control is on by default');
  assert.equal(await page.locator('#halo').isChecked(),true,'halo is on by default');

  const canonical=await capture(page,'canonical-transmission-on',3.4,{wind:.7,shadows:true,transmission:true,thicknessScale:1,view:'finished'});
  const replay=await capture(page,'canonical-replay',3.4,{wind:.7,shadows:true,transmission:true,thicknessScale:1,view:'finished'},false);
  assert.equal(canonical.sha256,replay.sha256,'fixed seed, time and transport state replay exactly');
  const haloOff=await capture(page,'halo-off',3.4,{wind:.7,shadows:true,transmission:true,halo:false,view:'finished'});
  const haloDelta=await compareFrames(page,'canonical-transmission-on','halo-off');
  assert.ok(haloDelta.changedPixels>100,'bright leaf regions create a visible halo');
  const haloWood=await page.evaluate(()=>{
    const a=window.__transmissionFrames['canonical-transmission-on'],b=window.__transmissionFrames['halo-off'],canvas=document.querySelector('#canopy');
    return [[40,726],[48,578],[75,482],[129,314]].map(([x,y])=>{
      const px=Math.round(x*canvas.width/736),py=Math.round(y*canvas.height/1308),i=((canvas.height-1-py)*canvas.width+px)*4;
      return{at:[x,y],delta:Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])};
    });
  });
  assert.ok(haloWood.every(p=>p.delta<=1),'halo leaves the opaque trunk core dark');
  const haloHeld=await page.evaluate(()=>window.canopyReference.state.time);
  await page.locator('#halo').focus();await page.keyboard.press('Space');
  assert.equal(await page.locator('#halo').isChecked(),true,'Space enables the Halo control');
  assert.equal((await page.evaluate(()=>window.canopyReference.state)).time,haloHeld);
  const transmissionOff=await capture(page,'transmission-off',3.4,{wind:.7,shadows:true,transmission:false,thicknessScale:1,view:'finished'});
  const transportDelta=await compareFrames(page,'canonical-transmission-on','transmission-off');
  assert.ok(transportDelta.changedPixels>100,'disabling leaf transmission changes actual rendered material pixels');
  assert.notEqual(canonical.sha256,transmissionOff.sha256);

  // Keyboard state is exercised through the visible checkbox while time is held.
  await page.evaluate(() => {window.canopyReference.pause();window.canopyReference.setOptions({wind:0,shadows:true,transmission:false,thicknessScale:1,view:'finished'});});
  const heldTime=await page.evaluate(()=>window.canopyReference.state.time);
  await page.locator('#transmission').focus();await page.keyboard.press('Space');
  assert.equal(await page.locator('#transmission').isChecked(),true,'Space enables the transmission control');
  assert.equal((await page.evaluate(()=>window.canopyReference.state)).time,heldTime,'control toggle leaves the scene clock held');
  await page.locator('#transmission').focus();await page.keyboard.press('Space');
  assert.equal(await page.locator('#transmission').isChecked(),false);

  const hardOff=await capture(page,'hard-shadow-off',3.4,{wind:0,shadows:false,transmission:true,thicknessScale:1,view:'lighting'});
  const hardOn=await capture(page,'hard-shadow-on',3.4,{wind:0,shadows:true,transmission:true,thicknessScale:1,view:'lighting',sunRadius:0});
  const shadowDelta=await compareFrames(page,'hard-shadow-off','hard-shadow-on');
  assert.ok(shadowDelta.changedPixels>100,'opaque branch depth still changes actual light visibility');
  assert.equal(hardOff.stats.glError,0);assert.equal(hardOn.stats.glError,0);

  const single=await renderFixture(page,'leaf-transport-one-layer',[2.9]);
  const double=await renderFixture(page,'leaf-transport-two-layers',[2.9,4.0]);
  const triple=await renderFixture(page,'leaf-transport-three-layers',[2.9,4.0,5.2]);
  const quadruple=await renderFixture(page,'leaf-transport-four-layers',[2.9,4.0,5.2,5.8]);
  const thinner=await renderFixture(page,'leaf-transport-thickness-half',[2.9,4.0,5.2,5.8],{thicknessScale:.5});
  const thicker=await renderFixture(page,'leaf-transport-thickness-high',[2.9,4.0,5.2,5.8],{thicknessScale:1.5});
  const opaque=await renderFixture(page,'leaf-transport-opaque-wood',[2.9,4.0,5.2],{},true);
  for(const fixture of [single,double,triple,quadruple,thinner,thicker,opaque])assert.equal(fixture.glError,0,`${fixture.key} reports no WebGL errors`);
  const layerMeans=[single.mean,double.mean,triple.mean,quadruple.mean];
  assert.ok(layerMeans.every((v,i)=>i===0||v<=layerMeans[i-1]+.5),'additional overlapping leaf layers do not increase transmitted light');
  assert.ok(single.nonzeroFraction>.05&&quadruple.nonzeroFraction>.05,'fixture reads a visible receiver leaf');
  assert.ok(thicker.mean<thinner.mean,'greater optical thickness attenuates transmitted light');
  assert.ok(opaque.mean<quadruple.mean*.25,'opaque wood above the receiver suppresses leaf transmission');

  const thinReplay=await renderFixture(page,'leaf-transport-replay',[2.9,4.0,5.2,5.8]);
  assert.equal(thinReplay.sha256,quadruple.sha256,'optical transport fixture is deterministic across repeated GPU renders');
  const transportMode=await capture(page,'leaf-transport-view',3.4,{wind:0,shadows:true,transmission:true,thicknessScale:1,view:'transmission'});
  assert.equal(transportMode.stats.glError,0);
  const transportViewMetrics=await transmissionViewMetrics(page,'leaf-transport-view');
  assert.equal(transportViewMetrics.maxChannelSpread,0,'transmission diagnostic is grayscale');

  const sourceCanopy=await page.evaluate(async()=>{
    const [{createGeometry},{createRenderer}]=await Promise.all([import('./geometry.js'),import('./renderer.js')]);
    const mesh=createGeometry(),trimmed={...mesh,vertices:mesh.vertices.slice(0,mesh.sourceVertexStart*16),leafInstances:mesh.leafInstances.slice(0,mesh.sourceLeafStart*12)};
    const host=document.createElement('canvas');host.width=368;host.height=654;
    const variants=[];
    for(const geometry of [mesh,trimmed]){
      const renderer=await createRenderer(host,geometry,true),gl=host.getContext('webgl2');
      function image(options){renderer.render(3.4,{wind:0,...options});const rgba=new Uint8Array(host.width*host.height*4);gl.readPixels(0,0,host.width,host.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);return{rgba,png:host.toDataURL('image/png')};}
      const unlit=image({shadows:false,transmission:false}),lit=image({shadows:true,transmission:true});
      variants.push({unlit,lit,error:renderer.stats.glError});renderer.dispose();
    }
    function delta(a,b){let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>0)changed++;return changed;}
    return{sourceLeaves:mesh.sourceLeaves,unlitChanged:delta(variants[0].unlit.rgba,variants[1].unlit.rgba),litChanged:delta(variants[0].lit.rgba,variants[1].lit.rgba),errors:variants.map(v=>v.error),on:variants[0].lit.png,off:variants[1].lit.png};
  });
  assert.ok(sourceCanopy.sourceLeaves>0);
  assert.equal(sourceCanopy.unlitChanged,0,'source-side leaves remain completely outside the photographed camera view');
  assert.ok(sourceCanopy.litChanged>100,'those offscreen leaves cause actual broader light and shade on the visible canopy');
  assert.deepEqual(sourceCanopy.errors,[0,0]);
  for(const key of ['on','off'])await writeFile(output(`source-canopy-${key}.png`),Buffer.from(sourceCanopy[key].split(',')[1],'base64'));

  let baselineCaptured=false;
  if(baselineFiles){
    const baseline=await browser.newPage({viewport:{width:1440,height:1080}});monitor(baseline);
    baselineCaptured=await routeBaseline(baseline);await baseline.close();
  }
  const finalState=await page.evaluate(()=>({state:window.canopyReference.state,stats:window.canopyReference.stats}));
  assert.ok(finalState.stats.paperBytes==null||finalState.stats.paperBytes===0);
  assert.deepEqual(externalRequests,[],'canopy study makes no external requests');
  assert.deepEqual(errors,[],'browser reports no page or console errors');

  const report={
    origin,browser:'Microsoft Edge / Playwright',baseline:{revision:baselineCaptured?baselineRevision:null,captured:baselineCaptured},
    canonical:{sha256:canonical.sha256,state:canonical.state,stats:canonical.stats},
    toggle:{enabledHash:canonical.sha256,disabledHash:transmissionOff.sha256,delta:transportDelta,keyboardTimeHeld:heldTime},
    halo:{enabledHash:canonical.sha256,disabledHash:haloOff.sha256,delta:haloDelta,opaqueTrunk:haloWood,keyboardTimeHeld:haloHeld},
    shadows:{offHash:hardOff.sha256,onHash:hardOn.sha256,delta:shadowDelta},
    transmissionFixture:{layers:[single,double,triple,quadruple].map(({key,mean,nonzeroFraction,hist,min,max})=>({key,mean,nonzeroFraction,hist,min,max})),thickness:{half:thinner.mean,high:thicker.mean},opaqueWood:{transmitted:quadruple.mean,blocked:opaque.mean},replayExact:thinReplay.sha256===quadruple.sha256},
    transmissionView:{sha256:transportMode.sha256,stats:transportMode.stats,...transportViewMetrics},
    sourceCanopy:{leaves:sourceCanopy.sourceLeaves,cameraGeometryChangedPixels:sourceCanopy.unlitChanged,lightChangedPixels:sourceCanopy.litChanged,glErrors:sourceCanopy.errors},
    checks:{noPaperAllocation:finalState.stats.paperBytes==null||finalState.stats.paperBytes===0,noExternalRequests:externalRequests.length===0,noBrowserErrors:errors.length===0},
  };
  await writeFile(output('checks.json'),`${JSON.stringify(report,null,2)}\n`);
  console.log(JSON.stringify(report,null,2));
  await page.close();
} finally { await browser.close(); }
