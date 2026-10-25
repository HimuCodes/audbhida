import { WIND_SECONDS, type SpecimenEvent } from './model.ts';
import { scorePose, clamp, TAU, type DrumScore, type ScorePose } from './score.ts';
import { smoothBetween } from './donor-motion.ts';
import { strikePulse } from './reference-motion.ts';

export const WIND_ANGLE = TAU / 3;
export interface MechanicalPose extends ScorePose {
  clutch: number;
  crankAngle: number;
  pawl: number;
  phase: 'winding' | 'engaging' | 'running' | 'settling' | 'complete';
}
function response(score: DrumScore, time: number, entries: readonly SpecimenEvent[], reduced: boolean): MechanicalPose {
  const pose = scorePose(score, time, reduced), musical = time - WIND_SECONDS;
  if (!reduced) for (const entry of entries) {
    const age = musical - entry.at;
    if (age >= 0 && age < .5) pose.lanes[score.pins[entry.index - 1].lane].ring += entry.event.velocity * Math.exp(-age * 18) * Math.sin(age * TAU * 10);
  }
  for (const lane of pose.lanes) lane.ring = clamp(lane.ring, -1, 1);
  const crankAngle = reduced ? WIND_ANGLE : WIND_ANGLE * smoothBetween(0, .3, time);
  return { ...pose, crankAngle, pawl: reduced ? 0 : strikePulse((crankAngle / (TAU / 24)) % 1, 1),
    clutch: reduced ? 0 : smoothBetween(.3, .44, time),
    phase: time < .3 ? 'winding' : time < WIND_SECONDS ? 'engaging' : musical < score.specimen.duration ? 'running' : musical < score.specimen.duration + 2.6 ? 'settling' : 'complete' };
}
/** Stateless reconstruction for SSR, geometry audits and resize checkpoints. */
export function mechanicalPose(score: DrumScore, time: number, reduced = false): MechanicalPose {
  return response(score, time, score.specimen.events, reduced);
}
/** One timestamped cursor. Closed-form responses never depend on frame cadence. */
export class Kinetics {
  private score: DrumScore;
  private cursor = 0;
  private at = -Infinity;
  private released: SpecimenEvent[] = [];
  constructor(score: DrumScore) { this.score = score; }
  get committed() { return this.cursor; }
  reset(score = this.score) { this.score = score; this.cursor = 0; this.at = -Infinity; this.released = []; }
  advanceTo(time: number, reduced = false): MechanicalPose {
    if (time < this.at) this.reset();
    while (this.cursor < this.score.pins.length && this.score.pins[this.cursor].entry.at + WIND_SECONDS <= time)
      this.released.push(this.score.pins[this.cursor++].entry);
    this.released = this.released.filter(e => time - WIND_SECONDS - e.at < .5);
    this.at = time;
    return response(this.score, time, this.released, reduced);
  }
}
