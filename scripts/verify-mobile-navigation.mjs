import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';

const origin='http://127.0.0.1:4398',out='.verification/mobile-navigation';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4398'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const ready=async()=>{await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-page-transition'));await page.waitForTimeout(150);};
  for(const width of [320,360,390,430,768,1440]){
    await page.setViewportSize({width,height:844});
    await page.goto(origin+'/notes/');await ready();
    const poems=await page.locator('.poem-entry a').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
    if(width<=650){
      const targets=await page.locator('.brand,.nav-links>a,.utility>summary').evaluateAll(els=>els.map(el=>({name:el.textContent.trim(),x:el.getBoundingClientRect().x,y:el.getBoundingClientRect().y,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})));
      assert.equal(targets.length,7); // Header six, plus the footer's home mark.
      for(const box of targets) assert.ok(box.w>=44&&box.h>=44,JSON.stringify({width,...box}));
      const header=targets.slice(0,6);
      for(let i=1;i<header.length;i++)assert.ok(header[i].x>=header[i-1].x+header[i-1].w,'tap targets do not overlap');
      await page.locator('.utility>summary').click();
      const menu=await page.locator('.utility-menu').boundingBox();
      assert.ok(menu.x>=0&&menu.x+menu.width<=width,'utility menu stays on screen');
      await page.screenshot({path:out+'/after-menu-'+width+'.png'});
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.utility').evaluate(el=>el.open),false);
    }
    for(const route of [poems[0],poems[1],poems.at(-1),'/made/cablescope/','/made/nirvanagni/','/made/slipper-zero/']){
      await page.goto(origin+route);await ready();
      const nav=page.locator('.collection-nav');
      const links=await nav.locator('a').evaluateAll(els=>els.map(el=>({href:el.getAttribute('href'),label:el.getAttribute('aria-label')||el.textContent.trim(),rect:{x:el.getBoundingClientRect().x,y:el.getBoundingClientRect().y,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height},border:getComputedStyle(el).borderBottomWidth})));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' fits '+width);
      for(const link of links){assert.ok(link.rect.w>=44&&link.rect.h>=44,JSON.stringify(link));assert.equal(link.border,'0px','no full-width link dividers');}
      if(width<=650){
        assert.ok((await nav.boundingBox()).height<=60,'collection navigation remains one compact row');
        assert.ok(links.every(link=>Math.abs(link.rect.y-links[0].rect.y)<1),'links share a row');
      }
      const back=nav.locator('a').filter({hasText:route.startsWith('/notes/')?'all poems':'made'}).first();
      await page.keyboard.press("Tab");
      await back.focus();
      assert.ok(await back.evaluate(el=>el.matches(':focus-visible')));
      if(width===390){
        await page.evaluate(()=>document.activeElement?.blur());
        await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(600);
        await page.screenshot({path:out+'/after-'+route.split('/')[2]+'.png'});
      }
    }
    await page.goto(origin+'/notes/#poems-title');await ready();
    const heading=await page.locator('#poems-title').boundingBox();
    assert.ok(heading.y>=844*.12-2,'legacy poem anchor lands in the clear field');
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto(origin+'/notes/dimensions-of-love/');await ready();
  await page.getByRole('navigation',{name:'Poem navigation'}).getByRole('link',{name:/Next poem:/}).click();
  await page.waitForURL('**/notes/drown-in-you/');await ready();
  await page.goBack();await ready();
  assert.ok(page.url().endsWith('/notes/dimensions-of-love/'));
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:844}});
  await plain.goto(origin+'/notes/dimensions-of-love/');
  const index=plain.getByRole('navigation',{name:'Poem navigation'}).getByRole('link',{name:'all poems',exact:true});
  await index.click();assert.ok(plain.url().endsWith('/notes/#poems'));await plain.close();
  assert.deepEqual(errors,[]);
  console.log('PASS: mobile header targets, compact collection rows, boundaries, keyboard, native links/history, legacy anchors and no-JS across six widths.');
}finally{await browser?.close();server.kill();}
