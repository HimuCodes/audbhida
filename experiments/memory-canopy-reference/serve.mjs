import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const assets={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/main.js':['main.js','text/javascript'],'/geometry.js':['geometry.js','text/javascript'],'/renderer.js':['renderer.js','text/javascript'],'/poster.png':['poster.png','image/png'],'/reference.png':['reference.png','image/png']};
createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/favicon.ico'){res.writeHead(204);res.end();return;}
  const asset=assets[path];if(!asset){res.writeHead(404);res.end();return;}
  try{const body=await readFile(new URL(asset[0],import.meta.url));res.writeHead(200,{'Content-Type':asset[1],'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(body);}catch{res.writeHead(404);res.end();}
}).listen(4398,'127.0.0.1',()=>console.log('Memory canopy reference: http://127.0.0.1:4398/'));
