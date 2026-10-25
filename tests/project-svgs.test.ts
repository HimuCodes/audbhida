import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TERMINATIONS, FAULT_POSITIONS, TRAVEL, TRACE, benchFrame, markerX, traceDrawX, settledTracePath } from '../src/lib/anatomy/reflection-bench.ts';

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
test('the settled source voltage is incident plus reflection, and matched has no return', () => {
  assert.deepEqual(Object.values(TERMINATIONS).map(t=>t.rho),[1,-1,.5,0]);
  for (const key of ['open','short','resistance','matched'] as const) {
    const level = TRACE.yBase - (1+TERMINATIONS[key].rho)*TRACE.yUnit;
    assert.ok(settledTracePath(key,1).endsWith(`${TRACE.xEnd.toFixed(1)} ${level.toFixed(1)}`));
  }
  for(let i=0;i<=100;i++) assert.equal(benchFrame('matched',.3,i/100).returning,null);
});
