import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';

// Local visual study only. An empty production path list emits no experiment.
const assets: Record<string, string> = {
  'index.html': 'text/html; charset=utf-8',
  'experiment.css': 'text/css; charset=utf-8',
  'main.js': 'text/javascript; charset=utf-8',
  'replay.js': 'text/javascript; charset=utf-8',
  'input.js': 'text/javascript; charset=utf-8',
  'scene.js': 'text/javascript; charset=utf-8',
  'botany.js': 'text/javascript; charset=utf-8',
  'optics.js': 'text/javascript; charset=utf-8',
  'fixtures.json': 'application/json',
  'poster.png': 'image/png',
};
export function getStaticPaths() {
  return import.meta.env.DEV
    ? Object.keys(assets).map(asset => ({ params: { asset } }))
    : [];
}
export const GET: APIRoute = async ({ params }) => {
  const asset = params.asset || 'index.html';
  if (!import.meta.env.DEV || !Object.hasOwn(assets, asset)) return new Response(null, { status: 404 });
  const body = await readFile(new URL(`../../../../experiments/sunwashed-audbhida/${asset}`, import.meta.url));
  return new Response(new Uint8Array(body), {
    headers: { 'Content-Type': assets[asset], 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  });
};
