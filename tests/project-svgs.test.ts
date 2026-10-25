import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TERMINATIONS, FAULT_POSITIONS, TRAVEL, TRACE, benchFrame, markerX, traceDrawX, settledTracePath } from '../src/lib/anatomy/reflection-bench.ts';
import { clampPos, gridOffset, commandedPose, plcOutput, headAngles } from '../src/lib/anatomy/light-to-motion.ts';
import {symbolDurationMs,symbolRamp} from '../src/lib/anatomy/below-abstraction.ts';
import {captureState} from '../src/lib/anatomy/air-to-capture.ts';

test('one launch origin drives cable travel, source trace and return marker', () => {
  assert.equal(traceDrawX(0), TRACE.xLaunch);
  for (const { frac } of Object.values(FAULT_POSITIONS)) {
    const arrival = 2 * TRAVEL * frac;
    assert.ok(Math.abs(traceDrawX(arrival) - markerX(frac)) < 1e-9);
    assert.notEqual(benchFrame('open',frac,arrival-.001).returning,null);
    assert.equal(benchFrame('open',frac,arrival).returning,null);
    assert.ok(markerX(frac)>TRACE.xLaunch && markerX(frac)<TRACE.xEnd);
  }
});
test('Nirvanagni holds each axis independently at the exact deadband boundary', () => {
  const current = {pan:20,tilt:-12};
  assert.deepEqual(commandedPose(50,50,current),current);
  assert.deepEqual(gridOffset(57.5,50),{gx:6,gy:0});
  assert.equal(commandedPose(57.5,50,current).pan,headAngles(57.5,50).pan);
  assert.equal(commandedPose(57.5,50,current).tilt,current.tilt);
  assert.equal(plcOutput(57.5,50),'PAN RIGHT');
  assert.equal(commandedPose(50,40,current).pan,current.pan);
  assert.equal(plcOutput(50,40),'TILT UP');
  assert.equal(plcOutput(50,50),'HOLD');
  assert.deepEqual(clampPos(-100,200),{x:6,y:92});
});
test('the settled source voltage is incident plus reflection, and matched has no return', () => {
  assert.deepEqual(Object.values(TERMINATIONS).map(t=>t.rho),[1,-1,.5,0]);
  for (const key of ['open','short','resistance','matched'] as const) {
    const level = TRACE.yBase - (1+TERMINATIONS[key].rho)*TRACE.yUnit;
    assert.ok(settledTracePath(key,1).endsWith(`${TRACE.xEnd.toFixed(1)} ${level.toFixed(1)}`));
  }
  for(let i=0;i<=100;i++) assert.equal(benchFrame('matched',.3,i/100).returning,null);
});
test('LoRa symbol time doubles per SF bit on the same fixed bandwidth and plot axis',()=>{
  assert.equal(symbolDurationMs(7),1.024);
  assert.equal(symbolDurationMs(8),2*symbolDurationMs(7));
  assert.equal(symbolDurationMs(9),4*symbolDurationMs(7));
  assert.notEqual(symbolRamp(7),symbolRamp(9));
});
test('a single EAPOL message cannot produce the illustrated handshake extraction',()=>{
  assert.deepEqual(captureState(0).pcapTicks,[]);
  assert.equal(captureState(.6).hccapxReady,false);
  assert.ok(captureState(.6).pcapTicks.includes('EAPOL M1'));
  assert.equal(captureState(1).hccapxReady,true);
  assert.equal(captureState(1,true).hccapxReady,false);
  assert.equal(captureState(1,true).observedCount,3);
});
