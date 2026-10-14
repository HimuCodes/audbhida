import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMotifFamily, chooseMotif, transformMotif, transformations, motifPitch } from '../src/lib/signal/motif.ts';
import { compose } from '../src/lib/signal/composition.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';
import { initialState } from '../src/lib/signal/store.ts';

test('bounded transformations change pitch, rhythm, or articulation and retain the opening statement', () => {
  const family = createMotifFamily('73F2');
  for (const transformation of transformations) {
    const variant = transformMotif(family.base, transformation, '73F2', transformation);
    assert.ok(variant.notes.length >= 2 && variant.notes.length <= 5);
    assert.ok(variant.notes.every(note => note.step >= 0 && note.step <= 15 && note.gate > 0 && note.accent > 0 && note.accent < 1));
    assert.equal(new Set(variant.notes.map(note => note.step)).size, variant.notes.length);
    assert.deepEqual(variant, transformMotif(family.base, transformation, '73F2', transformation));
  }
  assert.equal(chooseMotif('73F2',family,0,0,4),family.base);
  assert.equal(chooseMotif('73F2',family,9,0,0),family.base);
  assert.deepEqual(chooseMotif('73F2',family,3,0,4),chooseMotif('73F2',family,4,0,4));
});
test('statements repeat before a related member answers; melodic intervals describe actual heard contour', () => {
  const state={...initialState(),density:5,mutation:4,memory:0};
  const pulses=generatePhrase(state,3).filter(event=>event.layer==='pulse');
  const bar=(n:number)=>pulses.filter(event=>Math.floor(event.step/16)===n).map(event=>[event.step%16,event.midi,event.velocity,event.duration]);
  assert.deepEqual(bar(0),bar(1)); assert.notDeepEqual(bar(1),bar(2));
  pulses.forEach((event,index)=>assert.equal(event.interval,index?event.midi-pulses[index-1].midi:0));
});
test('a range of seeds produces different contours while remaining playable', () => {
  const identities=new Set();
  for(let i=0;i<80;i++){
    const seed=i.toString(16).padStart(4,'0').toUpperCase(), plan=compose(seed);
    identities.add(JSON.stringify(plan.motifFamily.base.notes));
    for(const member of plan.motifFamily.members)for(const note of member.notes){
      const midi=motifPitch(note,plan.tonic,plan.scale,member.register);assert.ok(midi>=50&&midi<=88);
    }
  }
  assert.ok(identities.size>60);
});
