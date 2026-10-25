import type { Specimen } from './model.ts';
import { WIND_SECONDS, createSpecimenGarden, feedSpecimenEvent, specimenState } from './model.ts';
import { frequency } from '../signal/synthesis.ts';
import type { SignalEvent } from '../signal/generator.ts';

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

/** Schematic fundamental, slowed 64× to avoid visual aliasing; decay stays real-time. */
export function stringPose(event: SignalEvent | undefined, age: number) {
  if (!event || event.layer !== 'pulse' || age < 0 || age >= Math.max(.8, event.duration * 2)) return { amplitude: 0, phase: 0, lift: 6 };
  const hz = frequency(event.midi);
  return {
    amplitude: 3.8 * event.velocity * Math.pow(.996, age * hz),
    phase: Math.PI * 2 * hz / 64 * age,
    lift: 6 * (1 - Math.exp(-age / .012)),
  };
}
export function stringDisplacement(position: number, amplitude: number, phase: number): number {
  if (position <= 0 || position >= 1) return 0;
  return Math.sin(Math.PI * position) * amplitude * Math.sin(phase);
}

/** A damped spring: the anatomy motion rule — position, velocity, settle. */
export interface Spring { position: number; velocity: number; }
export const spring = (position = 0): Spring => ({ position, velocity: 0 });

/** Sub-stepped semi-implicit Euler; snaps under 5e-4; calm jumps straight to target. */
export function springTo(s: Spring, target: number, dt: number, stiffness: number, damping: number, calm = false): number {
  if (calm) { s.position = target; s.velocity = 0; return s.position; }
  const step = 1 / 240, n = Math.max(1, Math.min(48, Math.ceil(dt / step)));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.velocity += (target - s.position) * stiffness * h;
    s.velocity *= Math.exp(-damping * h);
    s.position += s.velocity * h;
  }
  if (Math.abs(target - s.position) < 5e-4 && Math.abs(s.velocity) < 5e-4) { s.position = target; s.velocity = 0; }
  return s.position;
}

