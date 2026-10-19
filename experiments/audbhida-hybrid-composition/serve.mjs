import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const assets = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/main.js': ['main.js', 'text/javascript; charset=utf-8'],
  '/composition.js': ['composition.js', 'text/javascript; charset=utf-8'],
  '/botanicals.js': ['botanicals.js', 'text/javascript; charset=utf-8'],
  '/renderer.js': ['renderer.js', 'text/javascript; charset=utf-8'],
  '/colorways.js': ['colorways.js', 'text/javascript; charset=utf-8'],
  '/compare.html': ['compare.html', 'text/html; charset=utf-8'],
  '/compare.js': ['compare.js', 'text/javascript; charset=utf-8'],
  '/poster.png': ['poster.png', 'image/png'],
  ...Object.fromEntries(['daylight', 'amber', 'blush', 'azure'].map(id => [`/poster-${id}.png`, [`poster-${id}.png`, 'image/png']])),
};
const port = Number(process.env.PORT || 4399);
createServer(async (req, res) => {
  const path = new URL(req.url, `http://127.0.0.1:${port}`).pathname;
  if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  const asset = assets[path];
  if (!asset) { res.writeHead(404); res.end(); return; }
  try {
    const body = await readFile(new URL(asset[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': asset[1], 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(port, '127.0.0.1', () => console.log(`Audbhida static composition: http://127.0.0.1:${port}/`));
