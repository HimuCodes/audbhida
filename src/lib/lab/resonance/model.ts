import type { SandField } from './field.ts';
export type Mode = { m: number; n: number; hz: number; name: string; sign?: number };
// Illustrative resonances, not calibrated eigenfrequencies of a real plate.
export const MODES: Mode[] = [
  { m: 1, n: 2, hz: 180, name: 'First crossing' },
  { m: 2, n: 3, hz: 320, name: 'Four chambers', sign: 1 },
  { m: 3, n: 4, hz: 510, name: 'Woven field' },
  { m: 2, n: 5, hz: 720, name: 'Open flower', sign: 1 },
  { m: 4, n: 5, hz: 960, name: 'Lattice' },
  { m: 3, n: 7, hz: 1280, name: 'Fine structure', sign: 1 },
];
export function modeField(x: number, y: number, m: number, n: number, sign = -1) {
  const a = m * Math.PI, b = n * Math.PI;
  const ax = Math.cos(a * x), ay = Math.cos(a * y), bx = Math.cos(b * x), by = Math.cos(b * y);
  return { value: ax * by + sign * bx * ay, dx: -a * Math.sin(a * x) * by - sign * b * Math.sin(b * x) * ay, dy: -b * ax * Math.sin(b * y) - sign * a * bx * Math.sin(a * y) };
}
export function mixture(hz: number) {
  const frequency = Math.max(MODES[0].hz, Math.min(MODES[MODES.length - 1].hz, hz));
  let i = 0;
  while (i < MODES.length - 2 && frequency > MODES[i + 1].hz) i++;
  const t = (frequency - MODES[i].hz) / (MODES[i + 1].hz - MODES[i].hz);
  return { a: MODES[i], b: MODES[i + 1], t: t * t * (3 - 2 * t) };
}
export function fieldAt(x: number, y: number, hz: number) {
  const mix = mixture(hz), a = modeField(x, y, mix.a.m, mix.a.n, mix.a.sign), b = modeField(x, y, mix.b.m, mix.b.n, mix.b.sign);
  return { value: a.value * (1 - mix.t) + b.value * mix.t, dx: a.dx * (1 - mix.t) + b.dx * mix.t, dy: a.dy * (1 - mix.t) + b.dy * mix.t };
}
export class Sand {
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly height: Float32Array;
  private readonly lift: Float32Array;
  private previousHz: number | null = null;
  private seed: number;
  readonly count: number;
  constructor(count = 14000, seed = 1947) {
    this.count = count;
    this.seed = seed; this.x = new Float32Array(count); this.y = new Float32Array(count); this.height = new Float32Array(count); this.lift = new Float32Array(count); this.scatter();
  }
  private random() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  scatter() { this.height.fill(0); this.lift.fill(0); for (let i = 0; i < this.count; i++) { this.x[i] = .02 + this.random() * .96; this.y[i] = .02 + this.random() * .96; } }
  step(hz: number, strength: number, touch: { x: number; y: number } | null = null) {
    if (strength <= 0) return;
    const mix = mixture(hz);
    const kick = this.previousHz === null ? 0 : Math.min(1, Math.abs(hz - this.previousHz) / 18);
    this.previousHz = hz;
    for (let i = 0; i < this.count; i++) {
      const x = this.x[i], y = this.y[i];
      const a = modeField(x, y, mix.a.m, mix.a.n, mix.a.sign), b = modeField(x, y, mix.b.m, mix.b.n, mix.b.sign);
      const v = a.value * (1 - mix.t) + b.value * mix.t;
      const dx = a.dx * (1 - mix.t) + b.dx * mix.t, dy = a.dy * (1 - mix.t) + b.dy * mix.t;
      const damping = touch ? 1 - .98 * Math.exp(-((x - touch.x) ** 2 + (y - touch.y) ** 2) / .018) : 1;
      const force = strength * damping;
      const norm = dx * dx + dy * dy + .02;
      // Finite grain size and friction leave a narrow, irregular bank of sand.
      const inBank = Math.abs(v) / Math.sqrt(norm) < .0015 + (i % 13) / 13 * .004;
      const jitter = ((inBank ? .0012 : .001 + Math.min(1, Math.abs(v)) * .006) + kick * .035) * force;
      const mx = inBank ? 0 : Math.max(-.012, Math.min(.012, -.19 * force * v * dx / norm));
      const my = inBank ? 0 : Math.max(-.012, Math.min(.012, -.19 * force * v * dy / norm));
      this.x[i] = Math.max(.012, Math.min(.988, x + mx + (this.random() - .5) * jitter));
      this.y[i] = Math.max(.012, Math.min(.988, y + my + (this.random() - .5) * jitter));
      this.lift[i] -= .0018;
      this.height[i] = Math.max(0, this.height[i] + this.lift[i]);
      if (this.height[i] === 0) this.lift[i] = (.003 + Math.min(1, Math.abs(v)) * .018 + kick * .025) * force * (.4 + this.random() * .6);
    }
  }

  /** Song mode changes the field and forces, never the particle identities. */
  stepDriven(field: SandField, strength: number, agitation: number, touch: { x: number; y: number } | null = null, vibration: { bass: number; treble: number } = { bass: 0, treble: 0 }) {
    strength = Math.max(0, Math.min(1, strength)); agitation = Math.max(0, Math.min(1, agitation));
    const bass = Math.max(0, Math.min(1, vibration.bass)), treble = Math.max(0, Math.min(1, vibration.treble));
    const gravity = .0018 * (1 - bass * .25 + treble * .25);
    for (let i = 0; i < this.count; i++) {
      const x = this.x[i], y = this.y[i];
      const { value: v, dx, dy } = field.sample(x, y);
      const damping = touch ? 1 - .98 * Math.exp(-((x - touch.x) ** 2 + (y - touch.y) ** 2) / .018) : 1;
      const force = strength * damping, norm = dx * dx + dy * dy + .02;
      const inBank = Math.abs(v) / Math.sqrt(norm) < .0015 + (i % 13) / 13 * .004;
      if (force > .0001) {
        const jitter = ((inBank ? .0007 : .001 + Math.min(1, Math.abs(v)) * .006) + agitation * .035 + bass * .004 + treble * .0012) * force;
        const mx = inBank ? 0 : Math.max(-.012, Math.min(.012, -.19 * force * v * dx / norm));
        const my = inBank ? 0 : Math.max(-.012, Math.min(.012, -.19 * force * v * dy / norm));
        // A small grain-specific slide along the node prevents repeated changes
        // from collapsing the whole bank into shared intersections. No respawning.
        const slide = (.0008 + agitation * .008) * force * (i % 2 ? 1 : -1) / Math.sqrt(norm);
        this.x[i] = Math.max(.012, Math.min(.988, x + mx - dy * slide + (this.random() - .5) * jitter));
        this.y[i] = Math.max(.012, Math.min(.988, y + my + dx * slide + (this.random() - .5) * jitter));
      }
      this.lift[i] -= gravity;
      this.height[i] = Math.max(0, this.height[i] + this.lift[i]);
      if (this.height[i] === 0) this.lift[i] = force > .0001 ? (.003 + Math.min(1, Math.abs(v)) * .018 + agitation * .025 + bass * .016) * force * (.4 + this.random() * .6) : 0;
    }
  }
}
