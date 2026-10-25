import { WIND_SECONDS, type Specimen, type SpecimenEvent, type VoiceKind } from './model.ts';
import { genevaIndex } from './donor-motion.ts';

export const TAU = Math.PI * 2;
export const LANES: readonly VoiceKind[] = ['pulse', 'body', 'grain', 'air'];
export const LANE_X = [-51, -17, 17, 51] as const;
export const DRUM = { y: -22, z: 75, radius: 31, half: 68 } as const;
export const FOLLOWER = { y: 10, z: 90, pivotY: 36, pivotZ: 74, rollerRadius: 4, pinRadius: .7 } as const;
export const TRANSPORT = { radius: 3, ratio: 6, travel: 36 * Math.PI, exit: 114, flat: 64, curlRadius: 160, leader: 18 } as const;
export const RESEED_SECONDS = .85;
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export interface DrumPin { entry: SpecimenEvent; lane: number; x: number; angle: number; height: number; }
export interface DrumScore { specimen: Specimen; pins: DrumPin[]; origin: number; }
export function releaseAngle(height: number): number {
  const y = FOLLOWER.y - DRUM.y, z = FOLLOWER.z - DRUM.z, r = Math.hypot(y, z), tip = DRUM.radius + height;
  const contact = FOLLOWER.rollerRadius + FOLLOWER.pinRadius;
  // Encode the trailing contact edge, rather than the middle of the pin.
  return Math.atan2(z, y) + Math.acos(clamp((r * r + tip * tip - contact * contact) / (2 * r * tip), -1, 1));
}
export function drumScore(specimen: Specimen, origin = 0): DrumScore {
  return { specimen, origin, pins: specimen.events.map(entry => ({ entry,
    lane: LANES.indexOf(entry.event.layer), x: LANE_X[LANES.indexOf(entry.event.layer)],
    angle: releaseAngle(1.4 + 4 * entry.event.velocity) - TAU * entry.at / (specimen.duration || 1) - origin, height: 1.4 + 4 * entry.event.velocity,
  })) };
}
export function drumAngle(score: DrumScore, runSeconds: number): number {
  // The approach is entirely inside the fixed wind-up. The score never eases.
  if (runSeconds < WIND_SECONDS) return score.origin - .12 * (1 - smooth(runSeconds / WIND_SECONDS));
  return score.origin + TAU * clamp((runSeconds - WIND_SECONDS) / (score.specimen.duration || 1));
}
export function pinPoint(pin: DrumPin, rotation: number, extension = 1): [number, number, number] {
  const angle = pin.angle + rotation, r = DRUM.radius + (pin.height + FOLLOWER.pinRadius) * extension - FOLLOWER.pinRadius;
  return [pin.x, DRUM.y + Math.cos(angle) * r, DRUM.z + Math.sin(angle) * r];
}
export interface LanePose { load: number; ring: number; active: boolean; signal: boolean; }
export interface ScorePose { angle: number; progress: number; lanes: LanePose[]; }
export function pinLoad(pin: DrumPin, rotation: number, extension = 1): number {
  const tip = pinPoint(pin, rotation, extension), py = FOLLOWER.pivotY, pz = FOLLOWER.pivotZ;
  if (Math.hypot(tip[1] - FOLLOWER.y, tip[2] - FOLLOWER.z) > FOLLOWER.rollerRadius + FOLLOWER.pinRadius + .00001) return 0;
  const dy = tip[1] - py, dz = tip[2] - pz, d = Math.hypot(dy, dz), r = Math.hypot(FOLLOWER.y - py, FOLLOWER.z - pz);
  const contact = FOLLOWER.rollerRadius + FOLLOWER.pinRadius, a = (r * r - contact * contact + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
  const candidates = [-1, 1].map(sign => {
    const y = py + a * dy / d - sign * h * dz / d, z = pz + a * dz / d + sign * h * dy / d;
    let angle = Math.atan2(z - pz, y - py) - Math.atan2(FOLLOWER.z - pz, FOLLOWER.y - py);
    if (angle > Math.PI) angle -= TAU; if (angle < -Math.PI) angle += TAU;
    return -angle / .14;
  }).filter(v => v >= -.00001);
  return candidates.length ? Math.min(...candidates) : 0;
}
export function scorePose(score: DrumScore, runSeconds: number, reduced = false): ScorePose {
  const time = runSeconds - WIND_SECONDS;
  const angle = drumAngle(score, runSeconds);
  const lanes = LANES.map(layer => {
    let load = 0, ring = 0, active = false, signal = false;
    for (const pin of score.pins) {
      const { entry } = pin;
      if (entry.event.layer !== layer) continue;
      const age = time - entry.at;
      // Pin loads the spring before its trailing edge releases at the onset.
      if (age >= -1 && age < 0) load = Math.max(load, pinLoad(pin, angle));
      if (age >= 0 && age < .5) {
        active ||= age < .16; signal ||= entry.signal && age < .2;
      }
    }
    return { load: reduced ? 0 : load, ring: reduced ? 0 : ring, active: !reduced && active, signal: !reduced && signal };
  });
  return { angle: reduced ? score.origin + TAU * .7 : angle, progress: reduced ? .7 : clamp(time / (score.specimen.duration || 1)), lanes };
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
