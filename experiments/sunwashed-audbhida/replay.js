// All score, graph and Bloom data comes from the unchanged Audbhida modules.
export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const ease = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
export function stream(seed, address) {
  let h = 2166136261;
  for (const char of `${seed}:${address}`) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ h >>> 15, h | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function sample(fixture, at) {
  const events = fixture.events.filter(item => item.at <= at);
  const body = events.filter(item => item.event.layer === 'body').length;
  const last = layer => events.findLast(item => item.event.layer === layer);
  const energy = (layer, life) => { const item = last(layer); return item ? item.event.velocity * Math.exp(-(at - item.at) / life) : 0; };
  return { at, events: events.length, body, maturity: ease(body / 19),
    pulse: energy('pulse', 1.3), air: energy('air', 5), warmth: energy('body', 6),
    nodes: fixture.nodes.filter(node => node.born <= at), flowers: fixture.flowers.filter(flower => flower.born <= at) };
}
