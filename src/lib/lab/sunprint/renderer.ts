import { density, WIDTH, HEIGHT, type Pose } from './model.ts';
import { opacity, type Botanical } from './botanical.ts';

function surface(w = WIDTH, h = HEIGHT, read = false) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: read });
  if (!ctx) throw new Error('Canvas2D unavailable');
  return { canvas, ctx };
}
export class Renderer {
  private atlas = new Image();
  private transmission: HTMLCanvasElement | null = null;
  private plants: Botanical[] = [];
  async load() {
    this.atlas.src = `/lab-assets/botanical-atlas.png`; await this.atlas.decode();
    const w = this.atlas.naturalWidth, h = this.atlas.naturalHeight;
    const mask = surface(w, h, true); mask.ctx.drawImage(this.atlas, 0, 0);
    const image = mask.ctx.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, d = image.data;
      const kind = (y >= h / 2 ? 2 : 0) + (x >= w / 2 ? 1 : 0);
      d[i + 3] *= opacity(kind, d[i], d[i + 1], d[i + 2]);
      d[i] = d[i + 1] = d[i + 2] = 0;
    }
    mask.ctx.putImageData(image, 0, 0); this.transmission = mask.canvas;
  }
  setPlants(plants: Botanical[]) { this.plants = plants; }
  private specimen(ctx: CanvasRenderingContext2D, p: Botanical, mask = false) {
    const w = this.atlas.naturalWidth / 2, h = this.atlas.naturalHeight / 2;
    ctx.translate(p.x, p.y); ctx.rotate(p.angle * Math.PI / 180); ctx.scale(p.scale, p.scale);
    ctx.drawImage(mask ? this.transmission! : this.atlas, p.kind % 2 * w, Math.floor(p.kind / 2) * h, w, h, -210, -210, 420, 420);
  }
  private readonly mask = surface(WIDTH, HEIGHT, true);
  private readonly material = surface();
  private readonly image = this.material.ctx.createImageData(WIDTH, HEIGHT);
  private readonly alpha = new Uint8ClampedArray(WIDTH * HEIGHT);
  private readonly grain = new Float32Array(WIDTH * HEIGHT);
  private readonly coating = new Float32Array(WIDTH * HEIGHT);
  private readonly lookup = Float32Array.from({ length: 12001 }, (_, i) => density(i / 100));
  private maskKey = '';
  private readonly ctx: CanvasRenderingContext2D;
  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas2D unavailable');
    this.ctx = ctx;
    let seed = 28102026;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const i = y * WIDTH + x;
      this.grain[i] = (random() - .5) * 5 + Math.sin(x * 2.4 + y * .6) * .6;
      const left = 33 + Math.sin(y * .035) * 2 + Math.sin(y * .19) * 1.5;
      const right = WIDTH - 34 + Math.sin(y * .047) * 2.5;
      const top = 37 + Math.sin(x * .042) * 2 + Math.sin(x * .14) * 1.3;
      const bottom = HEIGHT - 37 + Math.sin(x * .032) * 2;
      const edge = Math.min(x - left, right - x, y - top, bottom - y);
      this.coating[i] = Math.max(0, Math.min(1, (edge + random() * 2) / 4)) * (.97 + .03 * Math.sin(x * .012 + Math.sin(y * .006)));
    }
  }
  maskAt = (pose: Pose) => {
    const plants = this.plants.map(p => p.id === this.selected ? { ...p, ...pose } : p);
    const key = JSON.stringify(plants);
    if (key !== this.maskKey) {
      const { ctx } = this.mask;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      for (const p of plants) {
        ctx.save();
        ctx.filter = p.lift ? `blur(${p.lift * 7}px)` : 'none';
        this.specimen(ctx, { ...p, x: p.x + p.lift * 10, y: p.y + p.lift * 14 }, true); ctx.restore();
      }
      const data = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
      for (let i = 0; i < this.alpha.length; i++) this.alpha[i] = data[i * 4 + 3];
      this.maskKey = key;
    }
    return this.alpha;
  };
  selected = 1;
  hitPlant(x: number, y: number) {
    return [...this.plants].reverse().find(p => {
      const a = -p.angle * Math.PI / 180, dx = x - p.x, dy = y - p.y;
      return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < 190 * p.scale && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < 205 * p.scale;
    });
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(rect.width * scale));
    this.canvas.height = Math.max(1, Math.round(rect.height * scale));
  }
  paint(dose: Float32Array, development = 0, settling = 1) {
    const pixels = this.image.data;
    for (let y = 0; y < HEIGHT; y++) {
      const wash = development >= 1 ? 1 : Math.max(0, Math.min(1, (development * 1.2 - y / HEIGHT + .04) * 12));
      for (let x = 0; x < WIDTH; x++) {
        const i = y * WIDTH + x, p = i * 4;
        const d = this.lookup[Math.min(12000, Math.round(dose[i] * 100))];
        const coat = this.coating[i], grain = this.grain[i];
        // Olive sensitizer drifts toward slate; wash develops a Prussian blue.
        pixels[p] = 244 + ((174 - d * 83) * (1 - wash) + (242 - d * 224) * wash - 244) * coat + grain;
        pixels[p + 1] = 240 + ((182 - d * 66) * (1 - wash) + (239 - d * (184 + settling * 8)) * wash - 240) * coat + grain;
        pixels[p + 2] = 225 + ((138 - d * 20) * (1 - wash) + (222 - d * (122 + settling * 8)) * wash - 225) * coat + grain;
        pixels[p + 3] = 255;
      }
    }
    this.material.ctx.putImageData(this.image, 0, 0);
  }
  draw(pose: Pose | null) {
    const ctx = this.ctx;
    ctx.setTransform(this.canvas.width / WIDTH, 0, 0, this.canvas.height / HEIGHT, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(this.material.canvas, 0, 0);
    if (!pose) return;
    for (const p of this.plants) {
      ctx.save(); ctx.shadowColor = 'rgba(22, 30, 15, .35)';
      ctx.shadowBlur = 3 + p.lift * 12; ctx.shadowOffsetX = 2 + p.lift * 10; ctx.shadowOffsetY = 3 + p.lift * 14;
      this.specimen(ctx, p); ctx.restore();
    }
  }
  async download(dose: Float32Array) {
    this.paint(dose, 1, 1);
    const output = surface(WIDTH * 2, HEIGHT * 2);
    output.ctx.drawImage(this.material.canvas, 0, 0, WIDTH * 2, HEIGHT * 2);
    const blob = await new Promise<Blob | null>(resolve => output.canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not create your print. Please try again.');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = 'sunprint-study-002.png'; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
