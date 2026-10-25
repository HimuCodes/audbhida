import { fitProjection, type Projection } from './vendor/iso-kit.ts';
import { chamberInk, closingBloom, staticSpecimen, type Specimen } from './model.ts';
import type { GardenState } from '../signal/garden.ts';
import { drumScore, pinPoint, DRUM, FOLLOWER, LANE_X, TAU, TRANSPORT, clamp, type DrumScore } from './score.ts';
import { mechanicalPose, type MechanicalPose } from './kinetics.ts';
import { ringPoint } from './reference-motion.ts';
import { add, mul, dot, view, f, outline, project, partSvg, partPaths, staticParts, movingParts, springPoints, tinePoints, paperPoint, orderCrank, CRANK_PARTS, type V } from './geometry.ts';
import { releaseEnvelope } from './donor-motion.ts';
import { depthOrder } from './depth-order.ts';

export type MachineProfile = 'wide' | 'compact';
export const FIGURE_CSS = `
.ia-machine{display:block;width:100%;height:auto;overflow:visible;--ia-edge:#737574;--ia-s0:#bfc2bf;--ia-s1:#d8dad6;--ia-s2:#e7e8e3;--ia-s3:#f3f3ee}
.ia-machine path,.ia-machine circle,.ia-machine line{vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.ia-face{stroke:none;fill-rule:evenodd}.ia-face-0{fill:#eef0ec}.ia-face-1{fill:var(--ia-s0)}.ia-face-2{fill:var(--ia-s1)}.ia-face-3{fill:var(--ia-s2)}.ia-face-4{fill:var(--ia-s3)}.ia-face-5{fill:#fafaf6}.ia-face-6{fill:none;stroke:var(--ia-edge);stroke-width:.65}.ia-face-7{fill:none;stroke:#a4a9a3;stroke-width:.45}
[data-material=base]{--ia-s0:#d5d6ce;--ia-s1:#dedfd7;--ia-s2:#e8e8df;--ia-s3:#efefe6;--ia-edge:#9b9d94}[data-material=base] .ia-face-5{fill:#f1f1e9}
[data-material=dark]{--ia-s0:#5c625e;--ia-s1:#727873;--ia-s2:#8c938b;--ia-s3:#a8afa5;--ia-edge:#414b44}[data-material=dark] .ia-face-0,[data-material=dark] .ia-face-5{fill:#858e84}
[data-material=bright]{--ia-s0:#b5bbb6;--ia-s1:#cdd3cd;--ia-s2:#e3e8e0;--ia-s3:#f6f7f1}
.ia-spring{fill:none;stroke:#7c857c;stroke-width:.8}.ia-tine{fill:#d2d9d0;stroke:#657264;stroke-width:.65}.ia-screw{fill:#8f988d;stroke:#f6f7ef;stroke-width:.35}
.ia-pin-stem{fill:#aeb8a6;stroke:#626e5a;stroke-width:.45}.ia-pin-head{fill:#f1f4e8;stroke:#6c795f;stroke-width:.5}
[data-part^=reader-roller][data-contact]{--ia-s0:#3d3e3d;--ia-s1:#545654;--ia-s2:#6b6e6b;--ia-s3:#878a87}[data-part^=reader-roller][data-contact] .ia-face-5{fill:#606360}
[data-lane][data-active] .ia-tine{fill:#d4ddd9;stroke:#45574a}
[data-lane][data-active][data-signal] .ia-tine{fill:#c7ceca;stroke:#3d3e3d;stroke-width:.85}
.ia-paper{fill:#fffdf5;stroke:#cbcbbf;stroke-width:.6}.ia-paper-edge{fill:#e6e3d5;stroke:#b3b4a9;stroke-width:.5}.ia-ink{fill:none;stroke:#315bd6;stroke-width:.8}.ia-leaves{fill:#315bd6;fill-opacity:.12;stroke:#315bd6;stroke-width:.6}.ia-dots{fill:#315bd6;stroke:none}.ia-bloom{fill:#315bd6;fill-opacity:.13;stroke:#315bd6;stroke-width:.7}
.ia-detail{fill:none;stroke:#9da595;stroke-width:.5}.ia-engraving{fill:#6c7567;font:8px 'IBM Plex Mono',monospace;letter-spacing:1px}.ia-crank-hit{fill:transparent;stroke:none;cursor:pointer}
`;
export function projection(profile: MachineProfile): Projection {
  const compact = profile === 'compact';
  return fitProjection([[-125, -56, -7], [106, -56, -7], [-98, 114, 0], [106, 114, 0], [-80, -24, 110], [80, -24, 110], [-63, 234, 66], [63, 234, 66]],
    compact ? 650 : 900, compact ? 650 : 660, { pad: compact ? 16 : 26, azimuth: 50, elevation: 35 });
}
export function paperOutline(progress: number, profile: MachineProfile, P: Projection, underside = false): string {
  const compact = profile === 'compact';
  const material = Math.min(1000, (TRANSPORT.leader + progress * TRANSPORT.travel + TRANSPORT.exit - 33) / TRANSPORT.travel * 1000);
  return outline([...Array.from({ length: 33 }, (_, i) => paperPoint(i / 32 * material, 0, progress, compact, underside)),
    ...Array.from({ length: 33 }, (_, i) => paperPoint((32 - i) / 32 * material, 500, progress, compact, underside))], P, true);
}
/** Warp the unchanged chamber's cubic/quadratic ink onto the material surface. */
function warpPath(d: string, map: (x: number, y: number) => [number, number]): string {
  const tokens = d.match(/[MCQZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
  let i = 0, x = 0, y = 0, out = '';
  const point = (px: number, py: number) => { const q = map(px, py); return `${f(q[0])} ${f(q[1])}`; };
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') { x = +tokens[i++]; y = +tokens[i++]; out += 'M' + point(x, y); }
    else if (cmd === 'C') {
      const a = +tokens[i++], b = +tokens[i++], c = +tokens[i++], e = +tokens[i++], tx = +tokens[i++], ty = +tokens[i++];
      for (let k = 1; k <= 7; k++) { const t = k / 7, u = 1 - t; out += 'L' + point(u ** 3 * x + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * tx, u ** 3 * y + 3 * u * u * t * b + 3 * u * t * t * e + t ** 3 * ty); }
      x = tx; y = ty;
    } else if (cmd === 'Q') {
      const a = +tokens[i++], b = +tokens[i++], tx = +tokens[i++], ty = +tokens[i++];
      for (let k = 1; k <= 5; k++) { const t = k / 5, u = 1 - t; out += 'L' + point(u * u * x + 2 * u * t * a + t * t * tx, u * u * y + 2 * u * t * b + t * t * ty); } x = tx; y = ty;
    } else if (cmd === 'Z') out += 'Z';
  }
  return out;
}
export function paperInk(specimen: Specimen, garden: GardenState, at: number, progress: number, profile: MachineProfile, P: Projection, reduced = false): string[] {
  const ink = chamberInk(garden, at, .9, reduced), map = (x: number, y: number) => project(paperPoint(x, y, progress, profile === 'compact'), P);
  const stems = ink.strokes.map(s => warpPath(s.d, map)).join(''), leaves = ink.leaves.map(d => warpPath(d, map)).join('');
  let dots = '';
  for (const leaf of garden.leaves) if (leaf.born <= at && leaf.kind === 'spore') {
    const node = garden.nodes[leaf.node], q = map(node.x + Math.cos(leaf.angle) * leaf.length, node.y + Math.sin(leaf.angle) * leaf.length);
    dots += `M${f(q[0] - .65)} ${f(q[1])}a.65 .65 0 1 0 1.3 0a.65 .65 0 1 0-1.3 0`;
  }
  const bloom = closingBloom(specimen, garden);
  let flower = '';
  if (bloom && at >= bloom.born) {
    const node = garden.nodes[bloom.node], open = reduced ? 1 : clamp((at - bloom.born) / 1.4), r = bloom.radius * open;
    for (let k = 0; k < bloom.petals; k++) {
      const a = k * TAU / bloom.petals, b = a + TAU / bloom.petals;
      flower += 'M' + map(node.x, node.y).map(f).join(' ') + 'Q' + map(node.x + Math.cos(a) * r * 2, node.y + Math.sin(a) * r * 2).map(f).join(' ') + ' ' + map(node.x + Math.cos((a + b) / 2) * r, node.y + Math.sin((a + b) / 2) * r).map(f).join(' ') + 'Q' + map(node.x + Math.cos(b) * r * 2, node.y + Math.sin(b) * r * 2).map(f).join(' ') + ' ' + map(node.x, node.y).map(f).join(' ') + 'Z';
    }
  }
  return [stems, leaves, dots, flower];
}

/** Debounce's pin stems/heads, projected on a barrel with true front occlusion. */
export function pinPaths(score: DrumScore, i: number, angle: number, P: Projection, extension = 1): { stem: string; head: string; visible: boolean } {
  const pin = score.pins[i], a = pin.angle + angle, normal: V = [0, Math.cos(a), Math.sin(a)];
  const root = add(pinPoint(pin, angle, 0),mul(normal,FOLLOWER.pinRadius)), tip = pinPoint(pin, angle, extension), side: V = [1.05, 0, 0];
  const head = project(tip, P), radius = Math.max(.65, P.scale * .68);
  return { stem: outline([add(root, mul(side, -.5)), add(root, mul(side, .5)), add(tip, side), add(tip, mul(side, -1))], P, true),
    head: `M${f(head[0] - radius)} ${f(head[1])}a${f(radius)} ${f(radius * .75)} 0 1 0 ${f(radius * 2)} 0a${f(radius)} ${f(radius * .75)} 0 1 0-${f(radius * 2)} 0`,
    visible: extension > .02 && dot(normal, view(P)) > .06 };
}
const pinSvg = (score: DrumScore, angle: number, P: Projection) => score.pins.map((pin, i) => { const d = pinPaths(score, i, angle, P); return `<g class="ia-pin" data-pin="${i}" data-event="${pin.entry.index}" data-layer="${pin.entry.event.layer}" visibility="${d.visible ? 'visible' : 'hidden'}"><path class="ia-pin-stem" d="${d.stem}"/><path class="ia-pin-head" d="${d.head}"/></g>`; }).join('');

function details(P: Projection): string {
  let out = '';
  // Each line is a real closed groove, seam, knurl or fastener on its host.
  for (let k = 0; k < 16; k++) {
    const a = k * TAU / 16;
    out += `<path class="ia-detail iso-line" d="${outline([[68.1, DRUM.y + Math.cos(a) * 28.5, DRUM.z + Math.sin(a) * 28.5], [68.1, DRUM.y + Math.cos(a) * 31, DRUM.z + Math.sin(a) * 31]], P)}"/>`;
  }
  return out;
}
export function buildFigure(specimen: Specimen, profile: MachineProfile, garden?: GardenState): string {
  const P = projection(profile), score = drumScore(specimen), still = garden ?? staticSpecimen(specimen.seed).garden;
  const pose = mechanicalPose(score, .45 + specimen.duration * .7), staticList = staticParts();
  const paper = paperOutline(pose.progress, profile, P), under = paperOutline(pose.progress, profile, P, true);
  const strokes = paperInk(specimen, still, specimen.duration, pose.progress, profile, P);
  const parts = [...staticList, ...movingParts(pose.lanes, pose.angle, pose.clutch, pose.crankAngle)];
  parts.sort((a,b)=>depthOrder[a.id].key-depthOrder[b.id].key);
  const crankParts = orderCrank(parts.filter(p => CRANK_PARTS.has(p.id)),P);
  // Audit-derived slots stay fixed. Only the four rigid crank parts exchange
  // their local painter order as the handle passes behind its axle.
  const xmlns = 'http://www.w3.org/2000/svg';
  const laneArt = LANE_X.map((_, i) => `<g data-lane="${i}"><path data-tine="${i}" class="ia-tine" d="${outline(tinePoints(i, pose.lanes[i].load, pose.lanes[i].ring), P, true)}"/></g>`).join('');
  const stage = parts.map(p => {
    if (CRANK_PARTS.has(p.id)) return p.id === 'axle-0' ? `<g data-crank-parts>${crankParts.map(q => partSvg(q, P, q.id !== 'axle-0')).join('')}</g>` : '';
    let s = partSvg(p, P, !staticList.some(q => q.id === p.id));
    if (p.id.startsWith('spring-anchor-')) {
      const i = Number(p.id.slice('spring-anchor-'.length));
      s = `<path data-spring="${i}" class="ia-spring iso-line" d="${outline(springPoints(i, pose.lanes[i].load), P)}"/>` + s;
    }
    if (p.id === 'drum') s += `<g data-pins>${pinSvg(score, pose.angle, P)}</g><path data-drum-register class="ia-detail iso-line" d="M0 0"/>`;
    if (p.id === 'drum-rim-1') s += details(P);
    if (p.id === 'comb-root') s += laneArt;
    if (p.id === 'paper-bed') s += `<path data-paper-under class="ia-paper-edge" d="${under}"/><path data-paper class="ia-paper" d="${paper}"/><g data-ia-inkhost clip-path="url(#ia-${profile}-sheet)">${['ia-ink', 'ia-leaves', 'ia-dots', 'ia-bloom'].map((c, i) => `<path class="${c}" data-ink="${i}" d="${strokes[i] || 'M0 0'}"/>`).join('')}</g>`;
    if (p.id === 'paper-roller-94' || p.id === 'paper-roller-104') {
      const y = Number(p.id.slice('paper-roller-'.length));
      s += `<path data-roller-mark="${y}" class="ia-detail iso-line" d="${outline([[71, y, 17], [71, y, 20]], P)}"/>`;
    }
    return s;
  }).join('');
  const seed = project([67, 109, 28.1], P), crank = project([-113, -16, 78], P);
  return `<svg xmlns="${xmlns}" class="ia-machine" data-profile="${profile}" viewBox="0 0 ${profile === 'wide' ? 900 : 650} ${profile === 'wide' ? 660 : 650}" role="img" aria-label="A botanical music box. Four followers read a pinned drum and release sound and ink onto curling paper. Seed ${specimen.seed}."><style>${FIGURE_CSS}</style><defs><clipPath id="ia-${profile}-sheet"><path data-paper-clip d="${paper}"/></clipPath></defs>
  <ellipse cx="${f(project([0, 30, -7], P)[0])}" cy="${f(project([0, 30, -7], P)[1])}" rx="${profile === 'wide' ? 285 : 207}" ry="38" fill="#747b6d" opacity=".045"/>
  ${stage}
  <text class="ia-engraving" data-seed-engraving x="${f(seed[0])}" y="${f(seed[1])}">${specimen.seed}</text>
  <g data-crank tabindex="-1" aria-hidden="true"><ellipse class="ia-crank-hit" cx="${f(crank[0])}" cy="${f(crank[1])}" rx="${profile === 'wide' ? 38 : 44}" ry="48"/></g></svg>`;
}

export function bindFigure(svg: SVGSVGElement, profile: MachineProfile, score: DrumScore) {
  const P = projection(profile), parts = new Map<string, SVGPathElement[]>();
  svg.querySelectorAll<SVGGElement>('[data-moving]').forEach(g => parts.set(g.dataset.part!, [...g.querySelectorAll<SVGPathElement>('[data-face]')]));
  const initial = mechanicalPose(score, .45 + score.specimen.duration * .7);
  const rigid = new Map<string, { origin: [number, number]; node: SVGGElement }>();
  for (const p of movingParts(initial.lanes, initial.angle, initial.clutch, initial.crankAngle)) if (p.kind === 'round' && /^(joint-|reader-roller-|reader-axle-cap-|crank-grip$|crank-pin$)/.test(p.id))
    rigid.set(p.id, { origin: project(p.a, P), node: svg.querySelector<SVGGElement>(`[data-part="${p.id}"]`)! });
  const pins = [...svg.querySelectorAll<SVGGElement>('[data-pin]')].map(g => ({ g, stem: g.children[0], head: g.children[1] }));
  const tines = LANE_X.map((_, i) => svg.querySelector<SVGPathElement>(`[data-tine="${i}"]`)!);
  const springs = LANE_X.map((_, i) => svg.querySelector<SVGPathElement>(`[data-spring="${i}"]`)!);
  const lanes = LANE_X.map((_, i) => svg.querySelector<SVGGElement>(`[data-lane="${i}"]`)!);
  const readers = LANE_X.map((_, i) => svg.querySelector<SVGGElement>(`[data-part="reader-roller-${i}"]`)!);
  const ink = [...svg.querySelectorAll<SVGPathElement>('[data-ink]')], sheet = svg.querySelector('[data-paper]')!, clip = svg.querySelector('[data-paper-clip]')!, under = svg.querySelector('[data-paper-under]')!;
  const rollerMarks = [...svg.querySelectorAll<SVGPathElement>('[data-roller-mark]')];
  const register = svg.querySelector<SVGPathElement>('[data-drum-register]')!;
  const crankHit=svg.querySelector<SVGEllipseElement>('.ia-crank-hit')!;
  const lastParts = new Map<string, string>(), lastLanes = ['', '', '', ''];
  const crank = svg.querySelector('[data-crank-parts]')!;
  const crankAxle = staticParts().find(p => p.id === 'axle-0')!;
  const crankNodes = new Map([...crank.querySelectorAll<SVGGElement>('[data-part]')].map(g => [g.dataset.part!, g]));
  let crankOrder = [...crankNodes.keys()].join(',');
  let lastProgress = -1, lastInk = -Infinity;
  return {
    draw(pose: MechanicalPose, extension = 1, reseedAngle = 0) {
      const moving = movingParts(pose.lanes, pose.angle + reseedAngle, pose.clutch, pose.crankAngle);
      const orderedCrank = orderCrank([crankAxle, ...moving.filter(p => CRANK_PARTS.has(p.id))],P);
      const nextOrder = orderedCrank.map(p => p.id).join(',');
      if (nextOrder !== crankOrder) { orderedCrank.forEach(p => crank.appendChild(crankNodes.get(p.id)!)); crankOrder = nextOrder; }
      for (const p of moving) {
        const paths = parts.get(p.id)!;
        const key = p.kind === 'round' ? [...p.a, ...p.b, p.angle??0].map(n => n.toFixed(3)).join(',') : '';
        if (key === lastParts.get(p.id)) continue;
        lastParts.set(p.id, key);
        const translated = rigid.get(p.id);
        if (translated && p.kind === 'round') {
          const at = project(p.a, P);
          translated.node.setAttribute('transform', `translate(${f(at[0] - translated.origin[0])} ${f(at[1] - translated.origin[1])})`);
          continue;
        }
        partPaths(p, P).forEach((d, i) => paths[i].setAttribute('d', d || 'M0 0'));
      }
      pins.forEach((p, i) => {
        const d = pinPaths(score, i, pose.angle + reseedAngle, P, extension);
        p.g.setAttribute('visibility', d.visible ? 'visible' : 'hidden'); p.stem.setAttribute('d', d.stem); p.head.setAttribute('d', d.head);
        const lane = pose.lanes[score.pins[i].lane]; p.g.toggleAttribute('data-signal', lane.signal && lane.active);
      });
      const a=pose.angle+reseedAngle;
      register.setAttribute('visibility',dot([0,Math.cos(a),Math.sin(a)],view(P))>.06?'visible':'hidden');
      register.setAttribute('d',outline([ringPoint(56,DRUM.y,DRUM.z,31.15,a),ringPoint(64,DRUM.y,DRUM.z,31.15,a),ringPoint(64,DRUM.y,DRUM.z,31.15,a+.015),ringPoint(56,DRUM.y,DRUM.z,31.15,a+.015)],P,true));
      const grip=project([-118,-22+Math.sin(pose.crankAngle)*18,75+Math.cos(pose.crankAngle)*18],P);
      crankHit.setAttribute('cx',f(grip[0]));crankHit.setAttribute('cy',f(grip[1]));
      pose.lanes.forEach((p, i) => {
        const key = `${p.load.toFixed(3)},${p.ring.toFixed(3)}`;
        if (lastLanes[i] !== key) { tines[i].setAttribute('d', outline(tinePoints(i, p.load, p.ring), P, true)); springs[i].setAttribute('d', outline(springPoints(i, p.load), P)); lastLanes[i] = key; }
        lanes[i].toggleAttribute('data-active', p.active); lanes[i].toggleAttribute('data-signal', p.signal);
        readers[i].toggleAttribute('data-contact', p.load > .04 || p.active);
      });
      // Rotation is tied to actual travelled material distance, like Walkman.
      svg.dataset.rollerAngle = String(pose.angle * TRANSPORT.ratio);
      svg.dataset.crankAngle=String(pose.crankAngle);svg.dataset.phase=pose.phase;
      rollerMarks.forEach(mark => { const y = Number(mark.dataset.rollerMark), a = pose.angle * TRANSPORT.ratio; mark.setAttribute('d', outline([[71.1, y, 17], [71.1, y + Math.sin(a) * 3, 17 + Math.cos(a) * 3]], P)); });
      svg.dataset.angle = String(pose.angle); svg.dataset.progress = String(pose.progress);
      if (Math.abs(lastProgress - pose.progress) > .0001) { const d = paperOutline(pose.progress, profile, P); sheet.setAttribute('d', d); clip.setAttribute('d', d); under.setAttribute('d', paperOutline(pose.progress, profile, P, true)); lastProgress = pose.progress; }
    },
    ink(specimen: Specimen, garden: GardenState, at: number, progress: number, reduced = false, force = false) {
      if (!force && at - lastInk < 1 / 30) return;
      lastInk = at;
      paperInk(specimen, garden, at, progress, profile, P, reduced).forEach((d, i) => ink[i].setAttribute('d', d || 'M0 0'));
      const age = at - specimen.duration;
      svg.dataset.bloom = String(age >= 0 && !!closingBloom(specimen, garden));
      svg.dataset.bloomEnvelope = String(releaseEnvelope(age, 1.4, 50));
    },
  };
}
