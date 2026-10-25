import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveSpecimen, WIND_SECONDS } from '../src/lib/inside-audbhida/model.ts';
import { drumScore, drumAngle, pinPoint, machinePose, reseedPose, ScoreClock, CONTACT_ANGLE, DRUM, RESEED_SECONDS } from '../src/lib/inside-audbhida/score.ts';

test('every original event reaches the contact meridian at its exact onset', () => {
  for (const seed of ['4C2A', '73F2', 'A19C', '0B21', '0000', 'FFFF']) {
    const specimen = deriveSpecimen(seed), score = drumScore(specimen);
    assert.equal(score.pins.length, specimen.events.length);
    for (const pin of score.pins) {
      assert.equal(pin.entry, specimen.events[pin.entry.index - 1]);
      const p = pinPoint(pin, drumAngle(score, WIND_SECONDS + pin.entry.at));
      assert.ok(Math.abs(Math.atan2(p[2] - DRUM.z, p[1] - DRUM.y) - CONTACT_ANGLE) < 1e-10);
      assert.ok(Math.abs(Math.hypot(p[1] - DRUM.y, p[2] - DRUM.z) - DRUM.radius - pin.height) < 1e-10);
    }
  }
});
test('simultaneous voices release together, while anticipation never commits an event', () => {
  const score = drumScore(deriveSpecimen('4C2A'));
  const first = score.pins.filter(p => p.entry.at === 0);
  assert.ok(first.length >= 1);
  const before = machinePose(score, WIND_SECONDS - .001), onset = machinePose(score, WIND_SECONDS);
  for (const pin of first) {
    assert.ok(before.lanes[pin.lane].load > 0);
    assert.equal(onset.lanes[pin.lane].load, 0);
    assert.equal(onset.lanes[pin.lane].active, true);
  }
  assert.ok(machinePose(score, WIND_SECONDS + 2, true).lanes.every(l => !l.active && l.load === 0 && l.ring === 0));
});
test('reseeding retracts before the score swap, then raises pins and locks', () => {
  assert.equal(reseedPose(.3).extension, 0);
  assert.equal(reseedPose(.47).install, false);
  assert.equal(reseedPose(.48).install, true);
  assert.equal(reseedPose(.58).extension, 0);
  assert.equal(reseedPose(RESEED_SECONDS).extension, 1);
  assert.equal(reseedPose(RESEED_SECONDS).clutch, 1);
});
test('clock switches, pauses and speed changes cannot jump or replay musical time', () => {
  let perf = 10, audio = 100;
  const clock = new ScoreClock(() => perf);
  clock.start(); perf += 2; assert.equal(clock.read(), 2);
  clock.sourceFrom(() => audio); assert.equal(clock.read(), 2);
  audio += 1; clock.speed(.5); assert.equal(clock.read(), 3);
  audio += 4; assert.equal(clock.read(), 5);
  clock.pause(); audio += 10; assert.equal(clock.read(), 5);
  clock.sourceFrom(() => perf); clock.resume(); perf += 2; assert.equal(clock.read(), 6);
});
