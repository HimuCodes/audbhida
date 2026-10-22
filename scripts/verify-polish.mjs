import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';

// Use a caller-owned server: never compete with the release checks or stop
// the review server the owner deliberately leaves running for Himu.
const origin=(process.env.PREVIEW_URL||'http://127.0.0.1:4351').replace(/\/$/,'');
const captureIndex=process.argv.indexOf('--capture');
const captureOnly=captureIndex!==-1;
const phase=captureOnly?process.argv[captureIndex+1]:'after';
assert.ok(['before','after'].includes(phase),'--capture takes before or after');
const output=path.resolve('.verification/motion-focus',phase);
const report={origin,phase,checks:[],layouts:[],errors:[]};
const widths=[320,390,650,760,1024,1280,1440];
let browser;
const check=(name,value,detail)=>{assert.ok(value,name);report.checks.push({name,...(detail===undefined?{}:{detail})});};
const ready=async page=>{await page.waitForLoadState('domcontentloaded');await page.evaluate(()=>document.fonts.ready);};
const fits=async(page,label)=>check(`${label} has no horizontal overflow`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
const waitClosed=async(page,kind)=>{
  await page.waitForFunction(kind=>kind==='audbhida'
    ? !document.body.dataset.audbhidaOpen&&(!document.querySelector('[data-audbhida]')||document.querySelector('[data-audbhida]').hidden)
    : !document.querySelector('[data-memory-overlay]')&&!document.body.dataset.memoryOpen,kind);
};
const watch=page=>page.on('pageerror',error=>report.errors.push(error.message));
const inspectLayout=page=>page.evaluate(()=>{
  const read=selector=>{const el=document.querySelector(selector),s=getComputedStyle(el),r=el.getBoundingClientRect();return {font:parseFloat(s.fontSize),line:parseFloat(s.lineHeight),tracking:s.letterSpacing,left:r.left,top:r.top,width:r.width,height:r.height};};
  const headline=document.querySelector('.home-intro h1'),textBounds=[];
  for(const node of headline.childNodes)if(node.nodeType===Node.TEXT_NODE&&node.textContent.trim()){
    const range=document.createRange();range.selectNodeContents(node);for(const r of range.getClientRects())textBounds.push({left:r.left,right:r.right,top:r.top,bottom:r.bottom});
  }
  return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,paper:getComputedStyle(document.body).backgroundColor,greeting:read('.intro-copy>.eyebrow'),headline:read('.home-intro h1'),lately:read('.lately h2'),body:read('.about-fragment>p:not(.eyebrow)'),textBounds};
});

async function captureLayouts(){
  for(const width of widths){
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
    const page=await context.newPage();watch(page);await page.goto(origin);await ready(page);
    const layout=await inspectLayout(page);report.layouts.push(layout);
    await page.screenshot({path:path.join(output,`home-${width}.png`),fullPage:width===390||width===1280});
    await fits(page,`Home ${width}px`);
    check(`Home ${width}px headline text fits its column`,layout.textBounds.every(r=>r.left>=layout.headline.left-1&&r.right<=layout.headline.left+layout.headline.width+1),layout);
    if(!captureOnly)check(`Home ${width}px uses approved neutral paper`,layout.paper==='rgb(251, 251, 251)');
    await context.close();
  }
  // Text-only scaling checks a different failure mode from narrow viewports:
  // user-chosen larger text must not clip behind fixed header/artwork boxes.
  const text=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});watch(text);
  await text.goto(origin);await ready(text);await text.addStyleTag({content:'html{font-size:200%!important}'});
  await fits(text,'Home 200% text scaling');
  report.layouts.push({mode:'200% text scaling',...await inspectLayout(text)});
  await text.screenshot({path:path.join(output,'home-text-200-percent.png'),fullPage:true});await text.close();
  const fallback=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});watch(fallback);
  await fallback.route(/\.woff2(?:[?#]|$)/,route=>route.abort());await fallback.goto(origin);await ready(fallback);
  await fits(fallback,'Home with unavailable fonts');
  check('Unavailable fonts retain a visible headline',await fallback.locator('.home-intro h1').isVisible());
  report.layouts.push({mode:'font fallback',...await inspectLayout(fallback)});
  await fallback.screenshot({path:path.join(output,'home-font-fallback.png'),fullPage:true});await fallback.close();
}

async function ordinaryUI(){
  const page=await browser.newPage({viewport:{width:1280,height:900}});watch(page);await page.goto(origin);await ready(page);
  check('Viewport softness has two bounded, non-interactive edges',await page.locator('.viewport-softness').evaluateAll(edges=>edges.length===2&&edges.every(el=>getComputedStyle(el).pointerEvents==='none'&&el.getBoundingClientRect().height<=100)));
  const summary=page.locator('.utility>summary');await summary.focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelector('.utility').open);
  check('Utility menu keeps the reading layer sharp',await page.locator('.page').evaluate(el=>['none','blur(0px)'].includes(getComputedStyle(el).filter)));
  check('Utility menu leaves other navigation labels sharp',await page.locator('.nav-links>a').evaluateAll(links=>links.every(el=>['none','blur(0px)'].includes(getComputedStyle(el).filter)&&Number(getComputedStyle(el).opacity)>.9)));
  await page.screenshot({path:path.join(output,'utility-open.png')});
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.utility').open);
  check('Utility Escape returns focus to its summary',await summary.evaluate(el=>el===document.activeElement));
  await summary.click();await page.locator('.home-intro h1').click();await page.waitForFunction(()=>!document.querySelector('.utility').open);
  check('Utility outside click closes its disclosure',true);
  await page.locator('.continue').focus();await page.keyboard.press('Enter');check('Home hash navigation remains native',new URL(page.url()).hash==='#transmissions');
  await page.evaluate(()=>document.documentElement.dataset.polishDocument='original');
  await page.locator('.site-nav a[href="/notes/"]').click();await page.waitForURL(origin+'/notes/');await ready(page);
  check('Ordinary navigation creates a document rather than an SPA swap',await page.evaluate(()=>document.documentElement.dataset.polishDocument)!=='original');
  await page.goBack();await page.waitForURL(origin+'/#transmissions');
  await page.goto(origin+'/about/');const about=page.locator('.about-more');await about.locator('summary').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelector('.about-more').open);
  // The disclosure reveals itself over 220ms; wait for the revealed text.
  await about.getByText(/Himanshu is what's on paper/).waitFor({state:'visible',timeout:4000});
  check('About disclosure exposes its real content',await about.getByText(/Himanshu is what's on paper/).isVisible());
  await about.locator('summary').press('Enter');await page.waitForFunction(()=>!document.querySelector('.about-more').open);
  await page.goto(origin+'/drawer/#afters');await page.waitForFunction(()=>document.querySelector('#afters').open);
  check('Drawer hash opens its object after disclosure enhancement',true);
  await page.close();

  const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});watch(reduced);await reduced.goto(origin);await ready(reduced);
  await reduced.locator('.utility>summary').click();await reduced.waitForFunction(()=>document.querySelector('.utility').open);
  check('Reduced motion opens utility without a running transition',await reduced.locator('.utility-menu').evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState!=='running')));
  await reduced.keyboard.press('Escape');await reduced.waitForFunction(()=>!document.querySelector('.utility').open);await reduced.close();

  const plain=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});watch(plain);
  for(const route of ['/','/about/','/drawer/','/notes/']){await plain.goto(origin+route);check(`${route} keeps visible no-JS content`,await plain.locator('h1').isVisible());await fits(plain,`${route} without JavaScript`);}
  await plain.goto(origin+'/about/');await plain.locator('.about-more summary').click();
  // The reveal is a native transition, so the text settles a moment later.
  await plain.getByText(/Himanshu is what's on paper/).waitFor({state:'visible',timeout:4000});
  check('No-JS About disclosure remains native',await plain.getByText(/Himanshu is what's on paper/).isVisible());await plain.close();
}

async function installTransitionProbe(page){
  await page.addInitScript(()=>{
    window.polishProbe={returns:[],contexts:[],gestures:[],starts:[],sources:new Map(),drawsWhileExiting:0,orphanDraws:0,pauseReturns:true};
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(keyframes,options){
      const animation=animate.call(this,keyframes,options);
      if(options?.duration===360&&(this.matches('[data-instrument]')||this.classList.contains('memory-overlay-frame'))){
        window.polishProbe.returns.push(animation);if(window.polishProbe.pauseReturns)animation.pause();
      }
      return animation;
    };
    const Context=window.AudioContext;
    window.AudioContext=new Proxy(Context,{construct(target,args){const context=Reflect.construct(target,args);window.polishProbe.contexts.push(context);window.polishProbe.gestures.push(navigator.userActivation.isActive);return context;}});
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){window.polishProbe.starts.push({stage:document.querySelector('[data-audbhida]')?.dataset.stage,at:performance.now()});window.polishProbe.sources.set(this,{context:this.context,stopAt:Infinity});this.addEventListener('ended',()=>window.polishProbe.sources.delete(this),{once:true});return start.apply(this,args);};
    const stop=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop=function(when){const voice=window.polishProbe.sources.get(this);if(voice)voice.stopAt=when??this.context.currentTime;return stop.call(this,when);};
    for(const name of ['fillRect','clearRect','drawImage']){const draw=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){if(this.canvas.closest('[data-audbhida][data-stage="exiting"]'))window.polishProbe.drawsWhileExiting++;return draw.apply(this,args);};}
    for(const name of ['drawArrays','drawElements']){const draw=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...args){if(this.canvas.closest('[data-memory-study]')&&!this.canvas.isConnected)window.polishProbe.orphanDraws++;return draw.apply(this,args);};}
  });
}

async function prepareStudy(kind,options={}){
  const page=await browser.newPage({viewport:{width:1280,height:900},...options});watch(page);await installTransitionProbe(page);
  await page.goto(origin+'/lab/');await ready(page);
  const source=page.locator(kind==='audbhida'?'[data-audbhida-portal]':'[data-memory-preview]');await source.scrollIntoViewIfNeeded();
  if(kind==='audbhida')await page.waitForSelector('[data-portal-ready]');
  await source.focus();
  const previous=await source.evaluate(el=>{window.polishSource=el;window.polishCanvas=el.querySelector('canvas');window.polishBackground=[...document.body.children].filter(el=>el instanceof HTMLElement).map(el=>({el,inert:el.inert}));return {url:location.href,scroll:scrollY,title:document.title,seed:el.dataset.seed};});
  await source.press('Enter');
  await page.waitForSelector(kind==='audbhida'?'[data-audbhida][data-stage="open"]':'[data-memory-overlay][data-stage="open"]');
  if(kind==='audbhida'){
    await page.waitForFunction(()=>window.polishProbe.contexts.some(context=>context.state==='running'));
    await page.waitForFunction(()=>window.polishProbe.starts.length>0);
    check('Audbhida prepares exactly one trusted audio context',await page.evaluate(()=>window.polishProbe.contexts.length===1&&window.polishProbe.gestures.every(Boolean)));
  }
  if(kind==='memory')await page.waitForSelector('[data-memory-overlay] [data-memory-study][data-ready]');
  if(kind==='memory')await page.evaluate(()=>{
    window.polishMemoryRoot=document.querySelector('[data-memory-overlay] [data-memory-study]');
    window.polishMemoryContext=window.polishMemoryRoot.querySelector('canvas').getContext('webgl2');
  });
  return {page,source,previous};
}

async function assertRestored(page,source,previous,kind){
  await waitClosed(page,kind);await page.waitForURL(previous.url);
  check(`${kind} restores source focus`,await source.evaluate(el=>el===document.activeElement));
  check(`${kind} restores source scroll`,Math.abs(await page.evaluate(()=>scrollY)-previous.scroll)<3);
  check(`${kind} restores source title`,await page.title()===previous.title);
  check(`${kind} restores the original background inert states`,await page.evaluate(()=>window.polishBackground.every(({el,inert})=>el.inert===inert)));
  check(`${kind} clears page animation effects`,await page.locator('.page').evaluate(el=>el.getAnimations().length===0));
  if(kind==='audbhida')check('Audbhida returns the original Canvas',await source.evaluate(el=>el.querySelector('canvas')===window.polishCanvas));
  if(kind==='memory'){
    await page.waitForFunction(()=>!window.polishMemoryContext||window.polishMemoryContext.isContextLost());
    check('Memory releases its owned renderer and WebGL context',await page.evaluate(()=>!window.polishMemoryRoot.dataset.memoryMounted&&(!window.polishMemoryContext||window.polishMemoryContext.isContextLost())));
  }
  await page.waitForTimeout(100);
  check(`${kind} leaves no orphan Memory drawing`,await page.evaluate(()=>window.polishProbe.orphanDraws===0));
}

async function returnJourneys(){
  for(const kind of ['audbhida','memory']){
    const {page,source,previous}=await prepareStudy(kind);
    const exit=kind==='audbhida'?'[data-audbhida-exit]':'[data-memory-close]';
    await page.locator(exit).click();
    await page.waitForSelector(kind==='audbhida'?'[data-audbhida][data-stage="exiting"]':'[data-memory-overlay][data-stage="exiting"]');
    check(`${kind} retains its actual study during return`,await page.locator(kind==='audbhida'?'[data-audbhida] canvas':'[data-memory-overlay] canvas').count()===1);
    if(kind==='audbhida'){
      // The shared context deliberately remains reusable. Verify cancellation
      // of its actual source nodes, including voices scheduled into lookahead.
      await page.waitForFunction(()=>[...window.polishProbe.sources.values()].every(voice=>voice.stopAt<=voice.context.currentTime+.06));
      check('Audbhida stops audio before visual return completes',true);
      const draws=await page.evaluate(()=>window.polishProbe.drawsWhileExiting);await page.waitForTimeout(80);
      check('Audbhida freezes Canvas drawing through the return',await page.evaluate(()=>window.polishProbe.drawsWhileExiting)===draws);
      check('Audbhida starts no new voices while exiting',await page.evaluate(()=>!window.polishProbe.starts.some(voice=>voice.stage==='exiting')));
    }
    await page.evaluate(()=>window.polishProbe.returns.forEach(animation=>{animation.currentTime=180;}));
    await page.screenshot({path:path.join(output,`${kind}-return-midpoint.png`)});
    await page.evaluate(()=>window.polishProbe.returns.forEach(animation=>animation.finish()));
    await assertRestored(page,source,previous,kind);
    await page.goForward();await page.waitForSelector(kind==='audbhida'?'[data-audbhida][data-stage="open"]':'[data-memory-overlay][data-stage="open"]');
    check(`${kind} Forward recreates only one immersive root`,await page.locator(kind==='audbhida'?'[data-audbhida]:not([hidden])':'[data-memory-overlay]').count()===1);
    await page.evaluate(()=>{window.polishProbe.pauseReturns=false;});await page.keyboard.press('Escape');await assertRestored(page,source,previous,kind);await page.close();

    const rapid=await prepareStudy(kind);await rapid.page.goBack();
    await rapid.page.waitForSelector(kind==='audbhida'?'[data-audbhida][data-stage="exiting"]':'[data-memory-overlay][data-stage="exiting"]');
    await rapid.page.goForward();await rapid.page.waitForSelector(kind==='audbhida'?'[data-audbhida][data-stage="open"]':'[data-memory-overlay][data-stage="open"]');
    await rapid.page.evaluate(()=>{for(const a of window.polishProbe.returns)if(a.playState!=='finished'&&a.playState!=='idle')a.finish();window.polishProbe.pauseReturns=false;});
    await rapid.page.waitForTimeout(100);
    check(`${kind} rapid Forward survives the old return callback`,await rapid.page.locator(kind==='audbhida'?'[data-audbhida][data-stage="open"]':'[data-memory-overlay][data-stage="open"]').count()===1);
    await rapid.page.keyboard.press('Escape');await assertRestored(rapid.page,rapid.source,rapid.previous,kind);await rapid.page.close();

    const resized=await prepareStudy(kind);await resized.page.keyboard.press('Escape');
    await resized.page.waitForSelector(kind==='audbhida'?'[data-audbhida][data-stage="exiting"]':'[data-memory-overlay][data-stage="exiting"]');
    await resized.page.setViewportSize({width:760,height:650});
    await resized.page.evaluate(()=>{for(const a of window.polishProbe.returns)if(a.playState!=='idle'&&a.playState!=='finished')a.finish();});
    await waitClosed(resized.page,kind);await fits(resized.page,`${kind} return after viewport resize`);
    check(`${kind} resize restores source focus`,await resized.source.evaluate(el=>el===document.activeElement));await resized.page.close();
  }
}

const openStage=kind=>kind==='audbhida'?'[data-audbhida][data-stage="open"]':'[data-memory-overlay][data-stage="open"]';
const enteringStage=kind=>kind==='audbhida'?'[data-audbhida][data-stage="entering"]':'[data-memory-overlay][data-stage="entering"]';
const exitControl=kind=>kind==='audbhida'?'[data-audbhida-exit]':'[data-memory-close]';
const sourceControl=kind=>kind==='audbhida'?'[data-audbhida-portal]':'[data-memory-preview]';

async function studyPage(kind,options={}){
  const page=await browser.newPage({viewport:{width:1280,height:900},...options});watch(page);
  await page.goto(origin+'/lab/');await ready(page);
  const source=page.locator(sourceControl(kind));await source.scrollIntoViewIfNeeded();
  if(kind==='audbhida')await page.waitForSelector('[data-portal-ready]');
  return {page,source};
}

async function interruptedLoading(kind){
  const page=await browser.newPage({viewport:{width:1280,height:900}});watch(page);
  // Hold the study's own document so the opening is still loading.
  await page.route(url=>url.pathname.startsWith('/signal/')||url.pathname.startsWith('/lab/memory-study/'),async route=>{
    await new Promise(resolve=>setTimeout(resolve,kind==='audbhida'?900:0));
    if(kind==='memory')await route.abort('failed');else await route.continue().catch(()=>{});
  });
  await page.goto(origin+'/lab/');await ready(page);
  const source=page.locator(sourceControl(kind));await source.scrollIntoViewIfNeeded();
  if(kind==='audbhida')await page.waitForSelector('[data-portal-ready]');
  await source.focus();await source.press('Enter');
  await page.waitForTimeout(kind==='audbhida'?250:120);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(kind==='audbhida'?1400:600);
  check(`${kind} keeps no study after a cancelled opening`,await page.evaluate(kind=>kind==='audbhida'
    ? !document.querySelector('[data-audbhida]:not([hidden])')
    : !document.querySelector('[data-memory-overlay]'),kind));
  check(`${kind} leaves the page interactive after a cancelled opening`,await page.evaluate(()=>[...document.body.children].every(element=>!(element instanceof HTMLElement)||!element.inert)));
  if(kind==='audbhida'){
    check(`${kind} keeps the visitor on the page after a cancelled opening`,new URL(page.url()).pathname==='/lab/');
    // The cancelled visit must release its claim: a second study still opens.
    await source.press('Enter');
    await page.waitForSelector(openStage(kind),{timeout:8000});
    check(`${kind} releases the page for the next study`,await page.locator('[data-audbhida] canvas').count()===1);
    await page.keyboard.press('Escape');await waitClosed(page,kind);
  }else{
    await page.waitForURL(origin+'/lab/').catch(()=>{});
    check(`${kind} keeps the visitor on the page after a cancelled opening`,new URL(page.url()).pathname==='/lab/');
  }
  await page.close();
}

async function interruptedEntry(kind){
  const {page,source}=await studyPage(kind);
  const before=await source.evaluate(element=>({scroll:scrollY,title:document.title}));
  await source.focus();await source.press('Enter');
  await page.waitForSelector(enteringStage(kind));
  await page.keyboard.press('Escape');
  await waitClosed(page,kind);
  await page.waitForTimeout(600);
  check(`${kind} returns from an interrupted opening`,await source.evaluate(element=>element===document.activeElement));
  check(`${kind} restores the scroll after an interrupted opening`,Math.abs(await page.evaluate(()=>scrollY)-before.scroll)<3);
  check(`${kind} restores the title after an interrupted opening`,await page.title()===before.title);
  check(`${kind} leaves the page interactive after an interrupted opening`,await page.evaluate(()=>[...document.body.children].every(element=>!(element instanceof HTMLElement)||!element.inert)));
  await page.close();
}

async function repeatedClose(kind){
  const {page,source}=await studyPage(kind);
  await source.focus();await source.press('Enter');
  await page.waitForSelector(openStage(kind));
  await page.locator(exitControl(kind)).click();
  // Every further request during the return has to be ignored.
  await page.keyboard.press('Escape');
  await page.evaluate(kind=>document.querySelector(kind==='audbhida'?'[data-audbhida-exit]':'[data-memory-close]')?.click(),kind);
  await waitClosed(page,kind);
  await page.waitForURL(origin+'/lab/').catch(()=>{});
  check(`${kind} traverses history once for repeated close requests`,new URL(page.url()).pathname==='/lab/');
  check(`${kind} returns focus after repeated close requests`,await source.evaluate(element=>element===document.activeElement));
  check(`${kind} leaves the page interactive after repeated close requests`,await page.evaluate(()=>[...document.body.children].every(element=>!(element instanceof HTMLElement)||!element.inert)));
  await page.close();
}

async function disconnectedTarget(kind){
  const {page,source}=await studyPage(kind);
  await source.focus();await source.press('Enter');
  await page.waitForSelector(openStage(kind));
  await source.evaluate(element=>element.remove());
  await page.keyboard.press('Escape');
  await waitClosed(page,kind);
  await page.waitForTimeout(400);
  check(`${kind} returns from a disconnected source`,await page.evaluate(()=>document.querySelector('.page')?.getAnimations().length===0));
  check(`${kind} leaves no study after a disconnected source`,await page.evaluate(kind=>kind==='audbhida'
    ? !document.querySelector('[data-audbhida]:not([hidden])')
    : !document.querySelector('[data-memory-overlay]'),kind));
  await page.close();
}

async function directEntry(){
  const page=await browser.newPage({viewport:{width:1280,height:900}});watch(page);
  await page.goto(origin+'/signal/');await ready(page);
  check('A direct Audbhida entry shows the study',await page.locator('[data-audbhida]').isVisible());
  await page.keyboard.press('Escape');
  await page.waitForURL(origin+'/',{timeout:8000}).catch(()=>{});
  check('A direct Audbhida entry returns home',new URL(page.url()).pathname==='/');
  await page.close();
}

async function hiddenTab(){
  const {page}=await studyPage('audbhida');
  const frames=()=>page.evaluate(()=>Number(document.querySelector('[data-audbhida-portal] [data-instrument]')?.dataset.renderCount??0));
  const before=await frames();
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForTimeout(300);
  const hidden=await frames();
  await page.waitForTimeout(400);
  check('A hidden tab stops drawing the portal',await frames()===hidden,{before,hidden});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForTimeout(700);
  check('A returning tab resumes the same portal',await frames()>hidden,{hidden,resumed:await frames()});
  await page.close();
}

async function cachedJourney(){
  // The browser cache is part of the real lifecycle, so it is enabled here.
  const cached=await chromium.launch({headless:true,ignoreDefaultArgs:['--disable-back-forward-cache'],args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  try{
    const page=await cached.newPage({viewport:{width:1280,height:900}});page.on('pageerror',error=>report.errors.push(error.message));
    await page.goto(origin+'/lab/');await ready(page);
    await page.waitForSelector('[data-portal-ready]');
    await page.evaluate(()=>{window.polishCache='kept';});
    await page.locator('.site-nav a[href="/notes/"]').click();
    await page.waitForURL(origin+'/notes/');await ready(page);
    // A restored page never fires "load" again, so the traversal is driven by history.
    await page.evaluate(()=>history.back());
    await page.waitForFunction(url=>location.href===url,origin+'/lab/',{timeout:15000});
    await page.evaluate(()=>document.fonts.ready).catch(()=>{});
    const restored=await page.evaluate(()=>window.polishCache==='kept');
    if(restored){
      const frames=await page.evaluate(async()=>{const root=document.querySelector('[data-audbhida-portal] [data-instrument]');const first=Number(root?.dataset.renderCount??0);await new Promise(resolve=>setTimeout(resolve,700));return Number(root?.dataset.renderCount??0)-first;});
      check('A cached portal keeps its living organism',frames>0,{frames});
      await page.locator('[data-audbhida-portal]').click();
      await page.waitForSelector('[data-audbhida][data-stage="open"]',{timeout:8000});
      check('A cached portal still opens Audbhida',await page.locator('[data-audbhida] canvas').count()===1);
      await page.keyboard.press('Escape');await waitClosed(page,'audbhida');
    }else{
      // Without the cache the page simply reloads; the portal must still live.
      await page.waitForSelector('[data-portal-ready]');
      const frames=await page.evaluate(async()=>{const root=document.querySelector('[data-audbhida-portal] [data-instrument]');const first=Number(root?.dataset.renderCount??0);await new Promise(resolve=>setTimeout(resolve,700));return Number(root?.dataset.renderCount??0)-first;});
      check('A reloaded portal keeps its living organism',frames>0,{frames});
    }
    await page.close();
  }finally{await cached.close();}
}

async function edgeJourneys(){
  for(const kind of ['audbhida','memory']){
    await interruptedLoading(kind);
    await interruptedEntry(kind);
    await repeatedClose(kind);
    await disconnectedTarget(kind);
  }
  await directEntry();
  await hiddenTab();
  await cachedJourney();
}

try{
  await mkdir(output,{recursive:true});
  const response=await fetch(origin,{signal:AbortSignal.timeout(10000)});assert.ok(response.ok,`caller-owned server responds at ${origin}`);
  browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  await captureLayouts();
  if(!captureOnly){await ordinaryUI();await returnJourneys();await edgeJourneys();check('No uncaught page errors',report.errors.length===0,report.errors);}
  console.log(`${captureOnly?'Captured':'PASS'} ${phase} motion/focus: ${report.checks.length} checks; evidence ${output}`);
}catch(error){report.failure=error.stack;throw error;}
finally{await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();}
