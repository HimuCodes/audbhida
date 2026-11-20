import { test } from 'node:test';
import assert from 'node:assert/strict';
import { constrainPlant, opacity, initialArrangement } from '../src/lib/lab/sunprint/botanical.ts';
test('rotated specimens keep their full square bounds on paper at every supported size', () => {
  for (let angle = -180; angle <= 180; angle += 5) for (const scale of [.45, .85, 1.2]) {
    const plant = constrainPlant({ ...initialArrangement()[0], x: -1000, y: 2000, angle, scale });
    const radius = 210 * scale * (Math.abs(Math.cos(angle * Math.PI / 180)) + Math.abs(Math.sin(angle * Math.PI / 180)));
    assert.ok(plant.x - radius >= 0 && plant.x + radius <= 768);
    assert.ok(plant.y - radius >= 0 && plant.y + radius <= 1024);
  }
});
test('petal pigment transmits light while leaves remain opaque', () => {
  assert.equal(opacity(0, 255, 255, 255), 1);
  assert.ok(opacity(2, 255, 255, 255) < opacity(2, 70, 50, 40));
  assert.ok(opacity(3, 200, 100, 100) < 1);
});
