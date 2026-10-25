import {cablescope,privacyPi,slipperZero} from './figures.mjs';
import {frameFor,DURATION} from './model.mjs';
import {details,slipperDialog} from './content.mjs';
import {cableDetails} from './cable-content.mjs';
import {privacyDetails} from './privacy-content.mjs';
const builders={cablescope,'privacy-pi':privacyPi,'slipper-zero':slipperZero},cache=new Map();
export const figureIds=Object.keys(builders);
export function getFigure(id){if(!builders[id])throw new Error('Unknown project figure: '+id);if(!cache.has(id))cache.set(id,builders[id]());return cache.get(id);}
const controls=kind=>kind==='cable'?'<label>Load<select data-setting="load" disabled><option value="0">open / Γ +1</option><option value="1">short / Γ −1</option><option value="2">3× Z₀ / Γ +0.5</option><option value="3">matched / Γ 0</option></select></label><label>Relative fault<select data-setting="distance" disabled><option value="0.3">near</option><option value="0.65" selected>middle</option><option value="0.9">far</option><option value="1" disabled hidden>full / matched</option></select></label>':'<label>Application route<select data-setting="mode" disabled><option value="direct">direct</option><option value="proxy">Privoxy / direct exit</option><option value="tor">Privoxy → Tor</option></select></label>';
export function initialFigureSVG(id){
 const figure=getFigure(id);
  let svg=figure.svg;
  if(figure.id==='cablescope')svg=svg.replace(/(data-trace d=")[^"]*/,'$1'+frameFor(figure.id,6).trace);
  const initial=frameFor(figure.id,DURATION[figure.id]),status=initial.status;
  if(initial.paths)svg=svg.replace(/data-path="([^"]+)"/g,(match,name)=>initial.paths.includes(name)?match:match+' opacity="0"');
  for(const led of initial.leds)svg=svg.replace(new RegExp(`(data-led="${led}"[^>]*class=")indicator"`),'$1indicator on"');
  svg=svg.replace('data-knob="distance"','data-knob="distance" transform="rotate(36)"');

 return svg;
}
export function namespaceFigure(html,prefix){
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 for(const id of ids){html=html.replaceAll('id="'+id+'"','id="'+prefix+'-'+id+'"').replaceAll('url(#'+id+')','url(#'+prefix+'-'+id+')').replaceAll('aria-labelledby="'+id+'"','aria-labelledby="'+prefix+'-'+id+'"');}
 return html;
}
export function renderProjectFigure(id,{headingLevel=2,instance=id}={}){
 const figure=getFigure(id),svg=initialFigureSVG(id),status=frameFor(id,DURATION[id]).status;
  const inputs=figure.controls==='slipper'?'<label class="check"><input type="checkbox" data-setting="omit" disabled> omit M2</label>':(figure.controls==='privacy'?'<label>DNS query<select data-setting="query" disabled><option value="0">allowed / garden.example</option><option value="1">blocked / ads.garden.example</option></select></label>':'')+controls(figure.controls);
 let body=`<section class="iso figure" data-theme="light" data-anatomy="${figure.id}"><header class="figure-header"><h${headingLevel}>${figure.title}</h${headingLevel}><p>${figure.subtitle}</p></header><div class="drawing">${svg}</div><div class="controls">${inputs}<button type="button" data-play aria-pressed="false" disabled>Play sequence</button><button type="button" data-replay disabled>Replay ↻</button><label class="check"><input type="checkbox" data-loop disabled> loop</label></div><div class="status-row"><output data-status aria-live="polite">${status}</output><progress data-progress value="1" max="1" aria-label="Sequence progress"></progress></div><ul class="legend">${figure.legend.map(text=>`<li>${text}</li>`).join('')}</ul><p class="caption">${figure.caption}</p><noscript><p class="fallback">This is the completed still. Enable JavaScript for animation and controls.</p></noscript></section>`;
 body=body.replace('<ul class="legend">',(id==='cablescope'?cableDetails():id==='privacy-pi'?privacyDetails():details(id))+'<ul class="legend">');
 body=body.replace('<div class="controls">','<div class="controls"><button type="button" data-inspect disabled>Inspect drawing</button>').replace('</section>', '</section>');
 body+=slipperDialog().replace('Inspect Slipper Zero','Inspect '+figure.title);
 // Keep inspection inside the controller root.
 body=body.replace('</section><dialog','<dialog').replace('</dialog>','</dialog></section>');
 return namespaceFigure(body,instance);
}

