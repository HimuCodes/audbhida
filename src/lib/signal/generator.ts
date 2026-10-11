import { hash, random } from './prng.ts';
import type { Layer, SignalState } from './store.ts';
export interface SignalEvent {
  id: string; step: number; layer: Layer; midi: number; velocity: number; duration: number; pan: number; entropy: number; bend: number; offsets: number[]; flower?: 'bloom' | 'sprout'; plant?: boolean;
}
const scales = [[0,2,5,7,9], [0,2,3,5,7,9,10], [0,2,4,7,9]];
// Growth re-rolls the harmony bed and thickens the garden. The melody stays put,
// so a seed still reproduces the same tune no matter how far it has grown.
const rootsByGrowth = [
  [0,5,-2,2],
  [0,7,3,5],
  [0,5,7,-2],
  [0,3,-2,5],
  [0,7,-2,2],
];
// Share of pulses that bloom, per growth level: 25 / 45 / 65 / 85 percent.
const bloomShare = (growth: number) => .25 + (Math.max(1, Math.min(4, growth)) - 1) * .2;
export function generatePhrase(state: SignalState, variation = 0): SignalEvent[] {
  const base = random(`${state.seed}:motif`);
  const scale = scales[hash(state.seed) % scales.length];
  const motif = Array.from({length:4}, () => scale[Math.floor(base()*scale.length)]);
  const r = random(`${state.seed}:phrase:${variation}`);
  const growth = Math.max(0, Math.min(4, state.growth));
  const roots = rootsByGrowth[growth];
  const result: SignalEvent[] = [];
  const add = (step: number, layer: Layer, midi: number, duration: number, velocity: number) => {
    const pan = (r()-.5)*.8, bend = r()-.5;
    const offsets = Array.from({length:18},()=>r()-.5);
    result.push({id:`${variation}:${step}:${layer}`,step,layer,midi,duration,velocity,pan,entropy:state.entropy,bend,offsets});
  };
  for(let bar=0;bar<4;bar++) {
    const root = 50 + roots[bar];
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
  // Blooms and sprouts are assigned by ranking, not by one random offset: with
  // only a handful of events a single draw is far too noisy to see growth.
  const dress=(layer:Layer, share:number, flower:'bloom'|'sprout')=>{
    const pool=result.filter(e=>e.layer===layer&&!e.flower);
    if(!pool.length)return;
    const ranked=[...pool].sort((a,b)=>rank(a,state.seed,variation,'bloom')-rank(b,state.seed,variation,'bloom'));
    for(const event of ranked.slice(0,Math.round(pool.length*share)))event.flower=flower;
  };
  if(growth>=1) dress('pulse', bloomShare(growth), 'bloom');
  if(growth>=3) { const s=.4+(growth-3)*.2; dress('air',s,'sprout'); dress('body',s,'sprout'); }
  return result.sort((a,b)=>a.step-b.step);
}
const rank=(event:SignalEvent,seed:string,variation:number,tag:string)=>hash(`${seed}:${variation}:${event.step}:${event.layer}:${tag}`)%100000;
