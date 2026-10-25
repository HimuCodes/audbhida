import {readFile} from 'node:fs/promises';
import {ISO_CSS} from './kit/iso-kit.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=new URL('./',import.meta.url),cache=new Map();
export async function figureStyles(id,sourceRoot=root){
  const key=id+sourceRoot.href;if(cache.has(key))return cache.get(key);
  const files=['style.css','refinements.css','content.css','slipper.css',...(id==='cablescope'?['cable.css']:id==='privacy-pi'?['privacy.css']:[])];
  let css=ISO_CSS+'\n'+(await Promise.all(files.map(f=>readFile(new URL('src/'+f,sourceRoot),'utf8')))).join('\n');
  css=css.replaceAll('.figure-header h1','.figure-header :is(h1,h2,h3)').replaceAll('body.iso[data-theme=light]','.iso[data-theme=light]').replaceAll('body[data-theme=dark]','.iso[data-theme=dark]');
  cache.set(key,css);return css;
}
export async function nativeFigureStyles(id){
  // Astro relocates server modules into dist; source CSS remains build-time input.
  let css=(await figureStyles(id,pathToFileURL(resolve('packages/project-anatomy')+'/'))).replace(/\/\*[\s\S]*?\*\//g,'').replace(/@keyframes[^{}]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'');
  css=css.replace(/([^{}]+)\{/g,(all,header)=>{
    if(header.trim().startsWith('@'))return all;
    return header.split(/,(?![^()]*\))/).map(part=>{
      const s=part.trim();
      if(/^(body|html|:root)/.test(s))return s.replace(/^(body|html|:root)(\.iso)?/,'.project-figure');
      if(/^\.iso(?=[\s.#[:>+~]|$)/.test(s))return s.replace(/^\.iso/,'.project-figure');
      if(/^\.figure(?=[\s.#[:>+~]|$)/.test(s))return s.replace(/^\.figure/,'.project-figure');
      if(s.startsWith('.enhanced '))return '.project-figure'+s;
      return '.project-figure '+s;
    }).join(',')+'{';
  }).replaceAll('@media(max-width:600px)','@container project-figure (max-width:719px)');
  return css+`\n.project-figure.enhanced{display:block}.project-figure{container:project-figure / inline-size;max-width:940px;padding:20px 0;font-family:var(--font-sans);color:var(--ink-soft)}.project-figure[data-theme=light]{--anatomy-page:var(--paper);--anatomy-paper:var(--surface);--anatomy-strong:var(--ink);--anatomy-text:var(--ink-soft);--accent:var(--signal)}.project-figure :is(button,select,input,pre,code,output,.figure-header p,.legend,.controls label){font-family:var(--font-mono)}.project-figure .figure-header :is(h1,h2,h3){font-family:var(--font-sans);font-size:1.3rem}.project-figure [hidden]{display:none!important}.project-figure .controls{padding-block:20px}.project-figure .caption{font-size:.85rem}.project-figure .drawing{margin-inline:0}.project-figure .component-key p{font-size:.85rem}.project-figure dialog{font-family:var(--font-sans)}.project-figure button:focus-visible,.project-figure select:focus-visible{outline:2px solid var(--signal)}\n`;
}
