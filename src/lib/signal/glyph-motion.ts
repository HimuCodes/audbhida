import type { GardenState } from './garden.ts';
import type { LivingGlyph } from './glyph-events.ts';

/** Travel follows stored branches; frames never add topology or consume an RNG. */
export function glyphPosition(glyph: LivingGlyph, garden: GardenState, at: number, reduced = false, offset = 0) {
  if(glyph.anchor)return glyph.anchor;
  const age=Math.max(0,at-glyph.born-offset);
  let progress=reduced?1:Math.min(1,age/Math.max(.1,glyph.lifetime*.8));
  if(glyph.held)progress=.45;
  if(glyph.kind==='gate')progress=.65;
  if(glyph.kind==='relay')progress=progress<.5?0:1;
  const index=progress*Math.max(0,glyph.path.length-1), before=garden.nodes[glyph.path[Math.floor(index)]], after=garden.nodes[glyph.path[Math.min(glyph.path.length-1,Math.ceil(index))]];
  const t=index%1;
  return {x:before.x+(after.x-before.x)*t,y:before.y+(after.y-before.y)*t};
}
/** Portrait follows the same world, turned into an upward-growing composition. */
export function projectPoint(point:{x:number;y:number},width:number,height:number){
  if(width<650)return{x:width*.5+(point.y-250)/500*(width*.75),y:height*.8-(point.x-65)/1000*(height*.57)};
  return{x:48+point.x/1000*(width-96),y:height*.56+(point.y-250)/500*Math.min(height*.55,width*.5)};
}
export function unprojectPoint(point:{x:number;y:number},width:number,height:number){
  if(width<650)return{x:65+(height*.8-point.y)/(height*.57)*1000,y:250+(point.x-width*.5)/(width*.75)*500};
  return{x:(point.x-48)/(width-96)*1000,y:250+(point.y-height*.56)/Math.min(height*.55,width*.5)*500};
}
