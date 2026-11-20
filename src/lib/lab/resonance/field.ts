import { MODES, modeField } from './model.ts';
export interface SandField { sample(x: number, y: number): { value: number; dx: number; dy: number } }
/** Fixed caches avoid evaluating six trigonometric modes for every grain. */
export class SongField implements SandField {
  private readonly size = 129;
  private readonly layers: Float32Array[];
  private readonly blended = new Float32Array(129 * 129 * 3);
  private readonly weights = new Float32Array(6).fill(-1);
  private readonly point = { value: 0, dx: 0, dy: 0 };
  constructor() {
    this.layers = MODES.map(mode => {
      const data = new Float32Array(this.blended.length);
      for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) {
        const f = modeField(x / 128, y / 128, mode.m, mode.n, mode.sign), i = (y * this.size + x) * 3;
        data[i] = f.value; data[i + 1] = f.dx; data[i + 2] = f.dy;
      }
      return data;
    });
    this.blend(new Float32Array([0, 1, 0, 0, 0, 0]));
  }
  blend(input: ArrayLike<number>) {
    if (this.weights.every((w, i) => w === input[i])) return;
    let total = 0;
    for (let i = 0; i < 6; i++) total += Math.max(0, Number.isFinite(input[i]) ? input[i] : 0);
    if (!total) return;
    for (let i = 0; i < 6; i++) this.weights[i] = Math.max(0, Number.isFinite(input[i]) ? input[i] : 0) / total;
    this.blended.fill(0);
    for (let mode = 0; mode < 6; mode++) {
      const data = this.layers[mode], weight = this.weights[mode];
      if (weight < 1e-6) continue;
      for (let i = 0; i < data.length; i++) this.blended[i] += data[i] * weight;
    }
  }
  sample(x: number, y: number) {
    const px = Math.max(0, Math.min(128, x * 128)), py = Math.max(0, Math.min(128, y * 128));
    const ix = Math.min(127, Math.floor(px)), iy = Math.min(127, Math.floor(py)), tx = px - ix, ty = py - iy;
    const i = (iy * this.size + ix) * 3;
    for (let channel = 0; channel < 3; channel++) {
      const a = this.blended[i + channel] * (1 - tx) + this.blended[i + 3 + channel] * tx;
      const b = this.blended[i + this.size * 3 + channel] * (1 - tx) + this.blended[i + this.size * 3 + 3 + channel] * tx;
      const value = a * (1 - ty) + b * ty;
      if (channel === 0) this.point.value = value;
      else if (channel === 1) this.point.dx = value;
      else this.point.dy = value;
    }
    return this.point;
  }
}
