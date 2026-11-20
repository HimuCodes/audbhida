/** One lazy AudioContext, with mutually exclusive song and tone sources. */
export class PlateAudio {
  readonly media: HTMLAudioElement;
  private context: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private songGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private rightAnalyser: AnalyserNode | null = null;
  private rightSpectrum = new Float32Array(1024);
  private rightWaveform = new Float32Array(2048);
  private spectrum = new Float32Array(1024);
  private waveform = new Float32Array(2048);
  private objectURL: string | null = null;
  fileName = '';
  enabled = false;
  volume = .65;
  muted = false;
  constructor(media: HTMLAudioElement) { this.media = media; this.media.preload = 'metadata'; }
  private graph() {
    if (this.context) return this.context;
    const context = new AudioContext(); this.context = context;
    this.gain = context.createGain(); this.gain.gain.value = 0;
    this.oscillator = context.createOscillator(); this.oscillator.type = 'sine';
    this.oscillator.connect(this.gain); this.gain.connect(context.destination); this.oscillator.start();
    this.analyser = context.createAnalyser(); this.analyser.fftSize = 2048; this.analyser.smoothingTimeConstant = 0;
    this.songGain = context.createGain();
    const source = context.createMediaElementSource(this.media), splitter = context.createChannelSplitter(2);
    this.rightAnalyser = context.createAnalyser(); this.rightAnalyser.fftSize = 2048; this.rightAnalyser.smoothingTimeConstant = 0;
    source.connect(this.songGain); this.songGain.connect(context.destination);
    source.connect(splitter); splitter.connect(this.analyser, 0); splitter.connect(this.rightAnalyser, 1);
    // Silent analysis taps preserve stereo playback and opposite-phase energy.
    const sink = context.createGain(); sink.gain.value = 0;
    this.analyser.connect(sink); this.rightAnalyser.connect(sink); sink.connect(context.destination);
    this.monitor(); return context;
  }
  loadSong(file: File) {
    this.clearSong(); this.mute(); this.fileName = file.name;
    this.objectURL = URL.createObjectURL(file); this.media.src = this.objectURL; this.media.load();
  }
  clearSong() {
    this.media.pause(); this.media.removeAttribute('src'); this.media.load();
    if (this.objectURL) URL.revokeObjectURL(this.objectURL);
    this.objectURL = null; this.fileName = '';
  }
  async playSong(allowed: () => boolean) { this.mute(); await this.graph().resume(); if (!allowed()) return false; await this.media.play(); return true; }
  pauseSong() { this.media.pause(); }
  sample() {
    if (!this.analyser || !this.context) return null;
    this.analyser.getFloatFrequencyData(this.spectrum); this.analyser.getFloatTimeDomainData(this.waveform);
    this.rightAnalyser!.getFloatFrequencyData(this.rightSpectrum); this.rightAnalyser!.getFloatTimeDomainData(this.rightWaveform);
    for (let i = 0; i < this.spectrum.length; i++) {
      const power = (10 ** (this.spectrum[i] / 10) + 10 ** (this.rightSpectrum[i] / 10)) / 2;
      this.spectrum[i] = power > 0 ? 10 * Math.log10(power) : -Infinity;
    }
    for (let i = 0; i < this.waveform.length; i++) this.waveform[i] = Math.sqrt((this.waveform[i] ** 2 + this.rightWaveform[i] ** 2) / 2);
    return { spectrum: this.spectrum, waveform: this.waveform, sampleRate: this.context.sampleRate };
  }
  setVolume(value: number) { this.volume = Math.max(0, Math.min(1, value)); this.monitor(); }
  setMuted(value: boolean) { this.muted = value; this.monitor(); }
  private monitor() {
    if (this.context && this.songGain) this.songGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.context.currentTime, .025);
  }
  async enable(allowed: () => boolean) { this.pauseSong(); await this.graph().resume(); if (allowed()) this.enabled = true; }
  update(hz: number, running: boolean, strength: number, damped: boolean) {
    if (!this.context || !this.gain || !this.oscillator) return;
    const now = this.context.currentTime;
    this.oscillator.frequency.setTargetAtTime(hz, now, .06);
    this.gain.gain.setTargetAtTime(this.enabled && running ? .035 * strength * (damped ? .35 : 1) : 0, now, .04);
  }
  mute() { this.enabled = false; if (this.context && this.gain) this.gain.gain.setTargetAtTime(0, this.context.currentTime, .025); }
  dispose() { this.clearSong(); this.mute(); this.oscillator?.stop(); void this.context?.close(); }
}
