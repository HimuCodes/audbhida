import type {ScenePalette} from './palettes.ts';
import {clamp, type VisualScene} from './scene-director.ts';

export function atmosphereSize(width: number, height: number, preview = false) {
  return {width: Math.min(preview ? 180 : 512, Math.max(96, Math.round(width * (preview ? .2 : .25)))), height: Math.min(320, Math.max(64, Math.round(height * .25)))};
}
export function createAtmosphere() {
  const buffer = document.createElement('canvas'); let last = -Infinity;
  return {
    draw(ctx: CanvasRenderingContext2D, width: number, height: number, scene: VisualScene, palette: ScenePalette, at: number, preview: boolean, reduced: boolean) {
      const {width: w, height: h} = atmosphereSize(width, height, preview), tick = Math.floor(at * (preview ? 5 : 10));
      if (tick !== last || buffer.width !== w || buffer.height !== h) {
        last = tick; buffer.width = w; buffer.height = h; const c = buffer.getContext('2d')!, kind = scene.plan.kind;
        const light = c.createLinearGradient(0, 0, kind === 'meadow-signal' ? 0 : w * .45, h);
        light.addColorStop(0, palette.sky); light.addColorStop(kind === 'meadow-signal' ? .53 : .8, palette.base); light.addColorStop(1, kind === 'meadow-signal' ? palette.ground : palette.light);
        c.fillStyle = light; c.fillRect(0, 0, w, h);
        if (kind !== 'botanical-blueprint') {
          // Uneven accumulations, rather than a row of outlined cloud icons.
          for (const [i, cloud] of scene.plan.cloud.entries()) {
            const travel = reduced ? 0 : Math.sin(tick / 10 * .035 + i) * .012;
            for (let j = 0; j < 4; j++) {
              const x = (cloud.x + travel + j * .045) * w, y = (cloud.y + Math.sin(i + j) * .06) * h, radius = w * (.12 + j * .015);
              const g = c.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, '#ffffffc0'); g.addColorStop(1, '#ffffff00');
              c.globalAlpha = (.17 + scene.air * .09) * (kind === 'meadow-signal' ? .8 : 1); c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
            }
          }
        }
        // A seed-local opening in the light keeps one side quiet.
        const x = (1 - scene.plan.focus.x) * w, y = h * .34, radius = w * .6;
        const g = c.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, palette.light); g.addColorStop(1, `${palette.light}00`);
        c.globalAlpha = kind === 'botanical-blueprint' ? .75 : .24; c.fillStyle = g; c.fillRect(0, 0, w, h);
        if (kind === 'meadow-signal') {
          for (const [i, grass] of scene.plan.grasses.entries()) {
            const x = grass.x * w, y = grass.y * h, radius = w * (.035 + (i % 3) * .018);
            const g = c.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, i % 3 ? palette.leafLight : palette.leaf); g.addColorStop(1, `${palette.leafLight}00`);
            c.globalAlpha = clamp((at - 5) / 45) * .55; c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
          }
        }
        c.globalAlpha = 1;
      }
      ctx.drawImage(buffer, 0, 0, width, height);
    },
  };
}
