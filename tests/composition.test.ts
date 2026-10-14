import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compose } from '../src/lib/signal/composition.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';

const music = (events: ReturnType<typeof generatePhrase>) => events.map(({ entropy, bend, offsets, ...event }) => event);
test('visual point count and entropy cannot change the music', () => {
  for (const seed of ['73F2', '0000', 'A19C', 'FFFF']) {
    const state = initialState(seed);
    const expected = music(generatePhrase(state, 3));
    assert.deepEqual(music(generatePhrase(state, 3, 0, { visualPoints: 24 })), expected);
    assert.deepEqual(music(generatePhrase({ ...state, entropy: 1 }, 3)), expected);
    assert.deepEqual(music(generatePhrase({ ...state, entropy: 0 }, 3)), expected);
  }
});
test('layer toggles cannot shift another instrument’s choices', () => {
  const state = initialState();
  const expected = generatePhrase(state, 4).filter(event => event.layer === 'pulse');
  state.activeLayers.body = false; state.activeLayers.grain = false;
  assert.deepEqual(generatePhrase(state, 4).filter(event => event.layer === 'pulse'), expected);
});
test('form returns, and the answer belongs to the original motif family', () => {
  const state = initialState(), plan = compose(state.seed);
  assert.ok([8, 16].includes(plan.bars));
  const base=plan.motifFamily.base.notes, answer=plan.motifFamily.members[1].notes;
  assert.deepEqual(base.slice(0,-1),answer.slice(0,-1));
  assert.notDeepEqual(base,answer);
  assert.deepEqual(generatePhrase(state, 0, plan.bars / 4), generatePhrase(state));
  assert.notDeepEqual(generatePhrase(state, 0, 1).filter(e => e.layer === 'body').map(e => e.notes), generatePhrase(state).filter(e => e.layer === 'body').map(e => e.notes));
  assert.ok(plan.chords.every(chord => chord.notes.length === 4 && chord.notes.every(note => note >= 40 && note <= 81)));
  assert.ok(new Set(plan.chords.map(chord => chord.quality)).size >= 3);
});
test('mutation changes related motifs at zero entropy, and memory retains more of them', () => {
  const state = { ...initialState(), entropy: 0, mutation: 4 };
  const melody = (memory: number, variation: number) => generatePhrase({ ...state, memory }, variation).filter(e => e.layer === 'pulse');
  let low = 0, high = 0;
  for (let variation = 1; variation <= 24; variation++) {
    low += melody(0, variation).filter(event=>event.motif?.startsWith('v')).length;
    high += melody(7, variation).filter(event=>event.motif?.startsWith('v')).length;
  }
  assert.ok(low > 0); assert.ok(high < low);
});
