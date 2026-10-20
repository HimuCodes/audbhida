/* Derived branch geometry from Himu's supplied Autumn Canopy.html.
 * Source SHA-256 57cfea99e1fc2699ac35c1efa045573d60d986dc5072626f0ec02dcb64f6000c. Authored large paths retained; seeded fine twigs.
 * Materials, scheduling, seasonal rules and renderer live in separate files. */
/* Semantic attachment metadata is additive; source geometry remains unchanged. */
export function createScaffold(seed){
var W=900,H=1200;
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function seedToUint(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
  var text = String(value == null ? '' : value), hash = 2166136261;
  for (var i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}
var rnd = mulberry32(seedToUint(seed));
function rr(a, b) { return a + (b - a) * rnd(); }
function ri(a, b) { return Math.floor(rr(a, b + 1)); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
function angDiff(a, b) {
  var d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
function P(arr) { return arr.map(function (p) { return { x: p[0], y: p[1] }; }); }

function shade(hex, k) {            // k>0 lighten, k<0 darken
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  var t = k < 0 ? 0 : 255, f = Math.abs(k);
  r = Math.round(r + (t - r) * f); g = Math.round(g + (t - g) * f); b = Math.round(b + (t - b) * f);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

/* Catmull-Rom densify so thick limbs bend smoothly */
function smooth(pts, step) {
  var out = [];
  for (var i = 0; i < pts.length - 1; i++) {
    var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    var d = Math.hypot(p2.x - p1.x, p2.y - p1.y), n = Math.max(1, Math.round(d / step));
    for (var k = 0; k < n; k++) {
      var t = k / n, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/* random-walk polyline used for twigs */
function walk(x, y, a, n, sl, curv, jit, pullAng, pullK, minY) {
  var pts = [{ x: x, y: y }];
  for (var i = 0; i < n; i++) {
    a += curv + rr(-jit, jit);
    if (pullK) a += angDiff(pullAng, a) * pullK;
    var l = sl * rr(0.8, 1.15);
    x += Math.cos(a) * l; y += Math.sin(a) * l;
    if (minY != null && y < minY) break;
    pts.push({ x: x, y: y });
  }
  return pts;
}

/* ---------- branch model (forward kinematics) ---------- */
var groups = [];                     // drawn back to front
var G = null;                        // current group
function newGroup() { G = { branches: [], leaves: [] }; groups.push(G); return G; }
var allBranches = [];
var authoredBranches = [];
var semanticChildCounts = new Map();

function makeBranch(parent, pNode, pts, w0, w1, opt) {
  var o = opt || {};
  if (parent) { pts = pts.slice(); pts[0] = { x: parent.rx[pNode], y: parent.ry[pNode] }; }
  var n = pts.length;
  var semanticId = o.semanticId;
  if (!semanticId && parent) {
    var attachmentKey = parent.semanticId + '/node-' + pNode;
    var siblingIndex = semanticChildCounts.get(attachmentKey) || 0;
    semanticChildCounts.set(attachmentKey, siblingIndex + 1);
    semanticId = attachmentKey + '/shoot-' + siblingIndex;
  }
  if (!semanticId) semanticId = 'branch-' + allBranches.length;
  var b = {
    id: allBranches.length,
    semanticId: semanticId,
    semanticParentId: parent ? parent.semanticId : null,
    parent: parent, pNode: pNode, n: n,
    depth: o.depth || 0, flex: o.flex == null ? 1 : o.flex, color: o.color || '#2a1b13',
    hi: o.hi || 0, hiColor: o.hiColor || 'rgba(214,184,140,0.5)',
    rx: [], ry: [], w: [], len: [], ang: [], rel: [], lean: [],
    wx: new Float32Array(n), wy: new Float32Array(n), wa: new Float32Array(n - 1),
    ph: rnd() * 6.283
  };
  b.f1 = 1.1 + 0.22 * b.depth; b.f2 = 2.6 + 0.4 * b.depth;
  for (var i = 0; i < n; i++) {
    b.rx.push(pts[i].x); b.ry.push(pts[i].y);
    b.w.push((w0 + (w1 - w0) * (i / (n - 1))) * (w0 >= 7 ? 1 + 0.07 * Math.sin(i * 0.9 + b.ph) : 1));
  }
  for (i = 0; i < n - 1; i++) {
    var dx = pts[i + 1].x - pts[i].x, dy = pts[i + 1].y - pts[i].y;
    b.len.push(Math.hypot(dx, dy)); b.ang.push(Math.atan2(dy, dx));
    b.lean.push(-Math.sin(b.ang[i]));
  }
  for (i = 0; i < n - 1; i++) {
    var ref = i > 0 ? b.ang[i - 1] : (parent ? parent.ang[Math.min(pNode, parent.ang.length - 1)] : 0);
    b.rel.push(angDiff(b.ang[i], ref));
  }
  G.branches.push(b); allBranches.push(b);
  if (o.semanticId) authoredBranches.push(b);
  return b;
}

function nearest(b, x, y) {
  var bi = 0, bd = 1e12;
  for (var i = 0; i < b.n; i++) {
    var d = (b.rx[i] - x) * (b.rx[i] - x) + (b.ry[i] - y) * (b.ry[i] - y);
    if (d < bd) { bd = d; bi = i; }
  }
  return bi;
}

function addLeaf(b, node, off, size, kind, si) {
  G.leaves.push({ b: b, node: node, off: off, size: size, kind: kind, si: si, ph: rnd() * 6.283, f: rnd() * 1.4, amp: rr(0.14, 0.3) });
}


/* ---------- tree construction ---------- */
function inBounds(x, y) { return x > -90 && x < W + 90 && y > -90 && y < H + 90; }

/* golden canopy (upper tree) */
function goldDens(x, y) {
  var d = 1.12 - x / 950;
  if (y > 640) d *= 0.4;
  return Math.max(0.3, Math.min(1, d));
}
var GOLD_COLOR = ['#2a1b13', '#33231a', '#3d2a1e', '#4a3123'];
var GOLD_FLEX = [0.01, 0.4, 0.8, 1.2];
var GCFG = [
  { p: 0.4, n: [5, 8], sl: [16, 25], ang: [0.5, 1.15], w: [2.8, 1.3], pull: 0.02, leaf: 0.1 },
  { p: 0.45, n: [3, 5], sl: [10, 17], ang: [0.45, 1.2], w: [1.7, 0.95], pull: 0.01, leaf: 0.36 },
  { p: 0.42, n: [2, 3], sl: [7, 11], ang: [0.5, 1.2], w: [1.15, 0.7], pull: 0, leaf: 0.62 }
];

function goldLeaves(b, dens, pLeaf) {
  var n = b.n;
  for (var j = 1; j < n; j++) {
    if (rnd() < pLeaf * (0.5 + 0.7 * dens)) {
      addLeaf(b, j, rr(0.45, 1.1), rr(0.85, 1.35), 'g', ri(0, 7));
      if (rnd() < 0.7) addLeaf(b, j, -rr(0.45, 1.1), rr(0.85, 1.3), 'g', ri(0, 7));
    }
  }
  if (rnd() < 0.25 + 0.5 * dens) {
    addLeaf(b, n - 1, rr(-0.3, 0.3), rr(0.9, 1.4), 'g', ri(0, 7));
    if (rnd() < 0.6) addLeaf(b, n - 1, rr(0.5, 1.0) * (rnd() < 0.5 ? -1 : 1), rr(0.85, 1.2), 'g', ri(0, 7));
  }
}

function growGold(b) {
  var d = b.depth;
  if (d >= 3) return;
  var C = GCFG[d], n = b.len.length;
  for (var i = (d === 0 ? 1 : 0); i < n; i++) {
    var dens = goldDens(b.rx[i], b.ry[i]);
    if (rnd() > C.p * (0.45 + 0.75 * dens)) continue;
    if (!inBounds(b.rx[i], b.ry[i])) continue;
    var side = rnd() < 0.5 ? -1 : 1;
    var a = b.ang[Math.min(i, n - 1)] + side * rr(C.ang[0], C.ang[1]);
    var pts = walk(b.rx[i], b.ry[i], a, ri(C.n[0], C.n[1]), rr(C.sl[0], C.sl[1]),
                   side * rr(-0.05, 0.14), 0.2, Math.PI / 2, C.pull);
    var c = makeBranch(b, i, pts, C.w[0], C.w[1], { depth: d + 1, flex: GOLD_FLEX[d + 1], color: GOLD_COLOR[d + 1] });
    var cd = goldDens(pts[pts.length - 1].x, pts[pts.length - 1].y);
    goldLeaves(c, cd, C.leaf);
    growGold(c);
  }
}

function buildGold() {
  newGroup();
  var A1 = makeBranch(null, 0, smooth(P([[168, -14], [141, 54], [108, 103], [81, 157], [49, 206], [-20, 242]]), 26), 64, 30,
    { semanticId: 'gold-left-trunk', flex: 0.008, color: '#2a1b13', hi: 1, hiColor: '#6f5b47' });
  var A2 = makeBranch(null, 0, smooth(P([[-20, 134], [33, 104], [70, 83], [122, 70]]), 22), 24, 11,
    { semanticId: 'gold-upper-left-limb', flex: 0.012, color: '#2d1d14', hi: 1 });
  var B = makeBranch(null, 0, smooth(P([[857, -14], [846, 65], [808, 125], [759, 174], [751, 228], [781, 271], [770, 300],
    [721, 336], [651, 380], [570, 418], [488, 442], [407, 461], [325, 483], [244, 502], [163, 529], [81, 553], [-20, 580]]), 26),
    66, 12, { semanticId: 'gold-right-sweeping-limb', flex: 0.008, color: '#2a1b13', hi: 1, hiColor: '#6f5b47' });
  var D = makeBranch(B, nearest(B, 781, 271), smooth(P([[781, 271], [830, 259], [880, 248], [940, 236]]), 22), 26, 13,
    { semanticId: 'gold-right-cross-limb', flex: 0.02, color: '#2d1d14', hi: 1 });
  var E = makeBranch(A1, nearest(A1, 81, 157), smooth(P([[81, 157], [120, 176], [170, 192], [228, 205], [304, 210], [380, 215],
    [450, 222], [521, 231], [597, 233], [678, 240], [748, 238]]), 22), 15, 6, { semanticId: 'gold-left-canopy-crossing', flex: 0.03, color: '#2f1f16', hi: 0.6, hiColor: '#6f5b47' });
  var F = makeBranch(B, nearest(B, 570, 418), smooth(P([[570, 418], [525, 450], [455, 472], [385, 494], [305, 516], [215, 541],
    [125, 566], [30, 592], [-20, 604]]), 22), 15, 6, { semanticId: 'gold-lower-left-sweep', flex: 0.025, color: '#2f1f16', hi: 0.6, hiColor: '#6f5b47' });
  var Hh = makeBranch(B, nearest(B, 570, 418), smooth(P([[570, 418], [592, 455], [633, 474], [665, 503], [678, 548], [676, 597],
    [665, 642], [645, 682]]), 18), 8, 2.6, { semanticId: 'gold-hanging-bough', flex: 0.25, color: '#33231a' });
  var Gp = makeBranch(B, nearest(B, 488, 442), smooth(P([[488, 442], [450, 424], [410, 426], [375, 438], [350, 455]]), 14), 7, 2.6,
    { semanticId: 'gold-inner-sprig', flex: 0.3, color: '#cbb99d' });

  [A1, A2, B, D, E, F, Hh].forEach(function (b) { growGold(b); });
  // leaves along the dangling twig and its tip
  for (var j = 3; j < Hh.n; j++) {
    if (rnd() < 0.7) {
      addLeaf(Hh, j, rr(0.5, 1.1), rr(0.9, 1.3), 'g', ri(0, 7));
      if (rnd() < 0.6) addLeaf(Hh, j, -rr(0.5, 1.1), rr(0.9, 1.3), 'g', ri(0, 7));
    }
  }
  addLeaf(Hh, Hh.n - 1, 0, 1.3, 'g', 2);
  addLeaf(Gp, Gp.n - 1, 0.3, 1.0, 'g', 5);
}

/* red-leaved trees (lower tree) */
var RED_SETS = [[0, 1, 2, 3, 5, 7, 8, 4], [4, 6, 9, 2, 0, 6, 9], [3, 7, 1, 0, 9, 2, 8]];
var RED_TRUNK = '#b9ad9d', RED_LIMB = '#a8998b', RED_TWIG = '#7d6050', RED_TIP = '#6a4a3c';
var RCFG = [
  { from: 0.06, p: 0.5, n: [6, 11], sl: [22, 30], ang: [0.35, 0.95], w: [3.6, 1.3], pull: 0.04 },
  { from: 0.12, p: 0.52, n: [3, 6], sl: [12, 19], ang: [0.4, 0.95], w: [1.9, 0.95], pull: 0.03 },
  { from: 0, p: 0.42, n: [2, 4], sl: [8, 12], ang: [0.4, 1.0], w: [1.1, 0.7], pull: 0 }
];

function redLeaves(b, set, pLeaf, tip) {
  for (var j = 1; j < b.n; j++) {
    if (rnd() < pLeaf) {
      addLeaf(b, j, rr(0.2, 1.5) * (rnd() < 0.5 ? -1 : 1), rr(0.75, 1.25), 'r', pick(set));
      if (rnd() < 0.35) addLeaf(b, j, rr(0.2, 1.5) * (rnd() < 0.5 ? -1 : 1), rr(0.7, 1.1), 'r', pick(set));
    }
  }
  if (tip) {
    var m = ri(1, 3);
    for (var k = 0; k < m; k++) addLeaf(b, b.n - 1, rr(-1.1, 1.1), rr(0.75, 1.2), 'r', pick(set));
  }
}

function growRed(b, set, bias, lift) {
  var d = b.depth;
  if (d >= 3) return;
  var C = RCFG[d], n = b.len.length;
  for (var i = Math.floor(n * C.from); i < n; i++) {
    if (rnd() > C.p * bias) continue;
    if (!inBounds(b.rx[i], b.ry[i])) continue;
    var side = rnd() < 0.5 ? -1 : 1;
    var a = b.ang[Math.min(i, n - 1)] + side * rr(C.ang[0], C.ang[1]);
    var pts = walk(b.rx[i], b.ry[i], a, ri(C.n[0], C.n[1]), rr(C.sl[0], C.sl[1]),
                   side * rr(-0.04, 0.09), 0.2, -Math.PI / 2 + lift, C.pull, 625);
    if (pts.length < 2) continue;
    var col = d === 0 ? RED_LIMB : (d === 1 ? RED_TWIG : RED_TIP);
    var c = makeBranch(b, i, pts, C.w[0], C.w[1], { depth: d + 1, flex: [0.03, 0.3, 0.65, 1.0][d + 1], color: col });
    if (d + 1 === 1) redLeaves(c, set, 0.25, true);
    else if (d + 1 === 2) redLeaves(c, set, 0.42, true);
    else redLeaves(c, set, 0.6, true);
    growRed(c, set, bias, lift);
  }
}

function buildRed() {
  newGroup();
  var T = [
    { pts: [[355, 1224], [352, 1085], [358, 977], [352, 868], [380, 787], [402, 705], [392, 645], [380, 600]], w: [10, 2], set: 0, bias: 1.0, lift: 0.05 },
    { pts: [[562, 1224], [568, 1100], [598, 1000], [640, 905], [668, 855]], w: [8, 2], set: 0, bias: 0.9, lift: 0.0 },
    { pts: [[828, 1214], [800, 1031], [788, 949], [803, 879], [812, 840]], w: [7, 2], set: 1, bias: 0.85, lift: 0.1 },
    { pts: [[30, 1214], [22, 1058], [38, 922], [60, 814], [72, 745]], w: [7, 2], set: 2, bias: 0.85, lift: 0.0 }
  ];
  T.forEach(function (t) {
    var wob = t.pts.map(function (p, i) { return [p[0] + (i > 0 && i < t.pts.length - 1 ? rr(-11, 11) : 0), p[1]]; });
    var trunkNames = ['red-center-trunk', 'red-inner-right-trunk', 'red-outer-right-trunk', 'red-left-trunk'];
    var tr = makeBranch(null, 0, smooth(P(wob), 30), t.w[0], t.w[1], { semanticId: trunkNames[T.indexOf(t)], flex: 0.015, color: RED_TRUNK, hi: 0.5, hiColor: '#d3c9b9' });
    growRed(tr, RED_SETS[t.set], t.bias, t.lift);
    redLeaves(tr, RED_SETS[t.set], 0.0, true);
  });
}


buildRed();buildGold();
var attachments = [];
authoredBranches.forEach(function (branch) {
  [0.2, 0.5, 0.8].forEach(function (fraction) {
    var node = Math.max(0, Math.min(branch.n - 1, Math.round((branch.n - 1) * fraction)));
    var tangentIndex = Math.min(node, Math.max(0, branch.ang.length - 1));
    attachments.push({
      id: branch.semanticId + '/site-' + Math.round(fraction * 100),
      branchId: branch.semanticId,
      node: node,
      x: branch.rx[node],
      y: branch.ry[node],
      angle: branch.ang[tangentIndex] || 0,
      width: branch.w[node],
      depth: branch.depth
    });
  });
});
return {
  groups: groups,
  branches: allBranches,
  width: W,
  height: H,
  attachments: attachments,
  branchMetadata: allBranches.map(function (branch) {
    return { id: branch.semanticId, parentId: branch.semanticParentId, ordinal: branch.id, depth: branch.depth };
  }),
  seed: seedToUint(seed)
};
}
