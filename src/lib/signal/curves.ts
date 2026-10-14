import type { BranchNode } from './garden.ts';
export interface Point { x: number; y: number; }
const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** Angles are committed by growth; rendering never invents a second organism. */
export function branchCurve(parent: BranchNode, node: BranchNode, progress = 1) {
  const length = Math.hypot(node.x - parent.x, node.y - parent.y), handle = length * .34 * (node.curvature ?? 1);
  const a = { x: parent.x, y: parent.y }, b = { x: parent.x + Math.cos(parent.angle) * handle, y: parent.y + Math.sin(parent.angle) * handle };
  const c = { x: node.x - Math.cos(node.angle) * handle, y: node.y - Math.sin(node.angle) * handle }, d = { x: node.x, y: node.y };
  // The left De Casteljau subdivision reveals precisely the current curve prefix.
  const t = Math.max(0, Math.min(1, progress)), ab = lerp(a,b,t), bc = lerp(b,c,t), cd = lerp(c,d,t);
  const abc = lerp(ab,bc,t), bcd = lerp(bc,cd,t);
  return { start:a, c1:ab, c2:abc, end:lerp(abc,bcd,t) };
}
