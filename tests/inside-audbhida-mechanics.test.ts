import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveSpecimen, WIND_SECONDS } from '../src/lib/inside-audbhida/model.ts';
import { transportStep, capstanAngle, readerPressure, stringPose, stringDisplacement, writerPlan, writerPose } from '../src/lib/inside-audbhida/mechanics.ts';
import { createSpecimenGarden, feedSpecimenEvent, specimenState } from '../src/lib/inside-audbhida/model.ts';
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
test('writer stamps are rooted in actual newly committed pulse topology and stop when capped', () => {
  const specimen = deriveSpecimen('4C2A'), plan = writerPlan(specimen);
  const garden = createSpecimenGarden(specimen), state = specimenState(specimen.seed);
  for (const entry of specimen.events) {
    const before = garden.nodes.length;
    feedSpecimenEvent(garden, entry, state);
    const commit = plan.find(p => p.index === entry.index);
    if (commit) {
      assert.ok(entry.signal && garden.nodes.length > before);
      const origin = garden.nodes[garden.nodes[before].parent!];
      assert.deepEqual([commit.x, commit.y, commit.at], [origin.x, origin.y, entry.at]);
      const stamped = writerPose(plan, commit.at + .09);
      assert.ok(Math.hypot(stamped.x - origin.x, stamped.y - origin.y) < 1e-9);
      assert.equal(stamped.lift, 0);
    }
  }
  assert.ok(plan.length > 0);
  assert.deepEqual(writerPlan({ ...specimen, gardenCap: 1 }), []);
  assert.equal(writerPose(plan, plan[0].at + .09, true).lift, 4);
});
test('the string is pinned at both ends, stronger for harder notes, and decays by .996 per period', () => {
  const event = deriveSpecimen('4C2A').events.find(e => e.event.layer === 'pulse')!.event;
  const first = stringPose(event, 0), later = stringPose(event, .1);
  const hz = 440 * 2 ** ((event.midi - 69) / 12);
  assert.ok(Math.abs(later.amplitude / first.amplitude - .996 ** (hz * .1)) < 1e-9);
  assert.equal(stringDisplacement(0, 4, 1), 0);
  assert.equal(stringDisplacement(1, 4, 1), 0);
  assert.ok(stringPose({ ...event, velocity: 1 }, .1).amplitude > stringPose({ ...event, velocity: .2 }, .1).amplitude);
  assert.equal(stringPose(event, 100).amplitude, 0);
  assert.equal(stringPose(undefined, 0).lift, 6);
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
