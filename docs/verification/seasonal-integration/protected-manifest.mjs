#!/usr/bin/env node
import {createHash} from 'node:crypto';
import {readdir, readFile, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const baseline=path.join(path.dirname(fileURLToPath(import.meta.url)),'protected-before.json');

// These roots are source studies, not their review archives. Their poster and
// reference assets are included because each is a canonical fallback/input.
const studyRoots=[
  ['seasonal-study','experiments/canopy-season-study'],
  ['memory-reference-study','experiments/memory-canopy-reference'],
  ['canopy-art-direction-study','experiments/canopy-art-direction'],
  ['audbhida-canopy-study','experiments/audbhida-canopy'],
  ['pond-light-study','experiments/audbhida-pond-light'],
  ['canopy-light-study','experiments/audbhida-canopy-light'],
  ['memory-renderer','src/lib/memory'],
  ['experiment-routes','src/pages/experiments/canopy'],
  ['experiment-routes','src/pages/experiments/canopy-assets'],
  ['experiment-routes','src/pages/experiments/pond-light'],
];

const explicitFiles=[
  ['supplied-canopy-source','Autumn Canopy.html'],
  ['memory-route','src/pages/lab/memory-study.astro'],
  ['memory-component','src/components/lab/MemoryStudy.astro'],
  ['memory-mount','src/lib/memory-study.ts'],
  ['memory-assets','public/images/memory-study.webp'],
  ['memory-assets','public/images/memory-grass.webp'],
  ['memory-assets','public/images/memory-leaf.png'],
  ['memory-assets','public/images/memory-leaves.png'],
  ['memory-contract-test','tests/memory.test.ts'],
  ['memory-contract-test','scripts/verify-memory-lighting.mjs'],
  ['memory-contract','docs/verification/memory-study-reference.md'],
  ['memory-contract','docs/specs/audbhida-botanical-environment.md'],
];

const posix=p=>p.split(path.sep).join('/');
async function walk(dir){
  let entries;
  try{entries=await readdir(dir,{withFileTypes:true});}
  catch(error){if(error.code==='ENOENT')return[];throw error;}
  const files=[];
  for(const entry of entries){
    if(entry.name==='review'||entry.name==='node_modules'||entry.name==='.git')continue;
    const full=path.join(dir,entry.name);
    if(entry.isDirectory())files.push(...await walk(full));
    else if(entry.isFile())files.push(full);
  }
  return files;
}
async function protectedPaths(){
  const paths=new Map();
  for(const [group,relative] of studyRoots){
    const dir=path.join(root,relative);
    for(const file of await walk(dir))paths.set(posix(path.relative(root,file)),group);
  }
  for(const [group,relative] of explicitFiles){
    try{await readFile(path.join(root,relative));paths.set(relative,group);}
    catch(error){if(error.code!=='ENOENT')throw error;}
  }
  return paths;
}
function trackedPaths(){
  return new Set(execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
}
function hashes(bytes){
  const sha256=createHash('sha256').update(bytes).digest('hex');
  if(bytes.includes(0))return{sha256};
  try{
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const normalized=Buffer.from(text.replace(/\r\n?/g,'\n'),'utf8');
    return{sha256,normalizedSha256:createHash('sha256').update(normalized).digest('hex')};
  }catch{return{sha256};}
}
function matches(actual,expected){
  return actual.sha256===expected.sha256||Boolean(expected.normalizedSha256&&actual.normalizedSha256===expected.normalizedSha256);
}
async function snapshot(){
  const tracked=trackedPaths();
  const files=[];
  for(const [relative,group] of [...await protectedPaths()].sort(([a],[b])=>a.localeCompare(b))){
    const bytes=await readFile(path.join(root,relative));
    files.push({path:relative,group,localOnly:!tracked.has(relative),bytes:bytes.byteLength,...hashes(bytes)});
  }
  return {version:1,description:'Pre-integration hashes for independent studies, Memory implementation/assets/route, and existing study routes. Review captures are intentionally excluded.',files};
}

const args=new Set(process.argv.slice(2));
if(args.has('--init')){
  try{await readFile(baseline);throw new Error('Baseline already exists; refusing to replace protected-before.json.');}
  catch(error){if(error.code!=='ENOENT')throw error;}
  const current=await snapshot();
  await writeFile(baseline,JSON.stringify(current,null,2)+'\n',{flag:'wx'});
  console.log(`Initialized ${current.files.length} protected file hashes in ${path.relative(root,baseline)}.`);
}else if(args.has('--extend-tracked')){
  const expected=JSON.parse(await readFile(baseline,'utf8'));
  const current=await snapshot(),tracked=trackedPaths(),known=new Map(expected.files.map(file=>[file.path,file]));
  for(const file of expected.files)file.localOnly=!tracked.has(file.path);
  for(const file of current.files)if(!known.has(file.path)&&!file.localOnly)expected.files.push(file);
  expected.files.sort((a,b)=>a.path.localeCompare(b.path));
  await writeFile(baseline,JSON.stringify(expected,null,2)+'\n');
  console.log(`Preserved ${known.size} existing hashes and added ${expected.files.length-known.size} tracked source hashes.`);
}else if(args.has('--portable-text')){
  const expected=JSON.parse(await readFile(baseline,'utf8'));
  const actual=await snapshot(),now=new Map(actual.files.map(file=>[file.path,file]));
  const missing=[],changed=[];let normalizedCount=0;
  for(const file of expected.files){
    const current=now.get(file.path);
    if(!current){if(!file.localOnly)missing.push(file.path);continue;}
    if(current.sha256!==file.sha256){changed.push(file.path);continue;}
    if(current.normalizedSha256){file.normalizedSha256=current.normalizedSha256;normalizedCount++;}
  }
  if(changed.length||missing.length){
    console.error('Refusing to update portable hashes because the raw baseline does not match current files.');
    for(const name of changed)console.error(`RAW CHANGED ${name}`);
    for(const name of missing)console.error(`MISSING ${name}`);
    process.exitCode=1;
  }else{
    expected.lineEndingNormalization='Text files include normalizedSha256 over UTF-8 bytes with CRLF and CR converted to LF; original raw sha256 values remain authoritative when identical.';
    await writeFile(baseline,JSON.stringify(expected,null,2)+'\n');
    console.log(`Added ${normalizedCount} normalized text hashes without changing raw hashes.`);
  }
}else if(args.has('--verify-git-blobs')){
  const expected=JSON.parse(await readFile(baseline,'utf8')),tracked=trackedPaths();
  const changed=[],missing=[];let rawMatches=0,normalizedMatches=0,checked=0;
  for(const file of expected.files){
    if(file.localOnly||!tracked.has(file.path))continue;
    let blob;
    try{blob=execFileSync('git',['show',`HEAD:${file.path}`],{cwd:root,maxBuffer:32*1024*1024});}
    catch{missing.push(file.path);continue;}
    checked++;
    const actual=hashes(blob);
    if(actual.sha256===file.sha256)rawMatches++;
    else if(file.normalizedSha256&&actual.normalizedSha256===file.normalizedSha256)normalizedMatches++;
    else changed.push(file.path);
  }
  if(changed.length||missing.length){
    console.error('Protected Git blobs differ from the raw or normalized baseline.');
    for(const name of changed)console.error(`CHANGED ${name}`);
    for(const name of missing)console.error(`MISSING ${name}`);
    process.exitCode=1;
  }else console.log(`Protected Git blobs verified: ${checked} files; ${rawMatches} raw matches, ${normalizedMatches} normalized-text matches.`);
}else{
  const expected=JSON.parse(await readFile(baseline,'utf8'));
  const actual=await snapshot(),tracked=trackedPaths();
  const before=new Map(expected.files.map(file=>[file.path,file]));
  const now=new Map(actual.files.map(file=>[file.path,file]));
  const changed=[],missing=[],added=[];
  for(const [name,file] of before){
    if(!now.has(name)){if(!file.localOnly)missing.push(name);}
    else if(!matches(now.get(name),file))changed.push(name);
  }
  for(const name of now.keys())if(!before.has(name)&&tracked.has(name))added.push(name);
  if(changed.length||missing.length||added.length){
    console.error('Protected-file drift detected.');
    for(const name of changed)console.error(`CHANGED ${name}`);
    for(const name of missing)console.error(`MISSING ${name}`);
    for(const name of added)console.error(`ADDED ${name}`);
    process.exitCode=1;
  }else console.log(`Protected files unchanged: ${before.size} SHA-256 hashes verified.`);
}
