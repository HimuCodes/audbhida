/* Seeded, authored-scaffold geometry for the Audbhida canopy lighting study.
 * Screen-space units are pixels. World X/Y use a 2 / WIDTH scale; +Z faces the light.
 */
export const WIDTH = 1100;
export const HEIGHT = 800;
export const STRIDE = 16;
export const LEAF_STRIDE = 14;

const TAU = Math.PI * 2;
const MAX_LEAVES = 22000;
const DEPTHS = Object.freeze({ near: [1.5, 2.25], mid: [2.5, 3.4], far: [3.5, 5.9], source: [6.3, 6.8] });

// Curves establish the poster gesture. Seeded variation is applied only to child shoots.
const LIMBS = Object.freeze([
  { id: 'left-rise', parent: null, rootAnchor: [-122, 842], points: [[-122, 842], [-7, 762], [58, 638], [74, 521], [169, 424], [232, 291], [337, 171]], widths: [46, 33, 23, 14, 8, 3], z: 0.76, color: [0.19, 0.17, 0.105], weight: 1.25 },
  { id: 'upper-left-sweep', parent: 'left-rise', rootAnchor: [73, 522], points: [[73, 522], [25, 427], [-15, 315], [27, 204], [133, 124], [269, 67], [434, 33]], widths: [24, 17, 11, 6, 3, 1], z: 0.84, color: [0.20, 0.185, 0.11], weight: 1.0 },
  { id: 'top-crossing', parent: 'left-rise', rootAnchor: [232, 291], points: [[232, 291], [367, 256], [499, 192], [639, 112], [786, 45], [943, 3], [1122, -34]], widths: [22, 16, 11, 7, 3, 1], z: 0.91, color: [0.205, 0.19, 0.115], weight: 1.0 },
  { id: 'upper-middle-fork', parent: 'top-crossing', rootAnchor: [639, 112], points: [[639, 112], [604, 41], [625, -23], [702, -93]], widths: [10, 6, 3, 1], z: 0.98, color: [0.20, 0.185, 0.11], weight: 0.82 },
  { id: 'left-edge-wisp', parent: 'upper-left-sweep', rootAnchor: [22, 205], points: [[22, 205], [-33, 133], [-62, 47], [-91, -35]], widths: [8, 5, 2, 0.8], z: 1.02, color: [0.21, 0.195, 0.12], weight: 0.72 },
  { id: 'upper-right-spray', parent: 'top-crossing', rootAnchor: [786, 45], points: [[786, 45], [819, -12], [904, -46], [1005, -55], [1125, -29]], widths: [15, 10, 6, 3, 1], z: 0.72, color: [0.19, 0.175, 0.105], weight: 1.15 },
  { id: 'lower-right-counter', parent: null, rootAnchor: [1138, 852], points: [[1138, 852], [1070, 756], [1001, 678], [915, 631], [841, 572]], widths: [21, 15, 10, 5, 1.7], z: 0.88, color: [0.20, 0.185, 0.11], weight: 0.94 },
  { id: 'right-counter-fork', parent: 'lower-right-counter', rootAnchor: [1001, 678], points: [[1001, 678], [1052, 607], [1101, 537], [1154, 449]], widths: [9, 6, 3, 0.8], z: 0.97, color: [0.205, 0.19, 0.115], weight: 0.74 },
  { id: 'left-lower-fork', parent: 'left-rise', rootAnchor: [-7, 762], points: [[-7, 762], [79, 708], [182, 701], [273, 733], [344, 789]], widths: [21, 15, 10, 5, 1], z: 0.94, color: [0.205, 0.19, 0.115], weight: 0.85 },
  { id: 'mid-left-fine', parent: 'upper-left-sweep', rootAnchor: [27, 204], points: [[27, 204], [137, 246], [242, 253], [345, 216]], widths: [11, 7, 4, 1], z: 1.04, color: [0.21, 0.195, 0.12], weight: 0.72 },
]);

function seedHash(value) {
  const text = String(value);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function world(x, y, z) {
  return [x * 2 / WIDTH - 1, (HEIGHT / 2 - y) * 2 / WIDTH, z];
}

function smooth(points, spacing = 10) {
  const output = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[Math.max(0, i - 1)];
    const b = points[i];
    const c = points[i + 1];
    const d = points[Math.min(points.length - 1, i + 2)];
    const steps = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / spacing));
    for (let j = 0; j < steps; j += 1) {
      const t = j / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      output.push([0, 1].map((axis) => 0.5 * (2 * b[axis] + (-a[axis] + c[axis]) * t
        + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t2
        + (-a[axis] + 3 * b[axis] - 3 * c[axis] + d[axis]) * t3)));
    }
  }
  output.push(points[points.length - 1]);
  return output;
}

function at(points, t) {
  const scaled = Math.max(0, Math.min(points.length - 1, t * (points.length - 1)));
  const index = Math.min(points.length - 2, Math.floor(scaled));
  const fraction = scaled - index;
  return [points[index][0] + (points[index + 1][0] - points[index][0]) * fraction,
    points[index][1] + (points[index + 1][1] - points[index][1]) * fraction];
}

function interpolateWidths(widths, t) {
  const scaled = t * (widths.length - 1);
  const index = Math.min(widths.length - 2, Math.floor(scaled));
  const fraction = scaled - index;
  return widths[index] + (widths[index + 1] - widths[index]) * fraction;
}

function pointDistanceToFrame(x, y, radius) {
  return x < -radius || x > WIDTH + radius || y < -radius || y > HEIGHT + radius;
}

function softMass(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  const r = dx * dx + dy * dy;
  return Math.exp(-r * 1.8);
}

function canopyDensity(x, y) {
  const edgeMass = Math.max(
    softMass(x, y, 208, 156, 330, 250),
    softMass(x, y, 900, 125, 310, 225) * 0.84,
    softMass(x, y, 925, 620, 315, 255) * 0.70,
    softMass(x, y, 168, 718, 300, 188) * 0.42,
    softMass(x, y, 45, 438, 265, 335) * 0.30,
  );
  const irregularOpening = softMass(x, y, 586, 403, 250, 210)
    * (0.72 + 0.16 * Math.sin(x * 0.009 + y * 0.005) + 0.12 * Math.cos(y * 0.012 - x * 0.004));
  return Math.max(0, Math.min(1, edgeMass - irregularOpening * 0.92));
}

const REGIONS = Object.freeze({
  upperLeft: [208, 156, 330, 250],
  upperRight: [900, 125, 310, 225],
  lowerRight: [925, 620, 315, 255],
  support: [168, 718, 300, 188],
});

function foliageRegion(x, y) {
  let bestRegion = 'other';
  let bestMass = 0.16;
  for (const [name, [cx, cy, rx, ry]] of Object.entries(REGIONS)) {
    const mass = softMass(x, y, cx, cy, rx, ry);
    if (mass > bestMass) {
      bestMass = mass;
      bestRegion = name;
    }
  }
  return bestRegion;
}

const LEAF_PALETTE = Object.freeze({
  jade: [0.105, 0.31, 0.205],
  fern: [0.205, 0.375, 0.135],
  fresh: [0.255, 0.405, 0.16],
  lime: [0.415, 0.45, 0.125],
  sage: [0.155, 0.325, 0.285],
  copper: [0.47, 0.235, 0.115],
  blush: [0.66, 0.26, 0.36],
  peach: [0.55, 0.33, 0.215],
  amber: [0.52, 0.30, 0.105],
});

function colorHash(seedNumber, x, y, tier) {
  let value = seedNumber ^ Math.imul(Math.floor(x / 82) + 0x9e3779b9, 0x85ebca6b)
    ^ Math.imul(Math.floor(y / 82) + 0xc2b2ae35, 0x27d4eb2f);
  for (let i = 0; i < tier.length; i += 1) value = Math.imul(value ^ tier.charCodeAt(i), 16777619);
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}

function leafFamily(seedNumber, x, y, tier) {
  const hash = colorHash(seedNumber, x, y, tier);
  const warmPocket = softMass(x, y, 210, 148, 142, 112) > 0.54
    || softMass(x, y, 965, 118, 150, 110) > 0.57;
  if (warmPocket && hash % 100 < 50) {
    const warm = colorHash(seedNumber ^ 0xb5297a4d, x, y, tier) % 4;
    return ['copper', 'blush', 'amber', 'peach'][warm];
  }
  const value = colorHash(seedNumber ^ 0x68bc21eb, x, y, tier) / 4294967296;
  if (value < 0.73) {
    const green = colorHash(seedNumber ^ 0x68bc21eb, x, y, tier) % 3;
    return ['jade', 'fern', 'fresh'][green];
  }
  if (value < 0.90) return 'lime';
  return 'sage';
}

function leafColor(family) {
  return LEAF_PALETTE[family];
}

function leafColorAt(family, t, seedNumber, x, y, tier) {
  // A broad deterministic gradient follows the spray without introducing
  // per-leaf palette noise or consuming any of the geometry RNG stream.
  const phase = colorHash(seedNumber ^ 0x51ed270b, x, y, tier) / 4294967296 * TAU;
  const wave = Math.sin(phase + t * Math.PI * 1.4);
  return leafColor(family).map((channel, index) => channel * (1 + wave * [0.12, 0.085, 0.11][index]));
}

function addVertex(data, position, normal, uv, bend, color, kind) {
  data.push(position[0], position[1], position[2], normal[0], normal[1], normal[2],
    uv[0], uv[1], bend[0], bend[1], bend[2], bend[3], color[0], color[1], color[2], kind);
}

function createTube(data, points, widthProfile, z, color, options = {}) {
  const path = smooth(points, options.spacing || 12);
  const sides = options.sides || 8;
  const phase = options.phase || 0;
  const wind = options.wind ?? 0.18;
  const stem = options.stem === true;
  const woodKind = options.woodKind ?? 0;
  const widths = Array.isArray(widthProfile) ? widthProfile : [widthProfile, widthProfile];
  const rings = [];
  for (let i = 0; i < path.length; i += 1) {
    const before = path[Math.max(0, i - 1)];
    const after = path[Math.min(path.length - 1, i + 1)];
    const tx = (after[0] - before[0]) * 2 / WIDTH;
    const ty = -(after[1] - before[1]) * 2 / WIDTH;
    const magnitude = Math.hypot(tx, ty) || 1;
    const px = -ty / magnitude;
    const py = tx / magnitude;
    const t = i / Math.max(1, path.length - 1);
    const radius = interpolateWidths(widths, t) / WIDTH;
    const center = world(path[i][0], path[i][1], z);
    const ring = [];
    for (let side = 0; side < sides; side += 1) {
      const angle = side / sides * TAU;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const normal = [px * c, py * c, s];
      ring.push({
        position: [center[0] + normal[0] * radius, center[1] + normal[1] * radius, center[2] + normal[2] * radius],
        normal,
        uv: [t, side / sides],
      });
    }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i += 1) {
    const segmentT = (i + 0.5) / Math.max(1, rings.length - 1);
    const segmentWidth = interpolateWidths(widths, segmentT);
    let segmentKind = woodKind;
    let fineMix = 0;
    if (options.taperWoodClasses === 'primary') {
      segmentKind = segmentWidth < 4 ? -2 : segmentWidth < 9 ? -1 : 0;
      fineMix = Math.max(0, Math.min(0.32, (4 - segmentWidth) / 4 * 0.32));
    } else if (options.taperWoodClasses === 'secondary') {
      segmentKind = segmentWidth < 1.6 ? -2 : -1;
      fineMix = Math.max(0, Math.min(0.24, (1.6 - segmentWidth) / 1.6 * 0.24));
    }
    const segmentColor = fineMix > 0
      ? color.map((channel, index) => channel * (1 - fineMix) + [0.22, 0.20, 0.13][index] * fineMix)
      : color;
    for (let side = 0; side < sides; side += 1) {
      const a = rings[i][side];
      const b = rings[i][(side + 1) % sides];
      const c = rings[i + 1][side];
      const d = rings[i + 1][(side + 1) % sides];
      for (const v of [a, b, c, b, d, c]) {
        addVertex(data, v.position, v.normal, v.uv, [wind, phase, stem ? 1 : 0, phase + 1.7], segmentColor, segmentKind);
      }
    }
  }
  return 1;
}

function createDepthConnector(data, x, y, parentZ, childZ, color, phase = 0, woodKind = -2) {
  const leftBottom = world(x - 0.38, y, parentZ);
  const rightBottom = world(x + 0.38, y, parentZ);
  const leftTop = world(x - 0.38, y, childZ);
  const rightTop = world(x + 0.38, y, childZ);
  const normal = [0, -1, 0];
  const v = [
    { p: leftBottom, uv: [0, 0] }, { p: rightBottom, uv: [1, 0] },
    { p: leftTop, uv: [0, 1] }, { p: rightTop, uv: [1, 1] },
  ];
  for (const index of [0, 1, 2, 1, 3, 2]) {
    const item = v[index];
    addVertex(data, item.p, normal, item.uv, [0, phase, 1, phase + 1.7], color, woodKind);
  }
  return 1;
}

function createFlatConnector(data, points, z, color, startWidth, phase = 0, woodKind = -2) {
  // The middle point defines a soft bend. Sample the quadratic at four steps
  // so long field tethers read as quiet, continuous twigs instead of elbows.
  const [start, middle, end] = points;
  const control = [2 * middle[0] - (start[0] + end[0]) * 0.5,
    2 * middle[1] - (start[1] + end[1]) * 0.5];
  const curve = [];
  for (let step = 0; step <= 4; step += 1) {
    const t = step / 4;
    const inverse = 1 - t;
    curve.push([
      inverse * inverse * start[0] + 2 * inverse * t * control[0] + t * t * end[0],
      inverse * inverse * start[1] + 2 * inverse * t * control[1] + t * t * end[1],
    ]);
  }
  for (let i = 0; i < curve.length - 1; i += 1) {
    const a = curve[i];
    const b = curve[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const length = Math.hypot(dx, dy) || 1;
    const t0 = i / (curve.length - 1);
    const t1 = (i + 1) / (curve.length - 1);
    const halfWidth0 = (startWidth + (0.08 - startWidth) * t0) * 0.5;
    const halfWidth1 = (startWidth + (0.08 - startWidth) * t1) * 0.5;
    const nx0 = -dy / length * halfWidth0;
    const ny0 = dx / length * halfWidth0;
    const nx1 = -dy / length * halfWidth1;
    const ny1 = dx / length * halfWidth1;
    const corners = [
      world(a[0] + nx0, a[1] + ny0, z), world(a[0] - nx0, a[1] - ny0, z),
      world(b[0] + nx1, b[1] + ny1, z), world(b[0] - nx1, b[1] - ny1, z),
    ];
    for (const index of [0, 1, 2, 1, 3, 2]) {
      addVertex(data, corners[index], [0, 0, 1], [index < 2 ? 0 : 1, index % 2],
        [0, phase, 1, phase + 1.7], color, woodKind);
    }
  }
  return curve;
}

function nearestPoint(points, target) {
  let best = points[0];
  let bestDistance = Infinity;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lengthSquared = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((target[0] - a[0]) * dx + (target[1] - a[1]) * dy) / lengthSquared));
    const point = [a[0] + dx * t, a[1] + dy * t];
    const distance = (target[0] - point[0]) ** 2 + (target[1] - point[1]) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = point;
    }
  }
  return [...best];
}

function createGeometry(seed = '73F2') {
  const seedText = String(seed);
  const seedNumber = seedHash(seedText);
  const random = randomSource(seedNumber);
  const rand = (min, max) => min + (max - min) * random();
  const vertices = [];
  const leafInstances = [];
  const motionNodes = [{ parent: -1, pivot: [0, 0], phase: 0, frequency: 0, amplitude: 0 }];
  const leafNodeIds = [];
  const woodNodeRanges = [];
  const scaffold = [];
  const seededLimbs = [];
  const seededById = new Map();
  let stems = 0;
  let leaves = 0;
  let sourceLeaves = 0;
  let nearLeaves = 0;
  let midLeaves = 0;
  let farLeaves = 0;
  let sourceStems = 0;
  const paletteCategories = ['green', 'lime', 'sage', 'warm'];
  const paletteFamilies = Object.keys(LEAF_PALETTE);
  const paletteCounts = Object.fromEntries(paletteCategories.map((category) => [category, 0]));
  const paletteTierCounts = Object.fromEntries(['near', 'mid', 'far', 'source'].map((tier) =>
    [tier, Object.fromEntries(paletteCategories.map((category) => [category, 0]))]));
  const paletteFamilyCounts = Object.fromEntries(paletteFamilies.map((family) => [family, 0]));
  const paletteFamilyTierCounts = Object.fromEntries(['near', 'mid', 'far', 'source'].map((tier) =>
    [tier, Object.fromEntries(paletteFamilies.map((family) => [family, 0]))]));
  const regionCounts = Object.fromEntries([...Object.keys(REGIONS), 'other'].map((region) => [region, 0]));
  let shootCount = 0;
  let fieldConnectorCount = 0;
  let wispCount = 0;

  function addMotionNode(parent, pivot, phase, frequency, amplitude) {
    if (!Number.isInteger(parent) || parent < 0 || parent >= motionNodes.length) {
      throw new Error(`Invalid motion parent: ${parent}`);
    }
    if (motionNodes.length >= 65535) throw new RangeError('Motion node limit exceeded (65,535).');
    const node = { parent, pivot: world(pivot[0], pivot[1], 0).slice(0, 2), phase, frequency, amplitude };
    if (![...node.pivot, phase, frequency, amplitude].every(Number.isFinite)) throw new TypeError('Motion nodes require finite values.');
    motionNodes.push(node);
    return motionNodes.length - 1;
  }

  function trackWood(nodeId, create) {
    const start = vertices.length / STRIDE;
    const result = create();
    const end = vertices.length / STRIDE;
    if (end > start) woodNodeRanges.push({ start, end, nodeId });
    return result;
  }
  random(); // Reserve the original palette draw so botanical positions replay unchanged.

  // Authored major wood enters from the lower-left and sweeps toward the upper canopy.
  const mainWoodZ = 0.76;
  for (const limb of LIMBS) {
    const jittered = limb.points.map(([x, y], index) => index === 0 || index === limb.points.length - 1
      ? [x, y]
      : [x + rand(-9, 9), y + rand(-8, 8)]);
    if (limb.parent) {
      const parent = seededById.get(limb.parent);
      if (!parent) throw new Error(`Missing parent limb: ${limb.parent}`);
      jittered[0] = nearestPoint(parent.points, limb.rootAnchor);
    }
    const sampled = smooth(jittered, 12);
    const widths = limb.widths;
    stems += trackWood(0, () => createTube(vertices, jittered, widths, mainWoodZ, limb.color,
      { spacing: 12, sides: 8, wind: 0, phase: rand(0, TAU), woodKind: 0, taperWoodClasses: 'primary' }));
    const node = { id: limb.id, parent: limb.parent, rootAnchor: [...jittered[0]], depth: mainWoodZ,
      points: sampled.map((p) => [...p]), width: [...widths], kind: 'limb' };
    scaffold.push(node);
    const seeded = { id: limb.id, limb, points: sampled, z: mainWoodZ, motionNodeId: 0 };
    seededLimbs.push(seeded);
    seededById.set(limb.id, seeded);
  }
  const woodVertices = vertices.length / STRIDE;

  const backgroundSpecs = {
    mid: [
      { id: 'mid-top-left', z: 2.66, points: [[-120, 30], [18, 94], [155, 170], [310, 213], [454, 193]], width: [5.0, 3.2, 1.0] },
      { id: 'mid-upper-cross', z: 2.82, points: [[208, -82], [345, 20], [507, 104], [674, 117], [835, 58]], width: [5.5, 3.4, 1.0] },
      { id: 'mid-left-fan', z: 3.02, points: [[-105, 250], [31, 313], [160, 389], [298, 401], [425, 350]], width: [4.8, 3.0, 0.9] },
      { id: 'mid-left-low', z: 3.18, points: [[-110, 492], [40, 553], [198, 606], [349, 585], [485, 515]], width: [5.2, 3.1, 0.8] },
      { id: 'mid-right-upper', z: 2.74, points: [[1195, 28], [1080, 143], [968, 264], [986, 369], [1129, 437]], width: [5.4, 3.4, 0.9] },
      { id: 'mid-right-low', z: 3.12, points: [[1195, 845], [1062, 739], [942, 642], [835, 558], [754, 489]], width: [5.4, 3.3, 0.9] },
      { id: 'mid-bottom-left', z: 2.91, points: [[-90, 825], [66, 741], [230, 713], [397, 757], [532, 824]], width: [4.5, 2.8, 0.8] },
      { id: 'mid-top-right', z: 3.25, points: [[694, -88], [806, 7], [919, 81], [1045, 97], [1188, 52]], width: [4.2, 2.7, 0.8] },
    ],
    far: [
      { id: 'far-top-left', z: 3.72, points: [[-112, -36], [42, 32], [192, 98], [324, 150], [455, 143]], width: [3.1, 1.8, 0.5] },
      { id: 'far-top-middle', z: 4.06, points: [[157, -94], [311, -6], [475, 50], [630, 61], [774, 9]], width: [3.0, 1.7, 0.45] },
      { id: 'far-top-right', z: 4.43, points: [[578, -106], [728, -34], [880, 2], [1034, 12], [1180, -49]], width: [3.0, 1.7, 0.45] },
      { id: 'far-left-upper', z: 4.82, points: [[-96, 101], [45, 176], [182, 242], [313, 251], [432, 211]], width: [3.2, 1.9, 0.5] },
      { id: 'far-left-middle', z: 5.12, points: [[-115, 333], [20, 401], [156, 464], [295, 478], [423, 435]], width: [3.0, 1.8, 0.45] },
      { id: 'far-left-lower', z: 4.57, points: [[-110, 596], [27, 652], [165, 703], [309, 702], [433, 656]], width: [3.1, 1.8, 0.45] },
      { id: 'far-bottom-left', z: 3.88, points: [[-75, 866], [70, 792], [224, 766], [376, 801], [512, 872]], width: [3.2, 1.8, 0.5] },
      { id: 'far-right-upper', z: 5.46, points: [[1192, -26], [1085, 82], [982, 194], [984, 312], [1122, 375]], width: [3.0, 1.7, 0.45] },
      { id: 'far-right-middle', z: 5.02, points: [[1203, 330], [1084, 396], [1001, 484], [1026, 584], [1160, 644]], width: [3.1, 1.8, 0.45] },
      { id: 'far-bottom-right', z: 4.18, points: [[1195, 879], [1062, 808], [930, 764], [805, 786], [690, 845]], width: [3.0, 1.7, 0.45] },
      { id: 'far-lower-inner', z: 5.62, points: [[1210, 668], [1080, 610], [961, 591], [852, 632], [770, 708]], width: [2.6, 1.5, 0.4] },
    ],
  };
  const backbonesByTier = { mid: [], far: [] };
  for (const tier of ['mid', 'far']) {
    for (const spec of backgroundSpecs[tier]) {
      const control = spec.points.map(([x, y], index) => index === 0 || index === spec.points.length - 1
        ? [x, y]
        : [x + rand(-11, 11), y + rand(-10, 10)]);
      const curve = smooth(control, 15);
      const color = tier === 'mid' ? [0.15, 0.205, 0.12] : [0.135, 0.18, 0.12];
      stems += trackWood(0, () => createTube(vertices, control, spec.width, spec.z, color,
        { spacing: 15, sides: 7, wind: tier === 'mid' ? 0.10 : 0.06, phase: rand(0, TAU), stem: true, woodKind: -1, taperWoodClasses: 'secondary' }));
      const branch = { id: spec.id, limb: { id: spec.id }, points: curve, z: spec.z, tier, motionNodeId: 0 };
      backbonesByTier[tier].push(branch);
      scaffold.push({ id: spec.id, parent: null, rootAnchor: [...curve[0]], depth: spec.z,
        points: curve.map((p) => [...p]), width: [...spec.width], kind: `${tier}-backbone` });
    }
  }

  function addLeaf(x, y, z, angle, size, phase, widthRatio, shapeVariant, color, windWeight, tier, family, motionNodeId, tilt = 0, fold = 0) {
    if (leaves >= MAX_LEAVES) return false;
    const [wx, wy, wz] = world(x, y, z);
    leafInstances.push(wx, wy, wz, angle, size, tilt, fold, phase,
      color[0], color[1], color[2], windWeight, widthRatio, shapeVariant);
    leafNodeIds.push(motionNodeId);
    leaves += 1;
    if (tier === 'near') nearLeaves += 1;
    else if (tier === 'mid') midLeaves += 1;
    else if (tier === 'far') farLeaves += 1;
    else sourceLeaves += 1;
    const paletteCategory = ['jade', 'fern', 'fresh'].includes(family) ? 'green'
      : ['copper', 'blush', 'peach', 'amber'].includes(family) ? 'warm' : family;
    paletteCounts[paletteCategory] += 1;
    paletteTierCounts[tier][paletteCategory] += 1;
    paletteFamilyCounts[family] += 1;
    paletteFamilyTierCounts[tier][family] += 1;
    regionCounts[foliageRegion(x, y)] += 1;
    return true;
  }

  // A compound shoot is attached as a thin twig; its leaf roots sit along the twig.
  function makeSpray(tier, branch, root, leavesPerSpray, sizeRange) {
    const [lowZ, highZ] = DEPTHS[tier];
    const parentZ = branch.z ?? mainWoodZ;
    const z = parentZ > mainWoodZ + 0.25 ? parentZ : rand(lowZ + 0.035, highZ - 0.035);
    const outwardX = root[0] < WIDTH * 0.5 ? -1 : 1;
    const upwardBias = root[1] > HEIGHT * 0.55 ? -0.75 : -0.45;
    // Near sprays visibly grow from the authored boughs. The mid and far
    // fields need less shared direction so they read as layered foliage masses.
    const angle = tier === 'near'
      ? Math.atan2(upwardBias + rand(-0.48, 0.56), outwardX * rand(0.45, 1.0))
      : rand(-Math.PI, Math.PI);
    const length = tier === 'near' ? rand(48, 102) : tier === 'mid' ? rand(35, 78) : rand(30, 92);
    const bend = rand(-0.34, 0.34);
    const points = [root,
      [root[0] + Math.cos(angle + bend * 0.48) * length * 0.50, root[1] + Math.sin(angle + bend * 0.48) * length * 0.50],
      [root[0] + Math.cos(angle + bend) * length, root[1] + Math.sin(angle + bend) * length]];
    const phase = rand(0, TAU);
    const twigColor = [0.19, 0.185, 0.12];
    const motionNodeId = addMotionNode(branch.motionNodeId ?? 0, root, phase,
      tier === 'near' ? 0.76 : tier === 'mid' ? 0.57 : 0.43,
      tier === 'near' ? 0.12 : tier === 'mid' ? 0.085 : 0.055);
    if (Math.abs(z - parentZ) > 0.035) {
      stems += trackWood(motionNodeId, () => createDepthConnector(vertices, root[0], root[1], parentZ, z, twigColor, phase));
    }
    stems += trackWood(motionNodeId, () => createTube(vertices, points, [tier === 'near' ? 1.25 : 0.78, 0.16], z, twigColor,
      { spacing: 24, sides: 5, wind: tier === 'near' ? 0.62 : 0.46, phase, stem: true, woodKind: -2 }));
    const twigCurve = smooth(points, 24);
    const shootId = `shoot-${tier}-${scaffold.length}`;
    shootCount += 1;
    scaffold.push({ id: shootId, parent: branch.id, rootAnchor: [...root], depth: z,
      points: twigCurve.map((p) => [...p]), width: [tier === 'near' ? 1.25 : 0.78, 0.16], kind: 'shoot' });

    const family = leafFamily(seedNumber, root[0], root[1], tier);
    const mainAngle = Math.atan2(points[2][1] - points[0][1], points[2][0] - points[0][0]);
    for (let i = 0; i < leavesPerSpray; i += 1) {
      if (leaves >= MAX_LEAVES) break;
      const t = 0.10 + (i + rand(0.08, 0.86)) / Math.max(1, leavesPerSpray) * 0.82;
      const stemPoint = at(twigCurve, t);
      const side = i % 2 === 0 ? -1 : 1;
      const stationAngle = mainAngle + bend * t;
      const spread = tier === 'near' ? rand(0.66, 1.42) : rand(0.72, 1.55);
      const angleLeaf = stationAngle + side * spread + rand(-0.28, 0.28);
      const size = rand(sizeRange[0], sizeRange[1]);
      const widthRatio = rand(0.85, 1.55);
      const shapeVariant = Math.max(0, Math.min(1, rand(0, 1) + (side * 0.07)));
      const pitch = rand(-0.72, 0.72);
      const fold = rand(-0.22, 0.22);
      // Leaf shader consumes tilt/fold/phase; tilt variation yields edge-on profiles.
      addLeaf(stemPoint[0], stemPoint[1], z, angleLeaf, size, phase + t * 0.25,
        widthRatio, shapeVariant, leafColorAt(family, t, seedNumber, root[0], root[1], tier),
        tier === 'near' ? 0.72 : 0.48, tier, family, motionNodeId, pitch, fold);
    }
  }

  const limbPaths = seededLimbs;
  function selectBranch(x, y) {
    const all = limbPaths;
    let choices = all;
    if (x > 760 && y > 500) choices = all.filter((branch) => branch.id.includes('right') || branch.id.includes('bottom'));
    if (x < 360 && y > 500) choices = all.filter((branch) => branch.id.includes('left') || branch.id.includes('bottom'));
    if (x < 360 && y < 300) choices = all.filter((branch) => branch.id.includes('left') || branch.id.includes('top'));
    if (choices.length === 0) choices = all;
    return choices[Math.floor(random() * choices.length)];
  }

  function closestBackbone(x, y, tier) {
    let closest = null;
    for (const branch of backbonesByTier[tier]) {
      const point = nearestPoint(branch.points, [x, y]);
      const distance = Math.hypot(point[0] - x, point[1] - y);
      if (!closest || distance < closest.distance) closest = { branch, point, distance };
    }
    return closest;
  }

  function sampleCanopyRoot(tier, index) {
    const maxDistance = tier === 'mid' ? 118 : 142;
    let selected = null;
    for (let attempt = 0; attempt < 160; attempt += 1) {
      const x = rand(-50, WIDTH + 50);
      const y = rand(-40, HEIGHT + 40);
      const density = canopyDensity(x, y);
      if (random() > density * 0.94) continue;
      const attachment = closestBackbone(x, y, tier);
      if (attachment.distance > maxDistance) continue;
      selected = { x, y, attachment };
      break;
    }
    if (!selected) {
      const centers = tier === 'mid'
        ? [[208, 156], [900, 125], [925, 620], [168, 718]]
        : [[208, 156], [900, 125], [925, 620], [168, 718]];
      const center = centers[Math.floor(random() * centers.length)];
      const attachment = closestBackbone(center[0], center[1], tier);
      const angle = rand(0, TAU);
      const radius = rand(18, 54);
      selected = { x: attachment.point[0] + Math.cos(angle) * radius,
        y: attachment.point[1] + Math.sin(angle) * radius, attachment };
    }
    const { x, y, attachment } = selected;
    const branch = attachment.branch;
    const dx = x - attachment.point[0];
    const dy = y - attachment.point[1];
    const length = Math.hypot(dx, dy) || 1;
    const bend = rand(-0.12, 0.12) * Math.min(1, length / 50);
    const middle = [(attachment.point[0] + x) * 0.5 - dy / length * bend * 45,
      (attachment.point[1] + y) * 0.5 + dx / length * bend * 45];
    const connectorPoints = [attachment.point, middle, [x, y]];
    const connectorId = `field-${tier}-${index}`;
    const connectorWidth = tier === 'mid' ? 0.36 : 0.24;
    const connectorPhase = rand(0, TAU);
    const motionNodeId = addMotionNode(branch.motionNodeId ?? 0, attachment.point, connectorPhase,
      tier === 'mid' ? 0.43 : 0.34, 0.025);
    const smoothedConnector = trackWood(motionNodeId, () => createFlatConnector(vertices, connectorPoints, branch.z,
      [0.19, 0.185, 0.12], connectorWidth, connectorPhase, -2));
    fieldConnectorCount += 1;
    stems += smoothedConnector.length - 1;
    scaffold.push({ id: connectorId, parent: branch.id, rootAnchor: [...attachment.point], depth: branch.z,
      points: smoothedConnector.map((p) => [...p]), width: [connectorWidth, 0.08], kind: 'field-connector' });
    return { x, y, branch: { id: connectorId, z: branch.z, motionNodeId }, connectorPoints };
  }

  function placeTier(tier, targetCount, sizeRange, clusterCount, leavesMin, leavesMax) {
    let made = 0;
    for (let cluster = 0; cluster < clusterCount && leaves < MAX_LEAVES && made < targetCount; cluster += 1) {
      let branch;
      let root;
      let attempts = 0;
      do {
        if (tier === 'near') {
          branch = selectBranch(rand(0, WIDTH), rand(0, HEIGHT));
          root = at(branch.points, rand(0.06, 0.96));
        } else {
          const field = sampleCanopyRoot(tier, cluster);
          branch = field.branch;
          root = [field.x, field.y];
        }
        attempts += 1;
      } while (tier === 'near' && attempts < 16 && canopyDensity(root[0], root[1]) < 0.10);
      if (tier === 'near' && canopyDensity(root[0], root[1]) < 0.10) continue;
      const remaining = targetCount - made;
      const count = Math.min(remaining, Math.floor(rand(leavesMin, leavesMax + 1)));
      if (count <= 0) continue;
      makeSpray(tier, branch, root, count, sizeRange);
      made += count;
    }
    return made;
  }

  // Repeated seed-bounded shoots create nested scale bands and naturally uneven masses.
  placeTier('near', 620 + Math.floor(rand(-45, 46)), [27, 58], 68, 8, 13);
  placeTier('mid', 2050 + Math.floor(rand(-140, 141)), [13, 29], 170, 9, 15);
  placeTier('far', 3300 + Math.floor(rand(-260, 261)), [6, 14], 300, 8, 14);

  // A few very fine branches leave open wisps rather than closing the center.
  const wisps = [
    { parent: 'upper-left-sweep', p: [[70, 410], [146, 353], [213, 326], [270, 280]] },
  ];
  for (const wisp of wisps) {
    const points = wisp.p.map(([x, y], i) => i === 0 || i === wisp.p.length - 1 ? [x, y] : [x + rand(-7, 7), y + rand(-6, 6)]);
    const parent = seededById.get(wisp.parent);
    if (!parent) throw new Error(`Missing parent limb: ${wisp.parent}`);
    points[0] = nearestPoint(parent.points, wisp.p[0]);
    const depthPhase = rand(0, TAU);
    const tubePhase = rand(0, TAU);
    const motionNodeId = addMotionNode(parent.motionNodeId ?? 0, points[0], tubePhase, 0.52, 0.06);
    stems += trackWood(motionNodeId, () => createDepthConnector(vertices, points[0][0], points[0][1], mainWoodZ, 1.0, [0.21, 0.19, 0.12], depthPhase, -2));
    stems += trackWood(motionNodeId, () => createTube(vertices, points, [3.0, 0.35], 1.0, [0.21, 0.19, 0.12], { spacing: 13, sides: 6, wind: 0.52, phase: tubePhase, stem: true, woodKind: -2 }));
    wispCount += 1;
    scaffold.push({ id: `wisp-${scaffold.length}`, parent: wisp.parent, rootAnchor: [...points[0]], depth: 1.0,
      points: smooth(points, 13).map((p) => [...p]), width: [3.0, 0.35], kind: 'wisp' });
  }

  // Offscreen source leaves are placed by the inverse sun projection so their
  // actual silhouettes remain outside view while their shadows reach the poster.
  const sourceTargets = [[180, 98, 2.0], [917, 215, 3.0], [1020, 474, 2.6]];
  for (let group = 0; group < sourceTargets.length; group += 1) {
    const [targetX, targetY, targetZ] = sourceTargets[group];
    const z = rand(DEPTHS.source[0], DEPTHS.source[1]);
    const deltaZ = z - targetZ;
    const shadowOffsetX = 0.35 * deltaZ * WIDTH / 2;
    const shadowOffsetY = -0.45 * deltaZ * WIDTH / 2;
    const twigRoot = [targetX + shadowOffsetX + rand(-42, 42), targetY + shadowOffsetY + rand(-35, 35)];
    const angle = rand(0.15, 1.25);
    const twigLength = rand(52, 118);
    const twigTip = [twigRoot[0] + Math.cos(angle) * twigLength, twigRoot[1] + Math.sin(angle) * twigLength];
    const sourceControl = [twigRoot, [(twigRoot[0] + twigTip[0]) / 2, (twigRoot[1] + twigTip[1]) / 2], twigTip];
    const sourceCurve = smooth(sourceControl, 22);
    const sourcePhase = rand(0, TAU);
    const sourceNodeId = addMotionNode(0, twigRoot, sourcePhase, 0.36, 0.04);
    stems += trackWood(sourceNodeId, () => createTube(vertices, sourceControl,
      [2.1, 1.0, 0.3], z, [0.21, 0.195, 0.13], { spacing: 22, sides: 6, wind: 0.16, phase: sourcePhase, stem: true, woodKind: -2 }));
    sourceStems += 1;
    scaffold.push({ id: `source-${group}`, parent: null, rootAnchor: [...twigRoot], depth: z,
      points: sourceCurve.map((p) => [...p]), width: [2.1, 0.3], kind: 'source' });
    const count = 22 + Math.floor(random() * 8);
    for (let i = 0; i < count; i += 1) {
      const t = 0.08 + (i + rand(0, 0.8)) / count * 0.85;
      const p = at(sourceCurve, t);
      const size = rand(46, 92);
      if (!pointDistanceToFrame(p[0], p[1], size * 1.08)) continue;
      const worldX = p[0] * 2 / WIDTH - 1;
      const worldY = (HEIGHT / 2 - p[1]) * 2 / WIDTH;
      // Restrict to source positions outside the full camera frustum.
      if (worldX > -1.08 && worldX < 1.08 && worldY > -0.80 && worldY < 0.80) continue;
      const direction = Math.atan2(twigTip[1] - twigRoot[1], twigTip[0] - twigRoot[0]);
      const side = i % 2 === 0 ? -1 : 1;
      const leafAngle = direction + side * rand(0.48, 1.22);
      const family = leafFamily(seedNumber, targetX, targetY, 'source');
      const leafT = (i + 0.5) / count;
      addLeaf(p[0], p[1], z, leafAngle, size, rand(0, TAU), rand(0.92, 1.45), rand(0, 1),
        leafColorAt(family, leafT, seedNumber, targetX, targetY, 'source'), 0.18, 'source', family,
        sourceNodeId, rand(-0.25, 0.25), rand(-0.14, 0.14));
    }
  }

  const actualScaffold = scaffold.map((node) => ({ ...node, points: node.points.map((p) => [...p]), rootAnchor: [...node.rootAnchor] }));
  const branchHash = hashText(JSON.stringify(actualScaffold.map(({ id, parent, rootAnchor, points, width, kind }) => ({ id, parent, rootAnchor, points, width, kind }))));
  const tierCounts = { near: nearLeaves, mid: midLeaves, far: farLeaves, source: sourceLeaves };
  const woodKindVertexCounts = { primary: 0, secondary: 0, fine: 0 };
  for (let index = 15; index < vertices.length; index += STRIDE) {
    const kind = vertices[index];
    if (kind === 0) woodKindVertexCounts.primary += 1;
    else if (kind === -1) woodKindVertexCounts.secondary += 1;
    else if (kind === -2) woodKindVertexCounts.fine += 1;
  }
  const fineWoodCounts = { shoots: shootCount, fieldConnectors: fieldConnectorCount, wisps: wispCount, sourceTwigs: sourceStems,
    vertices: woodKindVertexCounts.fine };
  const woodNodeIds = new Uint16Array(vertices.length / STRIDE);
  for (const range of woodNodeRanges) {
    if (!Number.isInteger(range.nodeId) || range.nodeId < 0 || range.nodeId >= motionNodes.length) {
      throw new Error(`Invalid wood motion node: ${range.nodeId}`);
    }
    woodNodeIds.fill(range.nodeId, range.start, range.end);
  }
  const motion = { version: 1, nodes: motionNodes, woodNodeIds, leafNodeIds: new Uint16Array(leafNodeIds) };
  if (motion.woodNodeIds.length !== vertices.length / STRIDE || motion.leafNodeIds.length !== leafInstances.length / LEAF_STRIDE) {
    throw new Error('Motion attachment maps do not match geometry counts.');
  }
  return {
    vertices: new Float32Array(vertices),
    leafInstances: new Float32Array(leafInstances),
    stride: STRIDE,
    leafStride: LEAF_STRIDE,
    leaves,
    stems,
    woodVertices,
    sourceLeaves,
    seed: seedText,
    branchHash,
    reference: [WIDTH, HEIGHT],
    scaffold: actualScaffold,
    motion,
    stats: { tierCounts, paletteCounts, paletteTierCounts, paletteFamilyCounts, paletteFamilyTierCounts,
      regionCounts, fineWoodCounts, woodKindVertexCounts, sourceStems, authoredWoodVertices: woodVertices,
      totalVertices: vertices.length / STRIDE, leafInstanceFloats: leafInstances.length,
      cap: MAX_LEAVES, zBands: DEPTHS },
  };
}

export { createGeometry };
