// Phase 1 only: authored structure with bounded, independently addressed variation.
// This has no clock and consumes no musical randomness. Depth is kept for Phase 2.
export const WIDTH = 900;
export const HEIGHT = 1200;
export const REVIEW_SEEDS = Object.freeze(['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09']);
export const BACKGROUND = '#e4edef';
export const LIMITS = Object.freeze({ leaves: 1100, branches: 230, depthBands: 3 });

export function normalizeSeed(value) {
  return /^[a-f\d]{4}$/i.test(value || '') ? value.toUpperCase() : '73F2';
}

// Same FNV-1a + Mulberry32 construction as src/lib/signal/prng.ts.
// Addressed visual streams cannot advance the composition/audio generator.
function stream(seed, address) {
  let state = 2166136261;
  for (const letter of `${seed}:hybrid-composition-v1:${address}`) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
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

export function createComposition(value = '73F2') {
  const seed = normalizeSeed(value), branches = [], leaves = [];
  const groups = [
    { id: 'sweep', name: 'main rising bough', depth: 1, family: 0, leafScale: 1.02 },
    { id: 'counter', name: 'upper-left counterweight', depth: 0, family: 1, leafScale: .88 },
    { id: 'near', name: 'foreground side bough', depth: 2, family: 2, leafScale: 1.22 },
    { id: 'far', name: 'small distant top fragment', depth: 0, family: 0, leafScale: .78 },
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
        const side = sideIndex === 0 ? alternating : -alternating;
        const size = (29 + r() * 34) * group.leafScale * scale * (1 - t * .14);
        const angle = p.angle + side * (.65 + r() * .88);
        const cx = p.x + Math.cos(angle) * size * .5, cy = p.y + Math.sin(angle) * size * .5;
        if (((cx - 300) / 198) ** 2 + ((cy - 640) / 315) ** 2 < 1) continue;
        leaves.push({
          id: `${address}:${i}:${sideIndex}`, branch: shoot.id, at: t,
          group: group.id, depth: group.depth, z: [4.3, 2.6, .9][group.depth],
          x: p.x, y: p.y, angle,
          length: size, width: (18 + r() * 13) * group.leafScale * scale,
          family: group.family, variant: r(), fold: (r() - .5) * 1.8,
          pitch: (r() - .5) * 1.9,
          tone: .18 + r() * .68,
          thickness: .35 + r() * .5,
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
    [1000, 1160], [820, 1080], [910, 875], [824, 720],
    [770, 625], [657, 611], [679, 458],
    [698, 330], [747, 276], [670, 141],
    [613, 72], [565, 85], [536, -65],
  ], 28, 1.3);
  const laterals = [
    [.14, -.90, 185, 6.1, -.23, 4, 109],
    [.23, .92, 171, 5.3, .16, 4, 113],
    [.34, -.74, 199, 6.0, -.18, 5, 119],
    [.44, .90, 205, 5.0, .22, 5, 108],
    [.54, -.85, 177, 4.2, -.15, 4, 99],
    [.65, 1.00, 178, 3.4, .18, 4, 94],
    [.77, -.83, 139, 2.7, -.20, 3, 83],
    [.86, .84, 118, 2.1, .16, 3, 79],
  ];
  laterals.forEach(([at, angle, length, width, curl, count, shootLength], i) => {
    const limb = sprout(`sweep:limb:${i}`, groups[0], sweep, at, angle, length, width, curl);
    leafing(limb, groups[0], count, shootLength);
  });
  // Light growth near the bough's tip preserves continuity into the frame edge.
  leafing(sweep, groups[0], 5, 76, .77);

  const counter = rootBranch('counter:axis', groups[1], [
    [-80, 10], [8, 92], [91, 58], [173, 105],
    [216, 131], [238, 181], [264, 204],
  ], 6.2, .45);
  leafing(counter, groups[1], 8, 90, .14);
  const counterTip = sprout('counter:pendant', groups[1], counter, .57, .68, 135, 1.8, .26);
  leafing(counterTip, groups[1], 4, 72, .2);

  const near = sprout('near:axis', groups[2], sweep, .11, -.82, 309, 8.9, -.18);
  leafing(near, groups[2], 8, 127, .13);
  const nearTip = sprout('near:side', groups[2], near, .48, -.85, 123, 2.1, -.22);
  leafing(nearTip, groups[2], 3, 83);

  const far = rootBranch('far:axis', groups[3], [
    [990, 37], [941, 49], [899, 16], [864, -22],
  ], 2.7, .23);
  leafing(far, groups[3], 3, 64, .3);

  if (branches.length > LIMITS.branches || leaves.length > LIMITS.leaves) throw new Error('Static composition exceeded its population cap');
  return {
    version: 1, seed, width: WIDTH, height: HEIGHT, background: BACKGROUND,
    groups, branches, leaves, depthBands: LIMITS.depthBands,
    // An open composition field, not a space that procedural growth should fill.
    protectedOpening: { x: 300, y: 640, radiusX: 198, radiusY: 315 },
  };
}
