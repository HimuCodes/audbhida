import { random } from './prng.ts';
import type { SignalEvent } from './generator.ts';
type Voice = { gain: GainNode; layer: string; cleanup: () => void };
// One context, one bus, created only after consent. Voices: FM glass plucks,
// a deep detuned pad, filtered air, and an optional grain taken from a recording
// the visitor loads. All scheduled on the Web Audio clock, never the render loop.
class AudioEngine {
  context?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private grain?: AudioBuffer;
  private voices = new Map<AudioScheduledSourceNode, Voice>();
  async enable() {
    if (!this.context) {
      const ctx = this.context = new AudioContext();
      const master = this.master = ctx.createGain();
      master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.knee.value = 22; comp.ratio.value = 2.4;
      comp.attack.value = .02; comp.release.value = .3;
      const convolver = ctx.createConvolver();
      convolver.buffer = this.impulse(2.8, 2.7);
      const wet = ctx.createGain(); wet.gain.value = .34;
      const dry = ctx.createGain(); dry.gain.value = .8;
      const delay = ctx.createDelay(1); delay.delayTime.value = .29;
      const fb = ctx.createGain(); fb.gain.value = .22;
      const dWet = ctx.createGain(); dWet.gain.value = .14;
      master.connect(dry); dry.connect(comp);
      master.connect(convolver); convolver.connect(wet); wet.connect(comp);
      master.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(dWet); dWet.connect(comp);
      comp.connect(ctx.destination);
      // Brown-ish noise, seeded so the air layer is identical every session.
      const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 2), ctx.sampleRate);
      const data = noise.getChannelData(0), r = random('himu:air');
      let last = 0;
      for (let i = 0; i < data.length; i++) { last = .985 * last + .015 * (r() * 2 - 1); data[i] = last * .8; }
      this.noise = noise;
    }
    await this.context.resume();
    this.master!.gain.cancelScheduledValues(this.context.currentTime);
    this.master!.gain.setTargetAtTime(.62, this.context.currentTime, .04);
  }
  private impulse(seconds: number, decay: number) {
    const ctx = this.context!, rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate), r = random('himu:hall');
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        d[i] = (r() * 2 - 1) * env * (.6 + .4 * r());
      }
    }
    return buf;
  }
  mute() {
    if (!this.context) return;
    this.master!.gain.cancelScheduledValues(this.context.currentTime);
    this.master!.gain.setTargetAtTime(0, this.context.currentTime, .015);
    this.cancel();
  }
  cancel(layer?: string) {
    if (!this.context) return;
    const now = this.context.currentTime;
    for (const [node, voice] of this.voices) {
      if (layer && voice.layer !== layer) continue;
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setTargetAtTime(.0001, now, .008);
        node.stop(now + .025);
      } catch { /* already ended */ }
    }
  }
  async loadGrain(file: File) {
    if (!this.context) await this.enable();
    this.grain = await this.context!.decodeAudioData(await file.arrayBuffer());
  }
  get hasGrain() { return Boolean(this.grain); }
  private track(source: AudioScheduledSourceNode, gain: GainNode, layer: string, cleanup: () => void) {
    this.voices.set(source, { gain, layer, cleanup });
    source.onended = () => { this.voices.delete(source); cleanup(); };
  }
  // FM bell: sine carrier, sine modulator at 2.01x, index decaying over 450ms.
  private glass(time: number, midi: number, vel: number, dur: number, panValue: number) {
    const ctx = this.context!;
    const carrier = ctx.createOscillator(); carrier.type = 'sine';
    const mod = ctx.createOscillator(); mod.type = 'sine';
    const modGain = ctx.createGain(), amp = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    carrier.frequency.setValueAtTime(f, time);
    mod.frequency.setValueAtTime(f * 2.01, time);
    modGain.gain.setValueAtTime(f * 1.25, time);
    modGain.gain.exponentialRampToValueAtTime(1, time + .45);
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.exponentialRampToValueAtTime(Math.max(.003, vel * .11), time + .012);
    amp.gain.exponentialRampToValueAtTime(.0001, time + Math.max(.18, dur * 1.5));
    lp.type = 'lowpass'; lp.frequency.value = 5000; lp.Q.value = .4;
    pan.pan.value = panValue;
    mod.connect(modGain); modGain.connect(carrier.frequency);
    carrier.connect(lp); lp.connect(amp); amp.connect(pan); pan.connect(this.master!);
    const stop = time + Math.max(2, dur * 1.5 + .2);
    this.track(carrier, amp, 'pulse', () => { lp.disconnect(); amp.disconnect(); pan.disconnect(); modGain.disconnect(); });
    mod.start(time); carrier.start(time);
    mod.stop(stop); carrier.stop(stop);
  }
  // Deep pad: sine root plus detuned triangles, slow swell, lowpass that opens with entropy.
  private body(time: number, notes: number[], vel: number, dur: number, panValue: number, entropy: number) {
    const ctx = this.context!;
    notes.slice(0, 4).forEach((m, i) => {
      const osc = ctx.createOscillator(), amp = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      osc.detune.value = (i - 1.5) * 2.7;
      amp.gain.setValueAtTime(.0001, time);
      amp.gain.exponentialRampToValueAtTime(.01 + vel * .02, time + .6 + i * .06);
      amp.gain.exponentialRampToValueAtTime(.0001, time + dur);
      lp.type = 'lowpass'; lp.frequency.value = 950 + entropy * 900; lp.Q.value = .65;
      pan.pan.value = panValue * .4;
      osc.connect(lp); lp.connect(amp); amp.connect(pan); pan.connect(this.master!);
      const stop = time + dur + .2;
      this.track(osc, amp, 'body', () => { lp.disconnect(); amp.disconnect(); pan.disconnect(); });
      osc.start(time); osc.stop(stop);
    });
  }
  // Air: looped seeded noise through a highpass, short swell.
  private air(time: number, vel: number, panValue: number) {
    const ctx = this.context!;
    const src = ctx.createBufferSource(); src.buffer = this.noise!; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3700;
    const amp = ctx.createGain(), pan = ctx.createStereoPanner();
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.exponentialRampToValueAtTime(.012 * vel + .002, time + .08);
    amp.gain.exponentialRampToValueAtTime(.0001, time + .7);
    pan.pan.value = panValue;
    src.connect(hp); hp.connect(amp); amp.connect(pan); pan.connect(this.master!);
    const stop = time + .8;
    this.track(src, amp, 'air', () => { hp.disconnect(); amp.disconnect(); pan.disconnect(); });
    src.start(time); src.stop(stop);
  }
  private grainHit(time: number, vel: number, panValue: number) {
    const ctx = this.context!, buffer = this.grain!;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const amp = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
    const r = random(buffer.length + ':' + Math.round(time * 1000));
    const slice = .14 + r() * .5;
    const start = r() * Math.max(.01, buffer.duration - slice);
    src.playbackRate.value = .84 + r() * .34;
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.exponentialRampToValueAtTime(.04 + vel * .08, time + .012);
    amp.gain.exponentialRampToValueAtTime(.0001, time + slice);
    lp.type = 'bandpass'; lp.frequency.value = 1400 + r() * 1800; lp.Q.value = .7;
    pan.pan.value = panValue;
    src.connect(lp); lp.connect(amp); amp.connect(pan); pan.connect(this.master!);
    const stop = time + slice + .1;
    this.track(src, amp, 'grain', () => { lp.disconnect(); amp.disconnect(); pan.disconnect(); });
    src.start(time, start, Math.min(slice, .8)); src.stop(stop);
  }
  schedule(event: SignalEvent, time: number) {
    const ctx = this.context;
    if (!ctx || !this.master) return;
    if (event.layer === 'grain' && !this.grain) return;
    const at = Math.max(time, ctx.currentTime + .003);
    const pan = Math.max(-1, Math.min(1, event.pan));
    if (event.layer === 'pulse') this.glass(at, event.midi, event.velocity, event.duration, pan);
    else if (event.layer === 'body') this.body(at, [event.midi, event.midi + 7, event.midi + 14], event.velocity, event.duration, pan, event.entropy);
    else if (event.layer === 'air') this.air(at, event.velocity * 6, pan);
    else if (event.layer === 'grain') this.grainHit(at, event.velocity, pan);
  }
}
export const audio = new AudioEngine();