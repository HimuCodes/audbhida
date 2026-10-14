import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pluckSamples, frequency } from '../src/lib/signal/synthesis.ts';

test('the physical pluck is reproducible, bounded, and decays', () => {
  for (const midi of [50, 69, 81]) {
    const samples = pluckSamples(32000, midi, 1.5, '73F2');
    assert.deepEqual(pluckSamples(32000, midi, 1.5, '73F2'), samples);
    assert.ok(samples.every(value => Number.isFinite(value) && Math.abs(value) < 1));
    const energy = (from: number, to: number) => samples.slice(from, to).reduce((sum, n) => sum + n * n, 0);
    assert.ok(energy(1000, 6000) > energy(40000, 45000) * 5);
    const expectedPeriod = Math.round(32000 / frequency(midi));
    const correlation = (lag: number) => samples.slice(4000, 8000).reduce((sum, n, i) => sum + n * samples[i + 4000 + lag], 0);
    const lags = Array.from({ length: 7 }, (_, i) => expectedPeriod - 3 + i);
    const best = lags.sort((a, b) => correlation(b) - correlation(a))[0];
    assert.ok(Math.abs(best - expectedPeriod) <= 1, `pitch period ${midi}: ${best} vs ${expectedPeriod}`);
  }
});
