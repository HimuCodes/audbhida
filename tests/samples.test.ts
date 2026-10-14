import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleCatalog, sampleRateForKey } from '../src/lib/signal/samples.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';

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
  assert.ok(events.length<=2);assert.ok(events.every(event=>event.sampleId&&event.duration>3));
});
