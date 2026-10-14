import { stream } from './prng.ts';
import type { SignalEvent } from './generator.ts';
import type { Layer, SignalState } from './store.ts';

export interface BranchNode {
  parent: number | null; x: number; y: number; angle: number; thickness: number;
  born: number; duration: number; energy: number; layer: Layer; eventId: string;
  children: number; trunk: boolean;
  curvature?: number;
}
export interface GardenLeaf { node: number; angle: number; length: number; born: number; kind: 'leaf' | 'spore'; }
export interface GardenState {
  seed: string; nodes: BranchNode[]; leaves: GardenLeaf[];
  attractors: { x: number; y: number; reached: boolean }[];
  memory: Record<string, number>; trunk: number; events: number; wind: number; cap: number;
}
export interface GrowthTerritory { x: number; y: number; rx: number; ry: number; }
export function growthTerritories(seed: string): GrowthTerritory[] {
  const r = stream(seed, 'visual-territories'), count = 3 + Math.floor(r() * 3), silhouette = Math.floor(r() * 4);
  return Array.from({ length: count }, (_, i) => {
    let x = 180 + i / (count - 1) * 650 + (r() - .5) * 55, y = 170 + r() * 160;
    if (silhouette === 1) { x = 330 + i * 95; y = i % 2 ? 355 : 120; }
    if (silhouette === 2) { x = i < count / 2 ? 210 + r() * 80 : 740 + r() * 80; y = i % 2 ? 350 : 130; }
    if (silhouette === 3) y = i % 2 ? 375 : 110;
    return { x, y, rx: 50 + r() * 55, ry: 38 + r() * 48 };
  });
}
export function createGarden(seed: string, cap = 1000): GardenState {
  const r = stream(seed, 'visual-environment');
  const territories = growthTerritories(seed);
  return { seed, nodes: [{ parent: null, x: 65, y: 280, angle: 0, thickness: 2.3, born: 0, duration: 0,
    energy: 1, layer: 'body', eventId: 'root', children: 0, trunk: true }], leaves: [],
    attractors: Array.from({ length: 72 }, (_, index) => {
      const territory = territories[index % territories.length], angle = r() * Math.PI * 2, radius = Math.sqrt(r());
      return { x: Math.max(85, Math.min(930, territory.x + Math.cos(angle) * territory.rx * radius)), y: Math.max(45, Math.min(435, territory.y + Math.sin(angle) * territory.ry * radius)), reached: false };
    }),
    memory: {}, trunk: 0, events: 0, wind: 0, cap };
}
const distance = (a: {x: number; y: number}, b: {x: number; y: number}) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (a: number, b: number, amount: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * amount;
function reinforce(garden: GardenState, parent: number, amount: number) {
  let index: number | null = parent, count = 0;
  while (index !== null && count++ < 180) {
    const node: BranchNode = garden.nodes[index];
    const limit = node.trunk ? Math.max(1.45, 3.3 - (node.x - 65) / 850 * 1.6) : 2;
    node.thickness = Math.min(limit, node.thickness + amount);
    index = node.parent;
  }
}

/** Only scheduled musical events change topology. Frames reveal existing segments. */
export function feedGarden(garden: GardenState, event: SignalEvent, at: number, state: SignalState): void {
  const ordinal = garden.events++, r = stream(garden.seed, 'visual-growth', `${event.id}:${ordinal}`);
  if (event.layer === 'air') { garden.wind = (r() - .5) * .5; return; }
  if (event.layer === 'body') reinforce(garden, garden.trunk, .012 + state.memory * .003);
  const entropy = state.entropy, key = `${event.step % 16}:${event.midi}`;
  const available = garden.nodes.map((node, index) => ({ node, index })).filter(({node}) => node.born <= at && node.children < 3);
  if (!available.length || garden.nodes.length >= garden.cap) return;
  let parent = garden.trunk;
  if (event.layer !== 'body') {
    const targets = garden.attractors.filter(point => !point.reached);
    const target = event.anchor ?? targets[Math.floor(r() * targets.length)] ?? { x: 160 + r() * 720, y: 70 + r() * 350 };
    const candidates = available.filter(({node}) => node.x > 90 && node.x < 915);
    candidates.sort((a, b) => distance(a.node, target) - distance(b.node, target));
    parent = candidates[0]?.index ?? garden.trunk;
    const remembered = garden.memory[key];
    if (remembered !== undefined && garden.nodes[remembered].children < 3 && r() < state.memory / 9) parent = remembered;
  }
  if (event.layer === 'grain') {
    for (let i = 0; i < 3 && garden.leaves.length < garden.cap; i++) garden.leaves.push({ node: parent,
      angle: garden.nodes[parent].angle + (i - 1) * .9 + (r() - .5) * entropy,
      length: 6 + r() * 9, born: at + i * .07, kind: i === 1 ? 'spore' : 'leaf' });
    return;
  }
  const trunk = event.layer === 'body';
  if (trunk && garden.nodes[parent].x > 915) return;
  const interval = event.interval ?? 0;
  if (!trunk && interval === 0) reinforce(garden, parent, state.memory * .004);
  let direction = trunk ? 0 : garden.nodes[parent].angle - Math.sign(interval) * (.6 + Math.min(12, Math.abs(interval)) * .035);
  if (event.anchor) direction = Math.atan2(event.anchor.y - garden.nodes[parent].y, event.anchor.x - garden.nodes[parent].x);
  if (!trunk && r() < state.mutation / 8) direction += (r() - .5) * 1.5;
  const count = Math.round((trunk ? 7 : 4) * (.8 + event.velocity) * (1 + state.growth * .18));
  const segmentTime = Math.min(.12, Math.max(.035, event.duration / count));
  for (let i = 0; i < count && garden.nodes.length < garden.cap; i++) {
    const from = garden.nodes[parent];
    const target = garden.attractors.filter(point => !point.reached && distance(point, from) > 16)
      .sort((a, b) => distance(a, from) - distance(b, from))[0];
    const attraction = target ? Math.atan2(target.y - from.y, target.x - from.x) : direction;
    const territory = trunk ? growthTerritories(garden.seed).find(area => area.x > from.x + 30) : undefined;
    const stemDirection = territory ? Math.atan2((territory.y - 280) * .3 + 280 - from.y, territory.x - from.x) : 0;
    let angle = turn(direction, trunk ? stemDirection : attraction, trunk ? .6 : .16 * entropy);
    angle += ((r() - .5) * .7 + garden.wind - .08) * entropy;
    // Near neighbours repel a tip. Topology persists; entropy changes future growth.
    for (let j = Math.max(0, garden.nodes.length - 180); j < garden.nodes.length; j++) {
      if (j === parent || j === from.parent) continue;
      const neighbour = garden.nodes[j], d = distance(from, neighbour);
      if (d > 1 && d < 14) angle = turn(angle, Math.atan2(from.y - neighbour.y, from.x - neighbour.x), .12 * entropy);
    }
    const rigid = Math.round(angle / (Math.PI / 2)) * Math.PI / 2;
    angle = turn(rigid, angle, entropy);
    const length = 7 + event.velocity * 8 + Math.min(1, event.duration) * 2;
    let x = from.x + Math.cos(angle) * length, y = from.y + Math.sin(angle) * length;
    if (x < 35 || x > 960 || y < 35 || y > 445) break;
    const node: BranchNode = { parent, x, y, angle, thickness: trunk ? Math.max(1.05, 2.8 - (x - 65) / 850 * 1.65) : Math.max(.55, Math.min(1.75, from.thickness * .93)), curvature: entropy,
      born: at + i * segmentTime, duration: segmentTime, energy: event.velocity, layer: event.layer,
      eventId: event.id, children: 0, trunk };
    from.children++;
    garden.nodes.push(node); parent = garden.nodes.length - 1; direction = angle;
    for (const point of garden.attractors) if (distance(node, point) < 22) point.reached = true;
    if (trunk) garden.trunk = parent;
  }
  garden.memory[key] = parent;
}

export function growthProgress(node: BranchNode, at: number, reduced = false): number {
  if (at < node.born) return 0;
  if (reduced || !node.duration) return 1;
  const p = Math.min(1, Math.max(0, (at - node.born) / node.duration));
  return p * p * (3 - 2 * p);
}
