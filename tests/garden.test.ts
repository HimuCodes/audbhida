import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGarden, feedGarden, growthProgress } from '../src/lib/signal/garden.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { gardenSVG } from '../src/lib/signal/visual.ts';
import { initialState } from '../src/lib/signal/store.ts';

test('garden topology is reproduced from scheduled events, independently of frames', () => {
  const state = initialState(), a = createGarden(state.seed), b = createGarden(state.seed);
  for (let phrase = 0; phrase < 4; phrase++) for (const event of generatePhrase(state, 0, phrase)) {
    const at = phrase * 12 + event.step * .18;
    feedGarden(a, event, at, state);
    for (const node of a.nodes) growthProgress(node, at + .017);
    feedGarden(b, event, at, state);
  }
  assert.deepEqual(a, b); assert.equal(gardenSVG(a), gardenSVG(b));
  assert.ok(a.nodes.length > 100); assert.ok(a.leaves.length > 0);
});
test('new phrases preserve branches; entropy only changes future growth', () => {
  const state = initialState(), garden = createGarden(state.seed);
  const events = generatePhrase(state);
  events.forEach((event, index) => feedGarden(garden, event, index, state));
  const old = garden.nodes.map(node => ({x: node.x, y: node.y, parent: node.parent}));
  state.entropy = 1;
  generatePhrase(state, 2).forEach((event, index) => feedGarden(garden, event, 20 + index, state));
  assert.deepEqual(garden.nodes.slice(0, old.length).map(node => ({x: node.x, y: node.y, parent: node.parent})), old);
  assert.ok(garden.nodes.length > old.length);
});
test('long sessions stay finite, connected, and within desktop/mobile budgets', () => {
  for (const cap of [420, 1000]) for (const entropy of [0, .31, 1]) {
    const state = { ...initialState(), entropy, growth: 4 }, garden = createGarden(state.seed, cap);
    for (let phrase = 0; phrase < 32; phrase++) generatePhrase(state, phrase, phrase).forEach(event => feedGarden(garden, event, phrase * 16 + event.step / 4, state));
    assert.ok(garden.nodes.length <= cap); assert.ok(garden.leaves.length <= cap);
    garden.nodes.forEach((node, index) => {
      assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y));
      assert.ok(node.x >= 35 && node.x <= 960 && node.y >= 35 && node.y <= 445);
      if (index) assert.ok(node.parent !== null && node.parent < index);
    });
    assert.ok(!gardenSVG(garden).includes('NaN'));
  }
});
test('segments extend over time and reduced motion reveals them discretely', () => {
  const state = initialState(), garden = createGarden(state.seed);
  feedGarden(garden, generatePhrase(state)[0], 2, state);
  const node = garden.nodes[1];
  assert.equal(growthProgress(node, 1), 0);
  assert.ok(growthProgress(node, 2 + node.duration / 2) > .4);
  assert.equal(growthProgress(node, 2 + node.duration), 1);
  assert.equal(growthProgress(node, 2, true), 1);
});
