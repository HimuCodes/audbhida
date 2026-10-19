import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

// This local preview serves only the standalone artwork and its still.
const assets={'/':['index.html','text/html; charset=utf-8'],'/index.html':['index.html','text/html; charset=utf-8'],'/poster.png':['poster.png','image/png'],'/botanicals.js':['botanicals.js','text/javascript; charset=utf-8'],'/wind.js':['wind.js','text/javascript; charset=utf-8'],'/lighting.js':['lighting.js','text/javascript; charset=utf-8'],'/paper.js':['paper.js','text/javascript; charset=utf-8'],'/specimens.html':['specimens.html','text/html; charset=utf-8']};
const server=createServer(async(req,res)=>{
  if(new URL(req.url,'http://127.0.0.1').pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
  const path=new URL(req.url,'http://127.0.0.1').pathname,asset=assets[path];
  if(!asset){res.writeHead(404);res.end();return;}
  try{const body=await readFile(new URL(asset[0],import.meta.url));res.writeHead(200,{'Content-Type':asset[1],'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(body);}
  catch{res.writeHead(404);res.end();}
});
server.listen(4397,'127.0.0.1',()=>console.log('Canopy art study: http://127.0.0.1:4397/'));
