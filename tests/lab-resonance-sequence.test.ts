import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sand, MODES, modeField } from '../src/lib/lab/resonance/model.ts';
import { sequenceAt } from '../src/lib/lab/resonance/sequence.ts';
test('sequence visits six tones, loops, and releases its initial excitation', () => {
  assert.equal(new Set(Array.from({length:6},(_,i)=>sequenceAt(i*4.8+.01).hz)).size,6);
  assert.equal(sequenceAt(28.81).hz,sequenceAt(.01).hz);
  assert.ok(sequenceAt(.01).envelope>sequenceAt(2).envelope);
});
test('settled grains stay active and pitch changes produce larger displacement', () => {
  const sand=new Sand(500);for(let i=0;i<120;i++)sand.step(320,.7);
  const previous=sand.x.slice();sand.step(320,.7);
  const calm=sand.x.reduce((s,x,i)=>s+Math.abs(x-previous[i]),0);
  const before=sand.x.slice();sand.step(720,.7);
  const burst=sand.x.reduce((s,x,i)=>s+Math.abs(x-before[i]),0);
  assert.ok(calm>0);assert.ok(burst>calm*3);
  assert.ok(sand.height.every(h=>Number.isFinite(h)&&h>=0));
});
test('symmetric mode gradients match numerical differences', () => {
  for(const mode of MODES.filter(m=>m.sign===1)) {
    const x=.317,y=.628,h=1e-6,f=modeField(x,y,mode.m,mode.n,1);
    assert.ok(Math.abs(f.dx-(modeField(x+h,y,mode.m,mode.n,1).value-modeField(x-h,y,mode.m,mode.n,1).value)/(2*h))<1e-6);
    assert.ok(Math.abs(f.dy-(modeField(x,y+h,mode.m,mode.n,1).value-modeField(x,y-h,mode.m,mode.n,1).value)/(2*h))<1e-6);
  }
});
