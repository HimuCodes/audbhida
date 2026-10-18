import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:4388',out='.verification/memory-webgl';
const server=spawn(process.execPath,['node_modules/astro/astro.js','dev','--host','127.0.0.1','--port','4388'],{stdio:['ignore','pipe','pipe']});
let startupLog='';for(const output of [server.stdout,server.stderr])output.on('data',chunk=>{startupLog=(startupLog+chunk).slice(-4000);});
let browser;
try {
  await mkdir(out,{recursive:true});
  let ready=false;
  for(let i=0;i<120;i++){try{if((await fetch(origin,{signal:AbortSignal.timeout(1500)})).ok){ready=true;break;}}catch{}if(server.exitCode!==null)break;await new Promise(resolve=>setTimeout(resolve,250));}
  if(!ready)throw new Error(`Memory verification server did not become ready.\n${startupLog}`);
  browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/lab/memory-study/');await page.waitForSelector('[data-memory-study][data-renderer="webgl2-pcss"]');
  // Inspect the real renderer offscreen, without any public debug UI or route.
  const report=await page.evaluate(async()=>{
    const {createMemoryRenderer}=await import('/src/lib/memory/renderer.ts');
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=478;
    const renderer=await createMemoryRenderer(canvas,false),gl=canvas.getContext('webgl2');
    const frames={};
    const capture=(name,time,settings)=>{
      renderer.render(time,{inspectLight:true,direction:[0,0],wind:0,...settings});
      const pixels=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let soft=0,shadow=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i]>2&&pixels[i]<253)soft++;if(pixels[i]<128)shadow++;}
      frames[name]={soft,shadow,pixels,image:canvas.toDataURL('image/png').split(',')[1]};
    };
    capture('hard',0,{sunRadius:0});capture('near',0,{sunRadius:.04,heightScale:.4});capture('far',0,{sunRadius:.04,heightScale:1.3});
    capture('still0',0,{sunRadius:.04});capture('still4',4,{sunRadius:.04});
    capture('wind4',4,{sunRadius:.04,wind:1});capture('sunMoved',0,{sunRadius:0,direction:[.35,-.25]});
    capture('birdOff',9.2,{sunRadius:.032,birds:false});capture('birdPass',9.2,{sunRadius:.032});
    const delta=(a,b)=>{let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>8)changed++;return changed;};
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const result={stats:renderer.stats,gpu:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),glError:gl.getError(),fixedDelta:delta(frames.still0.pixels,frames.still4.pixels),
      windDelta:delta(frames.still0.pixels,frames.wind4.pixels),sunDelta:delta(frames.hard.pixels,frames.sunMoved.pixels),
      birdDelta:delta(frames.birdOff.pixels,frames.birdPass.pixels),
      frames:Object.fromEntries(Object.entries(frames).map(([key,{pixels,...frame}])=>[key,frame]))};
    renderer.dispose();return result;
  });
  assert.equal(report.glError,0);assert.equal(report.frames.hard.soft,0,'a point sun yields hard geometric occlusion');
  assert.ok(report.frames.hard.shadow>10000,'the depth map contains real blockers');
  assert.ok(report.frames.near.soft>1000,'the solar disk creates penumbrae');
  assert.ok(report.frames.far.soft>report.frames.near.soft*1.3,'raising the canopy broadens penumbrae');
  assert.equal(report.fixedDelta,0,'with wind held, lighting is deterministic across time');
  assert.ok(report.windDelta>1000,'wind deforms the occluding geometry');
  assert.ok(report.sunDelta>10000,'moving the sun reprojects the same canopy onto the receiver');
  assert.ok(report.birdDelta>200,'passing wing geometry casts a shadow into the same light field');
  for(const [name,frame] of Object.entries(report.frames)){await writeFile(`${out}/light-${name}.png`,Buffer.from(frame.image,'base64'));delete frame.image;}
  await writeFile(`${out}/lighting.json`,JSON.stringify(report,null,2)+'\n');assert.deepEqual(errors,[]);
  console.log('PASS: WebGL depth blockers, hard/soft sunlight, separation-dependent penumbrae, geometric wind, sun projection, bird shadows and deterministic held light.');
  console.log(JSON.stringify(report));
}finally{await browser?.close();server.kill();}
