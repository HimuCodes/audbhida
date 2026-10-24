import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveSpecimen, WIND_SECONDS } from '../src/lib/inside-audbhida/model.ts';
import { transportStep, capstanAngle, readerPressure } from '../src/lib/inside-audbhida/mechanics.ts';
import { PART_CAMERA, projectPart } from '../src/lib/inside-audbhida/parts.ts';
import { iso } from '../src/lib/inside-audbhida/vendor/iso-kit.ts';

test('transport passes each score mark at its scheduled time and stops at the cartridge ends', () => {
  for (const seed of ['4C2A', '73F2']) {
    const specimen = deriveSpecimen(seed);
    assert.equal(transportStep(specimen, 0), 0);
    assert.equal(transportStep(specimen, 1e8), 127);
    for (const entry of specimen.events) {
      const expected = Math.max(0, Math.min(127, entry.at * specimen.bpm / 60 * 4));
      assert.ok(Math.abs(transportStep(specimen, (entry.at + WIND_SECONDS) * 1000) - expected) < 1e-8);
    }
  }
});
test('a capstan advances exactly one circumference per turn and its reader settles', () => {
  assert.ok(Math.abs(capstanAngle(2 * Math.PI * 3.5) - 2 * Math.PI) < 1e-10);
  assert.equal(readerPressure(-1, .8), 0);
  assert.equal(readerPressure(180, .8), 0);
  assert.equal(readerPressure(90, .8), .8);
});
test('Anatomy solids use the same camera as the existing specimen in all three axes', () => {
  for (const point of [[0, 0, 0], [70, 20, 16], [-30, 50, 32]] as [number, number, number][]) {
    const a = iso(point, PART_CAMERA), b = projectPart(...point);
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9);
  }
});
