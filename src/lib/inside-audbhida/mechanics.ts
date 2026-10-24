import type { Specimen } from './model.ts';
import { WIND_SECONDS } from './model.ts';

/** The transport reads the score clock, never the renderer's previous frame. */
export function transportStep(specimen: Specimen, elapsedMs: number): number {
  return Math.min(127, Math.max(0, (elapsedMs / 1000 - WIND_SECONDS) * specimen.bpm / 60 * 4));
}
/** No slip: a capstan rotates by travelled distance / its physical radius. */
export function capstanAngle(distance: number, radius = 3.5): number { return distance / radius; }
export function readerPressure(ageMs: number, velocity: number): number {
  if (ageMs < 0 || ageMs >= 180) return 0;
  return velocity * Math.sin(Math.PI * ageMs / 180) ** 2;
}
