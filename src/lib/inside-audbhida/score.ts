import { WIND_SECONDS, type Specimen, type SpecimenEvent, type VoiceKind } from './model.ts';
import { genevaIndex } from './donor-motion.ts';

export const TAU = Math.PI * 2;
export const LANES: readonly VoiceKind[] = ['pulse', 'body', 'grain', 'air'];
export const LANE_X = [-51, -17, 17, 51] as const;
export const CONTACT_ANGLE = .45;
export const DRUM = { y: -22, z: 87, radius: 31, half: 68 } as const;
export const RESEED_SECONDS = .85;
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export interface DrumPin { entry: SpecimenEvent; lane: number; x: number; angle: number; height: number; }
export interface DrumScore { specimen: Specimen; pins: DrumPin[]; }
export function drumScore(specimen: Specimen): DrumScore {
  return { specimen, pins: specimen.events.map(entry => ({ entry,
    lane: LANES.indexOf(entry.event.layer), x: LANE_X[LANES.indexOf(entry.event.layer)],
    angle: CONTACT_ANGLE - TAU * entry.at / (specimen.duration || 1), height: 1.4 + 4 * entry.event.velocity,
  })) };
}
export function drumAngle(score: DrumScore, runSeconds: number): number {
  // The approach is entirely inside the fixed wind-up. The score never eases.
  if (runSeconds < WIND_SECONDS) return -.12 * (1 - smooth(runSeconds / WIND_SECONDS));
  return TAU * clamp((runSeconds - WIND_SECONDS) / (score.specimen.duration || 1));
}
export function pinPoint(pin: DrumPin, rotation: number, extension = 1): [number, number, number] {
  const angle = pin.angle + rotation, r = DRUM.radius + pin.height * extension;
  return [pin.x, DRUM.y + Math.cos(angle) * r, DRUM.z + Math.sin(angle) * r];
}
export interface LanePose { load: number; ring: number; active: boolean; signal: boolean; }
export interface MachinePose { angle: number; progress: number; clutch: number; lanes: LanePose[]; }
export function machinePose(score: DrumScore, runSeconds: number, reduced = false): MachinePose {
  const time = runSeconds - WIND_SECONDS;
  const lanes = LANES.map(layer => {
    let load = 0, ring = 0, active = false, signal = false;
    for (const { entry } of score.pins) {
      if (entry.event.layer !== layer) continue;
      const age = time - entry.at, v = entry.event.velocity;
      // Pin loads the spring before its trailing edge releases at the onset.
      if (age >= -.16 && age < 0) load = Math.max(load, v * (1 + age / .16) ** 2);
      if (age >= 0 && age < .5) {
        ring += v * Math.exp(-age * 13) * Math.sin(age * 65);
        active ||= age < .16; signal ||= entry.signal && age < .2;
      }
    }
    return { load: reduced ? 0 : load, ring: reduced ? 0 : ring, active: !reduced && active, signal: !reduced && signal };
  });
  return { angle: reduced ? 1.2 : drumAngle(score, runSeconds), progress: clamp(time / (score.specimen.duration || 1)),
    clutch: reduced ? 0 : smooth(runSeconds / .15), lanes };
}
export function reseedPose(seconds: number): { extension: number; index: number; clutch: number; install: boolean } {
  return { extension: seconds < .3 ? 1 - smooth((seconds - .12) / .18) : smooth((seconds - .58) / .18),
    index: genevaIndex((seconds - .3) / .18), clutch: seconds < .15 ? 1 - smooth(seconds / .15) : smooth((seconds - .76) / .09),
    install: seconds >= .48 };
}

/** One checkpointed musical clock. Changing source or speed preserves position. */
export class ScoreClock {
  private base = 0;
  private anchor: number;
  private moving = false;
  rate = 1;
  private source: () => number;
  constructor(source: () => number) { this.source = source; this.anchor = source(); }
  read(): number { return this.base + (this.moving ? (this.source() - this.anchor) * this.rate : 0); }
  checkpoint() { this.base = this.read(); this.anchor = this.source(); }
  sourceFrom(source: () => number) { this.checkpoint(); this.source = source; this.anchor = source(); }
  speed(rate: number) { this.checkpoint(); this.rate = rate; }
  start(value = 0) { this.base = value; this.anchor = this.source(); this.moving = true; }
  pause() { this.checkpoint(); this.moving = false; }
  resume() { this.anchor = this.source(); this.moving = true; }
}
