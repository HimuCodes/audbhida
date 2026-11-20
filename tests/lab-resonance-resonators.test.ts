import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PlateResponse } from '../src/lib/lab/resonance/resonators.ts';
import { SongResponse } from '../src/lib/lab/resonance/features.ts';
import { SongField } from '../src/lib/lab/resonance/field.ts';
import { Sand } from '../src/lib/lab/resonance/model.ts';
function spectrum(hz:number) { const s=new Float32Array(1024).fill(-Infinity);s[Math.round(hz/(48000/2048))]=-10;return s; }
const quiet=new Float32Array(1024).fill(-Infinity);

test('frequency-selective modes distinguish sub-bass and treble and ring down',()=>{
  const low=new PlateResponse(), high=new PlateResponse();let l,h;
  for(let i=0;i<120;i++) { l=low.update(spectrum(65),48000,1/30,true,.8);h=high.update(spectrum(7000),48000,1/30,true,.8); }
  assert.ok(low.weights[0] > low.weights[5]*5);assert.ok(high.weights[5]>high.weights[0]*5);
  assert.ok(l!.bass>l!.treble*3);assert.ok(h!.treble>h!.bass*3);
  const full=l!.ringing;
  for(let i=0;i<30;i++){l=low.update(quiet,48000,1/30,false,0);h=high.update(quiet,48000,1/30,false,0);}
  assert.ok(l!.ringing>0&&l!.ringing<full);assert.ok(l!.ringing>h!.ringing*2);
  for(let i=0;i<300;i++) l=low.update(quiet,48000,1/30,false,0);
  assert.ok(l!.ringing<.0001);
});

test('combined response includes deep sub-bass, normalizes fields and resets repeatably',()=>{
  const a=new SongResponse(),b=new SongResponse(),wave=new Float32Array(2048).fill(.15);
  for(let i=0;i<180;i++) {
    const bins=spectrum(i<90?25:7000),x=a.update(bins,wave,48000,1/30),y=b.update(bins,wave,48000,1/30);
    assert.deepEqual(x,y);assert.ok(Math.abs(x.weights.reduce((s,w)=>s+w,0)-1)<.00001);
    assert.ok(x.strength>=0&&x.strength<=1);
    if(i===89) {assert.equal(x.dominantBand,0);assert.ok(x.vibration.bass>.1);}
  }
  a.reset();b.reset();assert.deepEqual(a.weights,b.weights);
});

test('bass produces larger grain hops without replacing buffers; zero drive still settles',()=>{
  const field=new SongField(), low=new Sand(600,42), high=new Sand(600,42), buffer=low.x;
  let lower=0,higher=0;
  for(let i=0;i<180;i++){
    low.stepDriven(field,.7,0,null,{bass:1,treble:0});high.stepDriven(field,.7,0,null,{bass:0,treble:1});
    lower+=low.height.reduce((s,v)=>s+v,0);higher+=high.height.reduce((s,v)=>s+v,0);
  }
  assert.ok(lower>higher*1.5);assert.equal(low.x,buffer);
  const positions=low.x.slice();for(let i=0;i<120;i++)low.stepDriven(field,0,0,null,{bass:0,treble:0});
  assert.deepEqual(low.x,positions);assert.ok(low.height.every(h=>h===0));
});
