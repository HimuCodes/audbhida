import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paletteFor} from '../src/lib/signal/palettes.ts';
import {createDepth,feedDepth,membraneRegions,tissueAmount,bloomScale} from '../src/lib/signal/depth.ts';
import {initialState} from '../src/lib/signal/store.ts';
import {createGarden,feedGarden} from '../src/lib/signal/garden.ts';
import {generatePhrase} from '../src/lib/signal/generator.ts';
import {atmosphereSize} from '../src/lib/signal/atmosphere.ts';
test('atmosphere buffers stay bounded on small screens and very large displays',()=>{for(const[width,height]of[[320,568],[390,844],[1280,900],[7680,4320]]){const full=atmosphereSize(width,height),preview=atmosphereSize(width,height,true);assert.ok(full.width<=512&&full.height<=320);assert.ok(preview.width<=180&&preview.height<=320);assert.ok(full.width>=96&&full.height>=64);}});
test('seed palettes and bounded material territories are reproducible',()=>{const names=new Set();for(const seed of['73F2','A19C','0B77','FFFF','8C31','006A']){names.add(paletteFor(seed).name);assert.deepEqual(createDepth(seed),createDepth(seed));assert.ok(createDepth(seed).regions.length<=5);assert.ok(createDepth(seed,true).regions.length<=3);}assert.ok(names.size>=3);});
test('matter follows musical/garden state without unbounded tissue or rapid glitches',()=>{
  const run=()=>{const state=initialState(),garden=createGarden(state.seed),depth=createDepth(state.seed);let last=-Infinity;
    for(let phrase=0;phrase<24;phrase++)for(const event of generatePhrase(state,Math.floor(phrase/3),phrase)){const at=(phrase*64+event.step)*60/state.bpm/4;feedGarden(garden,event,at,state);feedDepth(depth,garden,event,at,state);if(depth.lastGlitch>last){assert.ok(depth.lastGlitch-last>12);last=depth.lastGlitch;}assert.ok(membraneRegions(depth).length<=5);assert.ok(depth.regions.every(region=>tissueAmount(region,depth)<=1&&Number.isFinite(region.cx)));}return depth;};
  assert.deepEqual(run(),run());assert.ok(run().regions.some(region=>region.strength>0));assert.ok(bloomScale(60)<=2.7&&bloomScale(60,true)<=1.8);
});
