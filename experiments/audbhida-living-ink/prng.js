// Minimal FNV-1a / Mulberry32 helpers copied from src/lib/signal/prng.ts.
// Domain-addressed choices; render cadence never advances these streams.
export function hash(seed) {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++) value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  return value >>> 0;
}
export function random(seed) {
  let value = hash(String(seed));
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), value | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const stream = (seed, domain, address = '') => random(`${seed}:${domain}:${address}`);
export const normalizeSeed = value => /^[a-f\d]{4}$/i.test(value ?? '') ? value.toUpperCase() : '73F2';
