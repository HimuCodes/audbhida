import { stream } from './prng.js';

/**
 * One authored silent score, not a second composer.
 * Each statement closes on a real Pulse row; closures drive recurrence eligibility.
 * Seed changes phrasing detail and pigment geometry, never the five-return arc.
 */
export function makeFixture(seed = '73F2') {
  const rows = [];
  const transpose = Math.floor(stream(seed, 'fixture', 'register')() * 3) * 2;
  const add = (at, layer, family, statement, noteIndex = 0, closesStatement = false, extras = {}) => {
    const occurrenceId = `${family}:${statement}:${noteIndex}:${layer}:${rows.length}`;
    const r = stream(seed, 'fixture', occurrenceId);
    const pitches = family === 'B' ? [65, 69] : family === 'C' ? [67, 72] : [60, 64, 67];
    const midi = pitches[noteIndex % pitches.length] + transpose;
    rows.push({
      at,
      event: {
        id: `fixture:${occurrenceId}`,
        step: Math.round(at * 5.6) % 64,
        layer,
        midi,
        velocity: layer === 'body' ? .3 : .4 + r() * .18,
        duration: layer === 'body' ? 2.6 : layer === 'air' ? 2 : .65,
        pan: family === 'B' ? .25 : family === 'C' ? -.35 : -.15,
        entropy: .31,
        bend: r() - .5,
        offsets: Array.from({ length: 12 }, () => r() - .5),
        motif: family,
        interval: noteIndex === 0 ? 0 : noteIndex === 1 ? 4 : 3,
        ...(layer === 'body' ? { notes: [48 + transpose, 55 + transpose, 64 + transpose] } : {}),
        ...extras,
      },
      state: {
        seed, occurrenceId, motifFamily: family, statement, noteIndex, closesStatement,
        memoryOf: closesStatement ? { family: family !== 'A' && statement === 1 ? 'A' : family, statement: family === 'C' && statement === 1 ? 3 : Math.max(1, statement - 1) } : undefined,
        mutationEpoch: statement >= 4 ? 1 : 0,
        memory: 5, mutation: 2, entropy: .31, density: 3, fixtureVersion: 'spectral-bloom-v3',
      },
    });
  };

  const statements = [
    [2, 4.5, 7.5],
    [12, 14.5, 18],
    [22, 25, 28],
    [34, 38, 42],
    [50, 52.5, 55],
  ];
  statements.forEach((times, index) => times.forEach((at, note) => add(at, 'pulse', 'A', index + 1, note, note === 2)));
  [[15.5, 19.5], [30, 34.5], [44, 47]].forEach((times, index) => times.forEach((at, note) => add(at, 'pulse', 'B', index + 1, note, note === 1)));
  [1.2, 10, 20, 31, 39, 51].forEach((at, index) => add(at, 'body', 'A', Math.min(5, index + 1)));
  [5.5, 17, 26, 36, 45, 58].forEach((at, index) => add(at, 'grain', index % 3 === 2 ? 'B' : 'A', Math.floor(index / 2) + 1));
  [5.2, 26.4, 39.4].forEach((at, index) => add(at, 'air', 'A', index + 1));
  // A quieter third voice branches only after A has reached its upper junction.
  // Each completed return supplies leaf, bud, then partially opened petals.
  [[38.5, 40], [48, 49], [56, 57]].forEach((times, index) => times.forEach((at, note) => add(at, 'pulse', 'C', index + 1, note, note === 1)));
  return rows.sort((a, b) => a.at - b.at || a.state.occurrenceId.localeCompare(b.state.occurrenceId));
}
