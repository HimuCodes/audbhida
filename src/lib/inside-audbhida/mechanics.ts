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


/* ---------- the shared pose model ----------
 * Rendering and the anatomy audit consume these same world-coordinate
 * poses, so what the visitor sees is what the audit proves. All motion
 * lives in world units; projections happen at the edges (machine.ts for
 * drawing, the audit's kit camera for solids). */

export const TINE_BEND_MAX = 3.8;

/** Cantilever under a tip load: the root slope stays zero, the tip rises by `bend`. */
export function tineBendProfile(t: number, bend: number): number {
  const u = Math.min(1, Math.max(0, t));
  return bend * (3 * u * u - u * u * u) / 2;
}
/** The bent tine's free-end rise — the one number both pick contact and the audit need. */
export function tineTipRise(bend: number): number {
  return tineBendProfile(1, bend);
}

/** Pick geometry: it hovers one gap above the resting tips; contact means meeting the bent tip. */
export const PICK_HOVER = 2.6;
/** The dip that brings the pick tip exactly onto a tip risen by `bend`. */
export function pickContactDip(bend: number): number {
  return PICK_HOVER - tineTipRise(bend);
}
/** The pick's dip spring target while a strike rings: press to the bent tip, never through it. */
export function pickDipFor(bend: number): number {
  return Math.min(PICK_HOVER, Math.max(0, pickContactDip(bend)));
}
/** Velocity impulses: kicked by events, never position teleports. Tuned so the
 *  spring peak matches the old amplitudes (x_peak ≈ v0/√k). */
export function tineKick(velocity: number): number { return 25 * velocity; }
export function diaphragmKick(velocity: number): number { return 7 * velocity; }
export function pickKick(velocity: number): number { return 22 * velocity; }

/** The follower presses in proportion to the reader's pressure: a rotation about its pivot. */
export const FOLLOWER_MAX_DEG = 7;
export function followerAngle(pressure: number): number {
  return FOLLOWER_MAX_DEG * Math.min(1, Math.max(0, pressure));
}

/** The diaphragm head rides its spring vertically, rim static. */
export function diaphragmLift(spring: number): number {
  return spring * 1.3;
}
