import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const root = new URL('./', import.meta.url);
const allowed = new Set(['index.html','style.css','main.js','prng.js','glyphs.js','palettes.js','pigment.js','score-fixture.js','renderer.js','poster.png','poster-mobile.png']);
const mime = {html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png'};
const port = Number(process.env.PORT || 4426);
createServer(async (req,res) => {
  const path = new URL(req.url,'http://127.0.0.1').pathname;
  const name = path === '/' ? 'index.html' : path.slice(1);
  if (!allowed.has(name)) {res.writeHead(path === '/favicon.ico' ? 204 : 404);res.end();return;}
  try {
    const body = await readFile(new URL(name,root));
    res.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)] || 'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(body);
  } catch {res.writeHead(404);res.end();}
}).listen(port,'127.0.0.1',() => console.log(`Living ink study: http://127.0.0.1:${port}/`));
