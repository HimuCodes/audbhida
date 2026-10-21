import {hash, stream} from './prng.ts';
import type {GardenState} from './garden.ts';
import type {Flower} from './bloom.ts';
import type {ScenePalette} from './palettes.ts';
import {ease, maturity, type Point, type Project, type VisualScene} from './scene-director.ts';

const tau = Math.PI * 2;
/** Slow botanical unfurling/optical blur is cached; precise signal geometry stays full resolution. */
export function createBotanicalMaterial() {
  const buffer = document.createElement('canvas'); let last = -Infinity, events = -1;
  return {draw(ctx: CanvasRenderingContext2D, garden: GardenState, scene: VisualScene, palette: ScenePalette, at: number, width: number, height: number, project: Project, preview: boolean, reduced: boolean) {
    const scale = Math.min(1, (preview ? 360 : 960) / width, 720 / height), w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale)), tick = Math.floor(at * (preview ? 4 : 5));
    if (tick !== last || buffer.width !== w || buffer.height !== h || reduced && events !== scene.events) {
      last = tick; events = scene.events; buffer.width = w; buffer.height = h; const c = buffer.getContext('2d')!;
      c.scale(w / width, h / height); drawBotanical(c, garden, scene, palette, at, width, height, project, preview);
    }
    ctx.drawImage(buffer, 0, 0, width, height);
  }};
}
function leaf(ctx: CanvasRenderingContext2D, point: Point, length: number, breadth: number, angle: number, palette: ScenePalette, variation: number, alpha: number) {
  ctx.save(); ctx.translate(point.x, point.y); ctx.rotate(angle); ctx.globalAlpha = alpha;
  const shape = new Path2D(); shape.moveTo(0, 0);
  shape.bezierCurveTo(length * .22, -breadth * .7, length * .7, -breadth * (1.1 + variation * .3), length, -length * .06);
  shape.bezierCurveTo(length * .71, breadth * .4, length * .19, breadth * .78, 0, 0);
  const g = ctx.createLinearGradient(length * .2, -breadth, length * .65, breadth);
  g.addColorStop(0, palette.leafLight); g.addColorStop(.38, palette.leaf); g.addColorStop(.77, palette.leaf); g.addColorStop(1, palette.mint);
  ctx.fillStyle = g; ctx.fill(shape);
  ctx.save(); ctx.clip(shape);
  const light = ctx.createRadialGradient(length * .48, -breadth * .42, 0, length * .45, 0, length * .65);
  light.addColorStop(0, '#eff6c66b'); light.addColorStop(.6, '#eff6c600');
  ctx.fillStyle = light; ctx.fillRect(0, -breadth * 2, length, breadth * 4);
  ctx.strokeStyle = palette.leafLight; ctx.lineWidth = .65; ctx.globalAlpha = alpha * .55;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(length * .5, -breadth * .12, length, -length * .06); ctx.stroke();
  for (let i = 1; i <= 6; i++) {
    const x = length * i / 8, bow = Math.sin(i / 8 * Math.PI);
    ctx.beginPath(); ctx.moveTo(x, -breadth * .08); ctx.quadraticCurveTo(x + length * .1, -breadth * .4 * bow, x + length * .15, -breadth * .7 * bow);
    ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + length * .04, breadth * .22 * bow, x + length * .13, breadth * .45 * bow); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = alpha * .45; ctx.strokeStyle = palette.light; ctx.lineWidth = .65; ctx.stroke(shape); ctx.restore();
}

export function drawBotanical(ctx: CanvasRenderingContext2D, garden: GardenState, scene: VisualScene, palette: ScenePalette, at: number, width: number, height: number, project: Project, preview: boolean) {
  const grown = maturity(scene, at), meadow = scene.plan.kind === 'meadow-signal';
  if (meadow) return drawMeadow(ctx, scene, palette, at, width, height, preview);
  const unit = Math.min(width / 1280, height / 900), targets = [180, 265, 355, 450, 540, 630, 730, 830];
  // Eight broad leaves use actual vascular attachment points. No decorative second plant graph.
  for (const [i, x] of targets.entries()) {
    const node = garden.nodes.filter(n => n.trunk && n.born <= at && n.x <= x).at(-1);
    if (!node || node.x < x - 80) continue;
    const r = stream(scene.plan.seed, 'botanical-leaf', i), unfurl = ease((at - 5 - i * 1.7) / 24) * Math.min(1, scene.body / 9);
    if (!unfurl) continue;
    const point = project(node), direction = i % 2 ? 1 : -1;
    const angle = direction > 0 ? -.5 - r() * .5 : -2.4 - r() * .5;
    const length = (125 + r() * 95) * unit * unfurl * (preview ? .8 : 1);
    const end = {x: point.x + Math.cos(angle) * length * .12, y: point.y + Math.sin(angle) * length * .12};
    ctx.save(); ctx.strokeStyle = palette.leaf; ctx.lineWidth = 2 * unit; ctx.globalAlpha = .8; ctx.beginPath(); ctx.moveTo(point.x, point.y); ctx.lineTo(end.x, end.y); ctx.stroke(); ctx.restore();
    leaf(ctx, end, length, length * (.2 + r() * .08), angle, palette, r(), .92);
  }
  // A few smaller leaves reveal the branching paths within the focal territory.
  const tips = garden.nodes.map((node, index) => ({node, index})).filter(({node, index}) => !node.trunk && node.x > 180 && node.born < at - 3 && hash(`${scene.plan.seed}:leaf:${index}`) % 37 === 0).slice(0, preview ? 5 : 14);
  for (const {node, index} of tips) {
    const r = stream(scene.plan.seed, 'botanical-tip', index), point = project(node);
    leaf(ctx, point, (35 + r() * 50) * unit * (.2 + grown * .8), (11 + r() * 12) * unit, -Math.PI / 2 + (r() - .5) * 2.5, palette, r(), .35 + grown * .45);
  }
}

function drawMeadow(ctx: CanvasRenderingContext2D, scene: VisualScene, palette: ScenePalette, at: number, width: number, height: number, preview: boolean) {
  const grown = maturity(scene, at), count = width < 650 || preview ? 10 : 18;
  ctx.save(); ctx.lineCap = 'round';
  for (const [index, grass] of scene.plan.grasses.slice(0, count).entries()) {
    const r = stream(scene.plan.seed, 'meadow-cluster', index), x = grass.x * width, y = grass.y * height, size = height * grass.height * (.2 + grown * .8);
    ctx.globalAlpha = grass.band === 0 ? .28 : grass.band === 1 ? .75 : .45;
    // Foreground stems stay broad and softly focused; midground carries exact small flowers.
    ctx.filter = !preview && grass.band === 2 ? 'blur(3px)' : 'none';
    const path = new Path2D(), blossoms: {x: number; y: number; blue: boolean}[] = [];
    const gradient = ctx.createLinearGradient(x, y, x, y - size); gradient.addColorStop(0, palette.leaf); gradient.addColorStop(1, grass.band === 0 ? palette.light : palette.leafLight);
    for (let blade = 0; blade < (preview ? 5 : 9); blade++) {
      const spread = (r() - .5) * size * .8, lift = size * (.5 + r() * .7), bend = grass.bend * width * (.2 + grown * .8);
      path.moveTo(x + spread * .15, y); path.bezierCurveTo(x + spread * .3, y - lift * .3, x + spread + bend * .6, y - lift * .8, x + spread + bend, y - lift);
      if (blade % 4 === 0 && grown > .16) {
        blossoms.push({x: x + spread + bend, y: y - lift, blue: blade === 0});
      }
    }
    ctx.strokeStyle = gradient; ctx.lineWidth = grass.band === 2 ? 2.8 : 1.1; ctx.stroke(path); ctx.filter = 'none';
    if (grass.band !== 2) for (const {x: px, y: py, blue} of blossoms) {
      ctx.fillStyle = blue ? palette.focal : palette.light; ctx.beginPath();
      for (let petal = 0; petal < 5; petal++) {const a = petal / 5 * tau; ctx.moveTo(px + Math.cos(a) * 2.8, py + Math.sin(a) * 2.8); ctx.ellipse(px + Math.cos(a) * 2.8, py + Math.sin(a) * 2.8, 1.9, 3, a + Math.PI / 2, 0, tau);} ctx.fill();
      ctx.fillStyle = palette.amber; ctx.beginPath(); ctx.arc(px, py, 1.3, 0, tau); ctx.fill();
    }
  }
  ctx.restore();
}

/** Appearance varies; eligibility, birth, count, node and recurrence stay in bloom.ts. */
export function drawFlowers(ctx: CanvasRenderingContext2D, flowers: Flower[], garden: GardenState, scene: VisualScene, palette: ScenePalette, at: number, width: number, height: number, project: Project, preview: boolean, reduced: boolean) {
  const unit = Math.min(width / 1280, height / 900);
  for (const [index, flower] of flowers.entries()) {
    const open = reduced ? 1 : ease((at - flower.born) / 5); if (!open) continue;
    const point = project(garden.nodes[flower.node]), r = stream(scene.plan.seed, 'bloom-material', index);
    const sky = scene.plan.kind === 'sky-bloom', blueprint = scene.plan.kind === 'botanical-blueprint';
    const radius = (sky ? 105 : blueprint ? 83 : 49) * unit * open * (preview ? .65 : 1), petals = sky ? 7 : blueprint ? 5 : 12;
    ctx.save(); ctx.translate(point.x, point.y); ctx.rotate(flower.angle); ctx.globalAlpha = .97;
    for (let i = 0; i < petals; i++) {
      ctx.save(); ctx.rotate(i / petals * tau + r() * .15);
      const length = radius * (.8 + r() * .2), breadth = radius * (sky ? .65 : .48);
      const path = new Path2D(); path.moveTo(0, 0);
      path.bezierCurveTo(-breadth * .6, -length * .25, -breadth, -length * .82, -breadth * .3, -length);
      path.bezierCurveTo(breadth * .25, -length * 1.1, breadth * .8, -length * .8, breadth * .48, -length * .48);
      path.quadraticCurveTo(breadth * .18, -length * .06, 0, 0);
      const g = ctx.createRadialGradient(0, -length * .52, 1, 0, -length * .18, length);
      g.addColorStop(0, sky ? '#ff8b78' : palette.light); g.addColorStop(.5, sky ? palette.focal : palette.light); g.addColorStop(1, sky ? '#9d263d' : palette.mint);
      ctx.fillStyle = g; ctx.fill(path); ctx.strokeStyle = sky ? '#ffd1a0' : palette.leaf; ctx.lineWidth = .55; ctx.globalAlpha = .85; ctx.stroke(path);
      // Seeded petal veins read as tactile matter, rather than another wire flower.
      ctx.save(); ctx.clip(path); ctx.globalAlpha = .2; ctx.beginPath();
      for (let v = 0; v < 5; v++) {ctx.moveTo(0, 0); ctx.quadraticCurveTo((v - 2) * breadth * .35, -length * .5, (v - 2) * breadth * .3, -length);}
      ctx.stroke(); ctx.restore(); ctx.restore();
    }
    ctx.fillStyle = sky ? '#693a3a' : palette.amber; ctx.beginPath(); ctx.arc(0, 0, radius * .1, 0, tau); ctx.fill();
    ctx.strokeStyle = palette.light; ctx.lineWidth = .75;
    for (let i = 0; i < 16; i++) {const a = i / 16 * tau, length = radius * (.1 + r() * .18); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * length, Math.sin(a) * length); ctx.stroke(); ctx.beginPath(); ctx.arc(Math.cos(a) * length, Math.sin(a) * length, 1.3, 0, tau); ctx.fillStyle = palette.amber; ctx.fill();}
    ctx.restore();
  }
}
