export class PlateAudio {
  private context: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  enabled = false;
  async enable() {
    if (!this.context) {
      this.context = new AudioContext();
      this.oscillator = this.context.createOscillator(); this.oscillator.type = 'sine';
      this.gain = this.context.createGain(); this.gain.gain.value = 0;
      this.oscillator.connect(this.gain); this.gain.connect(this.context.destination); this.oscillator.start();
    }
    await this.context.resume(); this.enabled = true;
  }
  update(hz: number, running: boolean, strength: number, damped: boolean) {
    if (!this.context || !this.gain || !this.oscillator) return;
    const now = this.context.currentTime;
    this.oscillator.frequency.setTargetAtTime(hz, now, .06);
    this.gain.gain.setTargetAtTime(this.enabled && running ? .035 * strength * (damped ? .35 : 1) : 0, now, .04);
  }
  mute() { this.enabled = false; if (this.context && this.gain) this.gain.gain.setTargetAtTime(0, this.context.currentTime, .025); }
  dispose() { this.mute(); this.oscillator?.stop(); void this.context?.close(); }
}
