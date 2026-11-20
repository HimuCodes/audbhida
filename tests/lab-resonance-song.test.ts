import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SongResponse } from '../src/lib/lab/resonance/features.ts';
import { SongField } from '../src/lib/lab/resonance/field.ts';
import { Sand, MODES, modeField } from '../src/lib/lab/resonance/model.ts';
const wave = (level: number) => new Float32Array(2048).fill(level);
function spectrum(hz: number, db = -12) { const bins = new Float32Array(1024).fill(-Infinity); bins[Math.round(hz / (48000 / 2048))] = db; return bins; }
test('bass and high frequencies produce different normalized mode mixtures', () => {
  for (const [hz, dominant] of [[80, 0], [200, 1], [500, 2], [1400, 3], [3500, 4], [7000, 5]]) {
    const response = new SongResponse();
    for (let i = 0; i < 120; i++) response.update(spectrum(hz), wave(.15), 48000, 1 / 30);
    assert.ok(response.weights[dominant] > .65);
    assert.ok(Math.abs(response.weights.reduce((sum, w) => sum + w, 0) - 1) < .00001);
  }
});
test('shape changes are gradual; silence decays motion and retains the last field', () => {
  const response = new SongResponse();
  response.update(spectrum(7000), wave(.15), 48000, 1 / 30);
  assert.ok(response.weights[5] > 0 && response.weights[5] < .5);
  for (let i = 0; i < 90; i++) response.update(spectrum(7000), wave(.15), 48000, 1 / 30);
  const saved = response.weights.slice(); let drive;
  for (let i = 0; i < 180; i++) drive = response.update(spectrum(0), wave(0), 48000, 1 / 30);
  assert.deepEqual(response.weights, saved); assert.ok(drive!.strength < .0001); assert.ok(drive!.agitation < .0001);
});
test('transients disturb the grains; seeking does not introduce a false onset', () => {
  const response = new SongResponse();
  for (let i = 0; i < 30; i++) response.update(spectrum(80, -40), wave(.01), 48000, 1 / 30);
  assert.ok(response.update(spectrum(80, -5), wave(.3), 48000, 1 / 30).onset > .5);
  response.resetTransient(); assert.equal(response.update(spectrum(7000, -5), wave(.3), 48000, 1 / 30).onset, 0);
  assert.equal(response.update(spectrum(7000), wave(.3), 48000, 1 / 30, 0).strength, 0);
});
test('cached mode fields approximate analytical values and remain finite at the plate edges', () => {
  const field = new SongField();
  for (let i = 0; i < MODES.length; i++) {
    field.blend(Float32Array.from(MODES, (_, j) => i === j ? 1 : 0));
    const actual = field.sample(.317, .628), mode = MODES[i], expected = modeField(.317, .628, mode.m, mode.n, mode.sign);
    assert.ok(Math.abs(actual.value - expected.value) < .01); assert.ok(Math.abs(actual.dx - expected.dx) < .15); assert.ok(Math.abs(actual.dy - expected.dy) < .15);
    for (const coordinate of [0, 1]) assert.ok(Object.values(field.sample(coordinate, coordinate)).every(Number.isFinite));
  }
});
test('music preserves particle buffers, reproduces seeded movement and holds positions at silence', () => {
  const field = new SongField(), a = new Sand(500, 42), b = new Sand(500, 42), reference = a.x;
  for (let i = 0; i < 60; i++) { a.stepDriven(field, .6, .3); b.stepDriven(field, .6, .3); }
  assert.equal(a.x, reference); assert.deepEqual(a.x, b.x); assert.deepEqual(a.height, b.height);
  const positions = a.x.slice(); for (let i = 0; i < 120; i++) a.stepDriven(field, 0, 0);
  assert.deepEqual(a.x, positions); assert.ok(a.height.every(h => h === 0));
  for (let i = 0; i < a.count; i++) assert.ok(a.x[i] >= 0 && a.x[i] <= 1 && a.y[i] >= 0 && a.y[i] <= 1);
});


test('steady sustained sound settles without clock-driven pattern cycling', () => {
  const r = new SongResponse();
  for (let i = 0; i < 300; i++) r.update(spectrum(500), wave(.15), 48000, 1 / 30);
  const settled = r.weights.slice();
  for (let i = 0; i < 900; i++) r.update(spectrum(500), wave(.15), 48000, 1 / 30);
  assert.ok(r.weights.every((v,i)=>Math.abs(v-settled[i])<.0001));
  assert.ok(r.weights[2] > .65);
});

test('rhythmic music with the same dominant band develops several contrasting forms', () => {
  const a = new SongResponse(), b = new SongResponse(), forms = new Set<number>();
  let release = 0;
  for (let i = 0; i < 720; i++) {
    const envelope = .025 + .25 * Math.exp(-(i % 15) / 2);
    const bins = spectrum(500, -35 + 26 * Math.exp(-(i % 15) / 2));
    const drive = a.update(bins, wave(envelope), 48000, 1 / 30);
    b.update(bins, wave(envelope), 48000, 1 / 30);
    if (i > 90) {
      const dominant = Array.from(a.weights).indexOf(Math.max(...a.weights));
      forms.add(dominant); release = Math.max(release, drive.agitation);
    }
    assert.deepEqual(a.weights, b.weights);
    assert.ok(Math.abs(a.weights.reduce((sum, value) => sum + value, 0) - 1) < .00001);
  }
  assert.ok(forms.size >= 4, `Only ${forms.size} forms emerged`);
  assert.ok(release > .3);
});

test('frequency movement within one analysis band changes form, silence does not', () => {
  const r = new SongResponse();
  for (let i = 0; i < 180; i++) r.update(spectrum(330), wave(.15), 48000, 1 / 30);
  const before = r.weights.slice();
  let contrast = 0;
  for (let i = 0; i < 360; i++) {
    r.update(spectrum(i % 60 < 30 ? 330 : 740), wave(.15), 48000, 1 / 30);
    contrast = Math.max(contrast, ...r.weights.map((v,j)=>Math.abs(v-before[j])));
  }
  assert.ok(contrast > .3);
  const saved = r.weights.slice();
  for (let i = 0; i < 600; i++) r.update(spectrum(0), wave(0), 48000, 1 / 30);
  assert.deepEqual(r.weights, saved);
});


test('changing song forms retain grains and gather near the new nodal lines', () => {
  const field = new SongField(), sand = new Sand(1200, 71), x = sand.x, y = sand.y;
  for (const form of [0, 4, 1, 5, 2, 3]) {
    field.blend(Float32Array.from({ length: 6 }, (_, i) => i === form ? 1 : 0));
    for (let step = 0; step < 180; step++) sand.stepDriven(field, .7, step < 20 ? .5 : 0);
    let distance = 0;
    for (let i = 0; i < sand.count; i++) {
      const f = field.sample(sand.x[i], sand.y[i]);
      distance += Math.abs(f.value) / Math.sqrt(f.dx * f.dx + f.dy * f.dy + .02);
    }
    assert.ok(distance / sand.count < .012, `Form ${form} did not gather`);
    assert.equal(sand.x, x); assert.equal(sand.y, y);
  }
});
