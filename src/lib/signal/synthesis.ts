import { random } from './prng.ts';
export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** A seeded excitation circulates through a damped string (Karplus–Strong). */
export function pluckSamples(rate: number, midi: number, seconds: number, seed: string): Float32Array<ArrayBuffer> {
  const period = Math.max(2, Math.round(rate / frequency(midi) + .5));
  const ring = new Float32Array(period), r = random(seed);
  let mean = 0;
  for (let i = 0; i < period; i++) { ring[i] = r() * 2 - 1; mean += ring[i] / period; }
  for (let i = 0; i < period; i++) ring[i] -= mean;
  const peak = Math.max(1, ...ring.map(value => Math.abs(value)));
  for (let i = 0; i < period; i++) ring[i] /= peak;
  const out = new Float32Array(Math.ceil(rate * seconds));
  const damping = .996;
  for (let i = 0; i < out.length; i++) {
    const index = i % period, value = ring[index];
    ring[index] = (value + ring[(index + 1) % period]) * .5 * damping;
    out[i] = value * Math.min(1, i / (rate * .003)) * Math.min(1, (out.length - i) / (rate * .03)) * .65;
  }
  return out;
}
