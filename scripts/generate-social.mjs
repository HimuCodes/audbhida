import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {canonicalGlyphs} from '../src/lib/signal/glyph-source.ts';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const template = await readFile(new URL('social/default.svg', import.meta.url), 'utf8');
const inter = await readFile(require.resolve('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'));
const mono = await readFile(require.resolve('@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2'));
// Canonical Himu construction geometry, kept small and monochrome on the card.
const glyphs = ['pulse', 'echo', 'bloom'].map((kind, index) => {
  const marks = canonicalGlyphs[kind].map(mark => {
    const attributes = Object.entries(mark).filter(([key]) => !['shape','fill','accent'].includes(key)).map(([key,value]) => key+'="'+value+'"').join(' ');
    return '<'+mark.shape+' '+attributes+' fill="'+(mark.fill ? '#5f5d56' : 'none')+'"/>';
  }).join('');
  return '<svg x="'+(64 + index * 44)+'" y="550" width="32" height="32" viewBox="32 32 96 96" aria-hidden="true"><g stroke="#5f5d56" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".8">'+marks+'</g></svg>';
}).join('');
const svg = template.replace('{{INTER_FONT}}', inter.toString('base64')).replace('{{MONO_FONT}}', mono.toString('base64')).replace('{{FOOTER_GLYPHS}}', glyphs);

// A generation-time browser uses the same bundled fonts as the site. No browser,
// SVG renderer or font embedding is added to the public site's runtime.
let browser;
try {
  browser = await chromium.launch({headless:true, ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} : {})});
  const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  await page.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>'+svg);
  await page.evaluate(async () => {
    await Promise.all([document.fonts.load('600 178px SocialInter'), document.fonts.load('17px SocialMono')]);
    await document.fonts.ready;
    if (!document.fonts.check('600 178px SocialInter') || !document.fonts.check('17px SocialMono')) throw new Error('Social card fonts did not load');
  });
  const png = await page.locator('body > svg').screenshot({type:'png'});
  if (png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) throw new Error('Unexpected social card dimensions');
  await writeFile(new URL('public/social.png', root), png);
  await mkdir(new URL('.verification/', root), {recursive:true});
  await writeFile(new URL('.verification/social-card.svg', root), svg);
  console.log(`Generated public/social.png: 1200 × 630 PNG, ${png.length} bytes, bundled Inter/Plex fonts. Resolved SVG: .verification/social-card.svg.`);
} finally { await browser?.close(); }
