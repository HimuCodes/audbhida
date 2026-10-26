import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveSpecimen, specimenState, createSpecimenGarden, feedSpecimenEvent,
  chamberInk, staticSpecimen, closingBloom,
} from '../src/lib/inside-audbhida/model.ts';

const grown = (seed: string) => {
  const specimen = deriveSpecimen(seed), garden = createSpecimenGarden(specimen), state = specimenState(seed);
  for (const entry of specimen.events) feedSpecimenEvent(garden, entry, state);
  return { specimen, garden };
};
const path = (d: string) => d === '' || /^M-?\d/.test(d);

test('a seed grows one specimen, and different seeds grow different ones', () => {
  assert.equal(JSON.stringify(deriveSpecimen('4C2A')), JSON.stringify(deriveSpecimen('4C2A')));
  assert.notEqual(JSON.stringify(deriveSpecimen('4C2A').events), JSON.stringify(deriveSpecimen('73F2').events));
});
test('events are indexed in musical order, on the grid, with one closing finale', () => {
  for (const seed of ['4C2A', '73F2']) {
    const { events, bpm } = deriveSpecimen(seed);
    assert.deepEqual(events.map(e => e.index), events.map((_, i) => i + 1));
    events.slice(1).forEach((e, i) => assert.ok(e.at >= events[i].at));
    events.forEach(e => assert.ok(Math.abs(e.at - ((e.phrase * 64 + e.event.step) * 60 / bpm / 4 + (e.event.microtiming ?? 0))) <= 1e-9));
    assert.equal(events.filter(e => e.finale).length, 1);
    assert.equal(events[events.length - 1].finale, true);
  }
});
test('the traveling signal rides a pulse note in every phrase', () => {
  for (const seed of ['4C2A', '73F2', 'A19C', '0B21']) {
    const signals = deriveSpecimen(seed).events.filter(e => e.signal);
    assert.ok(signals.length > 0);
    assert.ok(signals.every(e => e.event.layer === 'pulse'));
    assert.ok(signals.some(e => e.phrase === 0));
    assert.ok(signals.some(e => e.phrase === 1));
  }
});
test('a whole specimen fills the chamber without breaking its cap', () => {
  for (const seed of ['4C2A', '73F2', 'A19C', '0B21']) {
    const { specimen, garden } = grown(seed);
    assert.ok(garden.nodes.length > 10);
    assert.ok(garden.nodes.length <= specimen.gardenCap);
  }
});
test('chamber ink groups fed growth into paths and shows nothing before anything is born', () => {
  const { specimen, garden } = grown('4C2A');
  const ink = chamberInk(garden, Infinity);
  assert.ok(ink.strokes.length > 0);
  ink.strokes.forEach(stroke => { assert.ok(stroke.d.startsWith('M')); assert.ok(!stroke.d.includes('NaN')); });
  ink.leaves.forEach(d => assert.ok(d.startsWith('M')));
  assert.ok(path(ink.spores) && path(ink.buds));
  assert.deepEqual(chamberInk(createSpecimenGarden(specimen), 0), { strokes: [], leaves: [], spores: '', buds: '' });
});
test('the static fallback pauses a grown, reproducible specimen', () => {
  const a = staticSpecimen('A19C'), b = staticSpecimen('A19C');
  assert.ok(a.fed >= 1 && a.fed <= a.specimen.events.length);
  assert.ok(a.garden.nodes.length > 1);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});
test('the closing bloom needs grown tips and stays the same flower', () => {
  const { specimen, garden } = grown('0B21');
  assert.equal(closingBloom(specimen, createSpecimenGarden(specimen)), undefined);
  const bloom = closingBloom(specimen, garden);
  assert.ok(bloom && (bloom.petals === 4 || bloom.petals === 5));
  assert.ok(bloom && bloom.radius >= 17 && bloom.radius <= 24);
  assert.deepEqual(closingBloom(specimen, garden), bloom);
});
test('the composition summary engraves the real progression, motif family and material slots', () => {
  for (const seed of ['4C2A', '73F2', 'A19C', '0B21']) {
    const { composition } = deriveSpecimen(seed);
    assert.equal(composition.progression.length, 4);
    composition.progression.forEach(chord => assert.equal(chord.intervals.length, 4));
    assert.equal(composition.motifMembers, 7);
    assert.ok(composition.slots.bed <= 2 && composition.slots.melody <= 1 && composition.slots.accent <= 1);
  }
  assert.equal(JSON.stringify(deriveSpecimen('4C2A').composition), JSON.stringify(deriveSpecimen('4C2A').composition));
});
