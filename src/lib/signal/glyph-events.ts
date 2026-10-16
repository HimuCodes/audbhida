import { stream } from './prng.ts';
import { matureBloom, type Flower } from './bloom.ts';
import type { GlyphKind } from './glyphs.ts';
import type { GardenState } from './garden.ts';
import type { SignalEvent } from './generator.ts';
import type { SignalState } from './store.ts';

export interface LivingGlyph {
  id: string; eventId: string; kind: GlyphKind; born: number; lifetime: number;
  path: number[]; anchor?: {x:number;y:number}; energy: number; angle: number;
  colour: 'ink'|'signal'|'rose'|'mint'; held?: boolean;
}
export interface GlyphEcology { seed: string; events: number; glyphs: LivingGlyph[]; flowers: Flower[]; recurrence: Record<string,number>; lastNode: Record<string,number>; cap: number; }
export const createEcology = (seed: string, cap = 40): GlyphEcology => ({ seed, events: 0, glyphs: [], flowers: [], recurrence: {}, lastNode: {}, cap });
export function expireGlyphs(ecology: GlyphEcology, at: number) { ecology.glyphs = ecology.glyphs.filter(glyph => at - glyph.born < glyph.lifetime); }

/** Audio, structure and this vocabulary all consume the same SignalEvent. */
export function feedGlyphs(ecology: GlyphEcology, garden: GardenState, event: SignalEvent, at: number, state: SignalState) {
  expireGlyphs(ecology, at);
  if (event.gesture === 'end') { ecology.glyphs.forEach(glyph => { if (glyph.held) { glyph.held=false; glyph.lifetime=Math.min(glyph.lifetime,at-glyph.born+.6); } }); return; }
  const ordinal=ecology.events++, r=stream(ecology.seed,'glyphMotion',`${event.id}:${ordinal}`);
  const key=`${event.layer}:${event.midi}`, repeats=ecology.recurrence[key]=(ecology.recurrence[key]??0)+1;
  if(Object.keys(ecology.recurrence).length>128){const oldest=Object.keys(ecology.recurrence)[0];delete ecology.recurrence[oldest];delete ecology.lastNode[oldest];}
  let target=garden.nodes.findLastIndex(node=>node.eventId===event.id);
  if(target<0)target=garden.trunk;
  const path=[target];let parent=garden.nodes[target]?.parent;
  while(parent!==null&&parent!==undefined&&path.length<10){path.unshift(parent);parent=garden.nodes[parent].parent;}
  const emit=(kind:GlyphKind,colour:LivingGlyph['colour'],lifetime:number,anchor=event.anchor)=>{
    ecology.glyphs.push({id:`${ordinal}:${kind}`,eventId:event.id,kind,born:at,lifetime,path,anchor:kind==='anchor'||kind==='hold'?anchor:undefined,energy:event.velocity,angle:(event.interval??0)<0?Math.PI:0,colour,held:kind==='hold'});
  };
  const kind=event.intent ?? (event.plant?'anchor':event.layer==='body'?state.held?'hold':'body':event.layer==='air'?'noise':event.layer==='grain'?event.sampleRole==='melody'?'echo':event.sampleRole==='accent'?'noise':'packet':Math.abs(event.interval??0)>=5&&ordinal%5===0?'vector':'pulse');
  const colour:LivingGlyph['colour']=kind==='body'||kind==='echo'?'rose':kind==='noise'?'mint':kind==='pulse'||kind==='packet'||kind==='vector'?'signal':'ink';
  emit(kind,colour,kind==='body'?5:kind==='anchor'?6:kind==='hold'?8:2.2+r()*1.2);
  if(kind==='anchor')emit('pulse','signal',1.6);
  if(repeats>=3&&ordinal%4===0&&!event.gesture){
    const repeatKind=ordinal%8===0?'relay':'echo';emit(repeatKind,'ink',3.5);
    if(repeatKind==='relay'){
      let from=ecology.lastNode[key];
      if(from===undefined||from===target){const node=garden.nodes[target];from=garden.nodes.findIndex((other,index)=>index!==target&&other.children===0&&Math.hypot(other.x-node.x,other.y-node.y)>25&&Math.hypot(other.x-node.x,other.y-node.y)<140);}
      if(from!==undefined&&from>=0)ecology.glyphs.at(-1)!.path=[from,target];
    }
  }
  ecology.lastNode[key]=target;
  if(event.layer==='body'&&event.step===0&&(state.density<5||Object.values(state.activeLayers).some(enabled=>!enabled)))emit('gate','ink',3);
  if(event.sampleRole==='accent'&&state.mutation>=3&&ordinal>90&&r()<.08)emit('error','ink',.65);
  const flower=matureBloom(ecology.seed,ecology.flowers,garden,event,at,state,repeats);
  if(flower){ecology.flowers.push(flower);emit('bloom','rose',5);ecology.glyphs.at(-1)!.path=[flower.node];}
  if(ecology.glyphs.length>ecology.cap)ecology.glyphs.splice(0,ecology.glyphs.length-ecology.cap);
}
