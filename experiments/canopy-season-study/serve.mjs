import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const study=new URL('./',import.meta.url),system=new URL('../../docs/design/audbhida/',import.meta.url);
const studyFiles=new Set(['index.html','style.css','controller.js','renderer.js','materials.js','paper.js','seasons.js','scaffold.js','poster.png']);
const systemFiles=new Set(['index.html','board.css','board.mjs','tokens.css','tokens.mjs','tokens.json','glyphs.mjs','glyph-sheet.svg','README.md']);
const printFiles=new Set(['blue-spring.png','blush-bloom.png','summer-jade.png','ember.png','frost.png','night-bloom.png','signal-rare.png','botanical-atlas.png']);
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',json:'application/json',md:'text/plain'};
createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  let name=path==='/'?'index.html':path.slice(1),folder=study,allowed=studyFiles;
  if(path.startsWith('/system/')){name=path.slice(8)||'index.html';folder=system;allowed=systemFiles;}
  if(path.startsWith('/prints/')){name=path.slice(8);folder=new URL('review/season-v1/',study);allowed=printFiles;}
  if(!allowed.has(name)){res.writeHead(path==='/favicon.ico'?204:404);res.end();return;}
  try{const body=await readFile(new URL(name,folder));res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);}catch{res.writeHead(404);res.end();}
}).listen(4412,'127.0.0.1',()=>console.log('Seasonal canopy: http://127.0.0.1:4412/'));
