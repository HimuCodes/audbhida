import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generatePhrase, type SignalEvent } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { SignalClock } from '../src/lib/signal/clock.ts';
import { normalizeSeed, hash } from '../src/lib/signal/prng.ts';
import { glyphGeometry } from '../src/lib/signal/glyphs.ts';
import { scoreSVG } from '../src/lib/signal/visual.ts';import { countText, trackingOutput } from '../src/lib/artifacts.ts';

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
  const scheduled:{id:string;at:number;offset:number}[]=[];
  const clock=new SignalClock(state,()=>now,(event,at)=>scheduled.push({id:event.id,at,offset:event.microtiming??0}));
  clock.start();
  for(now=.025;now<180;now+=.025)clock.tick();
  assert.ok(scheduled.length>80);assert.ok(scheduled.length<500);
  const keys=scheduled.map(event=>`${event.id}@${event.at.toFixed(5)}`);
  assert.equal(new Set(keys).size,keys.length);
  for(const event of scheduled){const step=(event.at-event.offset-.12)/clock.stepDuration;assert.ok(Math.abs(step-Math.round(step))<.000001);}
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
test('growth never rewrites the composition',()=>{
  const seed='73F2';
  const bare=generatePhrase({...initialState(seed),growth:0},3);
  assert.ok(bare.every(e=>!('flower' in e)));
  const g1=generatePhrase({...initialState(seed),growth:1},3);
  const g4=generatePhrase({...initialState(seed),growth:4},3);
  assert.deepEqual(generatePhrase({...initialState(seed),growth:4},3),g4);
  assert.deepEqual(g1,bare);
  assert.deepEqual(g4,bare);
  // the melody is the identity of a seed and must survive any growth
  const melody=(phrase:typeof bare)=>phrase.filter(e=>e.layer==='pulse'&&!e.plant).map(e=>[e.step,e.midi,e.velocity]);
  assert.deepEqual(melody(g1),melody(bare));
  assert.deepEqual(melody(g4),melody(bare));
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
test('plant glyph renders and survives entropy morph',()=>{
  for(const entropy of [0,.31,1]){
    const marks=glyphGeometry('plant',entropy,Array(18).fill(.2));
    assert.ok(marks.length>=2);
    assert.ok(marks.every(m=>!m.d.includes('NaN')));
  }
});

 test('scheduled visual timestamps are independent of lookahead callback cadence',()=>{
  const replay=(cadence:number)=>{
    let now=0;
    const records:{id:string;at:number}[]=[],state=initialState('73F2');
    const clock=new SignalClock(state,()=>now,(event,at)=>records.push({id:event.id,at:Math.round(clock.timeAt(at)*1e9)/1e9}));
    clock.start();
    for(now=cadence;now<60.2;now+=cadence)clock.tick();
    clock.stop();return records.filter(item=>item.at<=60);
  };
  assert.deepEqual(replay(.025),replay(.05));
 });
