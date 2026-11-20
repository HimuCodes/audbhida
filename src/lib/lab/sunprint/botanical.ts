import { WIDTH, HEIGHT, type Pose } from './model.ts';
export const specimens = ['Fern', 'Eucalyptus', 'Cosmos', 'Poppy'] as const;
export type Botanical = Pose & { id: number; kind: number; scale: number; lift: number };
export const initialArrangement = (): Botanical[] => [
  { id: 1, kind: 0, x: 330, y: 590, angle: -24, scale: 1.1, lift: 0 },
  { id: 2, kind: 2, x: 490, y: 380, angle: 18, scale: .9, lift: 0 },
];
export function constrainPlant(p: Botanical): Botanical {
  const radius = 210 * p.scale * (Math.abs(Math.cos(p.angle * Math.PI / 180)) + Math.abs(Math.sin(p.angle * Math.PI / 180))) + 14;
  return { ...p, x: Math.max(radius, Math.min(WIDTH - radius, p.x)), y: Math.max(radius, Math.min(HEIGHT - radius, p.y)) };
}
// A painterly approximation: pale petal tissue transmits more light than dark veins.
export function opacity(kind: number, r: number, g: number, b: number) {
  const brightness = (.2126 * r + .7152 * g + .0722 * b) / 255;
  return kind < 2 ? 1 : Math.min(.98, .98 - brightness * .3);
}
