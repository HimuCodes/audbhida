import assert from 'node:assert/strict';
import test from 'node:test';
import {random} from '../src/lib/signal/prng.ts';
import {projectWaterPoint,waterHeightAt} from '../src/lib/water-picking.ts';

test('water picking follows the rendered camera ray and height field across aspect ratios',()=>{
  const rng=random('hero-water:sparkles'),noise=new Uint8Array(256*256);
  for(let i=0;i<noise.length;i++)noise[i]=Math.floor(rng()*256);
  const eye=[-2.22,20.84,11.94],normalize=(v:number[])=>{const n=Math.hypot(...v);return v.map(x=>x/n);};
  const f=normalize([-3.68-eye[0],7.85-eye[1],-4.34-eye[2]]),r=normalize([-f[2],0,f[0]]);
  const up=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const dot=(a:number[],b:number[])=>a.reduce((s,x,i)=>s+x*b[i],0);
  for(const aspect of[1,616/431,2])for(const time of[0,4,14])for(const [u,v]of[[.1,.1],[.5,.5],[.9,.9],[.2,.8],[.8,.2]]){
    const p=projectWaterPoint(noise,time,u,v,aspect),ray=p.map((x,i)=>x-eye[i]);
    assert.ok(p.every(Number.isFinite));assert.ok(Math.abs(p[1]-waterHeightAt(noise,time,p[0],p[2]))<.08,'pick lands on the raymarched surface');
    const sx=dot(ray,r)/(dot(ray,f)*.5773503),sy=dot(ray,up)/(dot(ray,f)*.5773503);
    assert.ok(Math.abs((sx/aspect+1)/2-u)<1e-9);assert.ok(Math.abs((1-sy)/2-v)<1e-9);
  }
});
