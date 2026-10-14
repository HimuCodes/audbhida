/** Distribute pulses as evenly as possible, then rotate the resulting circle. */
export function rhythm(steps: number, pulses: number, rotation = 0): boolean[] {
  const length = Math.max(1, Math.min(32, Math.round(steps))), hits = Math.max(0, Math.min(length, Math.round(pulses)));
  const offset = ((Math.round(rotation) % length) + length) % length;
  return Array.from({ length }, (_, index) => ((index - offset + length) % length * hits) % length < hits);
}
