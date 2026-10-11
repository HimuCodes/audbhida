import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generatePhrase, type SignalEvent } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { SignalClock } from '../src/lib/signal/clock.ts';
import { normalizeSeed, hash } from '../src/lib/signal/prng.ts';
import { glyphGeometry } from '../src/lib/signal/glyphs.ts';
import { scoreSVG, spineY, position } from '../src/lib/signal/visual.ts';import { countText, trackingOutput } from '../src/lib/artifacts.ts';

test('a share seed reconstructs the same musical and visual events',()=>{
  const state=initialState('73F2');
  const phrase=generatePhrase(state,3);
  assert.deepEqual(generatePhrase(initialState('73F2'),3),phrase);
  assert.notDeepEqual(generatePhrase(initialState('A19C'),3),phrase);
  assert.equal(scoreSVG(phrase,state),scoreSVG(generatePhrase(state,3),state));
  assert.equal(normalizeSeed('a19c'),'A19C');assert.equal(normalizeSeed('<script>'),'73F2');
});
test('three minutes of clock scheduling stays on the musical grid without duplicates',()=>{
  const state=initialState('73F2');let now=0;
  const scheduled:{id:string;at:number}[]=[];
  const clock=new SignalClock(state,()=>now,(event,at)=>scheduled.push({id:event.id,at}));
  clock.start();
  for(now=.025;now<180;now+=.025)clock.tick();
  assert.ok(scheduled.length>80);assert.ok(scheduled.length<500);
  const keys=scheduled.map(event=>`${event.id}@${event.at.toFixed(5)}`);
  assert.equal(new Set(keys).size,keys.length);
  for(const event of scheduled){const step=(event.at-.12)/clock.stepDuration;assert.ok(Math.abs(step-Math.round(step))<.000001);}
  clock.stop();
});
test('hold repeats a phrase while the playhead keeps advancing',()=>{
  const state=initialState('73F2');state.held=true;let now=0;
  const clock=new SignalClock(state,()=>now,()=>{});clock.start();
  const original=clock.events;
  for(now=.025;now<180;now+=.025)clock.tick();
  assert.deepEqual(clock.events,original);assert.ok(clock.step>0);
  clock.stop();
});
test('pause freezes position, and resume continues from that position',()=>{
  const state=initialState();let now=0;
  const clock=new SignalClock(state,()=>now,()=>{});clock.start();now=3;clock.tick();
  const position=clock.step;clock.stop();now=9;assert.equal(clock.step,position);
  clock.resume();assert.ok(Math.abs(clock.step-position)<.000001);now+=.3;assert.ok(clock.step>position);clock.stop();
});
test('muting every layer produces silence in the shared event stream',()=>{
  const state=initialState();state.activeLayers={pulse:false,body:false,grain:false,air:false};
  assert.deepEqual(generatePhrase(state),[]);
});
test('entropy morphs the same glyph without changing its vocabulary',()=>{
  for(const glyph of ['pulse','anchor','packet','gate','body','echo','noise'] as const){
    const rigid=glyphGeometry(glyph,0),organic=glyphGeometry(glyph,1,Array(18).fill(.3));
    assert.equal(rigid.length,organic.length);assert.notDeepEqual(rigid,organic);
    assert.ok(organic.every(mark=>!mark.d.includes('NaN')));
  }
});
test('word counts handle whitespace, line endings, and Unicode',()=>{
  assert.deepEqual(countText(''),{words:0,lines:0,characters:0});
  assert.deepEqual(countText('  hello\r\nworld 🌱'),{words:3,lines:2,characters:16});
});
test('control output has a dead zone and independent directional axes',()=>{
  assert.equal(trackingOutput(50,50),'HOLD');assert.equal(trackingOutput(72,35),'RIGHT + UP');
  assert.equal(trackingOutput(20,80),'LEFT + DOWN');assert.equal(trackingOutput(50,20),'UP');
});
test('growth thickens the garden and re-rolls harmony, but never the melody',()=>{
  const seed='73F2';
  const bare=generatePhrase({...initialState(seed),growth:0},3);
  assert.ok(bare.every(e=>!('flower' in e)));
  const g1=generatePhrase({...initialState(seed),growth:1},3);
  const g4=generatePhrase({...initialState(seed),growth:4},3);
  assert.deepEqual(generatePhrase({...initialState(seed),growth:4},3),g4);
  const blooms=(phrase:typeof bare)=>phrase.filter(e=>e.flower==='bloom').length;
  // visible steps: roughly a quarter of pulses at growth 1, most of them at 4
  assert.ok(blooms(g1)>=2,`growth 1 too sparse: ${blooms(g1)}`);
  assert.ok(blooms(g4)>blooms(g1)*2,`growth 4 not much fuller: ${blooms(g4)} vs ${blooms(g1)}`);
  assert.ok(g4.some(e=>e.flower==='sprout'));
  assert.ok(g1.every(e=>e.flower!=='sprout'));
  // the melody is the identity of a seed and must survive any growth
  const melody=(phrase:typeof bare)=>phrase.filter(e=>e.layer==='pulse'&&!e.plant).map(e=>[e.step,e.midi,e.velocity]);
  assert.deepEqual(melody(g1),melody(bare));
  assert.deepEqual(melody(g4),melody(bare));
  // harmony does move, otherwise growing is visually inert
  const harmony=(phrase:typeof bare)=>phrase.filter(e=>e.layer==='body').map(e=>e.midi);
  assert.notDeepEqual(harmony(g4),harmony(bare));
});
test('bloom and sprout morph without changing vocabulary or NaNs',()=>{
  for(const glyph of ['bloom','sprout'] as const){
    const rigid=glyphGeometry(glyph,0),organic=glyphGeometry(glyph,1,Array(18).fill(.3));
    assert.equal(rigid.length,organic.length);assert.notDeepEqual(rigid,organic);
    assert.ok(organic.every(mark=>!mark.d.includes('NaN')));
  }
});
test('hero trace creates no audio at import and respects reduced motion',()=>{
  const source=readFileSync('src/components/signal/Trace.astro','utf8');
  assert.ok(!source.includes('new AudioContext'));
  assert.ok(source.includes('prefers-reduced-motion'));
  assert.ok(source.includes('../../lib/signal/runtime'));
});
test('planting is reproducible and never disturbs the generated score',()=>{
  const makePlant=(index:number,step:number,midi:number):SignalEvent=>({id:`plant:${index}`,step,layer:'pulse',midi,duration:.55,velocity:.48,pan:0,entropy:.31,bend:.2,offsets:Array.from({length:18},(_,k)=>hash(`73F2:plant:${index}:${k}`)/4294967296-.5),plant:true});
  const build=(plants:SignalEvent[])=>{const state=initialState('73F2');const clock=new SignalClock(state,()=>0,()=>{});plants.forEach(p=>clock.addPlant(p));return clock.events;};
  const a=build([makePlant(0,10,74),makePlant(1,42,67)]);
  const b=build([makePlant(0,10,74),makePlant(1,42,67)]);
  assert.deepEqual(a,b);
  const bare=build([]);
  assert.deepEqual(a.filter(e=>!e.plant),bare);
  assert.equal(a.filter(e=>e.plant).length,2);
  // order is musical, and plants share the step space with the score
  assert.deepEqual(a.map(e=>e.step),[...a].sort((p,q)=>p.step-q.step).map(e=>e.step));
  assert.equal(new Set(a.map(e=>e.id)).size,a.length);
});
test('branches lean, alternate direction, and stay short',()=>{
  const state=initialState('73F2');
  const events=generatePhrase(state,2);
  const xs=new Set(), dirs=new Set();
  let maxOff=0;
  for(const e of events){
    const p=position(e,900,320,.31,4,0,'73F2');
    const dx=Math.abs(p.x-p.ax), dy=Math.abs(p.y-p.vine);
    assert.ok(Number.isFinite(dx)&&Number.isFinite(dy));
    // branches must actually leave the spine horizontally
    if(dx>.5)xs.add(p.x.toFixed(2));
    if(e.layer!=='body'&&e.layer!=='air')dirs.add(Math.sign(p.y-p.vine));
    maxOff=Math.max(maxOff,dy);
  }
  assert.ok(xs.size>3,'expected branches to fan across several x positions');
  assert.ok(dirs.has(1)&&dirs.has(-1),'expected branches to alternate direction');
  // and stay far shorter than the old flat tick (which reached ~64px)
  assert.ok(maxOff<45,`branch too long: ${maxOff}`);
});
test('plant glyph renders and survives entropy morph',()=>{
  for(const entropy of [0,.31,1]){
    const marks=glyphGeometry('plant',entropy,Array(18).fill(.2));
    assert.ok(marks.length>=2);
    assert.ok(marks.every(m=>!m.d.includes('NaN')));
  }
});
test('spine vine is deterministic, finite, and seed-sensitive',()=>{
  for(const seed of ['73F2','A19C'])for(const entropy of [0,.31,1]){
    const a=Array.from({length:65},(_,s)=>spineY(s,320,entropy,seed));
    assert.ok(a.every(y=>Number.isFinite(y)&&y>60&&y<280));
    assert.deepEqual(a,Array.from({length:65},(_,s)=>spineY(s,320,entropy,seed)));
  }
  assert.notDeepEqual(
    Array.from({length:65},(_,s)=>spineY(s,320,.31,'73F2')),
    Array.from({length:65},(_,s)=>spineY(s,320,.31,'A19C')));
  const state=initialState('73F2');
  for(const e of generatePhrase(state,0)){
    const p=position(e,900,320,state.entropy,4,0,state.seed);
    assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.vine));
    assert.ok(p.x>=0&&p.x<=900&&p.y>=-40&&p.y<=360);
  }
});
