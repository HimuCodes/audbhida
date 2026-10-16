import {hash, stream} from './prng.ts';
import type {GardenState} from './garden.ts';
import type {LivingGlyph} from './glyph-events.ts';
import type {SignalEvent} from './generator.ts';
import type {SignalState} from './store.ts';

export type SceneKind = 'sky-bloom' | 'botanical-blueprint' | 'meadow-signal';
export const sceneKinds: readonly SceneKind[] = ['sky-bloom', 'botanical-blueprint', 'meadow-signal'];
export const sceneKind = (seed: string): SceneKind => sceneKinds[hash(`${seed}:scene`) % 3];
export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const ease = (n: number) => {const t = clamp(n); return t * t * (3 - 2 * t);};
export interface Point {x: number; y: number;}
export type Project = (point: Point) => Point;
export interface ScenePlan {
  seed: string; kind: SceneKind; focus: Point; side: number; lean: number;
  lineShare: number; polish: number; ports: Point[]; cloud: Point[];
  grasses: {x: number; y: number; height: number; bend: number; band: number}[];
}
export function directScene(seed: string): ScenePlan {
  const r = stream(seed, 'scene-director'), kind = sceneKind(seed), side = r() < .5 ? -1 : 1;
  const focus = {x: side < 0 ? .34 : .65, y: .54 + r() * .06};
  return {
    seed, kind, focus, side, lean: (r() - .5) * .12, lineShare: .3 + r() * .07, polish: r(),
    ports: Array.from({length: 8}, (_, i) => ({
      x: clamp(focus.x + (r() - .5) * (i < 6 ? .48 : .95), .1, .9),
      y: .16 + r() * .62,
    })),
    cloud: Array.from({length: 5}, () => ({x: r(), y: .1 + r() * .55})),
    grasses: Array.from({length: 18}, (_, i) => ({
      x: clamp(focus.x + (r() - .5) * (i < 13 ? .44 : 1), .04, .96),
      y: .67 + r() * .34, height: .12 + r() * .22, bend: (r() - .5) * .15, band: i % 3,
    })),
  };
}

/** A presentation transform only: stored branch positions/topology never change. */
export function sceneProject(plan: ScenePlan, width: number, height: number): Project {
  const mobile = width < 650;
  return point => {
    const u = (point.x - 65) / 895, v = (point.y - 280) / 410;
    if (plan.kind === 'meadow-signal') return {
      x: width * (.1 + u * .78), y: height * (.88 - u * .18 + v * .32),
    };
    const focus = mobile ? .5 : plan.focus.x;
    return {x: width * (focus + v * (mobile ? .65 : .48) + (u - .5) * plan.lean), y: height * (.87 - u * .63)};
  };
}
export function unprojectScene(plan: ScenePlan, point: Point, width: number, height: number): Point {
  if (plan.kind === 'meadow-signal') {
    const u = (point.x / width - .1) / .78;
    return {x: 65 + u * 895, y: 280 + (point.y / height - .88 + u * .18) / .32 * 410};
  }
  const u = (.87 - point.y / height) / .63, focus = width < 650 ? .5 : plan.focus.x;
  return {x: 65 + u * 895, y: 280 + (point.x / width - focus - (u - .5) * plan.lean) / (width < 650 ? .65 : .48) * 410};
}
export const visibleBranch = (plan: ScenePlan, index: number) => stream(plan.seed, 'visible-vascular', index)() < plan.lineShare;

export interface SceneMark {id: string; kind: LivingGlyph['kind']; born: number; life: number; node: number; energy: number; from: number; to: number; shape: number;}
export interface VisualScene {plan: ScenePlan; events: number; body: number; air: number; entropy: number; marks: SceneMark[]; panes: SceneMark[]; ordinal: number;}
export function createScene(seed: string): VisualScene {return {plan: directScene(seed), events: 0, body: 0, air: 0, entropy: .75, marks: [], panes: [], ordinal: -1};}
export function feedScene(scene: VisualScene, garden: GardenState, event: SignalEvent, at: number, state: SignalState, glyphs: LivingGlyph[]) {
  scene.events++; scene.entropy = state.entropy;
  if (event.gesture === 'end') {scene.marks.forEach(mark => {if (mark.kind === 'hold') mark.life = Math.min(mark.life, at - mark.born + .6);}); return;}
  if (event.layer === 'body') scene.body = Math.min(80, scene.body + 1);
  if (event.layer === 'air') scene.air = Math.min(1, scene.air * .9 + .12);
  scene.marks = scene.marks.filter(mark => at - mark.born < mark.life);
  scene.panes = scene.panes.filter(mark => at - mark.born < mark.life);
  for (const glyph of glyphs) {
    const ordinal = Number(glyph.id.split(':')[0]);
    if (ordinal < scene.ordinal) continue;
    const r = stream(scene.plan.seed, 'scene-event', glyph.id), from = Math.floor(r() * 8);
    const mark: SceneMark = {id: glyph.id, kind: glyph.kind, born: at, life: glyph.kind === 'vector' || glyph.kind === 'noise' ? 14 : glyph.kind === 'hold' ? 12 : 5,
      node: glyph.path.at(-1) ?? garden.trunk, energy: glyph.energy, from, to: (from + 1 + Math.floor(r() * 6)) % 8, shape: r()};
    scene.marks.push(mark);
    if (at > 14 && ['echo', 'gate', 'relay'].includes(glyph.kind)) {
      scene.panes.push({...mark, life: 20});
      scene.panes = scene.panes.slice(-(scene.plan.kind === 'meadow-signal' ? 3 : 2));
    }
    scene.ordinal = ordinal;
  }
  scene.marks = scene.marks.slice(-32);
}
/** Musical time stages material language; accumulated Body events supply its energy. */
export const maturity = (scene: VisualScene, at: number) => ease((at - 4) / 44) * Math.min(1, scene.body / 12);
