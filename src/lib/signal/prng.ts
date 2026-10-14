export function hash(seed: string): number {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++) value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  return value >>> 0;
}
export function random(seed: string): () => number {
  let value = hash(seed);
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), value | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const normalizeSeed = (value: string | null) => /^[a-f\d]{4}$/i.test(value ?? '') ? value!.toUpperCase() : '73F2';
/** Child streams are addressed, never advanced by another subsystem. */
export const stream = (seed: string, domain: string, address: string | number = '') => random(`${seed}:${domain}:${address}`);
