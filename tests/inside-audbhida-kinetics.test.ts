import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveSpecimen, WIND_SECONDS } from '../src/lib/inside-audbhida/model.ts';
import { drumScore, TRANSPORT, TAU } from '../src/lib/inside-audbhida/score.ts';
import { Kinetics, mechanicalPose, WIND_ANGLE } from '../src/lib/inside-audbhida/kinetics.ts';
import { paperPoint, beltPoints, ratchetRadius } from '../src/lib/inside-audbhida/geometry.ts';
import { pulleyTangents } from '../src/lib/inside-audbhida/reference-motion.ts';

test('mechanical responses are identical across frame rates, stalls and repeated checkpoints', () => {
  const score=drumScore(deriveSpecimen('4C2A')), original=JSON.stringify(score.specimen);
  for(const dt of [1/30,1/60,1/120,.43]){
    const dynamics=new Kinetics(score);let t=0;
    for(const target of [.1,.3,.45,1,6.82,12,24,32]){
      while(t+dt<target){t+=dt;dynamics.advanceTo(t);}
      t=target;const pose=dynamics.advanceTo(target);
      assert.deepEqual(pose,mechanicalPose(score,target));
      assert.deepEqual(dynamics.advanceTo(target),pose);
      assert.equal(dynamics.committed,score.pins.filter(p=>p.entry.at+WIND_SECONDS<=target).length);
    }
  }
  assert.equal(JSON.stringify(score.specimen),original);
});

test('winding and clutch finish before the first unchanged scheduled onset',()=>{
  const score=drumScore(deriveSpecimen('4C2A'));
  assert.equal(mechanicalPose(score,0).crankAngle,0);
  assert.equal(mechanicalPose(score,.3).crankAngle,WIND_ANGLE);
  assert.equal(mechanicalPose(score,.44).clutch,1);
  for(const time of [1,10,30])assert.equal(mechanicalPose(score,time).crankAngle,WIND_ANGLE);
  const still=mechanicalPose(score,0,true);
  assert.deepEqual(mechanicalPose(score,20,true).lanes,still.lanes);
  assert.equal(mechanicalPose(score,20,true).progress,still.progress);
});

test('paper travel and roller revolutions agree and the leading root is visible early',()=>{
  assert.equal(TRANSPORT.travel,TAU*TRANSPORT.ratio*TRANSPORT.radius);
  const root=paperPoint(65,280,0);
  assert.ok(root[1]>TRANSPORT.exit&&root[2]>=14);
  for(const x of [0,65,500,1000])assert.deepEqual(paperPoint(x,280,1,false),paperPoint(x,280,1,true));
  assert.ok(paperPoint(0,250,1)[2]<70);
});

test('projector pulley tangents seat on both circles and the closed belt stays finite',()=>{
  const a:[number,number]=[-22,75],b:[number,number]=[104,17];
  for(const [p,q] of pulleyTangents(a,18.35,b,3.35)){
    assert.ok(Math.abs(Math.hypot(p[0]-a[0],p[1]-a[1])-18.35)<1e-9);
    assert.ok(Math.abs(Math.hypot(q[0]-b[0],q[1]-b[1])-3.35)<1e-9);
    const line=[q[0]-p[0],q[1]-p[1]];
    assert.ok(Math.abs(line[0]*(p[0]-a[0])+line[1]*(p[1]-a[1]))<1e-8);
  }
  assert.ok(beltPoints().every(p=>p.every(Number.isFinite)));
  for(let a=0;a<TAU;a+=.005)assert.ok(ratchetRadius(a)>=14.59&&ratchetRadius(a)<=15.501);
});
