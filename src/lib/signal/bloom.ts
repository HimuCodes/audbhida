import { hash, stream } from './prng.ts';
import { compose } from './composition.ts';
import type { GardenState } from './garden.ts';
import type { SignalEvent } from './generator.ts';
import type { SignalState } from './store.ts';

export interface Flower { node: number; born: number; angle: number; petals: number; radius: number; pollen: boolean; }
export function flowerPetals(flower: Flower, open: number) {
  const f=(value:number)=>value.toFixed(3);
  return Array.from({length:flower.petals},(_,i)=>{
    const angle=i/flower.petals*Math.PI*2,radius=flower.radius*open,x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
    return `M0 0C${f(x*.35-y*.3)} ${f(y*.35+x*.3)} ${f(x-y*.25)} ${f(y+x*.25)} ${f(x)} ${f(y)}C${f(x+y*.25)} ${f(y-x*.25)} ${f(x*.35+y*.3)} ${f(y*.35-x*.3)} 0 0`;
  });
}
/** Maturity comes from musical time, recurring harmony and an existing old branch. */
export function matureBloom(seed: string, flowers: Flower[], garden: GardenState, event: SignalEvent, at: number, state: SignalState, recurrence: number): Flower | undefined {
  const cap = garden.cap < 600 ? 2 : 3;
  if (flowers.length >= cap || state.memory < 3 || event.layer !== 'body' || event.gesture || recurrence < 3) return;
  if (garden.nodes.length < Math.min(140, garden.cap * .35) || at < 42 + hash(seed) % 17) return;
  if (event.midi % 12 !== compose(seed).tonic % 12) return;
  const r = stream(seed, 'bloom', flowers.length);
  if (flowers.length && at - flowers.at(-1)!.born < 50 + r() * 25) return;
  const used = new Set(flowers.map(flower => flower.node));
  const candidates = garden.nodes.map((node,index)=>({node,index})).filter(({node,index})=>node.parent !== null && node.children <= 1 && at - node.born > 8 && !used.has(index));
  if (!candidates.length) return;
  const choice = candidates[Math.floor(r() * candidates.length)];
  return { node: choice.index, born: at, angle: choice.node.angle, petals: 4 + Math.floor(r() * 2), radius: 17 + r() * 7, pollen: r() > .8 };
}
