export type Glyph = 'pulse' | 'anchor' | 'packet' | 'gate' | 'body' | 'echo' | 'noise' | 'bloom' | 'sprout' | 'plant';
export { canonicalGlyphs, glyphSource } from './glyph-source.ts';
export type { GlyphKind, GlyphPrimitive } from './glyph-source.ts';
export interface GlyphMark { d: string; fill?: boolean; opacity?: number; }
export function glyphGeometry(type: Glyph, entropy = 0, offsets: number[] = []): GlyphMark[] {
  const e = Math.max(0,Math.min(1,entropy));
  const box = (x:number,y:number,w:number,h:number,r:number) => `M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`;
  const dot = (x:number,y:number,r:number) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-r*2} 0`;
  if(type==='pulse') return [{d:box(4,8,8,8,e*4)},{d:`M12 12C${15+e*8} 12 ${16+e*3} ${12+e*9} ${21+e*6} ${12+e*9}`}];
  if(type==='anchor') return [{d:box(4,4,16,16,e*5),opacity:1-e*.65},{d:dot(12,12,2.5+e),fill:true}];
  if(type==='packet') return Array.from({length:9},(_,i)=>({d:dot(6+i%3*6+(offsets[i*2]??0)*e*18,6+Math.floor(i/3)*6+(offsets[i*2+1]??0)*e*18,1),fill:true}));
  if(type==='gate') return [{d:box(5,5,14,14,e*4),opacity:1-e*.5},{d:`M7 7Q${12+e*6} 12 17 17M17 7Q${12-e*6} 12 7 17`}];
  if(type==='body') return [{d:box(2-e*9,6-e*3,20+e*18,12+e*6,1+e*8),fill:true,opacity:.35-e*.15}];
  if(type==='echo') return [{d:box(3,5,11,11,e*4)},{d:box(9+e*6,10+e*5,11,11,e*4),opacity:.35}];
  if(type==='bloom') {
    const petal=(dx:number,dy:number,wob:number)=>`M12 12C${12+dx*.4+wob*e} ${12+dy*.4-wob*e} ${12+dx*.8-wob*e} ${12+dy*.8+wob*e} ${12+dx} ${12+dy}`;
    return [{d:dot(12,12,2+e),fill:true},
      {d:petal(-6,-7,(offsets[0]??0)*4)},{d:petal(6,-7,(offsets[1]??0)*4)},
      {d:petal(6,7,(offsets[2]??0)*4)},{d:petal(-6,7,(offsets[3]??0)*4)}];
  }
  if(type==='sprout') {
    const blade=(x:number,i:number)=>{const lean=(offsets[i]??0)*6+e*(i-1)*2;return `M${x} 20Q${x+lean} 13 ${x+lean*1.6} ${6+e*2+((offsets[i+3]??0)*2)}`;};
    return [{d:dot(12,20,1.2+e*.6),fill:true},{d:blade(7,0)},{d:blade(12,1)},{d:blade(17,2)}];
  }
  if(type==='plant') {
    const lean=(offsets[0]??0)*3+e*3;
    return [{d:dot(12,21,2.2+e*.8),fill:true},
      {d:`M12 21Q${(12.5+lean).toFixed(2)} 12 ${(14+lean).toFixed(2)} ${(4+e*1.5).toFixed(2)}`},
      {d:`M${(13+lean*.8).toFixed(2)} 10Q${(17+lean).toFixed(2)} 5.5 ${(20+lean).toFixed(2)} 8.5Q${(16+lean*.8).toFixed(2)} 12.5 ${(13+lean*.8).toFixed(2)} 10Z`}];
  }
  return Array.from({length:4},(_,i)=>({d:`M${3+i*4} 19Q${8+i*4+e*8} ${11-e*5} ${11+i*4} 5`,opacity:.5}));
}
