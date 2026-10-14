import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rhythm } from '../src/lib/rhythm.ts';
test('pulse counts and spacing survive every rotation', () => {
  for (let steps = 3; steps <= 32; steps++) for (let pulses = 1; pulses <= steps; pulses++) for (const rotation of [0, 1, steps - 1]) {
    const pattern = rhythm(steps, pulses, rotation), positions = pattern.flatMap((hit, i) => hit ? [i] : []);
    assert.equal(positions.length, pulses);
    const gaps = positions.map((position, i) => (positions[(i + 1) % positions.length] - position + steps) % steps || steps);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 1);
  }
  assert.deepEqual(rhythm(8, 0), Array(8).fill(false));
});
