import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveSpecimen, WIND_SECONDS } from '../src/lib/inside-audbhida/model.ts';
import { transportStep, capstanAngle, readerPressure, stringPose, stringDisplacement } from '../src/lib/inside-audbhida/mechanics.ts';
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
import { tineBendProfile, tineTipRise, pickContactDip, pickDipFor, followerAngle, diaphragmLift, tineKick, diaphragmKick, pickKick, PICK_HOVER, TINE_BEND_MAX } from '../src/lib/inside-audbhida/mechanics.ts';
import { tineBladePath } from '../src/lib/inside-audbhida/machine.ts';

test('the shared pose model: fixed roots, true contact, honest clamps', () => {
  // Root fixity: the beam leaves its root along the tine (near-zero slope), tip carries the full bend.
  assert.equal(tineBendProfile(0, TINE_BEND_MAX), 0);
  assert.ok(tineBendProfile(.01, TINE_BEND_MAX) < .002);
  assert.equal(tineTipRise(TINE_BEND_MAX), TINE_BEND_MAX);
  // Monotonic along the tine for any positive bend.
  for (const bend of [1, 2.2, TINE_BEND_MAX]) {
    let prev = -1;
    for (let i = 0; i <= 20; i++) { const v = tineBendProfile(i / 20, bend); assert.ok(v >= prev); prev = v; }
  }
  // Contact coincidence: hovering one gap up, the contact dip lands the pick tip exactly on the bent tip.
  for (const bend of [0, 1.5, TINE_BEND_MAX]) {
    assert.ok(Math.abs(PICK_HOVER - pickContactDip(bend) - tineTipRise(bend)) < 1e-9);
  }
  // The press never drives through the tine: dip is clamped to [0, hover].
  assert.equal(pickDipFor(0), PICK_HOVER);
  assert.equal(pickDipFor(TINE_BEND_MAX * 2), 0);
  // Follower and diaphragm scale and clamp honestly; kicks are velocities, sized to the spring constants.
  assert.equal(followerAngle(2), 7);
  assert.equal(followerAngle(.25), 7 / 4);
  assert.equal(diaphragmLift(1), 1.3);
  assert.ok(tineKick(.6) > 0 && diaphragmKick(.6) > 0 && pickKick(.6) > 0);
});

test('the bending blade path: the root end never moves, the free end rises by tineTipRise', () => {
  const rootPoint = (d: string) => d.slice(1, d.indexOf('L'));
  const tipY = (d: string) => Number(d.slice(d.lastIndexOf(' ') + 1));
  for (const profile of ['wide', 'compact'] as const) {
    for (const layer of ['pulse', 'body', 'grain', 'air'] as const) {
      const rest = tineBladePath(profile, layer, 0);
      for (const bend of [1, 2.2, TINE_BEND_MAX]) {
        // Root fixity: the path leaves the same drawn root for every bend.
        assert.equal(rootPoint(tineBladePath(profile, layer, bend)), rootPoint(rest));
      }
      // The tip climbs on the shared profile: one unit of bend is one unit of
      // screen rise (z up), and more bend never draws a lower tip.
      const y0 = tipY(rest);
      assert.ok(Math.abs(y0 - tipY(tineBladePath(profile, layer, 1)) - 1) < .11);
      assert.ok(tipY(tineBladePath(profile, layer, 2.2)) < tipY(tineBladePath(profile, layer, 1)));
    }
  }
});
