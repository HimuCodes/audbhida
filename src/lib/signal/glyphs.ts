export type Glyph = 'pulse' | 'anchor' | 'packet' | 'gate' | 'body' | 'echo' | 'noise';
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
  return Array.from({length:4},(_,i)=>({d:`M${3+i*4} 19Q${8+i*4+e*8} ${11-e*5} ${11+i*4} 5`,opacity:.5}));
}
