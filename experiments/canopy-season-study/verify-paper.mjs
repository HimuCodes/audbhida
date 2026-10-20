import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=new URL('./',import.meta.url),review=new URL('review/paper-v1/',root);await mkdir(review,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.AUDBHIDA_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const report={checks:[],comparisons:[],scope:'Paper-only finish. Musical integration is a proposal; composer and voices are not running.'};
const check=(label,value)=>{assert(value,label);report.checks.push(label);};
const base='http://127.0.0.1:4412/';
try{
  const page=await browser.newPage({viewport:{width:1440,height:1080},deviceScaleFactor:1});
  await page.goto(base+'?seed=73F2&sheet=blue-spring&paper=0&inspect=1');await page.waitForFunction(()=>window.seasonStudy);
  const baseline=(await readFile(new URL('review/season-v1/blue-spring.png',root))).toString('base64');
  const difference=await page.evaluate(async png=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
    const live=document.querySelector('canvas'),copy=document.createElement('canvas');copy.width=live.width;copy.height=live.height;copy.getContext('2d').drawImage(image,0,0);
    const a=live.getContext('2d').getImageData(0,0,live.width,live.height).data,b=copy.getContext('2d').getImageData(0,0,live.width,live.height).data;
    let changed=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])changed++;return changed;
  },baseline);
  check('Paper off restores exact approved 853f971 print pixels',difference===0);
  const flat=await page.evaluate(()=>document.querySelector('canvas').toDataURL());
  const geometry=await page.evaluate(()=>JSON.stringify(seasonStudy.layout()));
  await page.locator('#paper').focus();await page.keyboard.press('Space');
  check('Paper toggle works by keyboard',await page.locator('#paper').isChecked());
  const papered=await page.evaluate(()=>document.querySelector('canvas').toDataURL());
  const detail=await page.evaluate(async sources=>{
    const c=document.createElement('canvas');c.width=960;c.height=480;const g=c.getContext('2d');g.fillStyle='#f8f7f5';g.fillRect(0,0,c.width,c.height);g.font='15px Arial';g.fillStyle='#171714';
    for(let i=0;i<2;i++){const image=new Image();image.src=sources[i];await image.decode();g.drawImage(image,60,220,240,220,i*480+12,48,456,418);g.fillText(i?'Paper finish':'Flat / 853f971 baseline',i*480+12,26);}
    return c.toDataURL().split(',')[1];
  },[flat,papered]);
  await writeFile(new URL('paper-detail-comparison.png',review),Buffer.from(detail,'base64'));
  check('Paper visibly changes the output',papered!==flat);
  check('Paper leaves the branch geometry intact',geometry===await page.evaluate(()=>JSON.stringify(seasonStudy.layout())));
  const info=await page.evaluate(()=>seasonStudy.state);
  for(const sheet of ['blue-spring','blush-bloom','night-bloom']){
    await page.evaluate(sheet=>seasonStudy.load('73F2',sheet),sheet);
    await page.locator('canvas').screenshot({path:fileURLToPath(new URL(sheet+'-paper.png',review))});
    await page.locator('#paper').uncheck();
    await page.locator('canvas').screenshot({path:fileURLToPath(new URL(sheet+'-flat.png',review))});
    await page.locator('#paper').check();
    report.comparisons.push(sheet);
  }
  await page.evaluate(()=>seasonStudy.load('73F2','blue-spring'));
  check('Identical seed/time/paper replays exact pixels',papered===await page.evaluate(()=>document.querySelector('canvas').toDataURL()));
  const before=await page.evaluate(()=>seasonStudy.state);
  await page.evaluate(()=>{for(let i=0;i<10;i++)seasonStudy.render(3.4+i*.1,.35);});
  const after=await page.evaluate(()=>seasonStudy.state);
  check('Moving foliage never regenerates paper',before.paper.builds===after.paper.builds&&before.paper.signature===after.paper.signature);
  check('The parent/child attachment survives the finish',await page.evaluate(()=>seasonStudy.attachmentError())<.001);
  const at=after.time;await page.locator('#paper').uncheck();await page.locator('#paper').check();
  check('Paper toggle preserves held visual time',at===await page.evaluate(()=>seasonStudy.state.time));
  await page.locator('#paper').uncheck();await page.evaluate(()=>seasonStudy.load('OTHER-SEED','frost'));
  check('Selected finish survives a seed change',!(await page.locator('#paper').isChecked())&&!(await page.evaluate(()=>seasonStudy.state.paper.enabled)));
  const link=await page.locator('#permalink').getAttribute('href');await page.goto(base+link+'&inspect=1');await page.waitForFunction(()=>window.seasonStudy);
  check('Print link preserves the paper selection',!(await page.locator('#paper').isChecked()));
  await page.evaluate(()=>seasonStudy.load('73F2','blue-spring'));await page.locator('#paper').check();
  await page.locator('canvas').screenshot({path:fileURLToPath(new URL('paper-crop.png',review)),clip:undefined});
  const stats=await page.evaluate(()=>seasonStudy.state);
  check('All paper pixel bytes are counted',stats.paperBytes===stats.width*stats.height*4&&stats.paper.bytes===stats.paperBytes);
  check('Desktop logical raster stays below 8 MiB',stats.bytes<8*1024*1024);
  report.paper=info.paper;report.logicalRasterBytes=stats.bytes;
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);
  check('Paper version retains mobile fit',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:fileURLToPath(new URL('mobile-paper.png',review)),fullPage:true});
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#breeze').check();
  check('Paper does not create a reduced-motion loop',!(await page.evaluate(()=>seasonStudy.state.animating)));
  const missing=await browser.newPage();await missing.route('**/paper.js',route=>route.abort());await missing.goto(base+'?inspect=1');await missing.waitForFunction(()=>window.seasonStudy);
  check('Missing optional paper module preserves the flat artwork',await missing.locator('canvas').isVisible()&&!(await missing.locator('#paper').isVisible()));await missing.close();
  report.passed=report.checks.length;await writeFile(new URL('checks.json',review),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close();}
