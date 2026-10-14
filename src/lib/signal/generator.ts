import { compose } from './composition.ts';
import { stream } from './prng.ts';
import type { Layer, SignalState } from './store.ts';

export interface SignalEvent {
  id: string; step: number; layer: Layer; midi: number; velocity: number;
  duration: number; pan: number; entropy: number; bend: number; offsets: number[];
  notes?: number[]; microtiming?: number; timbre?: number; sampleOffset?: number;
  plant?: boolean;
  anchor?: {x: number; y: number};
}
export interface PhraseOptions { visualPoints?: number; }

/** Four-bar transport window into an 8/16-bar form. Entropy is visual only. */
export function generatePhrase(state: SignalState, variation = 0, phrase = 0, options: PhraseOptions = {}): SignalEvent[] {
  const composition = compose(state.seed), beat = 60 / state.bpm;
  const result: SignalEvent[] = [];
  const add = (step: number, layer: Layer, midi: number, duration: number, velocity: number, notes?: number[]) => {
    const id = `${variation}:${phrase % (composition.bars / 4)}:${step}:${layer}`;
    const human = stream(state.seed, 'humanize', id), orchestration = stream(state.seed, 'orchestration', id);
    const visual = stream(state.seed, 'visual', id);
    result.push({ id, step, layer, midi, duration, velocity, notes,
      microtiming: layer === 'body' ? 0 : human() * .012,
      pan: (human() - .5) * (layer === 'body' ? .3 : .9),
      timbre: orchestration(), sampleOffset: orchestration(),
      entropy: state.entropy, bend: visual() - .5,
      offsets: Array.from({ length: options.visualPoints ?? 18 }, () => visual() - .5),
    });
  };
  for (let bar = 0; bar < 4; bar++) {
    const absoluteBar = (phrase * 4 + bar) % composition.bars;
    const chord = composition.chords[absoluteBar];
    const family = absoluteBar % 4;
    const mutate = stream(state.seed, 'motif-variation', `${variation}:${family}`);
    const rhythm = stream(state.seed, 'rhythm-density', family);
    const changed = variation > 0 && mutate() < state.mutation / 4 * (1 - state.memory / 9);
    const shift = changed ? (mutate() < .5 ? -1 : 1) : 0;
    const pattern = family === 3 ? composition.answer : composition.rhythm;
    if (state.activeLayers.body) add(bar * 16, 'body', chord.root, beat * 3.8, .3, chord.notes);
    pattern.forEach((onset, index) => {
      const keep = rhythm() < .24 + state.density * .15 || index === 0;
      if (!keep || !state.activeLayers.pulse) return;
      const degree = (composition.motif[index] + shift + composition.scale.length) % composition.scale.length;
      const midi = composition.tonic + 24 + composition.scale[degree];
      add(bar * 16 + onset, 'pulse', midi, beat * (.65 + index % 2 * .3), index === 0 ? .55 : .38);
    });
    if (state.activeLayers.grain && (family === 1 || family === 3 || state.density >= 4))
      add(bar * 16 + 13, 'grain', composition.tonic + 24, .32, .24);
    if (state.activeLayers.air && family === 3) add(bar * 16 + 8, 'air', composition.tonic + 36, beat * 5, .12);
  }
  return result.sort((a, b) => a.step - b.step);
}
