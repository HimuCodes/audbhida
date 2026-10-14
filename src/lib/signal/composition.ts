import { stream } from './prng.ts';
import { voiceChord, type Chord, type ChordQuality } from './harmony.ts';
import { createMotifFamily, type MotifFamily } from './motif.ts';

export interface Composition {
  bars: 8 | 16; tonic: number; scale: number[]; chords: Chord[];
  motifFamily: MotifFamily;
}
/** The form and motif family are made once from named, independent streams. */
export function compose(seed: string): Composition {
  const form = stream(seed, 'form'), harmony = stream(seed, 'harmony');
  const bars = form() < .5 ? 8 : 16;
  const tonic = [45, 48, 50, 52][Math.floor(harmony() * 4)];
  const minor = harmony() < .45;
  const scale = minor ? [0, 2, 3, 5, 7, 9, 10] : [0, 2, 4, 5, 7, 9, 11];
  const progression: [number, ChordQuality][] = minor
    ? [[0, 'min7'], [5, 'sus2'], [3, 'maj7'], [7, 'sus2']]
    : [[0, 'maj7'], [5, 'add9'], [9, 'min7'], [7, 'sus2']];
  let previous: number[] = [];
  const chords = Array.from({ length: bars }, (_, bar) => {
    const [offset, quality] = progression[Math.floor(bar / (bars / 4)) % 4];
    const root = tonic + offset, notes = voiceChord(root, quality, previous);
    previous = notes;
    return { root, quality, notes };
  });
  return { bars, tonic, scale, chords, motifFamily: createMotifFamily(seed) };
}
