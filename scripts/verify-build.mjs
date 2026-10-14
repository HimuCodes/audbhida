import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
const base=path.resolve('dist');
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const files=walk(base).filter(file=>file.endsWith('.html')&&!file.includes(path.sep+'archive'+path.sep));
let count=0;
for(const file of files){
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
for(const content of ['Nirvanagni','Ginti','lately','transmissions','from the lab','drawer','<svg'])if(!home.includes(content))throw new Error(`Missing no-JavaScript content: ${content}`);
if(home.includes('data-instrument'))throw new Error('Homepage must keep the full instrument on /signal');
if(home.includes('73.42 hz'))throw new Error('The trace identifier must not claim an unrelated frequency');
const sitemap=readFileSync(path.join(base,'sitemap.xml'),'utf8');
for(const file of files.filter(file=>!file.endsWith(path.sep+'404.html'))){
  const canonical=readFileSync(file,'utf8').match(/rel="canonical" href="([^"]+)"/);
  if(!canonical||!sitemap.includes(`<loc>${canonical[1]}</loc>`))throw new Error(`Page absent from sitemap: ${file}`);
}
for(const asset of ['social.png','robots.txt','audio/sources.json'])if(!existsSync(path.join(base,asset)))throw new Error(`Missing release asset: ${asset}`);
const sampleBytes=readdirSync(path.join(base,'audio')).filter(file=>file.endsWith('.wav')).reduce((sum,file)=>sum+statSync(path.join(base,'audio',file)).size,0);
if(sampleBytes>1024*1024)throw new Error('Default grain bank exceeds 1 MB');
if(walk(path.join(base,'_astro')).filter(file=>file.endsWith('.woff2')).length<2)throw new Error('Fonts were not bundled');
console.log(`Verified ${files.length} static pages and ${count} local links/assets. Homepage content and SVG score exist before JavaScript.`);
