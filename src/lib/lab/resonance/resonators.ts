/** Illustrative modal envelope bank, not measured eigenfrequencies of this plate.
 * Lorentzian frequency responses are cached per FFT layout. Only six envelope
 * values advance per step; no audio-frequency oscillation is integrated. */
export const RESONANCES = [65, 180, 500, 1400, 3500, 7000] as const;
const RELEASE = [.55, .45, .34, .25, .18, .12];
export class PlateResponse {
  readonly amplitudes = new Float32Array(6);
  readonly weights = new Float32Array([0, 1, 0, 0, 0, 0]);
  private kernels: Float32Array[] = [];
  private readonly energy = new Float64Array(6);
  private rate = 0;
  private bins = 0;
  reset() { this.amplitudes.fill(0); this.weights.set([0, 1, 0, 0, 0, 0]); }
  update(spectrum: Float32Array, sampleRate: number, dt: number, audible: boolean, level: number) {
    if (this.rate !== sampleRate || this.bins !== spectrum.length) {
      this.rate = sampleRate; this.bins = spectrum.length;
      this.kernels = RESONANCES.map((frequency, mode) => Float32Array.from(spectrum, (_, i) => {
        const hz = i * sampleRate / (spectrum.length * 2);
        const detuning = 2 * (1.6 + mode * .45) * (hz - frequency) / frequency;
        return hz >= 20 && hz <= 12000 ? 1 / (1 + detuning * detuning) : 0;
      }));
    }
    this.energy.fill(0);
    if (audible) for (let i = 1; i < spectrum.length; i++) {
      if (!Number.isFinite(spectrum[i])) continue;
      const power = 10 ** (Math.min(0, spectrum[i]) / 10);
      for (let mode = 0; mode < 6; mode++) this.energy[mode] += power * this.kernels[mode][i];
    }
    let total = 0;
    for (let i = 0; i < 6; i++) { this.energy[i] = Math.sqrt(this.energy[i]); total += this.energy[i]; }
    let ringing = 0;
    for (let i = 0; i < 6; i++) {
      const target = total > 0 ? this.energy[i] / total * level : 0;
      const time = target > this.amplitudes[i] ? .04 : RELEASE[i];
      this.amplitudes[i] += (target - this.amplitudes[i]) * (1 - Math.exp(-dt / time));
      ringing += this.amplitudes[i];
    }
    if (audible && ringing > 1e-7) for (let i = 0; i < 6; i++) this.weights[i] = this.amplitudes[i] / ringing;
    return { ringing: Math.min(1, ringing), bass: Math.min(1, (this.amplitudes[0] + this.amplitudes[1]) * 1.7),
      treble: Math.min(1, (this.amplitudes[4] + this.amplitudes[5]) * 1.7) };
  }
}
