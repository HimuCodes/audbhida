import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { canonicalGlyphs } from '../src/lib/signal/glyphs.ts';
import { createEcology, feedGlyphs, expireGlyphs } from '../src/lib/signal/glyph-events.ts';
import { glyphPosition, projectPoint, unprojectPoint } from '../src/lib/signal/glyph-motion.ts';
import { createGarden, feedGarden } from '../src/lib/signal/garden.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { artworkSVG } from '../src/lib/signal/audbhida-export.ts';

test('twelve primitives reproduce the canonical SVG, including the nine-dot packet',()=>{
  assert.equal(spawnSync(process.execPath,['scripts/extract-glyphs.mjs','--check']).status,0);
  assert.equal(Object.keys(canonicalGlyphs).length,12);assert.equal(canonicalGlyphs.packet.length,9);
  assert.deepEqual(canonicalGlyphs.packet.map(dot=>[dot.cx,dot.cy]),[[56,58],[71,58],[86,58],[56,73],[71,73],[86,73],[56,88],[71,88],[86,88]]);
});
function run(seed:string,seconds=300){
  const state=initialState(seed),garden=createGarden(seed),ecology=createEcology(seed);
  const seen=new Set<string>();let count=0;
  for(let phrase=0;phrase<32;phrase++)for(const event of generatePhrase(state,0,phrase)){
    const at=(phrase*64+event.step)*60/state.bpm/4;if(at>seconds)break;
    feedGarden(garden,event,at,state);feedGlyphs(ecology,garden,event,at,state);ecology.glyphs.forEach(glyph=>seen.add(glyph.kind));count++;
    assert.ok(ecology.glyphs.length<=40);assert.ok(ecology.flowers.length<=3);
  }
  return{ecology,garden,seen,count};
}
test('semantic glyph ecology is deterministic and remains bounded through long sessions',()=>{
  const first=run('73F2'),second=run('73F2');assert.deepEqual(first,second);
  assert.ok(first.seen.has('pulse')&&first.seen.has('packet')&&first.seen.has('echo')&&first.seen.has('body'));
  assert.ok(first.ecology.flowers.length>0,'mature harmony can flower');
  assert.ok(first.ecology.flowers.length/first.count<.02,'flowers remain rare');
  const print=artworkSVG(first.garden,first.ecology,300,{ink:'#171714',signal:'#315bd6',rose:'#c6a4a6',mint:'#a8c4ad'});
  assert.ok(print.includes('data-glyph="bloom"')&&print.includes('Audbhida, seed 73F2'),'the kept print includes mature flowers');
  expireGlyphs(first.ecology,10000);assert.equal(first.ecology.glyphs.length,0);
});
test('young gardens and rapid repeated gestures cannot spam blooms',()=>{
  const state=initialState(),garden=createGarden(state.seed),ecology=createEcology(state.seed);
  const chord=generatePhrase(state).find(event=>event.layer==='body')!;
  for(let i=0;i<300;i++){const event={...chord,id:`input:${i}`,intent:'hold' as const,gesture:'start' as const};feedGarden(garden,event,i/100,state);feedGlyphs(ecology,garden,event,i/100,state);}
  assert.equal(ecology.flowers.length,0);assert.ok(ecology.glyphs.length<=40);
});
test('held glyphs release and queued packet dots follow different positions on stored branches',()=>{
  const state=initialState(),garden=createGarden(state.seed),ecology=createEcology(state.seed);
  for(const event of generatePhrase(state)){feedGarden(garden,event,0,state);feedGlyphs(ecology,garden,event,0,state);}
  const packet=ecology.glyphs.find(glyph=>glyph.kind==='packet')!;
  assert.notDeepEqual(glyphPosition(packet,garden,1,false,0),glyphPosition(packet,garden,1,false,.5));
  const event={...generatePhrase(state)[0],intent:'hold' as const,gesture:'start' as const};feedGlyphs(ecology,garden,event,1,state);
  assert.ok(ecology.glyphs.some(glyph=>glyph.held));feedGlyphs(ecology,garden,{...event,gesture:'end'},2,state);assert.ok(ecology.glyphs.every(glyph=>!glyph.held));
});
test('desktop and portrait input use reversible projections of the same garden',()=>{
  for(const [width,height]of[[1280,900],[390,844]])for(const point of[{x:65,y:280},{x:900,y:50},{x:450,y:320}]){
    const restored=unprojectPoint(projectPoint(point,width,height),width,height);assert.ok(Math.abs(restored.x-point.x)<1e-8&&Math.abs(restored.y-point.y)<1e-8);
  }
});
