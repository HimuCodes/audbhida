import { random } from './prng.ts';
import { createEffects } from './effects.ts';
import { frequency, pluckSamples } from './synthesis.ts';
import type { SignalEvent } from './generator.ts';
import { sampleCatalog } from './samples.ts';

export const grainFiles = sampleCatalog.map(sample => sample.file);
type Voice = { amp: GainNode; layer: string; sampleId?: string; at: number; end: number };
type Recording = { buffer: AudioBuffer; gain: number };
function recording(buffer: AudioBuffer): Recording {
  let energy = 0, peak = 0, count = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) { peak = Math.max(peak, Math.abs(data[i])); energy += data[i] ** 2; count++; }
  }
  // Match perceived body across recordings without flattening their dynamics.
  return { buffer, gain: Math.min(6, .1 / Math.max(.001, Math.sqrt(energy / count)), 1.2 / Math.max(.001, peak)) };
}
/** Also accepts OfflineAudioContext, so the actual signal path can be rendered in tests. */
export class SignalAudioRenderer {
  private effects;
  private voices = new Map<AudioScheduledSourceNode, Voice>();
  private bank = new Map<string, Recording>();
  private grain?: Recording;
  private noise: AudioBuffer;
  constructor(private ctx: BaseAudioContext) {
    this.effects = createEffects(ctx);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const r = random('signal:brown-air'), data = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { last = .985 * last + .015 * (r() * 2 - 1); data[i] = last * 3; }
  }
  setSample(id: string, buffer: AudioBuffer) { this.bank.set(id, recording(buffer)); }
  retainSamples(ids: Set<string>) { for (const id of this.bank.keys()) if (!ids.has(id)) this.bank.delete(id); }
  sampleStats() { return { ids: [...this.bank.keys()], decodedBytes: [...this.bank.values()].reduce((bytes, sound) => bytes + sound.buffer.length * sound.buffer.numberOfChannels * 4, 0), voices: this.voices.size }; }
  setGrain(buffer: AudioBuffer) { this.grain = recording(buffer); }
  sampleReady(id: string) { return !!this.grain || this.bank.has(id); }
  samplePlaying(id: string) { return [...this.voices.values()].some(voice => voice.sampleId === id && voice.end > this.ctx.currentTime); }
  setTempo(bpm: number) { this.effects.delay.delayTime.setTargetAtTime(60 / bpm * .5, this.ctx.currentTime, .08); }
  unmute() { this.effects.output.gain.cancelScheduledValues(this.ctx.currentTime); this.effects.output.gain.setTargetAtTime(.85, this.ctx.currentTime, .025); }
  mute() { this.effects.output.gain.cancelScheduledValues(this.ctx.currentTime); this.effects.output.gain.setTargetAtTime(0, this.ctx.currentTime, .008); this.cancel(); }
  cancel(layer?: string) {
    const now = this.ctx.currentTime;
    for (const [source, voice] of this.voices) {
      if (layer && voice.layer !== layer) continue;
      voice.amp.gain.cancelScheduledValues(now);
      voice.amp.gain.setTargetAtTime(.0001, now, .008);
      voice.end = now;
      try { source.stop(now + .035); } catch { /* already stopped */ }
    }
  }
  private connect(source: AudioScheduledSourceNode, event: SignalEvent, at: number, duration: number, level: number, attack = .006, cutoff = 3800, natural = false, release = .05) {
    const ctx = this.ctx, filter = ctx.createBiquadFilter(), amp = ctx.createGain(), pan = ctx.createStereoPanner();
    const highpass = ctx.createBiquadFilter(); highpass.type = 'highpass'; highpass.frequency.value = event.layer === 'air' ? 750 : 25;
    filter.type = event.layer === 'air' ? 'bandpass' : 'lowpass'; filter.frequency.value = cutoff; filter.Q.value = .5;
    if (event.layer === 'air') { filter.frequency.setValueAtTime(cutoff, at); filter.frequency.exponentialRampToValueAtTime(4200 - (event.timbre ?? .5) * 900, at + duration * .9); }
    pan.pan.value = Math.max(-1, Math.min(1, event.pan));
    if (event.layer === 'air') { pan.pan.setValueAtTime(event.pan * .6, at); pan.pan.linearRampToValueAtTime(-event.pan * .6, at + duration); }
    if (event.sampleRole === 'bed') { pan.pan.setValueAtTime(event.pan * .7, at); pan.pan.linearRampToValueAtTime(-event.pan * .7, at + duration); }
    amp.gain.setValueAtTime(.0001, at);
    amp.gain.exponentialRampToValueAtTime(Math.max(.0002, level), at + Math.min(attack, duration * .3));
    if (natural) {
      if (event.sampleRole === 'bed') amp.gain.exponentialRampToValueAtTime(Math.max(.0002, level * .72), at + duration * .55);
      amp.gain.linearRampToValueAtTime(Math.max(.0002, level * .9), at + duration - Math.min(release, duration * .3));
    }
    amp.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(highpass); highpass.connect(filter); filter.connect(amp); amp.connect(pan);
    const sends = event.layer === 'pulse' ? [.6,.22,.3] : event.layer === 'body' ? [.5,.08,.5] : event.layer === 'air' ? [.2,0,.75] : event.sampleRole === 'bed' ? [.7,.12,.5] : event.sampleRole === 'melody' ? [.75,.18,.3] : [.35,.3,.5];
    const buses = [this.effects.dry, this.effects.delay, this.effects.room];
    const routes = sends.map((amount, index) => { const gain = ctx.createGain(); gain.gain.value = amount; pan.connect(gain); gain.connect(buses[index]); return gain; });
    this.voices.set(source, { amp, layer: event.layer, sampleId: event.sampleId, at, end: at + duration });
    source.onended = () => { this.voices.delete(source); source.disconnect(); highpass.disconnect(); filter.disconnect(); amp.disconnect(); pan.disconnect(); routes.forEach(route => route.disconnect()); };
    source.start(at); source.stop(at + duration + .04);
  }
  schedule(event: SignalEvent, time: number) {
    const ctx = this.ctx, at = Math.max(time, ctx.currentTime + .003), timbre = event.timbre ?? .5;
    const active = [...this.voices.values()].filter(voice => voice.at <= at && voice.end > at);
    if (active.length >= 64) return;
    if (event.layer === 'pulse') {
      const seconds = Math.max(.8, event.duration * 2), source = ctx.createBufferSource();
      const data = pluckSamples(ctx.sampleRate, event.midi, seconds, `pluck:${event.id}:${event.midi}:${timbre}`);
      const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate); buffer.copyToChannel(data, 0); source.buffer = buffer;
      this.connect(source, event, at, seconds, event.velocity * .22, .015, 1800 + timbre * 1400);
    } else if (event.layer === 'body') {
      const notes = event.notes ?? [event.midi, event.midi + 4, event.midi + 11];
      notes.forEach((midi, index) => {
        for (const detune of [-3, 3]) {
          const osc = ctx.createOscillator(); osc.type = index === 0 ? 'sine' : 'triangle';
          osc.frequency.value = frequency(midi); osc.detune.value = detune;
          this.connect(osc, event, at, event.duration + .5, event.velocity * .07, .65 + index * .05, 1050 + timbre * 400);
        }
      });
    } else if (event.layer === 'air') {
      const source = ctx.createBufferSource(); source.buffer = this.noise; source.loop = true;
      const moving = { ...event, pan: event.pan * .7 };
      this.connect(source, moving, at, event.duration, event.velocity * .35, 1.1, 2200 + timbre * 1300);
    } else {
      const sample = sampleCatalog.find(sample => sample.id === event.sampleId) ?? sampleCatalog[Math.floor(timbre * sampleCatalog.length) % sampleCatalog.length];
      const sound = this.grain ?? this.bank.get(sample.id);
      // Never turn a missing sustained texture into another click.
      if (!sound || active.filter(voice => voice.layer === 'grain').length >= 6) return;
      const source = ctx.createBufferSource(); source.buffer = sound.buffer;
      source.playbackRate.value = this.grain ? 1 : event.sampleRate ?? 1;
      const role = event.sampleRole ?? sample.role, sustained = role === 'bed';
      this.connect(source, { ...event, sampleRole: role }, at, sound.buffer.duration / source.playbackRate.value,
        event.velocity * .9 * sound.gain, sustained ? 1.8 : role === 'melody' ? .35 : .08, sustained ? 6800 + timbre * 2400 : 12000, true, sustained ? 2.8 : .7);
    }
  }
}

class AudioEngine {
  context?: AudioContext;
  private renderer?: SignalAudioRenderer;
  private grain?: AudioBuffer;
  private loading = new Map<string, AbortController>();
  private selected = new Set<string>();
  private failed = new Set<string>();
  private enabled = false;
  private sampleListeners = new Set<() => void>();
  onSampleReady(listener: () => void) { this.sampleListeners.add(listener); return () => this.sampleListeners.delete(listener); }
  sampleReady(id: string) { return this.renderer?.sampleReady(id) ?? false; }
  samplePlaying(id: string) { return this.renderer?.samplePlaying(id) ?? false; }
  private prepare(context?: AudioContext) {
    if (this.context) return;
    this.context = context ?? new AudioContext(); this.renderer = new SignalAudioRenderer(this.context);
    if (this.grain) this.renderer.setGrain(this.grain);
  }
  async enable(context?: AudioContext) {
    this.prepare(context);
    await this.context!.resume();
    this.renderer!.unmute();
    this.enabled = true; this.failed.clear();
  }
  /** Consent opens the engine; only the active score requests its small material set. */
  selectSamples(ids: string[]) {
    this.selected = new Set(ids.filter(id => sampleCatalog.some(sample => sample.id === id)));
    for (const [id, request] of this.loading) if (!this.selected.has(id)) { request.abort(); this.loading.delete(id); }
    this.renderer?.retainSamples(this.selected);
    if (!this.enabled || !this.context) return;
    for (const sample of sampleCatalog) {
      if (!this.selected.has(sample.id) || this.renderer!.sampleReady(sample.id) || this.loading.has(sample.id) || this.failed.has(sample.id)) continue;
      const request = new AbortController(); this.loading.set(sample.id, request);
      void (async () => {
        try {
          const response = await fetch(sample.file, { signal: request.signal }); if (!response.ok) throw new Error('Sample unavailable');
          const buffer = await this.context!.decodeAudioData(await response.arrayBuffer());
          if (request.signal.aborted || !this.selected.has(sample.id)) return;
          this.renderer!.setSample(sample.id, buffer);
          for (const listener of this.sampleListeners) listener();
        } catch { if (!request.signal.aborted) this.failed.add(sample.id); }
        finally { if (this.loading.get(sample.id) === request) this.loading.delete(sample.id); }
      })();
    }
  }
  diagnostics() { return { ...this.renderer?.sampleStats(), selected: [...this.selected], pending: this.loading.size, failed: [...this.failed], listeners: this.sampleListeners.size }; }
  mute() { this.enabled = false; this.renderer?.mute(); this.selectSamples([]); }
  cancel(layer?: string) { this.renderer?.cancel(layer); }
  setTempo(bpm: number) { this.renderer?.setTempo(bpm); }
  async loadGrain(file: File) {
    const decoder = this.context ?? new OfflineAudioContext(1, 1, 44100);
    const grain = await decoder.decodeAudioData(await file.arrayBuffer());
    if (grain.duration > 30) throw new Error('Choose a recording of 30 seconds or less');
    this.grain = grain;
    this.selectSamples([]);
    this.renderer?.setGrain(this.grain);
    for (const listener of this.sampleListeners) listener();
  }
  schedule(event: SignalEvent, time: number) { this.renderer?.schedule(event, time); }
}
export const audio = new AudioEngine();
