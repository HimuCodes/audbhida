import { random } from './prng.ts';
import { createEffects } from './effects.ts';
import { frequency, pluckSamples } from './synthesis.ts';
import type { SignalEvent } from './generator.ts';
import { sampleCatalog } from './samples.ts';

export const grainFiles = sampleCatalog.map(sample => sample.file);
type Voice = { amp: GainNode; layer: string };
/** Also accepts OfflineAudioContext, so the actual signal path can be rendered in tests. */
export class SignalAudioRenderer {
  private effects;
  private voices = new Map<AudioScheduledSourceNode, Voice>();
  private bank = new Map<string, AudioBuffer>();
  private grain?: AudioBuffer;
  private noise: AudioBuffer;
  constructor(private ctx: BaseAudioContext) {
    this.effects = createEffects(ctx);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const r = random('signal:brown-air'), data = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { last = .985 * last + .015 * (r() * 2 - 1); data[i] = last * 3; }
  }
  setSample(id: string, buffer: AudioBuffer) { this.bank.set(id, buffer); }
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
  private connect(source: AudioScheduledSourceNode, event: SignalEvent, at: number, duration: number, level: number, attack = .006, cutoff = 3800, natural = false) {
    const ctx = this.ctx, filter = ctx.createBiquadFilter(), amp = ctx.createGain(), pan = ctx.createStereoPanner();
    const highpass = ctx.createBiquadFilter(); highpass.type = 'highpass'; highpass.frequency.value = event.layer === 'air' ? 750 : 25;
    filter.type = event.layer === 'air' ? 'bandpass' : 'lowpass'; filter.frequency.value = cutoff; filter.Q.value = .5;
    if (event.layer === 'air') { filter.frequency.setValueAtTime(cutoff, at); filter.frequency.exponentialRampToValueAtTime(4200 - (event.timbre ?? .5) * 900, at + duration * .9); }
    pan.pan.value = Math.max(-1, Math.min(1, event.pan));
    if (event.layer === 'air') { pan.pan.setValueAtTime(event.pan * .6, at); pan.pan.linearRampToValueAtTime(-event.pan * .6, at + duration); }
    amp.gain.setValueAtTime(.0001, at);
    amp.gain.exponentialRampToValueAtTime(Math.max(.0002, level), at + Math.min(attack, duration * .3));
    if (natural) amp.gain.setValueAtTime(Math.max(.0002, level), at + Math.max(.01, duration - .05));
    amp.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(highpass); highpass.connect(filter); filter.connect(amp); amp.connect(pan);
    const sends = event.layer === 'pulse' ? [.75,.25,.2] : event.layer === 'body' ? [.5,.08,.5] : event.layer === 'air' ? [.2,0,.75] : [.55,.08 + (event.timbre ?? .5) * .2,.38];
    const buses = [this.effects.dry, this.effects.delay, this.effects.room];
    const routes = sends.map((amount, index) => { const gain = ctx.createGain(); gain.gain.value = amount; pan.connect(gain); gain.connect(buses[index]); return gain; });
    this.voices.set(source, { amp, layer: event.layer });
    source.onended = () => { this.voices.delete(source); source.disconnect(); highpass.disconnect(); filter.disconnect(); amp.disconnect(); pan.disconnect(); routes.forEach(route => route.disconnect()); };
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
      this.connect(source, moving, at, event.duration, event.velocity * .35, 1.1, 2200 + timbre * 1300);
    } else {
      const sample = sampleCatalog.find(sample => sample.id === event.sampleId) ?? sampleCatalog[Math.floor(timbre * sampleCatalog.length) % sampleCatalog.length];
      const buffer = this.grain ?? this.bank.get(sample.id);
      // Keep the same selected sound as files arrive in any order. Missing files get a pluck.
      if (!buffer) { this.schedule({ ...event, layer: 'pulse', duration: Math.min(.6, event.duration), velocity: event.velocity * .6 }, time); return; }
      if ([...this.voices.values()].filter(voice => voice.layer === 'grain').length >= 3) return;
      const source = ctx.createBufferSource(); source.buffer = buffer;
      source.playbackRate.value = this.grain ? 1 : event.sampleRate ?? 1;
      this.connect(source, event, at, buffer.duration / source.playbackRate.value, event.velocity * .65 * (this.grain ? 1 : sample.gain), .012, 12000, true);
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
    this.renderer!.unmute();
    this.loading ??= Promise.allSettled(sampleCatalog.map(async sample => {
      const response = await fetch(sample.file); if (!response.ok) throw new Error('Sample unavailable');
      const buffer = await this.context!.decodeAudioData(await response.arrayBuffer());
      this.renderer!.setSample(sample.id, buffer);
    })).then(() => {});
  }
  mute() { this.renderer?.mute(); }
  cancel(layer?: string) { this.renderer?.cancel(layer); }
  setTempo(bpm: number) { this.renderer?.setTempo(bpm); }
  async loadGrain(file: File) {
    const decoder = this.context ?? new OfflineAudioContext(1, 1, 44100);
    const grain = await decoder.decodeAudioData(await file.arrayBuffer());
    if (grain.duration > 30) throw new Error('Choose a recording of 30 seconds or less');
    this.grain = grain;
    this.renderer?.setGrain(this.grain);
  }
  schedule(event: SignalEvent, time: number) { this.renderer?.schedule(event, time); }
}
export const audio = new AudioEngine();
