import { stream } from './replay.js';
const tau = Math.PI * 2;
export function makeOptics(seed, w, h, foliage) {
  const noise = document.createElement('canvas'); noise.width = noise.height = 192;
  const n = noise.getContext('2d'), pixels = n.createImageData(192, 192), r = stream(seed, 'film-grain');
  for (let i = 0; i < pixels.data.length; i += 4) { const v = r() < .5 ? 255 : 20; pixels.data[i] = v; pixels.data[i + 1] = v; pixels.data[i + 2] = v; pixels.data[i + 3] = 9 + r() * 15; } n.putImageData(pixels, 0, 0);
  const shadow = document.createElement('canvas'); shadow.width = Math.min(512, w); shadow.height = Math.round(shadow.width * h / w);
  const c = shadow.getContext('2d'), scale = shadow.width / w;
  // Project the actual foliage alpha onto the ground, then soften its penumbra.
  c.scale(scale, scale); c.save(); c.filter = 'blur(12px)'; c.translate(w * .14, h * .36); c.transform(1, .15, -.22, .6, 0, 0); c.drawImage(foliage, 0, 0); c.restore();
  c.globalCompositeOperation = 'source-in'; c.fillStyle = '#204a362b'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
  const light = document.createElement('canvas'); light.width = Math.min(640, w); light.height = Math.round(light.width * h / w);
  const l = light.getContext('2d'), rr = stream(seed, 'sun-through-leaves'); l.scale(light.width / w, light.height / h);
  // Large connected pools of light; small highlights are confined to vegetation.
  for (let i = 0; i < 24; i++) {
    const x = rr() * w, y = h * (.58 + rr() * .44), radius = w * (.025 + rr() * .085), g = l.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, '#fff4b692'); g.addColorStop(.4, '#faf3b545'); g.addColorStop(1, '#fff7bc00'); l.fillStyle = g; l.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  return { noise, shadow, light };
}
export function drawOptics(c, optics, w, h, state, touch, reduced) {
  c.save(); const rhythm = reduced ? 0 : Math.sin(state.at * .33) * state.air;
  c.globalAlpha = .8; c.drawImage(optics.shadow, rhythm * 9, rhythm * 3, w, h);
  c.globalCompositeOperation = 'screen'; c.globalAlpha = .38 + state.warmth * .22;
  c.drawImage(optics.light, -rhythm * 7, 0, w, h);
  if (touch.energy > .02) {
    const x = touch.x * w, y = touch.y * h, radius = Math.min(w, h) * .23;
    const g = c.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, '#fff3c6'); g.addColorStop(.26, '#eff0b95a'); g.addColorStop(1, '#e6f0db00');
    c.globalAlpha = touch.energy * .18; c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  c.globalCompositeOperation = 'source-over';
  if (!reduced && state.air > .025) {
    // One bounded lens sliver samples the current scene; no recursive feedback.
    c.save(); c.beginPath(); c.ellipse(w * .73, h * .36, w * .23, h * .008, -.5, 0, tau); c.clip();
    c.globalAlpha = Math.min(.16, state.air * .6); c.drawImage(c.canvas, 0, 0, c.canvas.width, c.canvas.height, -3, -2, w + 6, h + 4); c.restore();
  }
  // A faint off-axis lens wash, brightened by Air; no rainbow overlay.
  const g = c.createRadialGradient(w * .72, h * .08, 0, w * .7, h * .05, w * .65);
  g.addColorStop(0, '#fff9d961'); g.addColorStop(.4, '#edf0d620'); g.addColorStop(1, '#f1f2db00'); c.globalAlpha = .55 + state.air * .2; c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.globalAlpha = .65; c.fillStyle = c.createPattern(optics.noise, 'repeat'); c.fillRect(0, 0, w, h);
  c.restore();
}
