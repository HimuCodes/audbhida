/** Adapted from the MIT Anatomy community figures. See vendor/REFERENCES.md.
 * Polaroid: independent attack/decay envelopes. Geneva: pin/slot kinematics.
 * These helpers consume our score time; donor tours and clocks are excluded. */
export function smoothBetween(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function releaseEnvelope(age: number, rise: number, decay: number): number {
  return age < 0 ? 0 : age < rise ? smoothBetween(0, rise, age) : Math.exp(-(age - rise) / decay);
}
/** The four-slot donor's quarter-turn, sampled only over its engaged sector.
 * Pin radius = centre distance × sin(π/4); angle is derived, never eased. */
export function genevaIndex(progress: number): number {
  const q = Math.PI / 4, beta = -q + Math.min(1, Math.max(0, progress)) * 2 * q;
  const radius = Math.SQRT1_2;
  const angle = (b: number) => Math.atan2(radius * Math.sin(b), 1 - radius * Math.cos(b));
  return angle(beta) - angle(-q);
}
