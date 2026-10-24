/**
 * Rules Become Music — the Auralis plate.
 *
 * The ancestor of Audbhida's composition engine, made small: a key/scale
 * chooses the harmonic world, an elementary cellular automaton (Wolfram's
 * rule numbering, the historical inspiration) chooses when notes happen, and
 * one generate press derives the phrase from both. Deterministic by rule and
 * scale — the same choices always produce the same phrase. Silent on
 * purpose: the plate shows structure, /sound holds the actual music.
 */

export interface Scale {
  root: string;
  name: string;
  /** Semitone offsets from the root, ascending. */
  intervals: number[];
}

export const SCALES: Scale[] = [
  { root: 'C', name: 'ionian', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { root: 'A', name: 'dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
  { root: 'E', name: 'pent. minor', intervals: [0, 3, 5, 7, 10] },
];

/** Elementary cellular automata, by Wolfram rule number. */
export const RULES = [
  { number: 30, label: 'rule 30' },
  { number: 90, label: 'rule 90' },
  { number: 105, label: 'rule 105' },
];

export const STEPS = 16;
/** The seeded first row: a fixed, documented pattern. */
export const SEED_ROW = [0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0];

function evolve(row: number[], rule: number): number[] {
  return row.map((_, i) => {
    const left = row[(i - 1 + row.length) % row.length];
    const centre = row[i];
    const right = row[(i + 1) % row.length];
    const index = (left << 2) | (centre << 1) | right;
    return (rule >> index) & 1;
  });
}

/** The rhythm row after the CA has run the given generations. */
export function rhythmRow(ruleNumber: number, generations = 4): boolean[] {
  let row = [...SEED_ROW];
  for (let g = 0; g < generations; g++) row = evolve(row, ruleNumber);
  return row.map((cell) => cell === 1);
}

export interface PhraseNote {
  /** Step index 0..15. */
  step: number;
  /** Index into the scale's intervals. */
  degree: number;
  /** 0 = root octave, 1 = octave above. */
  octave: number;
  /** Steps until the next onset (or the row's end), capped at 4. */
  length: number;
}

export interface Phrase {
  scale: Scale;
  ruleLabel: string;
  rhythm: boolean[];
  notes: PhraseNote[];
}

/**
 * Derive the phrase: onsets from the rule's rhythm row, pitches walking the
 * scale from its root, lengths from the distance to the next onset. Always
 * 4–8 notes; a sparse row is topped up deterministically from the off-beats.
 */
export function phrase(scaleIndex: number, ruleIndex: number): Phrase {
  const scale = SCALES[scaleIndex] ?? SCALES[0];
  const rule = RULES[ruleIndex] ?? RULES[0];
  const rhythm = rhythmRow(rule.number);
  let steps = rhythm.map((on, step) => (on ? step : -1)).filter((step) => step >= 0);
  for (let step = 2; steps.length < 4 && step < STEPS; step += 4) {
    if (!steps.includes(step)) steps.push(step);
    steps.sort((a, b) => a - b);
  }
  steps = steps.slice(0, 8);
  const notes = steps.map((step, i) => {
    const next = steps[i + 1] ?? STEPS;
    return {
      step,
      degree: (step + i) % scale.intervals.length,
      octave: ((step + i) % (scale.intervals.length * 2)) >= scale.intervals.length ? 1 : 0,
      length: Math.max(1, Math.min(4, next - step)),
    };
  });
  return { scale, ruleLabel: rule.label, rhythm, notes };
}

/** Pitch name for a note, e.g. "C4" — readout only, never sounded. */
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export function noteName(scale: Scale, note: PhraseNote): string {
  const semis = scale.intervals[note.degree % scale.intervals.length] + 12 * note.octave;
  const midi = 12 * 4 + NAMES.indexOf(scale.root) + semis;
  return `${NAMES[midi % 12]}${Math.floor(midi / 12)}`;
}
