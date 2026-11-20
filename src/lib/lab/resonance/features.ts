import { PlateResponse } from './resonators.ts';
import { SongForms } from './forms.ts';
/** Artistic band-to-mode mapping. These are not a real plate's eigenfrequencies. */
export const BANDS = [[20, 120], [120, 300], [300, 800], [800, 2000], [2000, 5000], [5000, 12000]] as const;
export const BAND_NAMES = ['deep bass', 'bass', 'low mids', 'upper mids', 'presence', 'air'];
const clamp = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
const follow = (a: number, b: number, dt: number, time: number) => a + (b - a) * (1 - Math.exp(-dt / time));
export type SongDrive = { weights: Float32Array; dominantBand: number; strength: number; agitation: number; rms: number; onset: number; vibration: { bass: number; treble: number } };

/** Pure, bounded response with explicit attack/release and shape memory. */
export class SongResponse {
  private readonly forms = new SongForms();
  private readonly plate = new PlateResponse();
  readonly weights = new Float32Array([0, 1, 0, 0, 0, 0]);
  private previous = new Float32Array(6);
  private primed = false;
  private level = 0;
  private bass = 0;
  private air = 0;
  private pulse = 0;
  settle() { this.forms.settle(); this.mix(); }
  private mix() { for (let i = 0; i < 6; i++) this.weights[i] = this.forms.weights[i] * .55 + this.plate.weights[i] * .45; }
  resetTransient() { this.previous.fill(0); this.primed = false; this.pulse = 0; this.forms.resetTransient(); this.plate.reset(); }
  reset() { this.resetTransient(); this.level = this.bass = this.air = 0; this.forms.reset(); this.weights.set([0, 1, 0, 0, 0, 0]); }
  update(spectrum: Float32Array, waveform: Float32Array, sampleRate: number, dt: number, response = 1): SongDrive {
    dt = Math.max(0, Math.min(.1, dt));
    let square = 0;
    for (const sample of waveform) square += Number.isFinite(sample) ? sample * sample : 0;
    const rms = Math.sqrt(square / Math.max(1, waveform.length));
    const energy = new Float32Array(6);
    let brightnessSum = 0, amplitudeSum = 0;
    const binHz = sampleRate / (spectrum.length * 2);
    for (let band = 0; band < 6; band++) {
      const [lo, hi] = BANDS[band];
      for (let i = Math.max(1, Math.ceil(lo / binHz)); i < Math.min(spectrum.length, Math.ceil(hi / binHz)); i++) {
        const db = spectrum[i];
        if (Number.isFinite(db)) energy[band] += 10 ** (Math.min(0, db) / 10);
      }
      energy[band] = Math.sqrt(energy[band]);
    }
    for (let i = 1; i < spectrum.length; i++) {
      const hz = i * binHz, db = spectrum[i];
      if (hz < 20 || hz > 12000 || !Number.isFinite(db)) continue;
      const amplitude = 10 ** (Math.min(0, db) / 20);
      amplitudeSum += amplitude;
      brightnessSum += amplitude * clamp(Math.log(hz / 20) / Math.log(600));
    }
    let sum = 0, flux = 0;
    for (let i = 0; i < 6; i++) { sum += energy[i]; flux += Math.max(0, energy[i] - this.previous[i]); }
    const audible = rms > .002 && sum > 1e-7;
    const level = audible ? clamp(Math.sqrt(rms / .18)) : 0;
    const track = (old: number, value: number) => follow(old, value, dt, value > old ? .04 : .25);
    this.level = track(this.level, level);
    this.bass = track(this.bass, audible ? (energy[0] + energy[1]) / sum : 0);
    this.air = track(this.air, audible ? (energy[4] + energy[5]) / sum : 0);
    const onset = audible && this.primed ? clamp(flux / Math.max(.03, sum) * 1.8) : 0;
    this.pulse = Math.max(onset, this.pulse * Math.exp(-dt / .16));
    let dominantBand = 0;
    const bands = new Float32Array(6);
    for (let i = 0; i < 6; i++) {
      bands[i] = audible ? energy[i] / sum : 0;
      if (energy[i] > energy[dominantBand]) dominantBand = i;
    }
    const release = this.forms.update({ bands, brightness: brightnessSum / Math.max(1e-9, amplitudeSum),
      level, onset, audible }, dt);
    const vibration = this.plate.update(spectrum, sampleRate, dt, audible, level);
    if (audible) this.mix();
    this.previous.set(energy); this.primed = audible;
    const gain = Math.max(0, Math.min(2, response));
    return { weights: this.weights, dominantBand, strength: clamp((this.level * .35 + vibration.ringing * .65) * (.55 + this.bass * .45) * gain),
      agitation: clamp((this.air * .07 + this.pulse * .18 + release * .8) * this.level * gain), rms, onset: this.pulse, vibration };
  }
}
