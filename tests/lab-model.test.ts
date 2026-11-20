import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Exposure, Study, density, initialPose } from '../src/lib/lab/sunprint/model.ts';
const pose = initialPose();
const open = () => new Uint8ClampedArray([0, 0]);
const coverFirst = () => new Uint8ClampedArray([255, 0]);
const coverSecond = () => new Uint8ClampedArray([0, 255]);
const close = (actual: number, expected: number, tolerance = .001) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≈ ${expected}`);

test('uncovered paper accumulates dose; opaque and antialiased coverage attenuate it', () => {
  const e = new Exposure(3);
  e.advance(12, 1, pose, pose, () => new Uint8ClampedArray([0, 255, 128]));
  close(e.dose[0], 12); close(e.dose[1], 0); close(e.dose[2], 12 * 127 / 255);
});
test('equal dwell times produce equal impressions after movement', () => {
  const e = new Exposure(2);
  e.advance(15, 1, pose, pose, coverFirst); e.advance(15, 1, pose, pose, coverSecond);
  close(e.dose[0], e.dose[1]); close(e.dose[0], 15);
});
test('unequal dwell times retain both histories with different densities', () => {
  const e = new Exposure(2);
  e.advance(10, 1, pose, pose, coverFirst); e.advance(20, 1, pose, pose, coverSecond);
  close(e.dose[0], 20); close(e.dose[1], 10);
  assert.ok(density(e.dose[0]) > density(e.dose[1]));
});
test('exposure response is monotonic and saturates', () => {
  assert.equal(density(0), 0);
  for (let i = 1; i < 100; i++) assert.ok(density(i) > density(i - 1));
  assert.ok(density(1000) <= 1);
});
test('pause freezes dose, washing freezes geometry, and reset restores the initial state', () => {
  const s = new Study(2); s.expose(); s.advance(5, pose, pose, open); s.pause();
  const saved = s.exposure.dose.slice(); s.advance(20, pose, pose, open); assert.deepEqual(s.exposure.dose, saved);
  s.expose(); s.wash(); assert.equal(s.movable, false); s.advance(20, pose, pose, open); assert.deepEqual(s.exposure.dose, saved);
  s.finish(); assert.equal(s.phase, 'finished'); s.reset(); assert.equal(s.phase, 'arranging');
  assert.equal(s.exposure.elapsed, 0); assert.deepEqual(s.exposure.dose, new Float32Array(2)); assert.deepEqual(s.pose, initialPose());
});
test('one and four times speed produce identical dose for equivalent simulated duration', () => {
  const slow = new Exposure(2), fast = new Exposure(2);
  for (let i = 0; i < 600; i++) slow.advance(1 / 60, 1, pose, pose, coverFirst);
  for (let i = 0; i < 150; i++) fast.advance(1 / 60, 4, pose, pose, coverFirst);
  assert.deepEqual(slow.dose, fast.dose); close(slow.elapsed, 10); close(fast.elapsed, 10);
});
test('fixed steps interpolate movement and saved inputs reproduce exactly', () => {
  const run = () => {
    const e = new Exposure(2);
    e.advance(1, 1, { ...pose, x: 0 }, { ...pose, x: 30 }, p => p.x < 15 ? coverFirst() : coverSecond());
    return e.dose;
  };
  const result = run(); assert.deepEqual(result, run()); assert.ok(result[0] > .4 && result[0] < .6); assert.ok(result[1] > .4 && result[1] < .6);
});
test('arbitrary frame partitions preserve stationary exposure', () => {
  const e = new Exposure(2), whole = new Exposure(2);
  const frames = [.009, .017, .024, .05, .1];
  for (let i = 0; i < 100; i++) for (const frame of frames) e.advance(frame, 1, pose, pose, open);
  whole.advance(20, 1, pose, pose, open); assert.deepEqual(e.dose, whole.dose); close(e.elapsed, 20);
});
test('zero-exposure washing is guarded and finished studies cannot resume', () => {
  const s = new Study(2); s.wash(); assert.equal(s.phase, 'arranging');
  s.expose(); s.advance(1, pose, pose, open); s.wash(); s.finish(); s.expose(); assert.equal(s.phase, 'finished');
});
