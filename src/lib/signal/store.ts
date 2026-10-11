import { hash } from './prng.ts';
export type Layer = 'pulse' | 'body' | 'grain' | 'air';
export const layers: Layer[] = ['pulse', 'body', 'grain', 'air'];
export interface SignalState {
  seed: string; bpm: number; entropy: number; density: number; mutation: number; memory: number; growth: number;
  playing: boolean; audioEnabled: boolean; held: boolean; activeLayers: Record<Layer, boolean>;
}
export function initialState(seed = '73F2'): SignalState {
  return { seed, bpm: 72 + hash(seed) % 21, entropy: .31, density: 3, mutation: 2, memory: 5, growth: 0, playing: true, audioEnabled: false, held: false, activeLayers: { pulse: true, body: true, grain: false, air: true } };
}
