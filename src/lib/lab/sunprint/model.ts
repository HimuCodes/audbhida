export const WIDTH = 768;
export const HEIGHT = 1024;
export const STEP = 1 / 30;
export type Pose = { x: number; y: number; angle: number };
export type Phase = 'arranging' | 'exposing' | 'paused' | 'washing' | 'finished';
export const initialPose = (): Pose => ({ x: 384, y: 516, angle: 18 });
export const density = (dose: number) => -Math.expm1(-Math.max(0, dose) / 12);
export function interpolate(a: Pose, b: Pose, t: number): Pose {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: a.angle + (b.angle - a.angle) * t };
}
export class Exposure {
  readonly dose: Float32Array;
  elapsed = 0;
  private remainder = 0;
  constructor(size = WIDTH * HEIGHT) { this.dose = new Float32Array(size); }
  advance(seconds: number, speed: number, from: Pose, to: Pose, maskAt: (pose: Pose) => Uint8ClampedArray) {
    const duration = Math.max(0, seconds) * speed;
    if (!duration) return;
    let offset = STEP - this.remainder;
    while (offset <= duration + 1e-9) {
      const mask = maskAt(interpolate(from, to, Math.min(1, offset / duration)));
      for (let i = 0; i < this.dose.length; i++) this.dose[i] += STEP * (1 - mask[i] / 255);
      this.elapsed += STEP;
      offset += STEP;
    }
    this.remainder = (this.remainder + duration) % STEP;
    if (this.remainder < 1e-9 || STEP - this.remainder < 1e-9) this.remainder = 0;
  }
  reset() { this.dose.fill(0); this.elapsed = 0; this.remainder = 0; }
}
export class Study {
  phase: Phase = 'arranging';
  speed: 1 | 4 = 1;
  pose = initialPose();
  readonly exposure: Exposure;
  constructor(size?: number) { this.exposure = new Exposure(size); }
  get movable() { return this.phase === 'arranging' || this.phase === 'exposing' || this.phase === 'paused'; }
  expose() { if (this.phase === 'arranging' || this.phase === 'paused') this.phase = 'exposing'; }
  pause() { if (this.phase === 'exposing') this.phase = 'paused'; }
  wash() { if (this.movable && this.exposure.elapsed > 0) this.phase = 'washing'; }
  finish() { if (this.phase === 'washing') this.phase = 'finished'; }
  advance(seconds: number, from: Pose, to: Pose, maskAt: (pose: Pose) => Uint8ClampedArray) {
    if (this.phase === 'exposing') this.exposure.advance(seconds, this.speed, from, to, maskAt);
  }
  reset() { this.phase = 'arranging'; this.speed = 1; this.pose = initialPose(); this.exposure.reset(); }
}
