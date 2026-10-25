import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {cablescope,privacyPi,slipperZero} from './src/figures.mjs';
import {ISO_CSS} from './kit/iso-kit.mjs';
import {frameFor,DURATION} from './src/model.mjs';
import {details,slipperDialog} from './src/content.mjs';
import {cableDetails} from './src/cable-content.mjs';
import {privacyDetails} from './src/privacy-content.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),out=path.join(here,'dist');
await mkdir(out,{recursive:true});
const css=(await readFile(path.join(here,'src/style.css'),'utf8')).replaceAll('body.iso[data-theme=light]','.iso[data-theme=light]').replaceAll('body[data-theme=dark]','.iso[data-theme=dark]')+'\n'+await readFile(path.join(here,'src/refinements.css'),'utf8')+'\n/* Anatomy drawing helpers / '+await readFile(path.join(here,'kit/LICENSE'),'utf8')+' */'+'\n'+await readFile(path.join(here,'src/content.css'),'utf8');
const model=(await readFile(path.join(here,'src/model.mjs'),'utf8')).replace(/^export /gm,'');
const runtime=(await readFile(path.join(here,'src/runtime.js'),'utf8')).replace('// Slipper extensions',await readFile(path.join(here,'src/slipper-controls.js'),'utf8')).replace('// Cable extensions',await readFile(path.join(here,'src/cable-controls.js'),'utf8')).replace('// Privacy extensions',await readFile(path.join(here,'src/privacy-controls.js'),'utf8'));
const slipperCss=await readFile(path.join(here,'src/slipper.css'),'utf8');
const cableCss=await readFile(path.join(here,'src/cable.css'),'utf8');
const privacyCss=await readFile(path.join(here,'src/privacy.css'),'utf8');
const esc=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const controls=kind=>kind==='cable'?'<label>Load<select data-setting="load" disabled><option value="0">open / Γ +1</option><option value="1">short / Γ −1</option><option value="2">3× Z₀ / Γ +0.5</option><option value="3">matched / Γ 0</option></select></label><label>Relative fault<select data-setting="distance" disabled><option value="0.3">near</option><option value="0.65" selected>middle</option><option value="0.9">far</option><option value="1" disabled hidden>full / matched</option></select></label>':'<label>Application route<select data-setting="mode" disabled><option value="direct">direct</option><option value="proxy">Privoxy / direct exit</option><option value="tor">Privoxy → Tor</option></select></label>';
const figures=[cablescope(),privacyPi(),slipperZero()];
if(process.exitCode)throw new Error('Geometry audit failed; exports were not written.');
for(const figure of figures){
  if(process.argv.includes('--slipper')&&figure.id!=='slipper-zero')continue;
  if(process.argv.includes('--cable')&&figure.id!=='cablescope')continue;
  if(process.argv.includes('--privacy')&&figure.id!=='privacy-pi')continue;
  let svg=figure.svg;
  if(figure.id==='cablescope')svg=svg.replace(/(data-trace d=")[^"]*/,'$1'+frameFor(figure.id,6).trace);
  const initial=frameFor(figure.id,DURATION[figure.id]),status=initial.status;
  if(initial.paths)svg=svg.replace(/data-path="([^"]+)"/g,(match,name)=>initial.paths.includes(name)?match:match+' opacity="0"');
  for(const led of initial.leds)svg=svg.replace(new RegExp(`(data-led="${led}"[^>]*class=")indicator"`),'$1indicator on"');
  svg=svg.replace('data-knob="distance"','data-knob="distance" transform="rotate(36)"');
  const inputs=figure.controls==='slipper'?'<label class="check"><input type="checkbox" data-setting="omit" disabled> omit M2</label>':(figure.controls==='privacy'?'<label>DNS query<select data-setting="query" disabled><option value="0">allowed / garden.example</option><option value="1">blocked / ads.garden.example</option></select></label>':'')+controls(figure.controls);
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(figure.caption)}"><title>${figure.title} / project anatomy</title><style>${ISO_CSS}\n${css}</style></head><body class="iso" data-theme="light"><main class="figure" data-anatomy="${figure.id}"><header class="figure-header"><h1>${figure.title}</h1><p>${figure.subtitle}</p></header><div class="drawing">${svg}</div><div class="controls">${inputs}<button type="button" data-play aria-pressed="false" disabled>Play sequence</button><button type="button" data-replay disabled>Replay ↻</button><label class="check"><input type="checkbox" data-loop disabled> loop</label></div><div class="status-row"><output data-status aria-live="polite">${status}</output><progress data-progress value="1" max="1" aria-label="Sequence progress"></progress></div><ul class="legend">${figure.legend.map(text=>`<li>${text}</li>`).join('')}</ul><p class="caption">${figure.caption}</p><noscript><p class="fallback">This is the completed still. Enable JavaScript for animation and controls.</p></noscript></main><script>${model}\n${runtime}</script></body></html>`;
  let enriched=html.replace('<ul class="legend">',(figure.id==='cablescope'?cableDetails():figure.id==='privacy-pi'?privacyDetails():details(figure.id))+'<ul class="legend">');
  enriched=enriched.replace('</style>',slipperCss+(figure.id==='cablescope'?cableCss:figure.id==='privacy-pi'?privacyCss:'')+'</style>').replace('<div class="controls">','<div class="controls"><button type="button" data-inspect disabled>Inspect drawing</button>').replace('</main>',slipperDialog().replace('Inspect Slipper Zero',`Inspect ${figure.title}`)+'</main>');
  await writeFile(path.join(out,figure.id+'.html'),enriched);
  for(const theme of ['light','dark']){
    const standalone=svg.replace(/\s(data-[\w-]+)(?=[\s>])/g,' $1=""').replace('class="iso-svg"',`class="iso-svg iso" data-theme="${theme}"`).replace(/(<svg[^>]*>)/,`$1<title>${figure.title}</title><style>${ISO_CSS}\n${css}\n${figure.id==='privacy-pi'?privacyCss:figure.id==='slipper-zero'?slipperCss:''}</style>`);
    await writeFile(path.join(out,figure.id+(theme==='dark'?'-dark':'')+'.svg'),standalone);
  }
  console.log(`${figure.id}: ${figure.parts} solids; self-contained HTML + light/dark SVG`);
}
await writeFile(path.join(out,'manifest.json'),JSON.stringify(figures.map(({id,title,parts})=>({id,title,parts,html:id+'.html',svg:id+'.svg',darkSvg:id+'-dark.svg'})),null,2)+'\n');
const gallery=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Three project instruments</title><style>${ISO_CSS}\n${css}</style><script defer src="embed.js"></script></head><body class="iso" data-theme="light"><main class="gallery"><h1>Three project instruments.</h1><p>Detailed isometric SVGs for CableScope, Privacy Pi and Slipper Zero. Each animated figure is a self-contained HTML file; the SVG stills need no JavaScript.</p><nav>${figures.map(f=>`<a href="#${f.id}">${f.title}</a>`).join('')}<a href="download.zip">Download the package</a></nav>${figures.map(f=>`<section id="${f.id}"><iframe data-anatomy-embed src="${f.id}.html?embed=1" title="${f.title} interactive isometric figure" loading="lazy"></iframe><p><a href="${f.id}.html">open figure</a> · <a href="${f.id}.html?theme=dark">dark theme</a> · <a href="${f.id}.svg">SVG still</a></p><pre>&lt;iframe data-anatomy-embed src="/figures/${f.id}.html?embed=1" title="${f.title}" loading="lazy" style="width:100%;height:760px;border:0"&gt;&lt;/iframe&gt;&#10;&lt;script defer src="/figures/embed.js"&gt;&lt;/script&gt;</pre></section>`).join('')}<small>Use ?autoplay=1 only when you want automatic silent playback. Reduced motion keeps completed stills. See README for source, credits and embedding options.</small></main></body></html>`;
await writeFile(path.join(out,'index.html'),gallery);
await writeFile(path.join(out,'embed.js'),`(()=>{if(window.__projectAnatomyEmbeds)return;window.__projectAnatomyEmbeds=true;window.addEventListener('message',event=>{const data=event.data;if(!data||data.type!=='anatomy:height'||!Number.isFinite(data.height))return;for(const frame of document.querySelectorAll('iframe[data-anatomy-embed]')){if(frame.contentWindow!==event.source||new URL(frame.src,document.baseURI).origin!==event.origin)continue;frame.style.height=Math.max(300,Math.min(4000,Math.ceil(data.height)))+'px';}});})();\n`);
