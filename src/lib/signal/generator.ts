import { hash, random } from './prng.ts';
import type { Layer, SignalState } from './store.ts';
export interface SignalEvent {
  id: string; step: number; layer: Layer; midi: number; velocity: number; duration: number; pan: number; entropy: number; bend: number; offsets: number[]; flower?: 'bloom' | 'sprout'; plant?: boolean;
}
const scales = [[0,2,5,7,9], [0,2,3,5,7,9,10], [0,2,4,7,9]];
// Each four-bar phrase is addressed independently. Rendering never advances the PRNG.
export function generatePhrase(state: SignalState, variation = 0): SignalEvent[] {
  const base = random(`${state.seed}:motif`);
  const scale = scales[hash(state.seed) % scales.length];
  const motif = Array.from({length:4}, () => scale[Math.floor(base()*scale.length)]);
  const r = random(`${state.seed}:phrase:${variation}`);
  const result: SignalEvent[] = [];
  const add = (step: number, layer: Layer, midi: number, duration: number, velocity: number) => {
    const pan = (r()-.5)*.8, bend = r()-.5;
    const offsets = Array.from({length:18},()=>r()-.5);
    // Flowers are a visual reading of the same event, derived from existing
    // offsets so growth never consumes extra randomness or changes the score.
    // growth 1+ unlocks blooms on pulses, growth 3+ unlocks sprouts on air.
    let flower: SignalEvent['flower'];
    if (layer === 'pulse' && state.growth >= 1 && offsets[2] > 0.5 - Math.min(4, state.growth) * 0.14) flower = 'bloom';
    if (layer === 'air' && state.growth >= 3 && offsets[3] > 0.1 - (Math.min(4, state.growth) - 3) * 0.2) flower = 'sprout';
    result.push({id:`${variation}:${step}:${layer}`,step,layer,midi,duration,velocity,pan,entropy:state.entropy,bend,offsets,...(flower?{flower}:{})});
  };
  for(let bar=0;bar<4;bar++) {
    const root = 50 + [0,5,-2,2][bar];
    if(state.activeLayers.body) add(bar*16,'body',root,60/state.bpm*3.5,.3);
    for(let beat=0;beat<4;beat++) {
      const step = bar*16+beat*4;
      const chance = .15+state.density*.105+state.entropy*.12;
      const chosen = r();
      const change = variation>0 && r()<state.entropy*state.mutation*.09*(1-state.memory/10);
      const degree = motif[beat]+(change ? 2 : 0);
      if(state.activeLayers.pulse && (chosen<chance || (bar===0 && beat===0))) add(step,'pulse',62+degree,.5+r()*.35,.35+r()*.2);
    }
    if(state.activeLayers.grain && r()<.2+state.entropy*.4) add(bar*16+13,'grain',74,.25,.2);
    if(state.activeLayers.air && bar%2===1) add(bar*16+10,'air',86,1.8,.08);
  }
  return result.sort((a,b)=>a.step-b.step);
}
