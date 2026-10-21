import {stream} from './prng.ts';
import type {GardenState} from './garden.ts';
import type {ScenePalette} from './palettes.ts';
import {clamp, ease, maturity, type Point, type Project, type VisualScene} from './scene-director.ts';

const tau = Math.PI * 2;
function cable(a: Point, b: Point, bend: number, t: number) {
  const u = 1 - t, c1 = {x: a.x + (b.x - a.x) * .1 + bend, y: a.y + (b.y - a.y) * .5}, c2 = {x: b.x - (b.x - a.x) * .1 - bend, y: b.y - (b.y - a.y) * .5};
  return {x: u ** 3 * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * b.x, y: u ** 3 * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * b.y, c1, c2};
}
export function drawPatch(ctx: CanvasRenderingContext2D, garden: GardenState, scene: VisualScene, palette: ScenePalette, at: number, width: number, height: number, project: Project, preview: boolean, reduced: boolean) {
  const grown = maturity(scene, at), blueprint = scene.plan.kind === 'botanical-blueprint';
  const ports = scene.plan.ports.map(p => ({x: p.x * width, y: p.y * height}));
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = palette.signal;
  if (blueprint && grown > .02) {
    const cx = scene.plan.focus.x * width, cy = .54 * height, radius = Math.min(width, height) * .31;
    ctx.globalAlpha = grown * .27; ctx.lineWidth = .65;
    ctx.beginPath(); ctx.arc(cx, cy, radius, -.85, Math.PI * .92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - radius * 1.35, cy + radius * .5); ctx.lineTo(cx + radius * 1.12, cy + radius * .5);
    ctx.moveTo(cx - radius * .75, cy - radius * 1.2); ctx.lineTo(cx - radius * .75, cy + radius * 1.25); ctx.stroke();
    for (let i = 0; i < 11; i++) {const x = cx - radius + i * radius * .2; ctx.beginPath(); ctx.moveTo(x, cy + radius * .5 - 3); ctx.lineTo(x, cy + radius * .5 + (i % 5 ? 3 : 8)); ctx.stroke();}
    // Orthogonal drafting paths have a separate precision from the curved living material.
    ctx.beginPath(); ctx.moveTo(cx + radius * .38, cy - radius * .8); ctx.lineTo(cx + radius * 1.1, cy - radius * .8); ctx.lineTo(cx + radius * 1.1, cy + radius * .1); ctx.lineTo(cx + radius * .55, cy + radius * .1); ctx.stroke();
  }
  for (const [i, p] of ports.entries()) {
    const reveal = ease((at - i * 1.8) / 8); if (!reveal || preview && i > 3) continue;
    ctx.globalAlpha = reveal * (blueprint ? .48 : .7); ctx.lineWidth = .8;
    ctx.beginPath();
    if (i % 3 === 0) ctx.rect(p.x - 3, p.y - 3, 6, 6);
    else if (i % 3 === 1) ctx.arc(p.x, p.y, 3, 0, tau);
    else {ctx.moveTo(p.x - 4, p.y); ctx.lineTo(p.x + 4, p.y); ctx.moveTo(p.x, p.y - 4); ctx.lineTo(p.x, p.y + 4);}
    ctx.stroke();
    if (i % 3 === 0 && grown > .3) {
      ctx.globalAlpha *= .65; ctx.beginPath(); ctx.moveTo(p.x + 8, p.y); ctx.lineTo(p.x + 26, p.y); ctx.moveTo(p.x + 26, p.y - 2); ctx.lineTo(p.x + 26, p.y + 2); ctx.stroke();
    }
  }
  const live = scene.marks.filter(mark => at >= mark.born && at - mark.born < mark.life);
  for (const mark of live.filter(mark => ['pulse', 'packet', 'relay', 'anchor', 'body', 'hold'].includes(mark.kind)).slice(-(preview ? 3 : 7))) {
    const age = at - mark.born, alpha = ease(age / .5) * clamp((mark.life - age) / 1.8), a = ports[mark.from];
    const attached = project(garden.nodes[mark.node] ?? garden.nodes[0]), b = mark.kind === 'relay' ? ports[mark.to] : attached;
    const bend = (mark.shape - .5) * width * .32, path = cable(a, b, bend, 1);
    ctx.globalAlpha = alpha * (blueprint ? .4 : .72); ctx.lineWidth = mark.kind === 'hold' ? 1.5 : .7;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.bezierCurveTo(path.c1.x, path.c1.y, path.c2.x, path.c2.y, b.x, b.y); ctx.stroke();
    if (mark.kind === 'pulse' || mark.kind === 'packet') {
      for (let i = 0; i < (mark.kind === 'packet' ? 4 : 1); i++) {
        const p = cable(a, b, bend, reduced ? 1 : clamp(age / 1.9 - i * .09)); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(p.x, p.y, i ? 1.3 : 2.4, 0, tau); ctx.fill();
      }
    }
  }
  // Each mark belongs to a semantic Vector/Noise event, and has a bounded lifetime.
  const gestures = live.filter(mark => mark.kind === 'vector' || mark.kind === 'noise').slice(-(blueprint ? 1 : preview ? 2 : 4));
  for (const mark of gestures) {
    if (blueprint && mark.kind === 'noise') continue;
    const r = stream(scene.plan.seed, 'gesture-curve', mark.id), p = project(garden.nodes[mark.node] ?? garden.nodes[0]);
    const size = Math.min(width, height) * (.13 + r() * .18) * (blueprint ? .65 : 1), angle = -1 + r() * 2;
    const age = at - mark.born, reveal = reduced ? 1 : ease(age / 1.2), fade = clamp((mark.life - age) / 4);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(angle); ctx.strokeStyle = palette.signal; ctx.lineWidth = 1.1;
    for (let stroke = 0; stroke < (preview ? 2 : 3); stroke++) {
      ctx.globalAlpha = fade * (.35 + r() * .35) * (.3 + grown * .7); ctx.beginPath(); ctx.moveTo(-size * .42, size * .55);
      for (let loop = 0; loop < 3; loop++) {
        const sign = loop % 2 ? -1 : 1, jitter = (r() - .5) * size * .06;
        ctx.bezierCurveTo(sign * size * (.8 + r() * .5), -size * (.4 + r()), -sign * size * (.5 + r() * .5), -size * (.6 + r()), jitter + sign * size * .2, size * (.4 - loop * .12));
      }
      const length = size * 7; ctx.setLineDash([length * reveal, length]); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
