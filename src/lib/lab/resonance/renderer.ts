import type { Sand } from './model.ts';
export class PlateRenderer {
  private ctx: CanvasRenderingContext2D;
  private metal = document.createElement('canvas');
  constructor(readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas2D unavailable'); this.ctx = ctx;
    this.metal.width = 900; this.metal.height = 900;
    const m = this.metal.getContext('2d')!; const img = m.createImageData(900, 900);
    let seed = 71;
    for (let y = 0; y < 900; y++) for (let x = 0; x < 900; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const edge = Math.hypot((x - 350) / 800, (y - 200) / 1000);
      const v = 43 - edge * 12 + (seed / 4294967296 - .5) * 8 + Math.sin(y * 2.1) * .8;
      const p = (y * 900 + x) * 4; img.data[p] = v; img.data[p + 1] = v + 3; img.data[p + 2] = v + 2; img.data[p + 3] = 255;
    }
    m.putImageData(img, 0, 0);
  }
  // Match high-density displays up to 2x; PNG export remains 1600 square.
  resize() { const size = Math.round(this.canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)); this.canvas.width = size; this.canvas.height = size; }
  draw(sand: Sand, touch: { x: number; y: number } | null = null, target = this.canvas) {
    const ctx = target === this.canvas ? this.ctx : target.getContext('2d')!;
    const size = target.width; ctx.setTransform(size / 900, 0, 0, size / 900, 0, 0); ctx.drawImage(this.metal, 0, 0);
    // Shadows stay on the plate while lifted grains leave a little separation.
    ctx.fillStyle = '#151b1880';
    for (let i = 0; i < sand.count; i++) {
      const size = .65 + ((i * 16807) % 1009) / 1009;
      ctx.fillRect(sand.x[i] * 876 + 14 + sand.height[i] * 90, sand.y[i] * 876 + 15 + sand.height[i] * 70, size, size * .8);
    }
    // Grain sizes and colours are stable; only the positions evolve.
    for (let shade = 0; shade < 4; shade++) {
      ctx.fillStyle = ['#b7b19a', '#dbd1b4', '#e8dfc7', '#a09b87'][shade];
      for (let i = shade; i < sand.count; i += 4) {
        const r = .65 + ((i * 16807) % 1009) / 1009;
        ctx.fillRect(sand.x[i] * 876 + 12, sand.y[i] * 876 + 12 - sand.height[i] * 250, r, r * (i % 2 ? 1.25 : .9));
      }
    }
    // The small mounting point is part of the apparatus, not the field solver.
    ctx.fillStyle = '#272c29'; ctx.beginPath(); ctx.arc(450, 450, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#777766'; ctx.lineWidth = .6; ctx.stroke();
    if (touch) { ctx.strokeStyle = '#d0c49670'; ctx.lineWidth = 1; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.arc(touch.x * 900, touch.y * 900, 48, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
  }
  async save(sand: Sand) {
    const output = document.createElement('canvas'); output.width = 1600; output.height = 1600; this.draw(sand, null, output);
    const blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not save the pattern. Please try again.');
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'resonance.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
}
