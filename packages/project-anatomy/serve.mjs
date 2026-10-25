import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'dist');
const port=Number(process.env.PORT||4330);
const types={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.js':'text/javascript; charset=utf-8','.json':'application/json','.zip':'application/zip'};
createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let target=pathname==='/download.zip'?path.join(here,'project-anatomy.zip'):path.resolve(root,'.'+pathname);
    if(pathname!=='/download.zip'&&target!==root&&!target.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    if((await stat(target)).isDirectory())target=path.join(target,'index.html');
    res.setHeader('Content-Type',types[path.extname(target)]||'application/octet-stream');
    res.setHeader('Cache-Control','no-cache');res.end(await readFile(target));
  }catch{res.writeHead(404).end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Project anatomy: http://127.0.0.1:${port}/`));
