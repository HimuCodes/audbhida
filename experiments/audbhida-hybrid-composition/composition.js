// Phase 1 only: authored structure with bounded, independently addressed variation.
// This has no clock and consumes no musical randomness. Depth is kept for Phase 2.
import { COLORWAYS, normalizeColorway } from './colorways.js';
export const WIDTH = 1200;
export const HEIGHT = 900;
export const REVIEW_SEEDS = Object.freeze(['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09']);
export const BACKGROUND = COLORWAYS.daylight.background;
export const LIMITS = Object.freeze({ leaves: 1100, branches: 230, depthBands: 3 });

export function normalizeSeed(value) {
  return /^[a-f\d]{4}$/i.test(value || '') ? value.toUpperCase() : '73F2';
}

// Same FNV-1a + Mulberry32 construction as src/lib/signal/prng.ts.
// Addressed visual streams cannot advance the composition/audio generator.
function stream(seed, address) {
  let state = 2166136261;
  for (const letter of `${seed}:hybrid-composition-v2:${address}`) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => {
    state = state + 0x6d2b79f5 | 0;
    let value = Math.imul(state ^ state >>> 15, state | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export function pointOn(branch, t) {
  const scaled = Math.max(0, Math.min(.999999, t)) * branch.curves.length;
  const curve = branch.curves[Math.floor(scaled)], u = scaled % 1, v = 1 - u;
  const x = v ** 3 * curve[0][0] + 3 * v * v * u * curve[1][0] + 3 * v * u * u * curve[2][0] + u ** 3 * curve[3][0];
  const y = v ** 3 * curve[0][1] + 3 * v * v * u * curve[1][1] + 3 * v * u * u * curve[2][1] + u ** 3 * curve[3][1];
  const dx = 3 * v * v * (curve[1][0] - curve[0][0]) + 6 * v * u * (curve[2][0] - curve[1][0]) + 3 * u * u * (curve[3][0] - curve[2][0]);
  const dy = 3 * v * v * (curve[1][1] - curve[0][1]) + 6 * v * u * (curve[2][1] - curve[1][1]) + 3 * u * u * (curve[3][1] - curve[2][1]);
  return { x, y, angle: Math.atan2(dy, dx) };
}

export function createComposition(value = '73F2', colorwayValue = 'daylight') {
  const seed = normalizeSeed(value), branches = [], leaves = [];
  const colorway = normalizeColorway(colorwayValue), palette = COLORWAYS[colorway];
  const opening = { x: 650, y: 445, radiusX: 264, radiusY: 205 };
  const groups = [
    { id: 'sweep', name: 'left and overhead bough', depth: 1, family: 0, leafScale: 1.08, warmth: .6 },
    { id: 'counter', name: 'lower-right rising canopy', depth: 1, family: 1, leafScale: .98, warmth: 1.7 },
    { id: 'near', name: 'close upper-right leaves', depth: 2, family: 2, leafScale: 1.48, warmth: 2 },
    { id: 'far', name: 'distant lower-left foliage', depth: 0, family: 0, leafScale: .74, warmth: .45 },
    { id: 'veil', name: 'distant overhead foliage', depth: 0, family: 0, leafScale: .90, warmth: .25 },
  ];
  function addBranch(id, group, curves, width, tip = .35, parent = null, at = 0) {
    const branch = { id, group: group.id, depth: group.depth, curves, width, tip, parent: parent?.id ?? null, at };
    branches.push(branch); return branch;
  }
  function rootBranch(id, group, points, width, tip) {
    const r = stream(seed, id);
    const moved = points.map((p, index) => [p[0] + (index ? (r() - .5) * 17 : 0), p[1] + (index ? (r() - .5) * 15 : 0)]);
    // Keep both derivatives equal at every authored seam after seed variation.
    // Independent control-point jitter otherwise leaves a visible elbow.
    for (let i = 3; i < moved.length - 1; i += 3) {
      const p = moved[i], before = moved[i - 1], after = moved[i + 1];
      const dx = after[0] - before[0], dy = after[1] - before[1];
      const span = Math.hypot(dx, dy);
      const length = (Math.hypot(p[0] - before[0], p[1] - before[1]) + Math.hypot(after[0] - p[0], after[1] - p[1])) * .5;
      moved[i - 1] = [p[0] - dx / span * length, p[1] - dy / span * length];
      moved[i + 1] = [p[0] + dx / span * length, p[1] + dy / span * length];
    }
    const curves = [];
    for (let i = 0; i < moved.length - 1; i += 3) curves.push(moved.slice(i, i + 4));
    return addBranch(id, group, curves, width, tip);
  }
  function sprout(id, group, parent, at, angleOffset, length, width, curl = .18) {
    const r = stream(seed, id), p = pointOn(parent, at);
    const angle = p.angle + angleOffset + (r() - .5) * .18;
    const l = length * (.92 + r() * .16), a1 = angle - curl * .5, a2 = angle + curl;
    return addBranch(id, group, [[
      [p.x, p.y],
      [p.x + Math.cos(a1) * l * .35, p.y + Math.sin(a1) * l * .35],
      [p.x + Math.cos(a2) * l * .70, p.y + Math.sin(a2) * l * .70],
      [p.x + Math.cos(a2) * l, p.y + Math.sin(a2) * l],
    ]], width, .20, parent, at);
  }
  function dress(shoot, group, count, address, scale = 1) {
    const r = stream(seed, address);
    for (let i = 0; i < count; i++) {
      const t = .12 + (i + r() * .58) / count * .84;
      const p = pointOn(shoot, t), alternating = i % 2 ? 1 : -1;
      const pair = r() > .68 ? 2 : 1;
      for (let sideIndex = 0; sideIndex < pair; sideIndex++) {
        if (leaves.length >= LIMITS.leaves) return;
        const side = sideIndex === 0 ? alternating : -alternating;
        const size = (29 + r() * 34) * group.leafScale * scale * (1 - t * .14);
        const angle = p.angle + side * (.65 + r() * .88);
        const cx = p.x + Math.cos(angle) * size * .5, cy = p.y + Math.sin(angle) * size * .5;
        const ox = (cx - opening.x) / opening.radiusX, oy = (cy - opening.y) / opening.radiusY;
        const theta = Math.atan2(oy, ox);
        if (Math.hypot(ox, oy) < .90 + Math.sin(theta * 3) * .09 + Math.cos(theta * 5) * .06) continue;
        leaves.push({
          id: `${address}:${i}:${sideIndex}`, branch: shoot.id, at: t,
          group: group.id, depth: group.depth, z: [4.3, 2.6, .9][group.depth],
          x: p.x, y: p.y, angle,
          length: size, width: (18 + r() * 13) * group.leafScale * scale,
          family: group.family, variant: r(), fold: (r() - .5) * 1.8,
          pitch: (r() - .5) * 1.9,
          tone: .18 + r() * .68,
          thickness: .35 + r() * .5,
          accent: r() < palette.accentFraction * group.warmth,
          // A future event may awaken this eligible site; Phase 1 is a still.
          maturity: 1,
        });
      }
    }
  }
  function leafing(branch, group, count, length, offset = .12) {
    const r = stream(seed, `${branch.id}:shoot-layout`);
    for (let i = 0; i < count; i++) {
      const t = offset + (i + r() * .42) / count * (.98 - offset);
      if (i > 0 && i < count - 1 && r() < .13) continue;
      const side = i % 2 ? 1 : -1;
      const shoot = sprout(`${branch.id}:shoot:${i}`, group, branch, t,
        side * (.40 + r() * .87), length * (.56 + r() * .88), .75 + r() * .65, side * (.1 + r() * .25));
      dress(shoot, group, 6 + Math.floor(r() * 4), `${shoot.id}:leaves`);
      // A few paired secondary shoots form uneven natural masses, not rosettes.
      if (i % 3 === 1) {
        const fork = sprout(`${shoot.id}:fork`, group, shoot, .43, -side * .8, length * .62, .6, -side * .2);
        dress(fork, group, 4, `${fork.id}:leaves`, .88);
      }
    }
  }

  const sweep = rootBranch('sweep:axis', groups[0], [
    [-110, 970], [274, 870], [155, 750], [230, 585],
    [275, 480], [250, 380], [340, 270],
    [420, 180], [480, 130], [590, 85],
    [720, 30], [830, 50], [930, -50],
  ], 43, 1.5);
  const laterals = [
    [.10, -.92, 180, 7.6, -.20, 3, 113],
    [.21, .92, 191, 6.3, .16, 4, 117],
    [.32, -.83, 173, 6.1, -.18, 4, 118],
    [.43, .90, 179, 5.5, .20, 3, 109],
    [.53, -.85, 184, 4.8, -.17, 4, 112],
    [.64, 1.00, 181, 3.8, .18, 4, 101],
    [.75, -.81, 145, 3.0, -.20, 3, 89],
    [.86, .84, 138, 2.3, .16, 3, 81],
  ];
  laterals.forEach(([at, angle, length, width, curl, count, shootLength], i) => {
    const limb = sprout(`sweep:limb:${i}`, groups[0], sweep, at, angle, length, width, curl);
    leafing(limb, groups[0], count, shootLength);
  });
  // Light growth near the bough's tip preserves continuity into the frame edge.
  leafing(sweep, groups[0], 4, 84, .78);

  const counter = rootBranch('counter:axis', groups[1], [
    [1300, 1000], [1130, 880], [1140, 760], [1032, 678],
    [1000, 620], [1030, 560], [974, 495],
  ], 25, .7);
  for (let i = 0; i < 5; i++) {
    const limb = sprout(`counter:limb:${i}`, groups[1], counter, .14 + i * .16, i % 2 ? .87 : -.95, 167 - i * 11, 4.8 - i * .63, i % 2 ? .18 : -.2);
    leafing(limb, groups[1], 3, 101 - i * 3);
  }
  leafing(counter, groups[1], 4, 87, .74);

  const near = rootBranch('near:axis', groups[2], [
    [1290, -100], [1185, 36], [1140, 150], [995, 180],
    [950, 190], [945, 235], [890, 255],
  ], 17, .8);
  leafing(near, groups[2], 11, 127, .12);
  const nearTip = sprout('near:side', groups[2], near, .48, -.85, 123, 2.1, -.22);
  leafing(nearTip, groups[2], 2, 87);

  const far = rootBranch('far:axis', groups[3], [
    [-70, 920], [179, 883], [336, 850], [455, 765],
  ], 5, .3);
  leafing(far, groups[3], 7, 103, .17);

  const veil = rootBranch('veil:axis', groups[4], [
    [-60, -44], [154, 84], [360, 62], [531, -28],
  ], 4.9, .4);
  for (let i = 0; i < 5; i++) {
    const twig = sprout(`veil:limb:${i}`, groups[4], veil, .12 + i * .17, i % 2 ? .5 : .95, 138 + i * 9, 1.8, .22);
    leafing(twig, groups[4], 4, 77);
  }

  // The opening is an eligibility field, not a leaf-shaped clipping mask.
  // Remove terminal shoots with no leaf sites instead of leaving bare scaffolds.
  const leafy = new Set(leaves.map(leaf => leaf.branch));
  let removed;
  do {
    removed = false;
    const parents = new Set(branches.map(branch => branch.parent));
    for (let i = branches.length - 1; i >= 0; i--) {
      const branch = branches[i];
      if (!branch.id.endsWith(':axis') && !leafy.has(branch.id) && !parents.has(branch.id)) {
        branches.splice(i, 1); removed = true;
      }
    }
  } while (removed);

  if (branches.length > LIMITS.branches || leaves.length > LIMITS.leaves) throw new Error('Static composition exceeded its population cap');
  return {
    version: 2, seed, colorway, palette, width: WIDTH, height: HEIGHT, background: palette.background,
    groups, branches, leaves, depthBands: LIMITS.depthBands,
    // An open composition field, not a space that procedural growth should fill.
    protectedOpening: opening,
  };
}
