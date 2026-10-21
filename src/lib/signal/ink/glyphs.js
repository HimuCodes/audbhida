// Canonical glyph construction geometry comes from the site's single source of
// truth; this port keeps the study's paintGlyph unchanged on top of it.
import { canonicalGlyphs } from '../glyph-source.ts';

// Exact canonical construction geometry above, shared with every Audbhida view.
export function paintGlyph(ctx, kind, x, y, size = 30, opacity = .45, color = '#5f5d56') {
  const glyph = canonicalGlyphs[kind];
  if (!glyph) return;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 144, size / 144);
  ctx.globalAlpha *= opacity;
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of glyph) {
    ctx.save();
    ctx.globalAlpha *= p.opacity ?? 1;
    ctx.beginPath();
    if (p.shape === 'rect') ctx.rect(p.x, p.y, p.width, p.height);
    if (p.shape === 'circle') ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
    if (p.shape === 'path') {
      const path = new Path2D(p.d);
      p.fill ? ctx.fill(path) : ctx.stroke(path);
    } else p.fill ? ctx.fill() : ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
