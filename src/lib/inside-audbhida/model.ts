import { compose } from '../signal/composition.ts';
import { selectMaterials } from '../signal/materials.ts';
import type { ChordQuality } from '../signal/harmony.ts';
import { generatePhrase, type SignalEvent } from '../signal/generator.ts';
import { createGarden, feedGarden, type GardenState } from '../signal/garden.ts';
import { branchCurve } from '../signal/curves.ts';
import { stream } from '../signal/prng.ts';
import { initialState, type SignalState } from '../signal/store.ts';

/**
 * Inside Audbhida — deterministic specimen model.
 *
 * The model is a thin window over the real Audbhida engine: the seed drives
 * the shared composition, the composition drives the same scheduled
 * SignalEvents, and those events feed the same garden topology used by the
 * live instrument. Nothing here invents a second musical system; it only
 * slows the engine down enough to watch. Audio can later consume the exact
 * `event` objects at `at` seconds without touching this file.
 */

export const SPECIMEN_PHRASES = 2;
export const WIND_SECONDS = 1.15;
export const SETTLE_SECONDS = 2.6;
export const CHAMBER_CAP = 170;
/** Ink reveal inside the chamber; slower than live growth so the eye follows it. */
export const REVEAL_SECONDS = 0.9;

export type VoiceKind = 'pulse' | 'body' | 'grain' | 'air';

/** The unvoiced chord shapes, mirrored from harmony.ts for the form module's plates. */
const CHORD_INTERVALS: Record<ChordQuality, number[]> = {
  maj7: [0, 4, 7, 11], add9: [0, 4, 7, 14], sus2: [0, 2, 7, 12], min7: [0, 3, 7, 10],
};

export interface SpecimenComposition {
  tonic: number;
  minor: boolean;
  bars: number;
  progression: { root: number; quality: ChordQuality; intervals: number[] }[];
  motifMembers: number;
  slots: { bed: number; melody: number; accent: number };
}

export interface SpecimenEvent {
  /** The untouched Audbhida event — the same object a future audio renderer schedules. */
  event: SignalEvent;
  index: number;
  /** Which transport window the event came from (events repeat steps across phrases). */
  phrase: number;
  /** Seconds after the run starts, on the musical grid (step + microtiming). */
  at: number;
  /** Carries the visible signal pulse that travels through the machine. */
  signal: boolean;
  /** The closing gesture: the newest growth opens into a bloom. */
  finale: boolean;
}

export interface Specimen {
  seed: string;
  bpm: number;
  entropy: number;
  tonic: number;
  minor: boolean;
  bars: number;
  events: SpecimenEvent[];
  /** Musical length of the sequence in seconds. */
  duration: number;
  gardenCap: number;
  /** What the form, motif and grain modules engrave. */
  composition: SpecimenComposition;
}

export function specimenState(seed: string): SignalState {
  return initialState(seed);
}

export function deriveSpecimen(seed: string, cap = CHAMBER_CAP): Specimen {
  const state = specimenState(seed), beat = 60 / state.bpm;
  const composition = compose(state.seed);
  const flat: SpecimenEvent[] = [];
  for (let phrase = 0; phrase < SPECIMEN_PHRASES; phrase++) {
    for (const event of generatePhrase(state, 0, phrase)) {
      flat.push({ event, index: 0, phrase, at: (phrase * 64 + event.step) * beat / 4 + (event.microtiming ?? 0), signal: false, finale: false });
    }
  }
  flat.sort((a, b) => a.at - b.at);
  flat.forEach((entry, i) => { entry.index = i + 1; });
  // One traveling signal per bar: the accented pulse note (bar maximum,
  // earliest on ties). Sustained body chords and quiet grain/air stay on the
  // tape — the road stays sparse.
  for (let phrase = 0; phrase < SPECIMEN_PHRASES; phrase++) {
    const pulses = flat.filter(e => e.event.layer === 'pulse' && e.phrase === phrase);
    const bars = new Set(pulses.map(e => Math.floor(e.event.step / 16)));
    for (const bar of bars) {
      const notes = pulses.filter(e => Math.floor(e.event.step / 16) === bar).sort((a, b) => b.event.velocity - a.event.velocity || a.at - b.at);
      if (notes[0]) notes[0].signal = true;
    }
  }
  if (flat.length) flat[flat.length - 1].finale = true;
  const minor = composition.scale[2] === 3;
  const materials = selectMaterials({ seed: state.seed, tonic: composition.tonic, minor, bpm: state.bpm });
  const slots = (role: 'bed' | 'melody' | 'accent') => materials[role].length;
  return {
    seed, bpm: state.bpm, entropy: state.entropy,
    tonic: composition.tonic, minor, bars: composition.bars,
    events: flat, duration: flat.length ? flat[flat.length - 1].at + beat : 0, gardenCap: cap,
    composition: {
      tonic: composition.tonic, minor, bars: composition.bars,
      progression: Array.from({ length: 4 }, (_, section) => {
        const chord = composition.chords[section * composition.bars / 4];
        return { root: chord.root, quality: chord.quality, intervals: CHORD_INTERVALS[chord.quality] };
      }),
      motifMembers: 1 + composition.motifFamily.members.length,
      slots: { bed: slots('bed'), melody: slots('melody'), accent: slots('accent') },
    },
  };
}

export function createSpecimenGarden(specimen: Specimen): GardenState {
  return createGarden(specimen.seed, specimen.gardenCap);
}

export function feedSpecimenEvent(garden: GardenState, entry: SpecimenEvent, state: SignalState): void {
  feedGarden(garden, entry.event, entry.at, state);
}

export interface ChamberBloom { node: number; born: number; petals: number; radius: number; }

/** The closing flower reuses the engine's petal primitive; placement is the specimen's own. */
export function closingBloom(specimen: Specimen, garden: GardenState): ChamberBloom | undefined {
  const tips = garden.nodes.map((node, index) => ({ node, index })).filter(({ node }) => node.parent !== null && !node.children);
  if (!tips.length) return;
  const r = stream(specimen.seed, 'bloom', 0);
  const choice = tips[Math.floor(r() * tips.length)];
  return { node: choice.index, born: specimen.duration, petals: 4 + Math.floor(r() * 2), radius: 17 + r() * 7 };
}

export interface ChamberStrokes { tone: string; width: string; d: string; }

const chamberTone = (layer: string) => layer === 'body' ? '#81736e' : layer === 'grain' ? '#6b8a70' : '#171714';
const f = (n: number) => n.toFixed(2);
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Chamber ink as grouped stroke paths, in the garden's own 1000×500 world.
 * The machine places this group with a transform; reveal is eased per node
 * so ink visibly travels from commit to rest. Reduced motion reveals fully.
 */
export function chamberInk(garden: GardenState, at: number, reveal = REVEAL_SECONDS, reduced = false): { strokes: ChamberStrokes[]; leaves: string[]; spores: string; buds: string } {
  const strokes = new Map<string, ChamberStrokes>();
  const buds: string[] = [];
  for (let i = 1; i < garden.nodes.length; i++) {
    const node = garden.nodes[i];
    const progress = reduced || at >= node.born + reveal ? 1 : at <= node.born ? 0 : smooth((at - node.born) / reveal);
    if (!progress) continue;
    const curve = branchCurve(garden.nodes[node.parent!], node, progress);
    const tone = chamberTone(node.layer), width = f(node.thickness);
    const key = tone + '|' + width;
    const entry = strokes.get(key) ?? { tone, width, d: '' };
    entry.d += `M${f(curve.start.x)} ${f(curve.start.y)}C${f(curve.c1.x)} ${f(curve.c1.y)} ${f(curve.c2.x)} ${f(curve.c2.y)} ${f(curve.end.x)} ${f(curve.end.y)}`;
    strokes.set(key, entry);
    if (!node.children && progress === 1) buds.push(`M${f(node.x)} ${f(node.y)}m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0`);
  }
  const leaves: string[] = [], spores: string[] = [];
  for (const leaf of garden.leaves) {
    if (leaf.born > at) continue;
    const node = garden.nodes[leaf.node];
    const x = node.x + Math.cos(leaf.angle) * leaf.length, y = node.y + Math.sin(leaf.angle) * leaf.length;
    if (leaf.kind === 'spore') { spores.push(`M${f(x)} ${f(y)}m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0`); continue; }
    leaves.push(`M${f(node.x)} ${f(node.y)}Q${f(x + Math.sin(leaf.angle) * 4)} ${f(y - Math.cos(leaf.angle) * 4)} ${f(x)} ${f(y)}Q${f(x - Math.sin(leaf.angle) * 3)} ${f(y + Math.cos(leaf.angle) * 3)} ${f(node.x)} ${f(node.y)}`);
  }
  return { strokes: [...strokes.values()], leaves, spores: spores.join(''), buds: buds.join('') };
}

/** Static fallback state: the specimen paused most of the way through its sequence. */
export function staticSpecimen(seed: string, cap = CHAMBER_CAP): { specimen: Specimen; garden: GardenState; fed: number } {
  const specimen = deriveSpecimen(seed, cap);
  const garden = createSpecimenGarden(specimen);
  const state = specimenState(seed);
  const fed = Math.max(1, Math.floor(specimen.events.length * 0.7));
  for (let i = 0; i < fed; i++) feedSpecimenEvent(garden, specimen.events[i], state);
  return { specimen, garden, fed };
}
