import { stream, ease, clamp } from './replay.js';
const tau = Math.PI * 2;
export function leaf(c, x, y, length, width, angle, light, dark, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(angle); c.globalAlpha *= alpha;
  const p = new Path2D(); p.moveTo(0, 0);
  p.bezierCurveTo(length * .16, -width * .68, length * .72, -width * .65, length, -width * .07);
  p.bezierCurveTo(length * .65, width * .48, length * .15, width * .53, 0, 0);
  const g = c.createLinearGradient(0, -width, length * .5, width); g.addColorStop(0, light); g.addColorStop(.48, dark); g.addColorStop(1, light);
  c.fillStyle = g; c.fill(p);
  c.strokeStyle = '#e3e9a970'; c.lineWidth = .6; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(length * .5, -width * .12, length * .96, -width * .06); c.stroke();
  if (length > 20) { c.globalAlpha *= .22; c.lineWidth = .45;
    for (let i = 1; i < 7; i++) { const v = i / 8, bulge = Math.sin(v * Math.PI); c.beginPath(); c.moveTo(v * length, -width * .07); c.quadraticCurveTo((v + .08) * length, -width * .22, (v + .13) * length, -width * .44 * bulge); c.moveTo(v * length, -width * .07); c.lineTo((v + .1) * length, width * .33 * bulge); c.stroke(); }
  }
  c.restore();
}

export function flower(c, x, y, radius, colour, r, open = 1) {
  c.save(); c.translate(x, y); c.rotate(r() * tau); c.scale(1, .55 + r() * .35);
  const petals = 5 + Math.floor(r() * 3);
  for (let i = 0; i < petals; i++) {
    c.save(); c.rotate(i * tau / petals + (r() - .5) * .16);
    const len = radius * (.8 + r() * .3) * open, wide = len * (.38 + r() * .22);
    const path = new Path2D(); path.moveTo(0, 0); path.bezierCurveTo(-wide, -len * .38, -wide * 1.1, -len * 1.02, -wide * .1, -len); path.bezierCurveTo(wide * .82, -len * 1.12, wide, -len * .36, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, '#dd9b81'); g.addColorStop(.3, colour); g.addColorStop(1, '#fff4df');
    c.fillStyle = g; c.fill(path); c.globalAlpha *= .3; c.strokeStyle = '#fff7d9'; c.lineWidth = .55; c.stroke(path); c.restore();
  }
  c.fillStyle = '#c4a148'; c.beginPath(); c.ellipse(0, 0, radius * .16, radius * .14, 0, 0, tau); c.fill();
  c.fillStyle = '#ffedb5'; for (let i = 0; i < 10; i++) { const a = r() * tau, d = r() * radius * .2; c.fillRect(Math.cos(a) * d, Math.sin(a) * d, .8, .8); }
  c.restore();
}

function grass(c, x, y, height, lean, width, colour) {
  c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - lean * .15, y - height * .32, x + lean * .6, y - height * .84, x + lean, y - height); c.stroke();
}
function sprig(c, x, y, length, angle, r, palette, blur = 0) {
  c.save(); c.translate(x, y); c.rotate(angle); c.filter = blur ? `blur(${blur}px)` : 'none';
  c.strokeStyle = palette[1]; c.lineWidth = Math.max(.7, length * .012); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(length * .25, -length * .18, length, 0); c.stroke();
  const count = 5 + Math.floor(r() * 5);
  for (let i = 0; i < count; i++) { const t = .15 + i / count * .84, xx = t * length, yy = -Math.sin(t * Math.PI) * length * .08;
    for (const side of [-1, 1]) { const size = length * (.13 + r() * .13) * (1.08 - t * .45); leaf(c, xx, yy, size, size * (.28 + r() * .2), side * (.45 + r() * .65), palette[0], palette[1]); }
  }
  c.restore();
}

// Scenic vegetation is an authored seeded surround. The live specimen below uses
// only the exported rooted graph; this surround does not invent a second graph.
export function makeBotany(seed, width, height, mobile) {
  const layers = Array.from({ length: 4 }, () => { const b = document.createElement('canvas'); b.width = width; b.height = height; return b; });
  const w = width, h = height, unit = w / 1280, r = stream(seed, 'meadow-surround');
  const far = layers[0].getContext('2d');
  far.filter = `blur(${mobile ? 9 : 14}px)`;
  for (let i = 0; i < 100; i++) { const x = r() * w, y = h * (.56 + r() * .27), size = w * (.025 + r() * .07);
    far.fillStyle = ['#59874b', '#88a859', '#a8be6c', '#3b795a'][i % 4]; far.globalAlpha = .16 + r() * .22; far.beginPath(); far.ellipse(x, y, size * 1.4, size, -.4, 0, tau); far.fill();
  }
  far.filter = 'none'; far.globalAlpha = 1;
  const ground = layers[1].getContext('2d');
  const g = ground.createLinearGradient(0, h * .52, 0, h); g.addColorStop(0, '#8faa6b00'); g.addColorStop(.2, '#9dbb6e9a'); g.addColorStop(.65, '#689449'); g.addColorStop(1, '#527e41');
  ground.fillStyle = g; ground.fillRect(0, h * .5, w, h * .5);
  const count = mobile ? 900 : 2200;
  for (let i = 0; i < count; i++) {
    const depth = r(), x = r() * w, y = h * (.55 + depth * .46), height = h * (.008 + Math.pow(depth, 1.7) * (.08 + r() * .12));
    ground.globalAlpha = .1 + depth * .42;
    grass(ground, x, y, height, (r() - .25) * height * .7, (.4 + depth * 1.6) * Math.max(.7, unit), ['#d2d58b', '#eff0b4', '#2b673f', '#527c36'][i % 4]);
  }
  ground.globalAlpha = 1;
  const plants = layers[2].getContext('2d');
  // Two leafy borders let a luminous central opening remain legible.
  const groups = mobile ? 23 : 38;
  for (let i = 0; i < groups; i++) {
    const left = i % 3 !== 0, x = left ? -.06 * w + r() * w * .24 : w * (.84 + r() * .2), y = h * (.24 + r() * .77);
    const len = w * (mobile ? .2 + r() * .19 : .09 + r() * .14), angle = left ? -.8 + r() * 1.5 : Math.PI - .4 + r() * .8;
    plants.globalAlpha = .5 + r() * .46;
    sprig(plants, x, y, len, angle, r, ['#b2cf6f', '#36734a'], i % 4 === 0 ? 2 : .5);
  }
  // Sparse taller stems, imperfect leaves and tiny wildflowers at varied depths.
  for (let i = 0; i < (mobile ? 48 : 95); i++) {
    const x = r() * w, y = h * (.84 + r() * .24), length = h * (.12 + r() * .28), lean = (r() - .25) * length * .36;
    plants.globalAlpha = .45 + r() * .5;
    grass(plants, x, y, length, lean, .7 + r() * 1.2, '#456d37');
    for (let j = 1; j < 5; j++) { const t = j / 6; leaf(plants, x + lean * t * t, y - length * t, length * (.09 + r() * .08), length * .04, j % 2 ? -2.4 : -.6, '#b5c879', '#527d41', .8); }
    if (i % 3) { const size = (2 + r() * 4.2) * Math.max(.65, unit); flower(plants, x + lean, y - length, size, ['#f1d6ca', '#d7c6df', '#fff5d8'][i % 3], r); }
  }
  plants.globalAlpha = 1;
  // Out-of-focus foreground gives an actual occluding plane, not a uniform blur.
  const front = layers[3].getContext('2d'); front.filter = `blur(${mobile ? 5 : 7}px)`;
  for (let i = 0; i < (mobile ? 22 : 40); i++) {
    const x = r() * w, y = h * (1.02 + r() * .12), len = h * (.18 + r() * .22), lean = (r() - .3) * len;
    front.globalAlpha = .3 + r() * .35; grass(front, x, y, len, lean, (2 + r() * 3) * Math.max(.6, unit), '#92b857');
    if (i % 3 === 0) { leaf(front, x, y - len * .2, len * .6, len * .18, -1.1 - r(), '#b8cf72', '#4d8145'); flower(front, x + lean, y - len, (10 + r() * 16) * Math.max(.65, unit), i % 2 ? '#e9b1b0' : '#f1c2a0', r); }
  }
  front.globalAlpha = 1; front.filter = 'none';
  return layers;
}

export function drawSpecimen(c, fixture, state, w, h, touch, mobile) {
  const r = stream(fixture.seed, 'live-specimen'), base = mobile ? .58 : .64, unit = Math.min(w / 1280, h / 800);
  const project = node => { const u = (node.x - 65) / 895, v = (node.y - 280) / 410;
    return { x: w * (base + v * (mobile ? .62 : .24) + u * .03), y: h * (.97 - u * .61) };
  };
  const touchAt = p => { const d = Math.hypot(p.x / w - touch.x, p.y / h - touch.y); return Math.exp(-d * d * 32) * touch.energy; };
  const flowerPaths = new Set();
  for (const flower of state.flowers) { let index = flower.node; while (index !== null && !flowerPaths.has(index)) { flowerPaths.add(index); index = fixture.nodes[index].parent; } }
  const deflect = p => ({ x: p.x + touchAt(p) * 9 * unit * clamp(1 - p.y / h), y: p.y });
  c.save(); c.lineCap = 'round';
  for (let i = 1; i < fixture.nodes.length; i++) {
    const node = fixture.nodes[i]; if (node.born > state.at) continue;
    if (!node.trunk && i % 9 && !flowerPaths.has(i)) continue;
    const parent = fixture.nodes[node.parent], a = deflect(project(parent)), b = deflect(project(node)), open = ease((state.at - node.born) / .9);
    c.strokeStyle = node.trunk ? '#42683ce0' : '#74894570'; c.lineWidth = node.trunk ? 1.3 * unit : .65 * unit;
    c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + b.x) * .5, (a.y + b.y) * .5, a.x + (b.x - a.x) * open, a.y + (b.y - a.y) * open); c.stroke();
    if (node.trunk && i % 13 === 0 || !node.trunk && i % 47 === 0) {
      const size = (26 + r() * 39) * unit * ease((state.at - node.born) / 5);
      const angle = i % 2 ? -2.7 + r() * .4 : -.7 + r() * .4;
      leaf(c, b.x, b.y, size, size * .3, angle, '#ccdc8a', '#527b42', .9);
    }
  }
  // Rare flowers keep the original eligibility, birth time and attachment node.
  for (let i = 0; i < state.flowers.length; i++) {
    const bloom = state.flowers[i], p = deflect(project(fixture.nodes[bloom.node])), open = ease((state.at - bloom.born) / 5);
    if (!open) continue;
    c.save(); c.shadowColor = '#fff0d0'; c.shadowBlur = 9 * unit;
    flower(c, p.x, p.y, (28 + i * 3) * unit, ['#e8a29c', '#c7b4d6', '#f1d2c1'][i % 3], stream(fixture.seed, `bloom:${i}`), open); c.restore();
    // Canonical Anchor primitive: a small square and dot, at the growth node.
    c.strokeStyle = '#f8f4dc'; c.lineWidth = .7; c.strokeRect(p.x - 2, p.y - 2, 4, 4);
    c.fillStyle = '#f8f4dc'; c.beginPath(); c.arc(p.x + 6, p.y, 1.2, 0, tau); c.fill();
  }
  c.restore();
}
