import { stream } from './prng.ts';

export interface MotifNote { step: number; degree: number; accent: number; gate: number; octave: number; }
export interface Motif { id: string; register: number; articulation: 'pluck' | 'held'; notes: MotifNote[]; }
export interface MotifFamily { base: Motif; members: Motif[]; }
export type Transformation = 'drop' | 'delay-tail' | 'repeat-tail' | 'octave' | 'transpose' | 'interval' | 'invert' | 'elongate' | 'passing';
export const transformations: Transformation[] = ['drop', 'delay-tail', 'repeat-tail', 'octave', 'transpose', 'interval', 'invert', 'elongate', 'passing'];

export function transformMotif(motif: Motif, transform: Transformation, seed: string, id: string): Motif {
  const r = stream(seed, 'motif-transform', `${id}:${transform}`), notes = motif.notes.map(note => ({ ...note }));
  const last = notes[notes.length - 1], interior = 1 + Math.floor(r() * Math.max(1, notes.length - 2));
  if (transform === 'drop' && notes.length > 2) notes.splice(interior, 1);
  if (transform === 'delay-tail') last.step = Math.min(15, last.step + (last.step < 14 ? 2 : 1));
  if (transform === 'repeat-tail' && last.step < 14) notes.push({ ...last, step: last.step + 2, accent: last.accent * .65, gate: .35 });
  if (transform === 'octave') notes[interior].octave = r() < .5 ? -1 : 1;
  if (transform === 'transpose') { const shift = r() < .5 ? -1 : 1; for (const note of notes) note.degree += shift; }
  if (transform === 'interval') notes[interior].degree += r() < .5 ? -2 : 2;
  if (transform === 'invert') notes[interior].degree = notes[0].degree * 2 - notes[interior].degree;
  if (transform === 'elongate') { last.gate = Math.min(2.4, last.gate * 1.8); last.accent *= .85; }
  if (transform === 'passing') {
    const gap = notes.findIndex((note, i) => i > 0 && note.step - notes[i - 1].step >= 4);
    if (gap > 0) notes.push({ step: notes[gap - 1].step + 2, degree: Math.round((notes[gap - 1].degree + notes[gap].degree) / 2), accent: .24, gate: .3, octave: 0 });
  }
  const unique = notes.sort((a, b) => a.step - b.step).filter((note, i, all) => !i || note.step !== all[i - 1].step);
  return { ...motif, id, notes: unique };
}

export function createMotifFamily(seed: string): MotifFamily {
  const r = stream(seed, 'motif'), rhythm = stream(seed, 'rhythm');
  const patterns = [[0,4,10], [0,6,10,14], [0,3,8,12], [0,5,11], [0,7,12], [2,6,9,14], [0,4,7,13], [0,6,12]];
  const contours = [[0,1,4,2], [0,3,4,1], [4,2,1,0], [0,0,3,1], [2,4,1,0]];
  const pattern = patterns[Math.floor(rhythm() * patterns.length)], contour = contours[Math.floor(r() * contours.length)];
  const base: Motif = { id: 'A', register: r() < .2 ? 12 : 24, articulation: r() < .25 ? 'held' : 'pluck',
    notes: pattern.map((step, i) => ({ step, degree: contour[i], accent: [.58,.33,.45,.3][i] + (r() - .5) * .06, gate: .45 + r() * .35 + (i === pattern.length - 1 ? .35 : 0), octave: 0 })) };
  const members = [base, ...['delay-tail','interval','elongate','drop','passing'].map((transform, i) => transformMotif(base, transform as Transformation, seed, `A${i + 1}`))];
  return { base, members };
}

/** Memory chooses a known member; exploration creates a bounded related variant. */
export function chooseMotif(seed: string, family: MotifFamily, variation: number, memory: number, mutation: number): Motif {
  if (!variation || !mutation) return family.base;
  const generation = Math.ceil(variation / 2), r = stream(seed, 'motif-choice', generation);
  if (r() < memory / 8) {
    const familiar = [0,0,1,0,2,0,3];
    return family.members[familiar[Math.floor(r() * familiar.length)]];
  }
  const transform = transformations[Math.floor(r() * transformations.length)];
  return transformMotif(family.base, transform, seed, `v${generation}`);
}

export function motifPitch(note: MotifNote, tonic: number, scale: number[], register: number): number {
  const degree = ((note.degree % scale.length) + scale.length) % scale.length;
  const octave = Math.floor(note.degree / scale.length) + note.octave;
  return Math.max(50, Math.min(88, tonic + register + scale[degree] + octave * 12));
}
