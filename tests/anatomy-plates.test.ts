import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TERMINATIONS,
  FAULT_POSITIONS,
  benchFrame,
  formatRho,
  faultX,
  markerX,
  outgoingHead,
  returningHead,
  settledTracePath,
  traceDrawX,
  tracePath,
  TRAVEL,
  CABLE,
  TRACE,
} from '../src/lib/anatomy/reflection-bench.ts';
import { STACK_LAYERS, layerPositions, nextSelection, chirpPath } from '../src/lib/anatomy/below-abstraction.ts';
import { clampPos, gridOffset, headAngles, isHolding, plcOutput, formatOffset, FIELD } from '../src/lib/anatomy/light-to-motion.ts';
import { PACKETS, captureState, packetAt, PCAP_CAP } from '../src/lib/anatomy/air-to-capture.ts';
import { PI_MODULES, activeModules, routeNote } from '../src/lib/anatomy/privacy-pi.ts';
import { SHEET_SYMBOLS, SCAN, scanState } from '../src/lib/anatomy/pid-vision.ts';
import { STAGES, runState, layerCount, machineLine } from '../src/lib/anatomy/samsara.ts';
import { SOURCE_LINES, TOKENS, BYTECODE, vmState, stepForward, stepBack, TOTAL_STEPS } from '../src/lib/anatomy/selene.ts';
import { MODES, MODE_KEYS, CONTEXT_SOURCES, contextFor, responseFor } from '../src/lib/anatomy/dirac.ts';
import { SCALES, RULES, STEPS, rhythmRow, phrase, noteName } from '../src/lib/anatomy/auralis.ts';

test('reflections follow Γ = (ZL−Z0)/(ZL+Z0) for the four terminations', () => {
  assert.equal(TERMINATIONS.open.rho, 1);
  assert.equal(TERMINATIONS.short.rho, -1);
  assert.equal(TERMINATIONS.resistance.rho, 0.5);
  assert.equal(TERMINATIONS.matched.rho, 0);
  // fault positions are ordered fractions along the line
  assert.equal(FAULT_POSITIONS.near.frac, 0.3);
  assert.equal(FAULT_POSITIONS.mid.frac, 0.6);
  assert.equal(FAULT_POSITIONS.end.frac, 1);
});

test('one timeline drives pulse and trace: the step lands as the return reaches the source', () => {
  const end = benchFrame('open', 1, TRAVEL);
  assert.equal(end.reflected, true);
  assert.equal(outgoingHead('open', 1, TRAVEL), null);
  assert.ok(outgoingHead('open', 1, 0.2)! > CABLE.x1 && outgoingHead('open', 1, 0.2)! < faultX(1));
  assert.equal(returningHead('open', 1, 0.2), null);
  assert.ok(returningHead('open', 1, 0.65)! < faultX(1) && returningHead('open', 1, 0.65)! > CABLE.x1);
  assert.equal(returningHead('matched', 1, 0.7), null);
  assert.equal(returningHead('open', 1, 0.95), null, 'return finishes inside the sequence');
  assert.equal(benchFrame('open', 1, 1).done, true);
  // the recording front is linear and the step sits where the front is at the arrival time
  assert.equal(traceDrawX(2 * TRAVEL), markerX(1));
  assert.equal(traceDrawX(-1), TRACE.x0);
  assert.equal(traceDrawX(2), TRACE.xEnd);
});

test('fault position moves the discontinuity, the marker and the pulse turnaround', () => {
  assert.ok(markerX(FAULT_POSITIONS.near.frac) < markerX(FAULT_POSITIONS.mid.frac));
  assert.ok(markerX(FAULT_POSITIONS.mid.frac) < markerX(FAULT_POSITIONS.end.frac));
  const near = benchFrame('short', FAULT_POSITIONS.near.frac, TRAVEL * 0.3);
  assert.equal(near.reflected, true, 'a near fault reflects early');
  const back = returningHead('short', FAULT_POSITIONS.near.frac, TRAVEL * 0.45);
  assert.ok(back! > CABLE.x1 && back! < faultX(FAULT_POSITIONS.near.frac));
  // the trace records the near-fault step at the near marker
  const path = tracePath('short', FAULT_POSITIONS.near.frac, TRACE.xEnd);
  assert.ok(path.includes(`L ${markerX(FAULT_POSITIONS.near.frac).toFixed(1)} ${TRACE.yBase}`));
});

test('trace paths show the right final level per termination and stay clipped', () => {
  const finalY = (key: string) => {
    const path = settledTracePath(key as never, 1);
    const last = path.split(' ').slice(-2).map(Number);
    return last[1];
  };
  assert.equal(finalY('open'), TRACE.yBase - 2 * TRACE.yUnit);
  assert.equal(finalY('short'), TRACE.yBase);
  assert.equal(finalY('resistance'), TRACE.yBase - 1.5 * TRACE.yUnit);
  assert.equal(finalY('matched'), TRACE.yBase - TRACE.yUnit);
  // before the return the trace is at the incident level for every key
  for (const key of ['open', 'short', 'resistance', 'matched'] as const) {
    const mid = tracePath(key, 1, (TRACE.xLaunch + markerX(1)) / 2);
    assert.match(mid, new RegExp(`L [0-9.]+ ${TRACE.yBase - TRACE.yUnit}(\\.0)?$`));
  }
  // a matched line never steps, wherever the (unused) fault position points
  assert.equal(returningHead('matched', 0.3, 0.5), null);
  assert.equal(outgoingHead('matched', 0.3, 0.2)!, outgoingHead('matched', 1, 0.2)!, 'matched pulse runs the full line');
  assert.ok(!settledTracePath('matched', 0.3).includes(TRACE.yBase - 2 * TRACE.yUnit + ''));
});

test('matched reads as none, not as a signed zero', () => {
  assert.equal(formatRho(0), '0 — none');
  assert.equal(formatRho(1), '+1.00');
  assert.equal(formatRho(-1), '−1.00');
  assert.equal(formatRho(0.5), '+0.50');
});

test('the abstraction stack orders depths and moves emphasis as one block', () => {
  assert.equal(STACK_LAYERS.length, 5);
  assert.equal(STACK_LAYERS[0].key, 'application');
  assert.equal(STACK_LAYERS[4].key, 'phy');
  const atPhy = layerPositions(4);
  assert.deepEqual(atPhy, ['above', 'above', 'above', 'above', 'selected']);
  const atApp = layerPositions(0);
  assert.deepEqual(atApp, ['selected', 'below', 'below', 'below', 'below']);
  assert.deepEqual(layerPositions(2), ['above', 'above', 'selected', 'below', 'below']);
  // arrow keys wrap, home/end jump, other keys leave it alone
  assert.equal(nextSelection(4, 'ArrowDown'), 0);
  assert.equal(nextSelection(0, 'ArrowUp'), 4);
  assert.equal(nextSelection(1, 'End'), 4);
  assert.equal(nextSelection(3, 'Home'), 0);
  assert.equal(nextSelection(2, 'x'), 2);
});

test('the chirp is a deterministic rising-frequency curve inside its box', () => {
  const a = chirpPath();
  assert.equal(a, chirpPath());
  const ys = [...a.matchAll(/L [0-9.]+ ([0-9.-]+)/g)].map((m) => Number(m[1]));
  assert.ok(ys.every((y) => y >= -0.1 && y <= 28.1));
  assert.match(a, /^M 0\.0 /);
});

test('the target stays inside the frame and reports grid offsets and PLC direction', () => {
  assert.deepEqual(clampPos(-10, 200), { x: FIELD.minX, y: FIELD.maxY });
  const centre = gridOffset(50, 50);
  assert.deepEqual(centre, { gx: 0, gy: 0 });
  const right = gridOffset(77.5, 25);
  assert.deepEqual(right, { gx: 22, gy: -15 });
  assert.equal(formatOffset(22, -15), 'x +22 / y −15');
  assert.equal(plcOutput(50, 50), 'HOLD');
  assert.ok(isHolding(52, 48));
  assert.equal(plcOutput(77.5, 25), 'PAN RIGHT + TILT UP');
  assert.equal(plcOutput(20, 80), 'PAN LEFT + TILT DOWN');
  assert.equal(plcOutput(77.5, 55), 'PAN RIGHT');
});

test('the suppression head follows direction with clamped yoke travel', () => {
  const centred = headAngles(50, 50);
  assert.deepEqual(centred, { pan: 0, tilt: 0 });
  const far = headAngles(100, 0);
  assert.equal(far.pan, 42);
  assert.equal(far.tilt, -26);
  assert.ok(headAngles(60, 50).pan > 0);
  assert.ok(headAngles(40, 50).pan < 0);
});

test('packets become pcap lines and the EAPOL frame derives the handshake file', () => {
  assert.equal(PACKETS.length, 3);
  assert.deepEqual(PACKETS.map((p) => p.kind), ['BEACON', 'DATA', 'EAPOL']);
  const early = captureState(0.1);
  assert.equal(early.observedCount, 0);
  assert.equal(early.hccapxReady, false);
  const mid = captureState(0.55);
  assert.ok(mid.observedCount >= 2, 'two packets have crossed the line by 55%');
  const done = captureState(1);
  assert.deepEqual(done.pcapTicks, ['BEACON', 'DATA', 'EAPOL']);
  assert.equal(done.hccapxReady, true);
  assert.equal(done.observing, false);
  assert.equal(captureState(0.5).observing, true);
  // in-flight packets sit on their arc and cross the middle of the air region
  const flight = packetAt(0, 0.15);
  assert.ok(flight.visible);
  assert.ok(flight.x > 74 && flight.x < 398);
  assert.ok(!flight.captured);
  // ticks never exceed the pcap cap
  const many = Array.from({ length: 20 }, (_, i) => captureState(i / 20));
  assert.ok(many.every((s) => s.pcapTicks.length <= PCAP_CAP));
});

test('privacy pi modes are cumulative over the documented stack', () => {
  assert.deepEqual(PI_MODULES.map((m) => m.label), ['DNS', 'UNBOUND', 'WIREGUARD', 'PRIV', 'TOR']);
  assert.deepEqual(activeModules('standard'), ['dns']);
  assert.deepEqual(activeModules('enhanced'), ['dns', 'unbound']);
  assert.equal(activeModules('maximum').length, 4);
  assert.ok(!activeModules('maximum').includes('tor'));
  assert.deepEqual(activeModules('paranoid'), ['dns', 'unbound', 'wireguard', 'privoxy', 'tor']);
  assert.match(routeNote('paranoid'), /Tor/);
  assert.match(routeNote('enhanced'), /Unbound/);
});

test('the drawing scan recognises symbols in path order and reports them symbolically', () => {
  const xs = SHEET_SYMBOLS.map((s) => s.x);
  assert.deepEqual([...xs].sort((a, b) => a - b), xs, 'symbols are authored in scan order');
  assert.equal(scanState(0).recognized.length, 0);
  const quarter = scanState((SHEET_SYMBOLS[0].x - SCAN.x0) / (SCAN.x1 - SCAN.x0));
  assert.deepEqual(quarter.recognized, ['t02']);
  const mid = scanState(0.5);
  assert.deepEqual(mid.recognized, ['t02', 'p101', 'v04']);
  const done = scanState(1);
  assert.equal(done.recognized.length, 5);
  assert.equal(done.done, true);
  assert.deepEqual(done.outputLines.slice(0, 2), ['T-02 / tank', 'P-101 / pump']);
  assert.ok(done.outputLines.every((line) => !/confidence|%|score/i.test(line)), 'no invented confidence numbers');
});

test('samsara installs once and only checks on the second run', () => {
  assert.equal(STAGES.length, 7);
  assert.equal(STAGES[0].key, 'packages');
  assert.equal(STAGES[6].key, 'git');
  const mid = runState(0.5, false);
  assert.equal(mid.stages[3], 'working', 'the fourth stage is installing at half progress');
  assert.equal(mid.stages[6], 'pending', 'later stages wait');
  assert.equal(mid.complete, false);
  const done = runState(1, false);
  assert.ok(done.stages.every((s) => s === 'installed'));
  assert.equal(layerCount(done), 7);
  assert.equal(machineLine(done), 'environment ready');
  const half = runState(0.5, true);
  assert.ok(half.stages.slice(0, 3).every((s) => s === 'ok'), 'rerun reports early stages present');
  assert.equal(half.stages[3], 'checking');
  assert.equal(half.stages[4], 'pending');
  const redone = runState(1, true);
  assert.ok(redone.stages.every((s) => s === 'ok'), 'nothing reinstalls on the second run');
  assert.equal(machineLine(redone), 'environment ready — idempotent');
  assert.ok(!JSON.stringify(runState(0.5, true).stages).includes('installed'));
});

test('the tiny moon vm walks the real pipeline with a consistent stack', () => {
  assert.deepEqual(SOURCE_LINES, ['a = 2 + 3', 'print(a)']);
  assert.deepEqual(TOKENS[0], ['a', '=', '2', '+', '3']);
  assert.equal(TOTAL_STEPS, 8);
  const stages = Array.from({ length: TOTAL_STEPS + 1 }, (_, i) => vmState(i).stage);
  assert.deepEqual(stages.slice(0, 3), ['source', 'tokens', 'bytecode']);
  assert.ok(stages.slice(3).every((s) => s === 'vm'));
  const afterAdd = vmState(5);
  assert.equal(afterAdd.opIndex, 2);
  assert.deepEqual(afterAdd.stack, ['5']);
  const final = vmState(TOTAL_STEPS);
  assert.equal(final.done, true);
  assert.deepEqual(final.stack, []);
  assert.equal(final.output, '5');
  assert.deepEqual(final.stack, BYTECODE[5].stack);
  assert.equal(stepForward(TOTAL_STEPS), TOTAL_STEPS);
  assert.equal(stepBack(0), 0);
  assert.equal(stepBack(4), 3);
  assert.equal(vmState(99).opIndex, 5, 'out-of-range steps clamp');
});

test('each dirac mode ships a different context packet through the same switchboard', () => {
  assert.equal(MODE_KEYS.length, 4);
  assert.deepEqual(MODE_KEYS, ['completion', 'explain', 'fix', 'comment']);
  for (const mode of MODE_KEYS) {
    const context = contextFor(mode);
    assert.ok(context.length >= 2 && context.length <= 3, mode + ' ships a bounded packet');
    assert.ok(context.every((c) => (CONTEXT_SOURCES as readonly string[]).includes(c)));
  }
  assert.notDeepEqual(contextFor('completion'), contextFor('fix'), 'modes differ in what leaves');
  assert.ok(contextFor('fix').includes('diagnostics'));
  assert.ok(!contextFor('comment').includes('diagnostics'));
  assert.match(responseFor('fix'), /nil check/);
  assert.match(responseFor('completion'), /cursor/);
});

test('auralis rules make deterministic phrases inside the scale, 4–8 notes', () => {
  assert.equal(SCALES.length, 3);
  assert.deepEqual(RULES.map((r) => r.number), [30, 90, 105]);
  // determinism
  for (const s of [0, 1, 2]) for (const r of [0, 1, 2]) {
    assert.deepEqual(phrase(s, r), phrase(s, r));
  }
  // rules genuinely differ in rhythm
  const rows = RULES.map((rule) => rhythmRow(rule.number).join(''));
  assert.equal(new Set(rows).size, 3);
  for (const s of [0, 1, 2]) for (const r of [0, 1, 2]) {
    const p = phrase(s, r);
    assert.ok(p.notes.length >= 4 && p.notes.length <= 8, `${s}/${r} phrase length ${p.notes.length}`);
    assert.equal(p.rhythm.length, STEPS);
    for (const note of p.notes) {
      assert.ok(note.step >= 0 && note.step < STEPS);
      assert.ok(note.degree >= 0 && note.degree < p.scale.intervals.length);
      assert.ok(note.length >= 1 && note.length <= 4);
      assert.match(noteName(p.scale, note), /^[A-G][♯♭]?\d$/);
    }
    assert.equal(new Set(p.notes.map((n) => n.step)).size, p.notes.length, 'one note per onset step');
  }
  // changing scale changes pitches; changing rule changes onsets
  const ionian = phrase(0, 0), pent = phrase(2, 0);
  assert.notEqual(
    ionian.notes.map((n) => noteName(ionian.scale, n)).join(),
    pent.notes.map((n) => noteName(pent.scale, n)).join()
  );
  assert.notEqual(phrase(0, 0).rhythm.join(), phrase(0, 2).rhythm.join());
});
