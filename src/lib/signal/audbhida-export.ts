import { branchCurve } from './curves.ts';
import { growthProgress, type GardenState } from './garden.ts';
import { canonicalGlyphs, type GlyphKind } from './glyphs.ts';
import { glyphPosition } from './glyph-motion.ts';
import { flowerPetals } from './bloom.ts';
import type { GlyphEcology } from './glyph-events.ts';
import {bloomScale,type MaterialDepth} from './depth.ts';
import type {ScenePalette} from './palettes.ts';

export function artworkSVG(garden:GardenState,ecology:GlyphEcology,at:number,palette:Pick<ScenePalette,'ink'|'signal'|'rose'|'mint'> & Partial<Pick<ScenePalette,'base'>>,depth?:MaterialDepth){
  const f=(n:number)=>n.toFixed(3);
  const glyph=(kind:GlyphKind)=>canonicalGlyphs[kind].map(mark=>{
    const attributes=Object.entries(mark).filter(([key])=>!['shape','fill','accent'].includes(key)).map(([key,value])=>`${key}="${value}"`).join(' ');
    return `<${mark.shape} ${attributes} fill="${mark.fill?'currentColor':'none'}"/>`;
  }).join('');
  const branches=garden.nodes.filter(node=>node.parent!==null&&growthProgress(node,at)>0).map(node=>{
    const c=branchCurve(garden.nodes[node.parent!],node,growthProgress(node,at));
    return `<path d="M${f(c.start.x)} ${f(c.start.y)}C${f(c.c1.x)} ${f(c.c1.y)} ${f(c.c2.x)} ${f(c.c2.y)} ${f(c.end.x)} ${f(c.end.y)}" stroke-width="${f(Math.max(.5,Math.min(1.35,node.thickness*.55)))}"/>`;
  }).join('');
  const marks=ecology.glyphs.filter(mark=>at-mark.born<mark.lifetime&&mark.kind!=='bloom').map(mark=>{
    const p=glyphPosition(mark,garden,at);
    return `<g data-glyph="${mark.kind}" color="${palette[mark.colour]}" transform="translate(${f(p.x)} ${f(p.y)}) scale(.28) translate(-75 -75)">${glyph(mark.kind)}</g>`;
  }).join('');
  const flowers=ecology.flowers.map(flower=>{
    const node=garden.nodes[flower.node],open=Math.min(1,Math.max(0,(at-flower.born)/5));
    return `<g data-glyph="bloom" transform="translate(${f(node.x)} ${f(node.y)}) rotate(${f(flower.angle*180/Math.PI)}) scale(${f(bloomScale(at-flower.born))})" stroke="${palette.rose}" fill="${palette.rose}" fill-opacity=".12" stroke-opacity=".55">${flowerPetals(flower,open).map(d=>`<path d="${d}"/>`).join('')}</g>`;
  }).join('');
  const matter=depth?.regions.filter(region=>region.strength>.15&&region.nodes>12).map(region=>`<ellipse data-material="membrane" cx="${f(region.cx)}" cy="${f(region.cy)}" rx="${f(region.rx)}" ry="${f(region.ry)}" fill="${palette.rose}" fill-opacity="${f(region.strength*.1)}" stroke="${palette.ink}" stroke-opacity=".08"/>`).join('')??'';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 500" role="img" aria-label="Audbhida, seed ${garden.seed}"><rect width="1000" height="500" fill="${palette.base??'#f8f7f5'}"/>${matter}<g fill="none" stroke="${palette.ink}" stroke-opacity=".22" stroke-linecap="round">${branches}</g><g stroke="currentColor" stroke-width="2" stroke-linecap="square">${marks}</g>${flowers}</svg>`;
}
