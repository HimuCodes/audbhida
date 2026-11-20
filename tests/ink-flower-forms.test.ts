import { botanicalFlowerPlan } from '../src/lib/signal/ink/botanical-flowers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flowerForm, botanicalForm } from '../src/lib/signal/ink/pigment.js';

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


test('botanical tissue keeps donor identity and bounded variation across seeds', () => {
  const families = new Set();
  for (let i = 0; i < 100; i++) {
    const source = { id: `leaf-${i}`, sourceId: `donor-${i}` };
    const form = botanicalForm(source);
    assert.deepEqual(form, botanicalForm({ ...source, id: 'memory', exposure: 'ghost' }));
    assert.ok(form.ribs >= 3 && form.ribs <= 5);
    assert.ok(form.notch >= 0 && form.notch <= .14);
    assert.ok(form.shoulder >= .38 && form.shoulder <= .85);
    families.add(form.family);
  }
  assert.equal(families.size, 3);
});


test('botanical ink families have distinct bounded structures and preserve donor identity', () => {
  for (const [family, heads] of [['open',1],['cup',1],['cluster',5],['spray',5]] as const) {
    for (let i = 0; i < 30; i++) {
      const mark = { id:`flower-${i}`, sourceId:`donor-${i}`, flowerKind:family, opening:.8 };
      const plan = botanicalFlowerPlan(mark);
      assert.equal(plan.family, family);assert.equal(plan.heads.length, heads);
      assert.deepEqual(plan, botanicalFlowerPlan({...mark,id:'memory',exposure:'ghost'}));
      for (const head of plan.heads) {
        assert.ok(Math.hypot(head.x,head.y)+head.radius < .8);
        assert.ok(Number.isFinite(head.twist) && head.radius > 0);
        assert.ok(head.lag>=0&&head.lag<.25);
      }
    }
  }
  const cluster=botanicalFlowerPlan({...specimen,flowerKind:'cluster'});
  const spray=botanicalFlowerPlan({...specimen,flowerKind:'spray'});
  assert.notDeepEqual(cluster.heads,spray.heads);
  assert.ok(Math.max(...spray.heads.map(h=>h.radius))<Math.min(...cluster.heads.map(h=>h.radius)));
});
