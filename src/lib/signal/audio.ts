import { random } from './prng.ts';
import { createEffects } from './effects.ts';
import { frequency, pluckSamples } from './synthesis.ts';
import type { SignalEvent } from './generator.ts';

export const grainFiles = ['/audio/fibre.wav', '/audio/wood.wav', '/audio/drop.wav', '/audio/seed.wav'];
type Voice = { amp: GainNode; layer: string };
/** Also accepts OfflineAudioContext, so the actual signal path can be rendered in tests. */
export class SignalAudioRenderer {
  private effects;
  private voices = new Map<AudioScheduledSourceNode, Voice>();
  private bank: AudioBuffer[] = [];
  private grain?: AudioBuffer;
  private noise: AudioBuffer;
  constructor(private ctx: BaseAudioContext) {
    this.effects = createEffects(ctx);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const r = random('signal:brown-air'), data = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { last = .985 * last + .015 * (r() * 2 - 1); data[i] = last * 3; }
  }
  setBank(bank: AudioBuffer[]) { this.bank = bank; }
  setGrain(buffer: AudioBuffer) { this.grain = buffer; }
  setTempo(bpm: number) { this.effects.delay.delayTime.setTargetAtTime(60 / bpm * .5, this.ctx.currentTime, .08); }
  unmute() { this.effects.output.gain.cancelScheduledValues(this.ctx.currentTime); this.effects.output.gain.setTargetAtTime(.85, this.ctx.currentTime, .025); }
  mute() { this.effects.output.gain.cancelScheduledValues(this.ctx.currentTime); this.effects.output.gain.setTargetAtTime(0, this.ctx.currentTime, .008); this.cancel(); }
  cancel(layer?: string) {
    const now = this.ctx.currentTime;
    for (const [source, voice] of this.voices) {
      if (layer && voice.layer !== layer) continue;
      voice.amp.gain.cancelScheduledValues(now);
      voice.amp.gain.setTargetAtTime(.0001, now, .008);
      try { source.stop(now + .035); } catch { /* already stopped */ }
    }
  }
  private connect(source: AudioScheduledSourceNode, event: SignalEvent, at: number, duration: number, level: number, attack = .006, cutoff = 3800) {
    const ctx = this.ctx, filter = ctx.createBiquadFilter(), amp = ctx.createGain(), pan = ctx.createStereoPanner();
    filter.type = 'lowpass'; filter.frequency.value = cutoff; filter.Q.value = .5;
    pan.pan.value = Math.max(-1, Math.min(1, event.pan));
    amp.gain.setValueAtTime(.0001, at);
    amp.gain.exponentialRampToValueAtTime(Math.max(.0002, level), at + Math.min(attack, duration * .3));
    amp.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter); filter.connect(amp); amp.connect(pan); pan.connect(this.effects.input);
    this.voices.set(source, { amp, layer: event.layer });
    source.onended = () => { this.voices.delete(source); source.disconnect(); filter.disconnect(); amp.disconnect(); pan.disconnect(); };
    source.start(at); source.stop(at + duration + .04);
  }
  schedule(event: SignalEvent, time: number) {
    if (this.voices.size >= 64) return;
    const ctx = this.ctx, at = Math.max(time, ctx.currentTime + .003), timbre = event.timbre ?? .5;
    if (event.layer === 'pulse') {
      const seconds = Math.max(.8, event.duration * 2), source = ctx.createBufferSource();
      const data = pluckSamples(ctx.sampleRate, event.midi, seconds, `pluck:${event.id}:${event.midi}:${timbre}`);
      const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate); buffer.copyToChannel(data, 0); source.buffer = buffer;
      this.connect(source, event, at, seconds, event.velocity * .9, .004, 2400 + timbre * 1600);
    } else if (event.layer === 'body') {
      const notes = event.notes ?? [event.midi, event.midi + 4, event.midi + 11];
      notes.forEach((midi, index) => {
        for (const detune of [-3, 3]) {
          const osc = ctx.createOscillator(); osc.type = index === 0 ? 'sine' : 'triangle';
          osc.frequency.value = frequency(midi); osc.detune.value = detune;
          this.connect(osc, event, at, event.duration + .5, event.velocity * .12, .65 + index * .05, 1050 + timbre * 400);
        }
      });
    } else if (event.layer === 'air') {
      const source = ctx.createBufferSource(); source.buffer = this.noise; source.loop = true;
      const moving = { ...event, pan: event.pan * .7 };
      this.connect(source, moving, at, event.duration, event.velocity * .24, 1.1, 950 + timbre * 800);
    } else {
      const buffer = this.grain ?? this.bank[Math.min(this.bank.length - 1, Math.floor(timbre * this.bank.length))];
      // The default bank is local and tiny. A failed fetch gets a quiet physical pluck.
      if (!buffer) { this.schedule({ ...event, layer: 'pulse', velocity: event.velocity * .6 }, time); return; }
      const source = ctx.createBufferSource(), slice = Math.min(buffer.duration, event.duration);
      const offset = (event.sampleOffset ?? .5) * Math.max(0, buffer.duration - slice);
      const cropped = ctx.createBuffer(buffer.numberOfChannels, Math.max(1, Math.floor(slice * buffer.sampleRate)), buffer.sampleRate);
      for (let c = 0; c < buffer.numberOfChannels; c++) cropped.copyToChannel(buffer.getChannelData(c).subarray(Math.floor(offset * buffer.sampleRate), Math.floor(offset * buffer.sampleRate) + cropped.length), c);
      source.buffer = cropped; source.playbackRate.value = .8 + timbre * .3;
      this.connect(source, event, at, slice / source.playbackRate.value, event.velocity * .65, .009, 3000);
    }
  }
}

class AudioEngine {
  context?: AudioContext;
  private renderer?: SignalAudioRenderer;
  private grain?: AudioBuffer;
  private loading?: Promise<void>;
  private prepare(context?: AudioContext) {
    if (this.context) return;
    this.context = context ?? new AudioContext(); this.renderer = new SignalAudioRenderer(this.context);
    if (this.grain) this.renderer.setGrain(this.grain);
  }
  async enable(context?: AudioContext) {
    this.prepare(context);
    await this.context!.resume();
    this.loading ??= Promise.all(grainFiles.map(async file => {
      const response = await fetch(file); if (!response.ok) throw new Error('Sample unavailable');
      return this.context!.decodeAudioData(await response.arrayBuffer());
    })).then(bank => this.renderer!.setBank(bank)).catch(() => { /* physical fallback remains playable */ });
    await this.loading;
    this.renderer!.unmute();
  }
  mute() { this.renderer?.mute(); }
  cancel(layer?: string) { this.renderer?.cancel(layer); }
  setTempo(bpm: number) { this.renderer?.setTempo(bpm); }
  async loadGrain(file: File) {
    const decoder = this.context ?? new OfflineAudioContext(1, 1, 44100);
    this.grain = await decoder.decodeAudioData(await file.arrayBuffer());
    this.renderer?.setGrain(this.grain);
  }
  schedule(event: SignalEvent, time: number) { this.renderer?.schedule(event, time); }
}
export const audio = new AudioEngine();
