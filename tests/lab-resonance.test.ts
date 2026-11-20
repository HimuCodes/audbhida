import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sand, fieldAt, modeField, MODES, mixture } from '../src/lib/lab/resonance/model.ts';
const energy = (sand: Sand, hz: number) => sand.x.reduce((sum, x, i) => sum + fieldAt(x, sand.y[i], hz).value ** 2, 0) / sand.count;
test('analytical gradients agree with numerical differences', () => {
  for (const mode of MODES) {
    const x = .317, y = .628, h = 1e-6, field = modeField(x, y, mode.m, mode.n);
    assert.ok(Math.abs(field.dx - (modeField(x+h,y,mode.m,mode.n).value-modeField(x-h,y,mode.m,mode.n).value)/(2*h)) < 1e-6);
    assert.ok(Math.abs(field.dy - (modeField(x,y+h,mode.m,mode.n).value-modeField(x,y-h,mode.m,mode.n).value)/(2*h)) < 1e-6);
  }
});
test('each preset gathers grains toward its nodal lines', () => {
  for (const mode of MODES) { const sand = new Sand(1000); const before = energy(sand, mode.hz); for (let i=0;i<100;i++) sand.step(mode.hz,.65); assert.ok(energy(sand,mode.hz) < before*.04, mode.name); }
});
test('tuning keeps grains and rearranges them toward the new field', () => {
  const sand = new Sand(1000); for(let i=0;i<90;i++)sand.step(320,.7);
  const before = energy(sand,720), initial = sand.x.slice(); for(let i=0;i<110;i++)sand.step(720,.7);
  assert.notDeepEqual(sand.x,initial); assert.ok(energy(sand,720)<before*.05); assert.equal(sand.count,1000);
});
test('seeded inputs reproduce exactly and zero excitation holds particles', () => {
  const a=new Sand(200,42),b=new Sand(200,42);for(let i=0;i<30;i++){a.step(510,.5);b.step(510,.5);}assert.deepEqual(a.x,b.x);assert.deepEqual(a.y,b.y);const before=a.x.slice();a.step(510,0);assert.deepEqual(a.x,before);
});
test('damping suppresses local motion and grains stay inside the plate', () => {
  const a = new Sand(1), b = new Sand(1); a.x[0]=b.x[0]=.31;a.y[0]=b.y[0]=.42;
  a.step(320,.7);b.step(320,.7,{x:.31,y:.42});
  assert.ok(Math.hypot(b.x[0]-.31,b.y[0]-.42)<Math.hypot(a.x[0]-.31,a.y[0]-.42));
  const sand=new Sand(500);for(let i=0;i<100;i++)sand.step(1280,1);for(let i=0;i<sand.count;i++){assert.ok(sand.x[i]>=0&&sand.x[i]<=1);assert.ok(sand.y[i]>=0&&sand.y[i]<=1);}
});
test('frequency interpolation is continuous across preset boundaries',()=>{for(const mode of MODES.slice(1,-1)){const a=fieldAt(.21,.53,mode.hz-.001),b=fieldAt(.21,.53,mode.hz+.001);assert.ok(Math.abs(a.value-b.value)<1e-6);}assert.equal(mixture(0).t,0);assert.equal(mixture(2000).t,1);});
