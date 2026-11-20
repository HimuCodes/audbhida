/** Musical form selection, independent of playback, rendering and particle state. */
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export interface MusicalShape {
  bands: Float32Array; brightness: number; level: number; onset: number; audible: boolean;
}
export class SongForms {
  readonly weights = new Float32Array([0, 1, 0, 0, 0, 0]);
  private readonly previous = new Float32Array(6);
  private readonly visits = new Uint16Array(6);
  private current = 1;
  private older = -1;
  private initialized = false;
  private age = 0;
  private evidence = 0;
  private refractory = 0;
  private brightness = 0;
  private level = 0;
  private release = 0;
  private serial = 0;
  settle() { for (let i = 0; i < 6; i++) this.weights[i] = i === this.current ? 1 : 0; }
  resetTransient() { this.initialized = false; this.evidence = 0; this.refractory = .25; this.release = 0; }
  reset() {
    this.weights.set([0, 1, 0, 0, 0, 0]); this.previous.fill(0); this.visits.fill(0);
    this.current = 1; this.older = -1; this.age = this.serial = 0; this.resetTransient();
  }
  update(input: MusicalShape, dt: number) {
    if (!input.audible) { this.release *= Math.exp(-dt / .35); return 0; }
    let dominant = 0, difference = 0;
    for (let i = 0; i < 6; i++) {
      if (input.bands[i] > input.bands[dominant]) dominant = i;
      difference += Math.abs(input.bands[i] - this.previous[i]);
    }
    if (!this.initialized) {
      // Seeking primes the detector without counting the discontinuity as a beat.
      if (this.serial === 0) { this.current = dominant; this.visits[dominant] = Math.max(1, this.visits[dominant]); }
      this.initialized = true;
    } else {
      const change = difference * 1.8 + Math.abs(input.brightness - this.brightness) * 4
        + Math.abs(input.level - this.level) * .7;
      this.evidence = Math.min(4, this.evidence + change);
      this.refractory = Math.max(0, this.refractory - dt);
      if (input.onset > .12 && this.refractory === 0) {
        this.evidence += Math.min(.45, input.onset * .55); this.refractory = .22;
      }
      // A clock alone never selects a new form: accumulated musical change is required.
      if (this.age >= 3 && (this.evidence >= 1.05 || (this.age >= 6 && this.evidence >= .24))) {
        let next = dominant;
        {
          let best = -Infinity;
          for (let i = 0; i < 6; i++) {
            if (i === this.current || i === this.older) continue;
            // Contrast plus spectral affinity; the musical history breaks ties, without randomness.
            const contrast = Math.min(3, Math.abs(i - this.current)) / 3;
            const tie = ((i * 13 + this.serial * 7 + Math.floor(input.brightness * 31)) % 17) / 170;
            const score = input.bands[i] * .7 + contrast * .45 + tie - this.visits[i] * .6;
            if (score > best) { best = score; next = i; }
          }
        }
        this.older = this.current; this.current = next; this.serial++; this.visits[next]++;
        this.age = 0; this.evidence = 0; this.release = .85;
      }
    }
    this.age += dt;
    this.previous.set(input.bands); this.brightness = input.brightness; this.level = input.level;
    const alpha = 1 - Math.exp(-dt / .32); // about 95% of the transition completes in one second
    for (let i = 0; i < 6; i++) this.weights[i] += ((i === this.current ? 1 : 0) - this.weights[i]) * alpha;
    this.release *= Math.exp(-dt / .55);
    return clamp(this.release);
  }
}
