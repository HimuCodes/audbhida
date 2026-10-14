import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleCatalog, sampleRateForKey } from '../src/lib/signal/samples.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { SignalClock } from '../src/lib/signal/clock.ts';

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
test('ambient recordings overlap across phrase boundaries and melodies enter every phrase',()=>{
  for(let seed=0;seed<128;seed++){
    const state=initialState(seed.toString(16).padStart(4,'0'));
    const score=Array.from({length:5},(_,phrase)=>generatePhrase(state,0,phrase).map(event=>({...event,at:(phrase*64+event.step)*60/state.bpm/4}))).flat();
    const beds=score.filter(event=>event.sampleRole==='bed');
    for(let i=1;i<beds.length;i++)assert.ok(beds[i-1].at+beds[i-1].duration>beds[i].at+1.8,'outgoing recording survives the next fade-in');
    assert.equal(score.filter(event=>event.sampleRole==='melody').length,5);
  }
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
