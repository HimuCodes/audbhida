import { stream } from './prng.ts';
import { voiceChord, type Chord, type ChordQuality } from './harmony.ts';

export interface Composition {
  bars: 8 | 16; tonic: number; scale: number[]; chords: Chord[];
  motif: number[]; rhythm: number[]; answer: number[];
}
/** The form and motif family are made once from named, independent streams. */
export function compose(seed: string): Composition {
  const form = stream(seed, 'form'), harmony = stream(seed, 'harmony');
  const melody = stream(seed, 'motif'), rhythm = stream(seed, 'rhythm');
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
  const motif = [0, Math.floor(melody() * 3) + 1, 4, Math.floor(melody() * 4) + 1];
  const pattern = rhythm() < .5 ? [0, 4, 10] : [0, 6, 10, 14];
  const answer = pattern.map((step, index) => index === pattern.length - 1 ? Math.min(15, step + 1) : step);
  return { bars, tonic, scale, chords, motif, rhythm: pattern, answer };
}
