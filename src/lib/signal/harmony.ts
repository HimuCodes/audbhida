export type ChordQuality = 'maj7' | 'add9' | 'sus2' | 'min7';
export interface Chord { root: number; quality: ChordQuality; notes: number[]; }
const intervals: Record<ChordQuality, number[]> = {
  maj7: [0, 4, 7, 11], add9: [0, 4, 7, 14], sus2: [0, 2, 7, 12], min7: [0, 3, 7, 10],
};
/** Search inversions for the smallest total movement; keep a separate bass. */
export function voiceChord(root: number, quality: ChordQuality, previous: number[] = []): number[] {
  const upper = intervals[quality].slice(1).map(interval => root + interval + 12);
  let best = upper, distance = Infinity;
  for (let inversion = 0; inversion < 3; inversion++) {
    const rotated = upper.map((note, i) => note + (i < inversion ? 12 : 0)).sort((a, b) => a - b);
    for (const shift of [-12, 0, 12]) {
      const candidate = rotated.map(note => note + shift);
      if (candidate[0] < 48 || candidate[2] > 81) continue;
      const cost = candidate.reduce((sum, note, i) => sum + Math.abs(note - (previous[i + 1] ?? [57, 62, 66][i])), 0);
      if (cost < distance) { distance = cost; best = candidate; }
    }
  }
  return [root, ...best];
}
