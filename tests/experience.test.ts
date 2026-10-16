import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';

test('v0.9 synthesized composition stays unchanged beneath experience and material changes', () => {
  const baseline=JSON.parse(readFileSync('tests/fixtures/composition-v0.9.json','utf8'));
  for(const item of baseline.fixtures){
    const state=initialState(item.seed);
    const score=Array.from({length:4},(_,phrase)=>generatePhrase(state,item.variation,phrase).filter(event=>!event.sampleId));
    assert.equal(createHash('sha256').update(JSON.stringify(score)).digest('hex'),item.sha256,`${item.seed}/${item.variation}`);
  }
});
