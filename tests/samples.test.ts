import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleCatalog, sampleRateForKey } from '../src/lib/signal/samples.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { SignalClock } from '../src/lib/signal/clock.ts';
import { compatibleMaterial, selectMaterials } from '../src/lib/signal/materials.ts';
import { compose } from '../src/lib/signal/composition.ts';

test('ten full-duration sources cover glitches, melodies, and textures within the delivery budget',()=>{
  const manifest=JSON.parse(readFileSync('public/audio/oddity/sources.json','utf8'));
  assert.equal(sampleCatalog.length,10);assert.equal(new Set(sampleCatalog.map(sample=>sample.id)).size,10);
  assert.deepEqual(new Set(sampleCatalog.map(sample=>sample.kind)),new Set(['glitch','melody','texture']));
  assert.ok(manifest.samples.reduce((bytes:number,sample:{bytes:number})=>bytes+sample.bytes,0)<2*1024*1024);
  for(const sample of sampleCatalog){const source=manifest.samples.find((entry:{id:string})=>entry.id===sample.id);assert.ok(Math.abs(source.seconds-sample.seconds)<.02);assert.ok(source.seconds>3);}
});
test('recorded tonal material transposes to the seed’s key or its relative major',()=>{
  for(const sample of sampleCatalog)for(const tonic of [45,48,50,52])for(const minor of [false,true]){
    const rate=sampleRateForKey(sample,tonic,minor);assert.ok(rate>=.7&&rate<=1.42);
    if(sample.root!==null){const note=sample.root+Math.round(12*Math.log2(rate));assert.equal((note+24)%12,(tonic+(minor?3:0))%12);}
  }
  const events=generatePhrase(initialState()).filter(event=>event.layer==='grain');
  assert.ok(events.every(event=>event.sampleId&&event.duration>3));
});
test('ambient recordings overlap and only compatible melodies enter each phrase',()=>{
  for(let seed=0;seed<128;seed++){
    const state=initialState(seed.toString(16).padStart(4,'0'));
    const score=Array.from({length:5},(_,phrase)=>generatePhrase(state,0,phrase).map(event=>({...event,at:(phrase*64+event.step)*60/state.bpm/4}))).flat();
    const beds=score.filter(event=>event.sampleRole==='bed');
    for(let i=1;i<beds.length;i++)assert.ok(beds[i-1].at+beds[i-1].duration>beds[i].at+1.8,'outgoing recording survives the next fade-in');
    const composition=compose(state.seed),plan=selectMaterials({seed:state.seed,tonic:composition.tonic,minor:composition.scale[2]===3,bpm:state.bpm});
    assert.equal(score.filter(event=>event.sampleRole==='melody').length,plan.melody.length?5:0);
    assert.ok(score.some(event=>event.layer==='pulse')&&score.some(event=>event.layer==='body'),'generated voices remain when a melody does not fit');
  }
});

test('seeded material plans stay small, stable, and respect effective pitch and tempo together',()=>{
  let fallback=0;
  for(let i=0;i<128;i++){
    const state=initialState(i.toString(16).padStart(4,'0')),composition=compose(state.seed),context={seed:state.seed,tonic:composition.tonic,minor:composition.scale[2]===3,bpm:state.bpm};
    const plan=selectMaterials(context);assert.deepEqual(selectMaterials(context),plan);const choices=Object.values(plan).flat();
    assert.ok(choices.length<=4);assert.ok(plan.bed.length>0);
    for(const choice of plan.melody){assert.ok(Math.abs(12*Math.log2(choice.rate))<=3.001);assert.ok(choice.tempoDistance!==undefined&&choice.tempoDistance<=.22);}
    if(!plan.melody.length)fallback++;
  }
  assert.ok(fallback>0,'incompatible seeds use generated voices instead of a badly shifted melody');
  const melody=sampleCatalog.find(sample=>sample.kind==='melody')!;
  assert.equal(compatibleMaterial({...melody,bpm:0},{seed:'73F2',tonic:50,minor:false,bpm:86}),undefined,'unknown rhythmic metadata is not guessed');
  assert.equal(selectMaterials({seed:'73F2',tonic:50,minor:false,bpm:86},[]).melody.length,0,'an empty catalog has a deterministic fallback');
});
test('joining a running score catches up whole recordings on a beat and stays silent when paused',()=>{
  const state=initialState();let now=0;
  const dispatched:{event:ReturnType<typeof generatePhrase>[number],at:number}[]=[];
  const clock=new SignalClock(state,()=>now,(event,at)=>dispatched.push({event,at}));
  clock.start();now=4;clock.tick();dispatched.length=0;
  clock.joinSamples(()=>true);
  assert.deepEqual(dispatched.map(item=>item.event.sampleRole),['bed','melody']);
  for(const {event,at} of dispatched){assert.ok(at>=now&&at-now<=60/state.bpm);assert.ok(event.duration>6);assert.ok(event.id.startsWith('join:'));}
  dispatched.length=0;clock.joinSamples(()=>false);assert.equal(dispatched.length,0);
  clock.stop();clock.joinSamples(()=>true);assert.equal(dispatched.length,0);
});
