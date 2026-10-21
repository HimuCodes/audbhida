import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flowerForm } from '../src/lib/signal/ink/pigment.js';

const specimen = { id: 'new-mark', sourceId: 'donor-17', kind: 'flower', opening: .72 };

test('default flowers retain the open form and explicit opening controls the plan', () => {
  const implicit = flowerForm({ ...specimen, opening: undefined });
  const explicit = flowerForm({ ...specimen, flowerKind: 'open', opening: 1 });
  assert.deepEqual(implicit, explicit);
  assert.equal(flowerForm(specimen).opening, .72);
});

test('cup keeps an inward, directional lip while spray adds small irregular satellites', () => {
  const open = flowerForm({ ...specimen, opening: 1 });
  const cup = flowerForm({ ...specimen, flowerKind: 'cup', opening: .35 });
  assert.equal(cup.flowerKind, 'cup');
  assert.notDeepEqual(cup.petals, open.petals);
  assert.ok(cup.petals.slice(0, Math.ceil(cup.petalCount / 2)).every(petal => petal.angle < 0));
  assert.ok(cup.petals.slice(Math.ceil(cup.petalCount / 2), cup.petalCount).every(petal => petal.angle > 0));

  const spray = flowerForm({ ...specimen, flowerKind: 'spray' });
  const satellites = spray.petals.filter(petal => 'satellite' in petal && petal.satellite);
  assert.ok(satellites.length >= 2 && satellites.length <= 4);
  assert.ok(satellites.every(petal => petal.length < .22 && petal.width < .2));
});

test('remembered donor identity preserves flower kind, target opening, and morphology', () => {
  const source = { ...specimen, sourceId: 'remembered-source', flowerKind: 'spray', opening: .48 };
  const donor = flowerForm(source);
  const memory = { ...source, id: 'memory-copy', sourceId: source.sourceId, exposure: 'recent' };
  assert.deepEqual(flowerForm(memory), donor);
});
