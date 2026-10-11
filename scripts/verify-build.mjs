import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
const base=path.resolve('dist');
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const files=walk(base).filter(file=>file.endsWith('.html')&&!file.includes(path.sep+'archive'+path.sep));
let count=0;
for(const file of files){
  const html=readFileSync(file,'utf8');
  if(!html.includes('<main')||!html.includes('<h1'))throw new Error(`Missing semantic content: ${file}`);
  for(const [,url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)){
    const target=path.join(base,decodeURIComponent(url));
    if(!existsSync(target)&&!existsSync(path.join(target,'index.html')))throw new Error(`Broken link ${url} in ${file}`);
    count++;
  }
}
const home=readFileSync(path.join(base,'index.html'),'utf8');
for(const content of ['Nirvanagni','Ginti','lately','transmissions','from the lab','drawer','<svg'])if(!home.includes(content))throw new Error(`Missing no-JavaScript content: ${content}`);
console.log(`Verified ${files.length} static pages and ${count} local links/assets. Homepage content and SVG score exist before JavaScript.`);
