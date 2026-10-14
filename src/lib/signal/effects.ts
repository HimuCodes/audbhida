import { random } from './prng.ts';

export function createEffects(ctx: BaseAudioContext) {
  const input = ctx.createGain(), mix = ctx.createGain(), output = ctx.createGain();
  const dry = ctx.createGain(); dry.gain.value = .78;
  input.connect(dry); dry.connect(mix);
  const delay = ctx.createDelay(1), damping = ctx.createBiquadFilter(), feedback = ctx.createGain(), echo = ctx.createGain();
  delay.delayTime.value = .37; damping.type = 'lowpass'; damping.frequency.value = 2100;
  feedback.gain.value = .27; echo.gain.value = .17;
  input.connect(delay); delay.connect(damping); damping.connect(feedback); feedback.connect(delay);
  damping.connect(echo); echo.connect(mix);
  const room = ctx.createConvolver(), wet = ctx.createGain(); wet.gain.value = .22;
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 2.6), ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const r = random(`signal:room:${channel}`), data = impulse.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      smooth = smooth * .65 + (r() * 2 - 1) * .35;
      data[i] = smooth * (1 - i / data.length) ** 3 * Math.min(1, i / (ctx.sampleRate * .018));
    }
  }
  room.buffer = impulse; input.connect(room); room.connect(wet); wet.connect(mix);
  const saturation = ctx.createWaveShaper(), curve = new Float32Array(2048);
  for (let i = 0; i < curve.length; i++) { const x = i * 2 / (curve.length - 1) - 1; curve[i] = Math.tanh(x * 1.15) / Math.tanh(1.15); }
  saturation.curve = curve; saturation.oversample = '2x';
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8; limiter.knee.value = 5; limiter.ratio.value = 12;
  limiter.attack.value = .003; limiter.release.value = .18;
  mix.connect(saturation); saturation.connect(limiter); limiter.connect(output);
  output.gain.value = 0; output.connect(ctx.destination);
  return { input, output, delay };
}
