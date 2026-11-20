import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TERMINATIONS, FAULT_POSITIONS, TRAVEL, TRACE, benchFrame, markerX, traceDrawX, settledTracePath } from '../src/lib/anatomy/reflection-bench.ts';
import { clampPos, gridOffset, commandedPose, plcOutput, headAngles } from '../src/lib/anatomy/light-to-motion.ts';
import {symbolDurationMs,symbolRamp} from '../src/lib/anatomy/below-abstraction.ts';
import {captureState} from '../src/lib/anatomy/air-to-capture.ts';
import {phrase,SCALES,RULES,STEPS} from '../src/lib/anatomy/auralis.ts';
import {PI_MODES,DNS_PATH} from '../src/lib/anatomy/privacy-pi.ts';
import {scanState,SHEET_CONNECTIONS} from '../src/lib/anatomy/pid-vision.ts';
import {vmState,TOTAL_STEPS,STAGE_NAMES} from '../src/lib/anatomy/selene.ts';
import {runState,layerCount,STAGES} from '../src/lib/anatomy/samsara.ts';
import {contextFor,MODES} from '../src/lib/anatomy/dirac.ts';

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
test('every Auralis lit cell has exactly one note, including sparse rule 90',()=>{
  for(let scale=0;scale<SCALES.length;scale++) for(let rule=0;rule<RULES.length;rule++){
    const p=phrase(scale,rule);
    assert.deepEqual(p.notes.map(note=>note.step),p.rhythm.flatMap((on,step)=>on?[step]:[]));
    assert.equal(new Set(p.notes.map(note=>note.step)).size,p.notes.length);
    for(const note of p.notes){assert.ok(note.length>=1&&note.length<=4);assert.ok(note.step+note.length<=STEPS);assert.ok(note.degree<p.scale.intervals.length);}
    assert.deepEqual(p,phrase(scale,rule),'same choices give identical notes');
  }
  assert.equal(phrase(0,1).notes.length,2);
  assert.equal(phrase(0,0).notes.length,9);
});
test('Privacy Pi separates the shared resolver chain from configured proxy routes',()=>{
  assert.deepEqual(DNS_PATH,['device','Pi-hole','Unbound','resolver']);
  assert.deepEqual(PI_MODES.standard.services,['Pi-hole','Unbound']);
  assert.ok(!PI_MODES.standard.traffic.includes('Pi-hole' as never));
  assert.deepEqual(PI_MODES.paranoid.traffic,['proxy-aware app','Privoxy','Tor','internet']);
  assert.ok(!('maximum' in PI_MODES),'unproven default-VPN routing is not presented as working');
});
test('P&ID connections appear only after their required parts are recognized',()=>{
  assert.deepEqual(scanState(0).connections,[]);
  for(let frame=0;frame<=100;frame++){
    const state=scanState(frame/100);
    for(const id of state.connections){const link=SHEET_CONNECTIONS.find(link=>link.id===id)!;assert.ok(link.requires.every(part=>state.recognized.includes(part)));}
  }
  assert.equal(scanState(1).connections.length,5);
  assert.match(SHEET_CONNECTIONS.find(link=>link.id==='instrument-line')!.label,/senses/);
});
test('Selene visits its parser before actual bytecode and preserves indexed slots after Call',()=>{
  const stages=new Set(Array.from({length:TOTAL_STEPS+1},(_,i)=>vmState(i).stage));
  assert.deepEqual(stages,new Set(STAGE_NAMES));
  assert.equal(vmState(2).stage,'parser');
  assert.deepEqual(vmState(4).stack,['function: print']);
  assert.deepEqual(vmState(5).stack,['function: print','hello, world!']);
  assert.deepEqual(vmState(6).stack,vmState(5).stack);
  assert.equal(vmState(6).output,'hello, world!');
  assert.equal(vmState(6).done,true);
});
test('Samsara reruns check without deleting existing environment layers',()=>{
  assert.equal(layerCount(runState(0,false)),0);
  assert.equal(layerCount(runState(1,false)),STAGES.length);
  for(let i=0;i<=20;i++){
    const state=runState(i/20,true,3);
    assert.equal(layerCount(state),STAGES.length);assert.equal(state.runs,3);
    assert.ok(state.stages.every(status=>!['working','installed'].includes(status)));
  }
});
test('Dirac request examples distinguish FIM context, line hover and selected-range editing',()=>{
  assert.deepEqual(contextFor('completion'),['document prefix','document suffix','language']);
  assert.deepEqual(contextFor('hover'),['cursor line','language']);
  assert.ok(contextFor('fix').includes('diagnostics'));
  assert.ok(!contextFor('comment').includes('diagnostics'),'this comment example supplies no diagnostics');
  assert.ok(!('explain' in MODES));
});
