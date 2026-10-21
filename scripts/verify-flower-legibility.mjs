// Inspect actual homepage-sized pigment, not only its abstract petal geometry.
// Review captures and metrics stay local; test:ink supplies the existing dev server.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const origin=process.env.INK_INTEGRATION_ORIGIN||'http://127.0.0.1:4355';
const output=new URL('../.verification/ink-garden/flowers/',import.meta.url);
const browserPath=process.env.BROWSER_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(browserPath?{executablePath:browserPath}:{}),args:['--mute-audio']});
const report=[];
try{
  for(const [mode,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});
    await page.goto(origin);
    const portal=page.locator('[data-audbhida-portal]');
    await portal.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('[data-audbhida-portal]')?.dataset.portalReady==='true');
    for(const seed of ['73F2','19BD','4F09']){
      const result=await page.evaluate(async seed=>{
        const {mountPortal}=await import('/src/lib/signal/preview.ts');
        const {createInkArtwork}=await import('/src/lib/signal/ink/artwork.ts');
        const {generatePhrase}=await import('/src/lib/signal/generator.ts');
        const {initialState}=await import('/src/lib/signal/store.ts');
        const {inkProjection}=await import('/src/lib/signal/ink/projection.ts');
        const {paintMark}=await import('/src/lib/signal/ink/pigment.js');
        const {blueSpring}=await import('/src/lib/signal/ink/palettes.js');
        const portal=mountPortal(document.querySelector('[data-audbhida-portal]'));
        portal.controller.suspend();portal.controller.freezeDrawing(true);
        window.__flowerReview?.dispose();
        const root=portal.root,canvas=root.querySelector('canvas'),art=createInkArtwork(seed,root);
        art.reset(seed);
        const state=initialState(seed),step=60/state.bpm/4;state.entropy=.75;
        for(let cycle=0;cycle<5;cycle++)for(const event of generatePhrase(state,Math.floor(cycle/3),cycle)){
          const at=(cycle*64+event.step)*step;
          if(at<=60)art.feed(event,null,at,state,`score:${cycle*64+event.step}:${event.id}`);
        }
        // Replay the real score, then settle its pigment at the real portal size.
        art.draw(canvas,null,64,true);
        const info=art.inspect(),box=canvas.getBoundingClientRect(),compact=matchMedia('(max-width:600px)').matches;
        const projection=inkProjection(box.width,box.height,compact),fit=projection.width/projection.fieldWidth;
        function raster(organ,shrink=1){
          const probe=document.createElement('canvas');probe.width=probe.height=160;
          const ctx=probe.getContext('2d',{willReadFrequently:true});
          const node=info.graph.nodes[organ.node],p=projection.point(node),q=projection.point({x:node.x+Math.cos(organ.angle),y:node.y+Math.sin(organ.angle)});
          ctx.setTransform(fit,0,0,fit,80,80);
          paintMark(ctx,{...organ,sourceId:`${seed}:${organ.id}`,x:0,y:0,angle:Math.atan2(q.y-p.y,q.x-p.x),length:organ.length*shrink,width:organ.width*shrink},1,blueSpring);
          const pixels=ctx.getImageData(0,0,160,160).data,radii=Array(72).fill(0);
          let left=160,right=0,top=160,bottom=0,area=0,outer=0;
          for(let y=0;y<160;y++)for(let x=0;x<160;x++){
            if(pixels[(y*160+x)*4+3]<16)continue;
            area++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
            const radius=Math.hypot(x+.5-80,y+.5-80);
            if(radius>3.5)outer++;
            const bin=Math.floor((Math.atan2(y+.5-80,x+.5-80)+Math.PI)/(Math.PI*2)*72)%72;
            radii[bin]=Math.max(radii[bin],radius);
          }
          const smoothed=radii.map((r,i)=>(radii[(i+71)%72]+r*2+radii[(i+1)%72])/4);
          const peaks=smoothed.filter((r,i)=>r>4&&r>smoothed[(i+69)%72]+.5&&r>=smoothed[(i+3)%72]+.5).length;
          return{color:organ.color,kind:organ.flowerKind,width:right-left+1,height:bottom-top+1,area,outer,peaks};
        }
        const flowers=info.organs.filter(o=>o.kind==='flower'&&[4,7,9].includes(o.node));
        const display=document.createElement('canvas');display.width=Math.round(box.width);display.height=Math.round(box.height);
        const displayCtx=display.getContext('2d',{willReadFrequently:true});displayCtx.drawImage(canvas,0,0,display.width,display.height);
        const displayPixels=displayCtx.getImageData(0,0,display.width,display.height).data;
        const visiblePigment=organ=>{
          const p=projection.point(info.graph.nodes[organ.node]),radius=organ.length*fit*.8;
          const rgb=organ.color.slice(1).match(/../g).map(v=>parseInt(v,16)),target=[248-rgb[0],247-rgb[1],245-rgb[2]],targetLength=Math.hypot(...target);
          let count=0;
          for(let y=Math.max(0,Math.floor(p.y-radius));y<Math.min(display.height,p.y+radius);y++)for(let x=Math.max(0,Math.floor(p.x-radius));x<Math.min(display.width,p.x+radius);x++){
            const index=(y*display.width+x)*4,delta=[248-displayPixels[index],247-displayPixels[index+1],245-displayPixels[index+2]],length=Math.hypot(...delta);
            if(length>8&&delta.reduce((sum,v,i)=>sum+v*target[i],0)/(length*targetLength)>.985)count++;
          }
          return count;
        };
        const metrics=flowers.map(o=>({...raster(o),visiblePigment:visiblePigment(o)})),negative=flowers.map(o=>raster(o,.5));
        // Keep the painted display for the local specimen screenshot, dispose buffers afterwards.
        window.__flowerReview=art;
        return{seed,box:{width:box.width,height:box.height},fit,metrics,negative};
      },seed);
      await portal.screenshot({path:fileURLToPath(new URL(`${mode}-${seed}.png`,output))});
      report.push({mode,...result});
      assert.equal(result.metrics.length,3,`${mode} ${seed}: all three named pigments flower in the real score`);
      // At the narrow portal this means an 18px head, ~270 pigmented pixels,
      // and several raster lobes. The same painter at half size must fail.
      const readable=flower=>Math.min(flower.width,flower.height)>=Math.ceil(68*result.fit)&&flower.area>=4000*result.fit**2&&flower.peaks>=3;
      for(const flower of result.metrics)assert.ok(readable(flower),`${mode} ${seed} ${flower.color}: petals must retain a visible raster footprint at homepage size: ${JSON.stringify(flower)}`);
      for(const flower of result.metrics)assert.ok(flower.visiblePigment>=2000*result.fit**2,`${mode} ${seed} ${flower.color}: the actual homepage Canvas must show the named pigment`);
      assert.ok(result.negative.every(flower=>!readable(flower)),`${mode} ${seed}: the same painter at dot size must fail the legibility guard`);
    }
    await page.close();
    const plain=await browser.newPage({viewport,deviceScaleFactor:1,javaScriptEnabled:false});
    await plain.goto(origin);
    const fallback=plain.locator('[data-audbhida-portal]');await fallback.scrollIntoViewIfNeeded();
    await plain.waitForFunction(()=>{const img=document.querySelector('[data-audbhida-portal] .static-print img');return img?.complete&&img.naturalWidth===600;});
    await fallback.screenshot({path:fileURLToPath(new URL(`${mode}-fallback.png`,output))});
    await plain.close();
  }
  await writeFile(new URL('metrics.json',output),JSON.stringify(report,null,2)+'\n');
  console.log('Flower legibility passed: three pigments, three seeds, desktop/mobile homepage-size rasters; undersized negative controls rejected.');
}finally{await browser.close();}
