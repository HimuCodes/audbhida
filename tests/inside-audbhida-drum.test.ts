import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveSpecimen, WIND_SECONDS } from '../src/lib/inside-audbhida/model.ts';
import { drumScore, drumAngle, pinPoint, pinLoad, releaseAngle, scorePose, reseedPose, ScoreClock, FOLLOWER, DRUM, RESEED_SECONDS, TAU } from '../src/lib/inside-audbhida/score.ts';
import { linkage } from '../src/lib/inside-audbhida/geometry.ts';

test('every original event reaches the contact meridian at its exact onset', () => {
  for (const seed of ['4C2A', '73F2', 'A19C', '0B21', '0000', 'FFFF']) {
    const specimen = deriveSpecimen(seed), score = drumScore(specimen);
    assert.equal(score.pins.length, specimen.events.length);
    for (const pin of score.pins) {
      assert.equal(pin.entry, specimen.events[pin.entry.index - 1]);
      const p = pinPoint(pin, drumAngle(score, WIND_SECONDS + pin.entry.at));
      assert.ok(Math.abs(Math.hypot(p[1] - FOLLOWER.y, p[2] - FOLLOWER.z) - FOLLOWER.rollerRadius - FOLLOWER.pinRadius) < 1e-8);
      assert.ok(Math.abs(Math.hypot(p[1] - DRUM.y, p[2] - DRUM.z) - DRUM.radius - pin.height) < 1e-10);
    }
  }
});
test('simultaneous voices release together, while anticipation never commits an event', () => {
  const score = drumScore(deriveSpecimen('4C2A'));
  const first = score.pins.filter(p => p.entry.at === 0);
  assert.ok(first.length >= 1);
  const before = scorePose(score, WIND_SECONDS - .001), onset = scorePose(score, WIND_SECONDS);
  for (const pin of first) {
    assert.ok(before.lanes[pin.lane].load > 0);
    assert.equal(onset.lanes[pin.lane].load, 0);
    assert.equal(onset.lanes[pin.lane].active, true);
  }
  assert.ok(scorePose(score, WIND_SECONDS + 2, true).lanes.every(l => !l.active && l.load === 0 && l.ring === 0));
  assert.equal(scorePose(score, 0, true).progress, scorePose(score, 20, true).progress);
});

test('indexed drum origins preserve every contact time without rewinding the physical register',()=>{
  const specimen=deriveSpecimen('4C2A');
  for(const origin of [Math.PI/2,7.2,40]){
    const score=drumScore(specimen,origin);
    assert.ok(Math.abs(drumAngle(score,0)-(origin-.12))<1e-9);
    for(const pin of score.pins){const tip=pinPoint(pin,drumAngle(score,WIND_SECONDS+pin.entry.at));
      assert.ok(Math.abs(Math.hypot(tip[1]-FOLLOWER.y,tip[2]-FOLLOWER.z)-FOLLOWER.rollerRadius-FOLLOWER.pinRadius)<1e-8);
    }
  }
});

test('loaded rollers stay on the driving pin and stronger pins produce greater lift', () => {
  const score = drumScore(deriveSpecimen('4C2A'));
  const peaks: number[] = [];
  for (const velocity of [.1, .4, .7, 1]) {
    const height = 1.4 + 4 * velocity;
    const pin = { ...score.pins[0], height, angle: releaseAngle(height) };
    let peak = 0;
    for (let rotation = -.3; rotation < 0; rotation += .001) {
      const load = pinLoad(pin, rotation); peak = Math.max(peak, load);
      if (load < .0001) continue;
      const tip = pinPoint(pin, rotation), roller = linkage(pin.lane, { load, ring: 0, active: false, signal: false }).roller;
      assert.ok(Math.abs(Math.hypot(tip[1] - roller[1], tip[2] - roller[2]) - FOLLOWER.rollerRadius - FOLLOWER.pinRadius) < 1e-8);
    }
    peaks.push(peak);
  }
  assert.ok(peaks.every((value, i) => i === 0 || value > peaks[i - 1]));
  assert.equal(pinLoad({ ...score.pins[0], angle: Math.PI }, TAU), 0);
});
test('reseeding retracts before the score swap, then raises pins and locks', () => {
  assert.equal(reseedPose(.3).extension, 0);
  assert.equal(reseedPose(.47).install, false);
  assert.equal(reseedPose(.48).install, true);
  assert.equal(reseedPose(.58).extension, 0);
  assert.equal(reseedPose(RESEED_SECONDS).extension, 1);
  assert.equal(reseedPose(RESEED_SECONDS).clutch, 1);
  const score=drumScore(deriveSpecimen('4C2A'));
  for(const pin of score.pins)for(let angle=0;angle<TAU;angle+=.05){
    assert.equal(pinLoad(pin,angle,0),0,'buried pin heads cannot lift a reader');
  }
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
