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
    capture('apertureHard',0,{fixture:'aperture',sunRadius:0});
    capture('apertureNear',0,{fixture:'aperture',sunRadius:.04,heightScale:.5});
    capture('apertureFar',0,{fixture:'aperture',sunRadius:.04,heightScale:2});
    const {CAMERA,FORWARD,RIGHT,UP,mul,dot,radians}=await import('/src/lib/memory/scene.ts');
    const relative=mul(CAMERA.eye,-1),distance=dot(relative,FORWARD),tan=Math.tan(radians(CAMERA.fov)/2);
    const centerX=(dot(relative,RIGHT)/(distance*tan*(2.68/2))*.5+.5)*canvas.width;
    const centerY=(dot(relative,UP)/(distance*tan)*.5+.5)*canvas.height;
    const aperture={};
    for(const name of ['apertureHard','apertureNear','apertureFar']) {
      const pixels=frames[name].pixels;let energy=0,moment=0,lit=0,peak=0;
      for(let y=Math.floor(centerY)-60;y<=centerY+60;y++)for(let x=Math.floor(centerX)-60;x<=centerX+60;x++) {
        const value=pixels[(y*canvas.width+x)*4]/255;
        energy+=value;moment+=value*((x-centerX)**2+(y-centerY)**2);if(value>.01)lit++;peak=Math.max(peak,value);
      }
      aperture[name]={energy,lit,peak,radius:Math.sqrt(moment/Math.max(energy,.001))};
    }
    // Check the delivered composition too: the depth-only tests above cannot
    // catch a huge sunlit clearing or a blend that washes the shadows away.
    const composition=[];
    for(const time of [0,4,9.2]) {
      renderer.render(time,{inspectLight:true,birds:false});
      const light=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,light);
      renderer.render(time,{birds:false});
      const pixels=new Uint8Array(light.length);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let sun=0,shade=0,total=0,sunL=0,shadeL=0,maxSquare=0,previous=new Uint16Array(canvas.width+1);
      for(let y=20;y<canvas.height-20;y++) {
        const row=new Uint16Array(canvas.width+1);
        for(let x=20;x<canvas.width-20;x++) {
          const i=(y*canvas.width+x)*4,visibility=light[i];total++;
          const luminance=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255;
          if(visibility>=247) {
            sun++;sunL+=luminance;row[x+1]=1+Math.min(row[x],previous[x],previous[x+1]);maxSquare=Math.max(maxSquare,row[x+1]);
          } else if(visibility<=8){shade++;shadeL+=luminance;}
        }
        previous=row;
      }
      composition.push({time,sun:sun/total,shade:shade/total,penumbra:1-(sun+shade)/total,
        largestSunSquare:maxSquare/canvas.width,contrast:(sunL/sun)/(shadeL/shade),image:canvas.toDataURL().split(',')[1]});
    }
    const delta=(a,b)=>{let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>8)changed++;return changed;};
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const result={stats:renderer.stats,gpu:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),glError:gl.getError(),fixedDelta:delta(frames.still0.pixels,frames.still4.pixels),
      windDelta:delta(frames.still0.pixels,frames.wind4.pixels),sunDelta:delta(frames.hard.pixels,frames.sunMoved.pixels),
      birdDelta:delta(frames.birdOff.pixels,frames.birdPass.pixels),composition,aperture,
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
  assert.ok(report.aperture.apertureHard.peak>.9,'a point source passes directly through the opening');
  assert.ok(report.aperture.apertureHard.radius<4,'the point-source aperture lands at its true camera projection, without interpolated-ground drift');
  assert.ok(report.aperture.apertureFar.radius>report.aperture.apertureNear.radius*1.8,'the same small aperture projects a larger solar disk farther from the receiver');
  assert.ok(report.aperture.apertureFar.lit>report.aperture.apertureNear.lit*2,'the projected sunlight spreads through finite-source visibility');
  assert.ok(report.aperture.apertureFar.peak<report.aperture.apertureNear.peak,'the larger disk spreads the available aperture illumination');
  assert.ok(Math.abs(report.aperture.apertureFar.energy/report.aperture.apertureNear.energy-1)<.2,'spreading the solar image preserves integrated aperture illumination');
  for(const frame of report.composition) {
    // These are diagnostics, not artistic acceptance thresholds. Compare the
    // finished pencil composition and light-only view against their references.
    await writeFile(`${out}/composition-${frame.time}.png`,Buffer.from(frame.image,'base64'));delete frame.image;
  }
  for(const [name,frame] of Object.entries(report.frames)){await writeFile(`${out}/light-${name}.png`,Buffer.from(frame.image,'base64'));delete frame.image;}
  await writeFile(`${out}/lighting.json`,JSON.stringify(report,null,2)+'\n');assert.deepEqual(errors,[]);
  console.log('PASS: WebGL depth blockers, hard/soft sunlight, separation-dependent penumbrae, geometric wind, sun projection, bird shadows and deterministic held light.');
  console.log(JSON.stringify(report));
}finally{await browser?.close();server.kill();}
