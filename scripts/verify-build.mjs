import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import './verify-writing.mjs';
import './verify-content.mjs';
const base=path.resolve('dist');
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const files=walk(base).filter(file=>file.endsWith('.html')&&!file.includes(path.sep+'archive'+path.sep));
const redirects = files.filter(file=>path.relative(base,file).split(path.sep).join('/')==='made/auralis/index.html');
for(const file of redirects){
 const html=readFileSync(file,'utf8');
 if(!html.includes('http-equiv="refresh" content="2;url=/sound/#auralis"')||!html.includes('href="/sound/#auralis"')||!html.includes('name="robots" content="noindex"'))throw new Error('Invalid Auralis compatibility redirect');
}
const pages=files.filter(file=>!redirects.includes(file));
let count=0;
for(const file of pages){
  const html=readFileSync(file,'utf8');
  if(!html.includes('<main')||!html.includes('<h1'))throw new Error(`Missing semantic content: ${file}`);
  for(const token of ['rel="canonical"', 'property="og:title"', 'property="og:image"', 'name="twitter:card"'])if(!html.includes(token))throw new Error(`Missing ${token} in ${file}`);
  for(const [,url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)){
    const target=path.join(base,decodeURIComponent(url));
    if(!existsSync(target)&&!existsSync(path.join(target,'index.html')))throw new Error(`Broken link ${url} in ${file}`);
    count++;
  }
}
const home=readFileSync(path.join(base,'index.html'),'utf8');
for(const content of ['CableScope','Slipper Zero','lately','We Live In Time','from the lab','drawer','<svg'])if(!home.includes(content))throw new Error(`Missing no-JavaScript content: ${content}`);
if((home.match(/data-audbhida-portal/g)??[]).length!==1)throw new Error('Home has exactly one live Audbhida portal');
if(home.includes('data-trace')||home.includes('data-signature-glyph'))throw new Error('Home hero uses the Sparkles water study');
if(!home.includes('data-hero-water')||!home.includes('data-water-still'))throw new Error('Home keeps the canonical water print before JavaScript');
if((home.match(/data-sound-toggle/g)??[]).length!==1)throw new Error('Home has one local music-box sound control');
const boxStart=home.indexOf('class="home-music-box"'),drawerStart=home.indexOf('class="home-drawer"');
if(!home.slice(boxStart,drawerStart).includes('data-sound-toggle'))throw new Error('Sound control belongs inside the music box');
if(home.includes('73.42 hz'))throw new Error('The trace identifier must not claim an unrelated frequency');
const sitemap=readFileSync(path.join(base,'sitemap.xml'),'utf8');
for(const file of pages.filter(file=>!file.endsWith(path.sep+'404.html'))){
  const canonical=readFileSync(file,'utf8').match(/rel="canonical" href="([^"]+)"/);
  if(!canonical||!sitemap.includes(`<loc>${canonical[1]}</loc>`))throw new Error(`Page absent from sitemap: ${file}`);
}
for(const asset of ['social.png','robots.txt','audio/oddity/sources.json'])if(!existsSync(path.join(base,asset)))throw new Error(`Missing release asset: ${asset}`);
const socialPng=readFileSync(path.join(base,'social.png'));
if(socialPng.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||socialPng.readUInt32BE(16)!==1200||socialPng.readUInt32BE(20)!==630)throw new Error('Social preview must be a 1200x630 PNG');
for(const file of pages){
  const html=readFileSync(file,'utf8');
  for(const tag of ['property="og:image:type" content="image/png"','property="og:image:width" content="1200"','property="og:image:height" content="630"','name="twitter:image:alt"'])if(!html.includes(tag))throw new Error(`Missing social image metadata ${tag} in ${file}`);
  const og=html.match(/property="og:image" content="([^"]+)"/)?.[1], twitter=html.match(/name="twitter:image" content="([^"]+)"/)?.[1];
  if(!og||og!==twitter||new URL(og).pathname!=='/social.png'||new URL(og).searchParams.get('v')!=='2')throw new Error(`Invalid shared PNG preview in ${file}`);
  if(html.includes('A branching signal drawing.'))throw new Error(`Stale social image description in ${file}`);
}
const sounds=JSON.parse(readFileSync(path.join(base,'audio/oddity/sources.json'),'utf8')).samples;
if(sounds.length!==10)throw new Error('The Oddity palette must contain ten whole sounds');
const sampleBytes=sounds.reduce((sum,sample)=>sum+statSync(path.join(base,sample.file)).size,0);
if(sampleBytes>2*1024*1024)throw new Error('Complete Oddity palette exceeds 2 MB');
if(!readFileSync(path.join(base,'drawer/index.html'),'utf8').includes('id="himu-bench"'))throw new Error('Photograph must link to a stable Drawer object');
if(walk(path.join(base,'_astro')).filter(file=>file.endsWith('.woff2')).length<2)throw new Error('Fonts were not bundled');
console.log(`Verified ${files.length} static pages and ${count} local links/assets. Homepage content and SVG score exist before JavaScript.`);
