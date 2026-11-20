import { MODES } from './model.ts';
const ORDER = [1, 3, 2, 4, 0, 5];
export function sequenceAt(seconds: number) {
  const beat = Math.floor(Math.max(0, seconds) / 4.8);
  const within = Math.max(0, seconds) % 4.8;
  const mode = MODES[ORDER[beat % ORDER.length]];
  return { hz: mode.hz, index: beat % ORDER.length, envelope: .72 + .28 * Math.exp(-within * 4) };
}
