import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkage, movingParts, staticParts, partPaths, paperPoint, length, sub } from '../src/lib/inside-audbhida/geometry.ts';
import { buildFigure, projection, pinPaths } from '../src/lib/inside-audbhida/figure.ts';
import { deriveSpecimen } from '../src/lib/inside-audbhida/model.ts';
import { drumScore, scorePose, TAU, TRANSPORT } from '../src/lib/inside-audbhida/score.ts';
import { WIND_ANGLE } from '../src/lib/inside-audbhida/kinetics.ts';
test('four-bar couplers stay connected at fixed lengths over the complete stroke', () => {
  for (let i = 0; i < 4; i++) for (let load = 0; load <= 1; load += .025) {
    const l = linkage(i, { load, ring: 0, active: false, signal: false });
    assert.ok(Math.abs(length(sub(l.tail, l.input)) - Math.sqrt(305)) < 1e-8);
    assert.ok(Math.abs(length(sub(l.center, l.input)) - 14) < 1e-8);
    assert.ok(Math.abs(length(sub(l.output, l.head)) - 15) < 1e-8);
    assert.ok(l.nib[2] >= 14 - 1e-8);
  }
});
test('paper joins the curl continuously and remains above its bed', () => {
  for (const progress of [0, .3, .7, 1]) for (let x = 0; x <= 1000; x += 10) {
    const p = paperPoint(x, 250, progress); assert.ok(p[2] >= 14); assert.ok(p.every(Number.isFinite));
  }
  const x = (TRANSPORT.leader + TRANSPORT.travel - TRANSPORT.flat) / TRANSPORT.travel * 1000;
  assert.ok(length(sub(paperPoint(x - .001, 250, 1), paperPoint(x + .001, 250, 1))) < .001);
  assert.ok(Math.abs(paperPoint(x, 250, 1)[1] - TRANSPORT.exit - TRANSPORT.flat) < 1e-8);
  // The completed print must face the camera all the way to its leading edge.
  // An earlier, immediate curl folded over the bloom in screen projection.
  for (let material = 0; material <= 1000; material += 5) {
    const a = Math.max(0, TRANSPORT.leader + TRANSPORT.travel - material * TRANSPORT.travel / 1000 - TRANSPORT.flat) / TRANSPORT.curlRadius;
    assert.ok(-Math.sin(a) * Math.sin(50 * Math.PI / 180) * Math.cos(35 * Math.PI / 180) + Math.cos(a) * Math.sin(35 * Math.PI / 180) > .25);
  }
});

test('one-way winder parks while the feed wheel follows the six-to-one drive', () => {
  const lanes = Array.from({ length: 4 }, () => ({ load: 0, ring: 0, active: false, signal: false }));
  for (let angle = 0; angle < TAU; angle += .1) {
    const pin = movingParts(lanes, angle).find(p => p.id === 'crank-pin');
    assert.ok(pin?.kind === 'round');
    assert.ok(Math.abs(pin.a[1] - (-22 + Math.sin(WIND_ANGLE) * 18)) < 1e-10);
    assert.ok(Math.abs(pin.a[2] - (75 + Math.cos(WIND_ANGLE) * 18)) < 1e-10);
    const wheel=movingParts(lanes,angle).find(p=>p.id==='feed-wheel');assert.ok(wheel?.kind==='round');
    assert.equal(wheel.angle,angle*6);
  }
});
test('all structural solids and moving poses produce finite Anatomy geometry', () => {
  const score = drumScore(deriveSpecimen('4C2A')), P = projection('wide');
  const ids = staticParts().map(p => p.id); assert.equal(new Set(ids).size, ids.length);
  for (const t of [0, .449, .45, 1, 10, 28]) {
    const pose = scorePose(score, t);
    for (const part of [...staticParts(), ...movingParts(pose.lanes, pose.angle)]) for (const d of partPaths(part, P)) assert.ok(!/NaN|Infinity|undefined/.test(d), part.id);
  }
  assert.ok(staticParts().length >= 40);
});
test('pins on the far hemisphere are occluded and every original pin survives a revolution', () => {
  const score = drumScore(deriveSpecimen('4C2A')), P = projection('wide');
  score.pins.forEach((_, i) => {
    const seen = Array.from({ length: 36 }, (_, j) => pinPaths(score, i, j / 36 * TAU, P).visible);
    assert.ok(seen.some(Boolean)); assert.ok(seen.some(v => !v));
  });
  for (const profile of ['wide', 'compact'] as const) {
    const svg = buildFigure(score.specimen, profile);
    assert.equal((svg.match(/data-pin="/g) ?? []).length, score.pins.length);
    assert.equal((svg.match(/data-tine="/g) ?? []).length, 4);
    assert.ok(!svg.includes('NaN'));
  }
});
