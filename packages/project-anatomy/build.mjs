import {writeFile,mkdir,readFile} from 'node:fs/promises';
import {getFigure,figureIds,initialFigureSVG,renderProjectFigure} from './src/render.mjs';
import {figureStyles} from './styles.mjs';
import {compileRuntime} from './compile-runtime.mjs';
const out=new URL('./dist/',import.meta.url);await mkdir(out,{recursive:true});
const controller=await compileRuntime(),model=(await readFile(new URL('./src/model.mjs',import.meta.url),'utf8')).replace(/^export /gm,'');
const license=await readFile(new URL('./kit/LICENSE',import.meta.url),'utf8');
const figures=figureIds.map(getFigure);
if(process.exitCode)throw new Error('Geometry audit failed; exports were not written.');
for(const figure of figures){
 if(process.argv.includes('--cable')&&figure.id!=='cablescope'||process.argv.includes('--privacy')&&figure.id!=='privacy-pi'||process.argv.includes('--slipper')&&figure.id!=='slipper-zero')continue;
 const css=await figureStyles(figure.id);
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${figure.title} / project anatomy</title><style>/* ${license} */\n${css}</style></head><body class="iso" data-theme="light"><main>${renderProjectFigure(figure.id,{headingLevel:1,instance:'standalone-'+figure.id})}</main><script>${model}\n${controller}\nwindow.anatomyFigure=mountProjectFigure(document.querySelector('[data-anatomy]'));</script></body></html>`;
 await writeFile(new URL(figure.id+'.html',out),html);
 for(const theme of ['light','dark']){
 const svg=initialFigureSVG(figure.id).replace(/\s(data-[\w-]+)(?=[\s>])/g,' $1=""').replace('class="iso-svg"',`class="iso-svg iso" data-theme="${theme}"`).replace(/(<svg[^>]*>)/,`$1<title>${figure.title}</title><style>/* ${license} */\n${css}</style>`);
 await writeFile(new URL(figure.id+(theme==='dark'?'-dark':'')+'.svg',out),svg);
 }
 console.log(figure.id+': '+figure.parts+' solids; shared renderer/controller exports');
}
await writeFile(new URL('manifest.json',out),JSON.stringify(figures.map(({id,title,parts})=>({id,title,parts,html:id+'.html',svg:id+'.svg',darkSvg:id+'-dark.svg'})),null,2)+'\n');
const css=await figureStyles('cablescope'),ISO_CSS='';
const gallery=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Three project instruments</title><style>${ISO_CSS}\n${css}</style><script defer src="embed.js"></script></head><body class="iso" data-theme="light"><main class="gallery"><h1>Three project instruments.</h1><p>Detailed isometric SVGs for CableScope, Privacy Pi and Slipper Zero. Each animated figure is a self-contained HTML file; the SVG stills need no JavaScript.</p><nav>${figures.map(f=>`<a href="#${f.id}">${f.title}</a>`).join('')}<a href="download.zip">Download the package</a></nav>${figures.map(f=>`<section id="${f.id}"><iframe data-anatomy-embed src="${f.id}.html?embed=1" title="${f.title} interactive isometric figure" loading="lazy"></iframe><p><a href="${f.id}.html">open figure</a> · <a href="${f.id}.html?theme=dark">dark theme</a> · <a href="${f.id}.svg">SVG still</a></p><pre>&lt;iframe data-anatomy-embed src="/figures/${f.id}.html?embed=1" title="${f.title}" loading="lazy" style="width:100%;height:760px;border:0"&gt;&lt;/iframe&gt;&#10;&lt;script defer src="/figures/embed.js"&gt;&lt;/script&gt;</pre></section>`).join('')}<small>Use ?autoplay=1 only when you want automatic silent playback. Reduced motion keeps completed stills. See README for source, credits and embedding options.</small></main></body></html>`;
await writeFile(new URL('index.html',out),gallery);
await writeFile(new URL('embed.js',out),`(()=>{if(window.__projectAnatomyEmbeds)return;window.__projectAnatomyEmbeds=true;window.addEventListener('message',event=>{const data=event.data;if(!data||data.type!=='anatomy:height'||!Number.isFinite(data.height))return;for(const frame of document.querySelectorAll('iframe[data-anatomy-embed]')){if(frame.contentWindow!==event.source||new URL(frame.src,document.baseURI).origin!==event.origin)continue;frame.style.height=Math.max(300,Math.min(4000,Math.ceil(data.height)))+'px';}});})();\n`);



