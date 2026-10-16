import { compose } from './composition.ts';
import { stream } from './prng.ts';
import { chooseMotif, motifPitch } from './motif.ts';
import type { SampleRole } from './samples.ts';
import { selectMaterials } from './materials.ts';
import type { Layer, SignalState } from './store.ts';
import type { GlyphKind } from './glyphs.ts';

export interface SignalEvent {
  id: string; step: number; layer: Layer; midi: number; velocity: number;
  duration: number; pan: number; entropy: number; bend: number; offsets: number[];
  notes?: number[]; microtiming?: number; timbre?: number; sampleOffset?: number;
  interval?: number; motif?: string; sampleId?: string; sampleRate?: number; sampleRole?: SampleRole;
  plant?: boolean;
  anchor?: {x: number; y: number};
  intent?: GlyphKind;
  gesture?: 'start' | 'move' | 'end';
}
export interface PhraseOptions { visualPoints?: number; }

/** Four-bar transport window into an 8/16-bar form. Entropy is visual only. */
export function generatePhrase(state: SignalState, variation = 0, phrase = 0, options: PhraseOptions = {}): SignalEvent[] {
  const composition = compose(state.seed), beat = 60 / state.bpm;
  const result: SignalEvent[] = [];
  let previousPitch: number | undefined;
  const selected = chooseMotif(state.seed, composition.motifFamily, variation, state.memory, state.mutation);
  const materials = selectMaterials({ seed: state.seed, tonic: composition.tonic, minor: composition.scale[2] === 3, bpm: state.bpm });
  const add = (step: number, layer: Layer, midi: number, duration: number, velocity: number, details: Partial<SignalEvent> = {}) => {
    const id = `${variation}:${phrase % (composition.bars / 4)}:${step}:${layer}`;
    const human = stream(state.seed, 'humanize', id), orchestration = stream(state.seed, 'orchestration', id);
    const visual = stream(state.seed, 'visual', id);
    result.push({ id, step, layer, midi, duration, velocity, ...details,
      microtiming: layer === 'body' ? 0 : human() * .012,
      pan: (human() - .5) * (layer === 'body' ? .3 : .9),
      timbre: orchestration(), sampleOffset: orchestration(),
      entropy: state.entropy, bend: visual() - .5,
      offsets: Array.from({ length: options.visualPoints ?? 18 }, () => visual() - .5),
    });
  };
  const addSample = (step: number, role: SampleRole) => {
    const pool = materials[role];
    if (!pool.length) return; // The generated voices continue when no recording fits.
    // Rotate whole recordings through the form; adjacent beds are different.
    const window = phrase % (composition.bars / 4);
    const position = role === 'bed' ? window * 2 + Math.floor(step / 32) : window;
    const {sample, rate} = pool[(position + variation) % pool.length];
    add(step, 'grain', composition.tonic + 24, sample.seconds / rate, role === 'bed' ? .8 : role === 'melody' ? .62 : .19, { sampleId: sample.id, sampleRate: rate, sampleRole: role });
  };
  for (let bar = 0; bar < 4; bar++) {
    const absoluteBar = (phrase * 4 + bar) % composition.bars;
    const chord = composition.chords[absoluteBar];
    const family = absoluteBar % 4;
    // Statement, repeat, related member, answer. Changes have room to register.
    const member = family < 2 ? composition.motifFamily.base : family === 3 && selected.id === 'A' ? composition.motifFamily.members[1] : selected;
    if (state.activeLayers.body) add(bar * 16, 'body', chord.root, beat * 3.8, .3, { notes: chord.notes });
    member.notes.forEach((note, index) => {
      const keep = stream(state.seed, 'rhythm-density', `${family}:${note.step}`)() < .2 + state.density * .16 || index === 0;
      if (!keep || !state.activeLayers.pulse) return;
      const midi = motifPitch(note, composition.tonic, composition.scale, member.register);
      add(bar * 16 + note.step, 'pulse', midi, beat * note.gate * (member.articulation === 'held' ? 1.25 : 1), note.accent, { interval: previousPitch === undefined ? 0 : midi - previousPitch, motif: member.id });
      previousPitch = midi;
    });
    if (state.activeLayers.grain && bar % 2 === 0) addSample(bar * 16, 'bed');
    if (state.activeLayers.grain && bar === 1) addSample(bar * 16, 'melody');
    if (state.activeLayers.grain && absoluteBar % 8 === 3) addSample(bar * 16 + 10, 'accent');
    if (state.activeLayers.air && family === 3) add(bar * 16 + 8, 'air', composition.tonic + 36, beat * 5, .12);
  }
  return result.sort((a, b) => a.step - b.step);
}
