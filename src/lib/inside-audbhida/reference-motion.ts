/** MIT adaptations. Authors, exact source revisions and notices: vendor/REFERENCES.md. */
export type Pair = [number, number];
/** @entity Film Projector's `left`: the two external tangents of unequal pulleys. */
export function pulleyTangents(c1: Pair, r1: number, c2: Pair, r2: number): [Pair, Pair][] {
  const d = [c2[0] - c1[0], c2[1] - c1[1]], l = Math.hypot(...d), u = [d[0] / l, d[1] / l];
  const h = (r1 - r2) / l, q = Math.sqrt(1 - h * h), v = [-u[1], u[0]];
  return [1, -1].map(s => {
    const n = [h * u[0] + s * q * v[0], h * u[1] + s * q * v[1]];
    return [[c1[0] + r1 * n[0], c1[1] + r1 * n[1]], [c2[0] + r2 * n[0], c2[1] + r2 * n[1]]];
  });
}
/** Projector's sampled circular arc, including both tangent endpoints. */
export const circularArc = (c: Pair, r: number, from: number, to: number, count = 32): Pair[] =>
  Array.from({ length: count + 1 }, (_, i) => { const a = from + (to - from) * i / count; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
/** Debounce's half-sine strike and exponential following, also used by Enigma keys. */
export const strikePulse = (age: number, duration: number) => age >= 0 && age < duration ? Math.sin(Math.PI * age / duration) : 0;
export const followInput = (value: number, target: number, dt: number, tau = .04) => target + (value - target) * Math.exp(-dt / tau);
/** Enigma's axis-based ringPoint/facing convention, adapted to a horizontal barrel. */
export const ringPoint = (x: number, y: number, z: number, radius: number, angle: number): [number, number, number] => [x, y + radius * Math.cos(angle), z + radius * Math.sin(angle)];
