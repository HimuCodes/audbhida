import { stream } from '../prng.ts';
const clamp = v => Math.max(0, Math.min(1, v));

/** Addressed botanical geometry belongs to the donor, never to a frame. */
export function botanicalFlowerPlan(mark) {
  const r = stream(String(mark.sourceId || mark.id || 'unaddressed'), 'pigment', 'botanical-flower');
  const family = ['cup','cluster','spray'].includes(mark.flowerKind) ? mark.flowerKind : 'open';
  const opening = clamp(Number.isFinite(mark.opening) ? mark.opening : 1);
  const positions = family === 'cluster'
    ? [[-.1,-.2,.17],[.19,-.26,.16],[.31,.03,.19],[-.04,.15,.18],[.2,.28,.15]]
    : family === 'spray'
    ? [[.02,-.18,.11],[.12,.16,.12],[.23,-.14,.1],[.31,.09,.11],[.44,0,.09]]
    : [[.035,0,family === 'cup' ? .55 : .47]];
  const heads = positions.map(([x,y,radius], index) => {
    return { x:x+(r()-.5)*.025, y:y+(r()-.5)*.025,
      radius:radius*(.95+r()*.1), index, twist:(r()-.5)*.3,
      lag:index*(.035+r()*.018)*(1.15-opening*.3) };
  });
  return { family, opening, heads };
}
