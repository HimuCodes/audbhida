import {stream} from './prng.ts';
import type {GardenState} from './garden.ts';
import type {ScenePalette} from './palettes.ts';
import {clamp, ease, maturity, type Project, type VisualScene} from './scene-director.ts';

/** Two bounded snapshots, sampled by musical-time buckets. No full-screen recursive feedback. */
export function createOptics(seed: string) {
  const current = document.createElement('canvas'), delayed = document.createElement('canvas'), grain = document.createElement('canvas');
  grain.width = grain.height = 128;
  const noise = grain.getContext('2d')!, r = stream(seed, 'optical-grain');
  for (let i = 0; i < 1600; i++) {noise.fillStyle = r() < .5 ? '#ffffff' : '#123e38'; noise.globalAlpha = r() * .11; noise.fillRect(Math.floor(r() * 128), Math.floor(r() * 128), 1, 1);}
  let last = -Infinity;
  return {
    draw(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, garden: GardenState, scene: VisualScene, palette: ScenePalette, at: number, width: number, height: number, project: Project, preview: boolean, reduced: boolean) {
      const w = Math.min(preview ? 180 : 512, Math.round(width)), h = Math.min(320, Math.round(height * w / width)), tick = Math.floor(at * 5), grown = maturity(scene, at);
      if (last !== tick || current.width !== w || current.height !== h) {
        if (current.width === w && current.height === h) {delayed.width = w; delayed.height = h; delayed.getContext('2d')!.drawImage(current, 0, 0);}
        current.width = w; current.height = h; current.getContext('2d')!.drawImage(canvas, 0, 0, w, h); last = tick;
      }
      ctx.save();
      if (!preview && grown > .1 && scene.plan.kind !== 'meadow-signal') {
        const x = (width < 650 ? .5 : scene.plan.focus.x) * width, y = height * .36, len = height * .39;
        const ribbon = new Path2D(); ribbon.moveTo(x - width * .08, y - len * .3);
        ribbon.bezierCurveTo(x + width * .13, y + len * .2, x - width * .17, y + len * .7, x + width * .03, y + len);
        ribbon.bezierCurveTo(x - width * .13, y + len * .65, x + width * .17, y + len * .18, x - width * .06, y - len * .3); ribbon.closePath();
        ctx.save(); ctx.clip(ribbon); ctx.globalAlpha = grown * .75;
        ctx.drawImage(reduced || !delayed.width ? current : delayed, 4, -2, width * .99, height * .99);
        const shine = ctx.createLinearGradient(x - width * .08, y, x + width * .12, y + len); shine.addColorStop(0, '#ffffff02'); shine.addColorStop(.45, '#ffffff24'); shine.addColorStop(.5, '#ffffff80'); shine.addColorStop(.55, '#ffffff04'); shine.addColorStop(1, '#ffffff18');
        ctx.fillStyle = shine; ctx.fill(ribbon); ctx.restore();
        ctx.globalAlpha = grown * .4; ctx.strokeStyle = palette.light; ctx.lineWidth = 1; ctx.stroke(ribbon);
      }
      for (const [i, pane] of scene.panes.filter(pane => at >= pane.born && at - pane.born < pane.life).slice(-(preview ? 1 : width < 650 ? 2 : 3)).entries()) {
        const r = stream(seed, 'crop-pane', pane.id), node = project(garden.nodes[pane.node]), size = Math.min(width, height);
        const pw = size * (.12 + r() * .08), ph = size * (.15 + r() * .14), side = i % 2 ? -1 : 1;
        const x = clamp(scene.plan.focus.x + side * (.14 + r() * .06), .08, .8) * width, y = (.24 + i * .2 + r() * .08) * height;
        const age = at - pane.born, open = reduced ? 1 : ease(age / 1.4), fade = clamp((pane.life - age) / 4);
        const sx = clamp(node.x / width - pw / width / 2, 0, 1 - pw / width) * w, sy = clamp(node.y / height - ph / height / 2, 0, 1 - ph / height) * h;
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, pw * open, ph); ctx.clip(); ctx.globalAlpha = fade * .94;
        ctx.drawImage(pane.kind === 'echo' && !reduced && delayed.width ? delayed : current, sx, sy, pw / width * w, ph / height * h, x - 5, y, pw * 1.06, ph);
        ctx.restore(); ctx.globalAlpha = fade * .55; ctx.strokeStyle = palette.signal; ctx.lineWidth = .7;
        ctx.beginPath(); for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + pw, y + ph, -1, -1]]) {ctx.moveTo(cx, cy + dy * 10); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx * 10, cy);} ctx.stroke();
      }
      if (!preview && grown > .1) {
        const pattern = ctx.createPattern(grain, 'repeat'); if (pattern) {ctx.globalAlpha = .35; ctx.fillStyle = pattern; ctx.fillRect(0, 0, width, height);}
      }
      // Short local optical displacement belongs to an Error event; reduced motion skips it.
      const error = scene.marks.findLast(mark => mark.kind === 'error' && at >= mark.born && at - mark.born < .25);
      if (error && !reduced) {const p = project(garden.nodes[error.node]); ctx.globalAlpha = .65; ctx.drawImage(current, clamp(p.x / width * w - 20, 0, w - 40), clamp(p.y / height * h - 4, 0, h - 8), 40, 8, p.x - 38, p.y - 12, 80, 24);}
      ctx.restore();
    },
  };
}
