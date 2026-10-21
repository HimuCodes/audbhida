import {growthTerritories,type GardenState} from './garden.ts';
import {stream} from './prng.ts';
import type {SignalEvent} from './generator.ts';
import type {SignalState} from './store.ts';
export interface MaterialRegion {x:number;y:number;rx:number;ry:number;angle:number;irregularity:number[];strength:number;air:number;nodes:number;cx:number;cy:number;}
export interface MaterialDepth {seed:string;regions:MaterialRegion[];density:number;events:number;lastGlitch:number;glitch?:{born:number;life:number;node:number;offset:number};glitches:number;}
export function createDepth(seed:string,mobile=false):MaterialDepth{
  const r=stream(seed,'material-depth'),territories=growthTerritories(seed),count=Math.min(territories.length,mobile?1+Math.floor(r()*3):2+Math.floor(r()*4));
  return{seed,density:.4+r()*.6,events:0,lastGlitch:-Infinity,glitches:0,regions:territories.slice(0,count).map(t=>({...t,cx:t.x,cy:t.y,angle:(r()-.5)*.8,rx:t.rx*(1.1+r()),ry:t.ry*(1.1+r()),irregularity:Array.from({length:8},()=>.8+r()*.35),strength:0,air:0,nodes:0}))};
}
export function feedDepth(depth:MaterialDepth,garden:GardenState,event:SignalEvent,at:number,state:SignalState){
  depth.events++;
  const node=garden.nodes.findLast(node=>node.eventId===event.id)??garden.nodes[garden.trunk];
  const nearest=depth.regions.reduce((best,region)=>Math.hypot(region.x-node.x,region.y-node.y)<Math.hypot(best.x-node.x,best.y-node.y)?region:best);
  if(event.layer==='body')nearest.strength=Math.min(1,nearest.strength+.13+state.memory*.012);
  if(event.layer==='air')for(const region of depth.regions)region.air=Math.min(1,region.air*.9+.16*event.velocity);
  for(const region of depth.regions){
    const members=garden.nodes.filter(node=>Math.hypot((node.x-region.x)/region.rx,(node.y-region.y)/region.ry)<1.4);
    region.nodes=members.length;
    if(members.length){region.cx=members.reduce((sum,node)=>sum+node.x,0)/members.length;region.cy=members.reduce((sum,node)=>sum+node.y,0)/members.length;}
  }
  const r=stream(depth.seed,'biological-glitch',event.id);
  if(at>8&&at-depth.lastGlitch>12&&(event.layer==='air'||event.layer==='grain'||event.intent==='noise'||event.intent==='error')&&r()<.035){depth.lastGlitch=at;depth.glitches++;depth.glitch={born:at,life:.08+r()*.22,node:garden.nodes.indexOf(node),offset:2+r()*3};}
}
export function membraneRegions(depth:MaterialDepth,mobile=false){return depth.regions.filter(region=>region.nodes>12&&region.strength>.15).slice(0,mobile?3:5);}
export function tissueAmount(region:MaterialRegion,depth:MaterialDepth){return Math.min(1,region.nodes/60)*region.strength*depth.density;}
export function bloomScale(age:number,mobile=false,preview=false){return preview?.65:1+Math.min(1,Math.max(0,age)/22)*(mobile?.8:1.7);}
