import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SignalClock } from '../src/lib/signal/clock.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';

test('score occurrences identify performances while held phrases retain identical musical events', () => {
  const state = initialState('73F2'); state.held = true;
  let now = 0;
  const rows: { id: string; absolute: number; step: number; midi: number; at: number }[] = [];
  const clock = new SignalClock(state, () => now, (event, at, absolute) => {
    assert.equal(typeof absolute, 'number');
    rows.push({ id: event.id, absolute: absolute!, step: event.step, midi: event.midi, at });
  });
  clock.start();
  try {
    for (now = .025; now < 40; now += .025) clock.tick();
    const first = rows.find(row => row.step === 0)!;
    const repeated = rows.filter(row => row.id === first.id);
    assert.ok(repeated.length >= 3);
    assert.equal(new Set(repeated.map(row => row.id)).size, 1);
    assert.equal(new Set(repeated.map(row => row.absolute)).size, repeated.length);
    assert.deepEqual(clock.events, generatePhrase(state), 'occurrence metadata never enters musical events');
    for (const row of rows) assert.equal(row.absolute % 64, row.step);
    assert.equal(new Set(rows.map(row => row.absolute + ':' + row.id)).size, rows.length);
  } finally { clock.stop(); }
});

test('clock-source handoff preserves the absolute occurrence position', () => {
  const state = initialState('73F2'); let now = 0;
  const absolute: number[] = [];
  const clock = new SignalClock(state, () => now, (_event, _at, step) => absolute.push(step!));
  clock.start();
  try {
    for (now = .025; now < 3; now += .025) clock.tick();
    clock.stop(); const before = clock.absoluteStep;
    now = 500; clock.resume();
    assert.ok(Math.abs(clock.absoluteStep - before) < .00001);
    for (now = 500.025; now < 503; now += .025) clock.tick();
    assert.ok(absolute.at(-1)! > absolute[0]);
    assert.ok(absolute.every(Number.isFinite));
  } finally { clock.stop(); }
});
