import assert from 'node:assert/strict';

// Shared lifecycle assertions, reused by shipping smoke and full diagnostics.
// Pause the real return so browser speed cannot hide an intermediate failure.
export async function verifyImmersiveReturn(browser, origin, kind, {full=false}={}) {
  const aud=kind==='audbhida', errors=[];
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.on('pageerror',error=>errors.push(error.message));
  const source=page.locator(aud?'[data-audbhida-portal]':'[data-memory-preview]');
  const stage=value=>aud?'[data-audbhida][data-stage="'+value+'"]':'[data-memory-overlay][data-stage="'+value+'"]';
  const closed=()=>page.waitForFunction(aud=>aud
    ? !document.body.dataset.audbhidaOpen&&document.querySelector('[data-audbhida]')?.hidden!==false
    : !document.querySelector('[data-memory-overlay]')&&!document.body.dataset.memoryOpen,aud);
  try {
    await page.addInitScript(()=>{
      window.returnProbe={animations:[],sources:new Map(),exitStarts:0,exitDraws:0};
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(frames,options){
        const animation=animate.call(this,frames,options);
        if(options?.duration===360&&(this.matches('[data-instrument]')||this.classList.contains('memory-overlay-frame'))){animation.pause();window.returnProbe.animations.push(animation);}
        return animation;
      };
      const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
      AudioBufferSourceNode.prototype.start=function(...args){
        window.returnProbe.sources.set(this,{context:this.context,stopAt:Infinity});
        this.addEventListener('ended',()=>window.returnProbe.sources.delete(this),{once:true});
        if(document.querySelector('[data-audbhida]')?.dataset.stage==='exiting')window.returnProbe.exitStarts++;
        return start.apply(this,args);
      };
      AudioBufferSourceNode.prototype.stop=function(when){const voice=window.returnProbe.sources.get(this);if(voice)voice.stopAt=when??this.context.currentTime;return stop.call(this,when);};
      const fill=CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect=function(...args){if(this.canvas.closest('[data-audbhida][data-stage="exiting"]'))window.returnProbe.exitDraws++;return fill.apply(this,args);};
    });
    await page.goto(origin+'/lab/');await source.scrollIntoViewIfNeeded();await source.focus();
    if(aud)await page.waitForSelector('[data-portal-ready]');
    const original=await source.evaluate(element=>{
      window.returnCanvas=element.querySelector('canvas');
      window.returnInert=[...document.body.children].filter(el=>el instanceof HTMLElement).map(el=>({el,inert:el.inert}));
      return {scroll:scrollY,title:document.title};
    });
    await source.press('Enter');await page.waitForSelector(stage('open'));
    if(aud)await page.waitForFunction(()=>window.returnProbe.sources.size>0);
    else await page.waitForSelector('[data-memory-overlay] [data-ready="1"]');
    await page.evaluate(aud=>{window.returnStudy=document.querySelector(aud?'[data-audbhida] canvas':'[data-memory-overlay] canvas');if(!aud)window.returnGL=window.returnStudy.getContext('webgl2');},aud);
    await page.keyboard.press('Escape');await page.waitForSelector(stage('exiting'));
    assert.ok(await page.evaluate(()=>window.returnStudy.isConnected),kind+' retains its actual Canvas during return');
    if(aud){
      await page.waitForFunction(()=>[...window.returnProbe.sources.values()].every(voice=>voice.stopAt<=voice.context.currentTime+.06));
      assert.equal(await page.evaluate(()=>window.returnProbe.exitStarts),0,'no voice starts during return');
      const draws=await page.evaluate(()=>window.returnProbe.exitDraws);await page.waitForTimeout(80);
      assert.equal(await page.evaluate(()=>window.returnProbe.exitDraws),draws,'Canvas drawing stays frozen during return');
    }
    // Ignore repeated close requests, then let Forward win over the paused return.
    await page.keyboard.press('Escape');await page.waitForURL(origin+'/lab/');
    await page.goForward();await page.waitForSelector(stage('open'));
    await page.evaluate(()=>window.returnProbe.animations.forEach(a=>{if(a.playState!=='idle'&&a.playState!=='finished')a.finish();}));
    assert.equal(await page.locator(stage('open')).count(),1,kind+' old return cannot remove a Forward visit');
    if(!aud)await page.waitForSelector('[data-memory-overlay] [data-ready="1"]');
    await page.evaluate(aud=>{if(!aud)window.returnGL=document.querySelector('[data-memory-overlay] canvas').getContext('webgl2');},aud);
    await page.keyboard.press('Escape');await page.waitForSelector(stage('exiting'));
    await page.evaluate(()=>window.returnProbe.animations.forEach(a=>{if(a.playState!=='idle'&&a.playState!=='finished')a.finish();}));
    await closed();await page.waitForURL(origin+'/lab/');
    assert.equal(await page.title(),original.title);
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-original.scroll)<3,kind+' restores scroll');
    assert.ok(await source.evaluate(el=>document.activeElement===el),kind+' restores focus');
    assert.ok(await page.evaluate(()=>window.returnInert.every(({el,inert})=>el.inert===inert)),kind+' restores prior inert states');
    assert.equal(await page.locator('.page').evaluate(el=>el.getAnimations().length),0,'page fade is cleaned up');
    if(aud){
      assert.ok(await source.evaluate(el=>el.querySelector('canvas')===window.returnCanvas),'original portal Canvas survives');
      // Cache admission varies by browser. Exercise the application's retained
      // page lifecycle directly, without requiring BFCache as a release gate.
      await page.evaluate(()=>{
        window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
        Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));
      });
      const frames=()=>source.locator('[data-instrument]').evaluate(el=>Number(el.dataset.renderCount));
      const hidden=await frames();await page.waitForTimeout(150);assert.equal(await frames(),hidden,'hidden portal stops drawing');
      await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
      await page.waitForFunction(hidden=>Number(document.querySelector('[data-audbhida-portal] [data-instrument]').dataset.renderCount)>hidden,hidden);
      assert.ok(await source.evaluate(el=>el.querySelector('canvas')===window.returnCanvas),'cached and returning tab retains its Canvas');
    }else await page.waitForFunction(()=>window.returnGL.isContextLost());
    if(full){
      for(const change of ['resize','disconnect']){
        await source.press('Enter');await page.waitForSelector(stage('open'));
        if(change==='disconnect')await source.evaluate(el=>el.remove());
        await page.keyboard.press('Escape');
        if(change==='resize'){
          await page.waitForSelector(stage('exiting'));await page.setViewportSize({width:760,height:650});
          await page.evaluate(()=>window.returnProbe.animations.forEach(a=>{if(a.playState!=='idle'&&a.playState!=='finished')a.finish();}));
        }
        await closed();await page.waitForURL(origin+'/lab/');
        assert.equal(await page.locator('.page').evaluate(el=>el.getAnimations().length),0,change+' cleans up the return');
        assert.ok(await page.evaluate(()=>!document.querySelector('.page').inert),change+' leaves the page interactive');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS '+kind+' return: live Canvas, audio stop, rapid Forward, repeated close, focus/scroll/inert restoration'+(full?', resize and removed target':''));
  } finally {await page.close();}
}
