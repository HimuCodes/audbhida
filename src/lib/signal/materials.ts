import { sampleCatalog, sampleRateForKey, type SoundSample, type SampleRole } from './samples.ts';
import { stream } from './prng.ts';

export interface MaterialContext { seed:string; tonic:number; minor:boolean; bpm:number; }
export interface MaterialChoice { sample:SoundSample; rate:number; score:number; tempoDistance?:number; }

/** A whole recording's pitch shift also changes its tempo; evaluate both together. */
export function compatibleMaterial(sample:SoundSample,context:MaterialContext):MaterialChoice|undefined{
  const rate=sampleRateForKey(sample,context.tonic,context.minor),shift=Math.abs(12*Math.log2(rate));
  const tempoDistance=sample.bpm>0?Math.min(...[.5,1,2].map(multiplier=>Math.abs(sample.bpm*rate*multiplier-context.bpm)/context.bpm)):undefined;
  if(sample.kind==='melody'&&(sample.root===null||tempoDistance===undefined||shift>3.001||tempoDistance>.22))return;
  if(sample.role==='bed'&&(sample.seconds/rate<8*60/context.bpm+1.8||(tempoDistance!==undefined&&tempoDistance>.4)))return;
  return{sample,rate,tempoDistance,score:1-shift/12-(tempoDistance??0)*.7};
}

/** At most two beds, one compatible melody, and one accent for a seed. */
export function selectMaterials(context:MaterialContext,catalog:SoundSample[]=sampleCatalog):Record<SampleRole,MaterialChoice[]>{
  const result={} as Record<SampleRole,MaterialChoice[]>;
  for(const role of ['bed','melody','accent'] as const){
    result[role]=catalog.filter(sample=>sample.role===role).flatMap(sample=>{
      const choice=compatibleMaterial(sample,context);return choice?[choice]:[];
    }).sort((a,b)=>{
      const rank=(choice:MaterialChoice)=>choice.score+stream(context.seed,'material',choice.sample.id)()*.35;
      return rank(b)-rank(a)||a.sample.id.localeCompare(b.sample.id);
    }).slice(0,role==='bed'?2:1);
  }
  return result;
}
