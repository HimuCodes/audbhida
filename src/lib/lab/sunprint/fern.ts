import { WIDTH, HEIGHT, type Pose } from './model.ts';

// A compound blade: paired pinnae made of individually tapered pinnules.
// The exact same path supplies the botanical drawing and the occlusion mask.
export function fernGeometry() {
  const leaf = new Path2D();
  const veins = new Path2D();
  const stemX = (y: number) => 18 * Math.sin((y + 310) / 210);
  leaf.moveTo(-3, 340); leaf.bezierCurveTo(10, 160, -22, -100, 5, -340);
  leaf.quadraticCurveTo(11, -95, 8, 140); leaf.lineTo(1, 340); leaf.closePath();
  veins.moveTo(0, 340); veins.bezierCurveTo(12, 160, -17, -100, 7, -340);
  for (let row = 0; row < 24; row++) {
    const y = 240 - row * 24;
    const length = 169 * Math.pow(Math.sin((row + 3) / 28 * Math.PI), .9) * (1 - row / 90);
    for (const side of [-1, 1]) {
      const baseY = y + (side === 1 ? -8 : 0);
      const baseX = stemX(y) * .42;
      const tipX = baseX + side * length;
      const tipY = baseY - 67 - row * .7;
      const branch = (t: number) => ({ x: baseX + side * length * t, y: baseY + (tipY - baseY) * t - 10 * Math.sin(t * Math.PI) });
      leaf.moveTo(baseX, baseY + 1.7); leaf.quadraticCurveTo((baseX + tipX) / 2, (baseY + tipY) / 2 - 9, tipX, tipY);
      leaf.quadraticCurveTo((baseX + tipX) / 2, (baseY + tipY) / 2 - 6, baseX, baseY - 1.7); leaf.closePath();
      veins.moveTo(baseX, baseY); veins.quadraticCurveTo((baseX + tipX) / 2, (baseY + tipY) / 2 - 8, tipX, tipY);
      const count = Math.max(5, Math.floor(length / 11));
      for (let n = 1; n <= count; n++) {
        const t = n / (count + 1);
        const p = branch(t);
        const size = (9 + 15 * Math.sin(t * Math.PI)) * (1 - t * .65);
        for (const edge of [-1, 1]) {
          const tx = p.x + side * (size * .8 + 3);
          const ty = p.y + edge * size - 5;
          leaf.moveTo(p.x - side * 3, p.y);
          leaf.bezierCurveTo(p.x + side * 1, p.y + edge * size * .8, tx - side * 3, ty + edge * 3, tx, ty);
          leaf.bezierCurveTo(tx - side * 1, ty - edge * 5, p.x + side * 11, p.y - edge * 3, p.x + side * 3, p.y);
          leaf.closePath();
          veins.moveTo(p.x, p.y); veins.lineTo(tx - side * 2, ty);
        }
      }
    }
  }
  return { leaf, veins };
}
// Conservative bounds include every pinnule at all allowed rotations.
export function constrain(pose: Pose): Pose {
  const a = pose.angle * Math.PI / 180;
  const rx = Math.hypot(Math.cos(a) * 200, Math.sin(a) * 355);
  const ry = Math.hypot(Math.sin(a) * 200, Math.cos(a) * 355);
  return { ...pose, x: Math.max(rx + 12, Math.min(WIDTH - rx - 12, pose.x)), y: Math.max(ry + 12, Math.min(HEIGHT - ry - 12, pose.y)) };
}
export function transform(ctx: CanvasRenderingContext2D, pose: Pose) {
  ctx.translate(pose.x, pose.y); ctx.rotate(pose.angle * Math.PI / 180);
}
