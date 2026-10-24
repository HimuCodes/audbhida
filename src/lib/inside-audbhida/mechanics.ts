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

export interface WriterCommit { index: number; at: number; x: number; y: number; }
/** Only accented pulses that actually add topology receive a commit stamp. */
export function writerPlan(specimen: Specimen): WriterCommit[] {
  const garden = createSpecimenGarden(specimen), state = specimenState(specimen.seed), plan: WriterCommit[] = [];
  for (const entry of specimen.events) {
    const before = garden.nodes.length;
    feedSpecimenEvent(garden, entry, state);
    if (entry.signal && garden.nodes.length > before) {
      const origin = garden.nodes[garden.nodes[before].parent!];
      plan.push({ index: entry.index, at: entry.at, x: origin.x, y: origin.y });
    }
  }
  return plan;
}
export function writerPose(plan: WriterCommit[], at: number, reduced = false) {
  const current = plan.findLast(commit => commit.at <= at);
  const next = plan.find(commit => commit.at > at);
  const from = current ?? { x: 65, y: 280, at: -WIND_SECONDS, index: 0 };
  const age = current ? (at - current.at) * 1000 : Infinity;
  const pressure = reduced ? 0 : readerPressure(age, 1);
  const start = from.at + (current ? .18 : 0);
  const progress = reduced || !next ? 0 : Math.max(0, Math.min(1, (at - start) / Math.max(.001, next.at - start)));
  const eased = progress * progress * (3 - 2 * progress);
  return { x: from.x + ((next?.x ?? from.x) - from.x) * eased,
    y: from.y + ((next?.y ?? from.y) - from.y) * eased,
    lift: 4 * (1 - pressure), commit: current?.index ?? 0, pressure };
}
