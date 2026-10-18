import { stream } from './replay.js';
import { makeBotany, drawSpecimen, leaf } from './botany.js';
import { makeOptics, drawOptics } from './optics.js';

export function createScene(canvas, fixture, mobile) {
  const w = mobile ? 640 : 1280, h = mobile ? 900 : 800;
  const layers = makeBotany(fixture.seed, w, h, mobile), optics = makeOptics(fixture.seed, w, h, layers[2]);
  const sky = document.createElement('canvas'); sky.width = w; sky.height = h;
  const s = sky.getContext('2d'), r = stream(fixture.seed, 'sky');
  const g = s.createLinearGradient(0, 0, w * .15, h); g.addColorStop(0, '#70b9df'); g.addColorStop(.32, '#9ccfdf'); g.addColorStop(.6, '#dce8cf'); g.addColorStop(1, '#b5cb83'); s.fillStyle = g; s.fillRect(0, 0, w, h);
  s.filter = 'blur(28px)';
  for (let i = 0; i < 16; i++) {
    const x = w * (.28 + r() * .72), y = h * (.03 + r() * .34), radius = w * (.07 + r() * .15);
    const cloud = s.createRadialGradient(x, y, 0, x, y, radius); cloud.addColorStop(0, '#fcf4dd94'); cloud.addColorStop(.35, '#f5f1de64'); cloud.addColorStop(1, '#fcf9e800'); s.fillStyle = cloud; s.fillRect(x - radius, y - radius * .7, radius * 2, radius * 1.4);
  }
  s.filter = 'none';
  // A nearby overhanging branch gives the sky scale, with open space to its right.
  s.save(); s.filter = 'blur(2px)'; s.strokeStyle = '#607b48a0'; s.lineWidth = mobile ? 5 : 7;
  s.beginPath(); s.moveTo(-20, h * .15); s.bezierCurveTo(w * .04, h * .07, w * .24, h * .1, w * .37, -25); s.stroke();
  for (let i = 0; i < (mobile ? 32 : 55); i++) {
    const t = r(), x = w * (t * .36 - .03), y = h * (.12 - t * .17) + (r() - .5) * h * .12;
    leaf(s, x, y, w * (.025 + r() * .048), w * (.01 + r() * .015), -.4 + r() * 3.5, '#c0d78a', '#547f50', .4 + r() * .45);
  }
  s.restore();
  let renders = 0;
  return {
    draw(state, interaction, reduced) {
      const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5);
      const cw = Math.round(box.width * dpr), ch = Math.round(box.height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const c = canvas.getContext('2d'); c.setTransform(cw / w, 0, 0, ch / h, 0, 0); c.globalAlpha = 1; c.drawImage(sky, 0, 0);
      const timeSince = Math.max(0, (performance.now() - interaction.stamp) / 1000);
      const touch = { ...interaction, energy: interaction.held ? .8 : reduced ? interaction.energy * .45 : interaction.energy * Math.exp(-timeSince / 1.3) };
      const wind = reduced ? 0 : Math.sin(state.at * .45) * state.air * 2.5;
      c.drawImage(layers[0], wind * .4, 0);
      c.drawImage(layers[1], 0, 0);
      drawSpecimen(c, fixture, state, w, h, touch, mobile);
      c.globalAlpha = .83 + state.maturity * .17;
      // A smooth strip projection bends the cached surround locally. It does not
      // create a second plant graph or duplicate the untouched plant underneath.
      if (!reduced && touch.energy > .02) {
        const strips = 36, step = w / strips;
        for (let i = 0; i < strips; i++) {
          const x = i * step, span = Math.min(step + 2, w - x), distance = (x + step / 2) / w - touch.x;
          const bend = Math.exp(-distance * distance * 45) * touch.energy * (touch.x < .5 ? -1 : 1) * 11;
          c.drawImage(layers[2], x, 0, span, h, x + wind + bend, 0, span, h);
        }
      } else c.drawImage(layers[2], wind, 0);
      c.globalAlpha = 1;
      c.drawImage(layers[3], wind * 1.4, 0);
      drawOptics(c, optics, w, h, state, touch, reduced);
      if (document.activeElement === canvas && touch.active) {
        c.strokeStyle = '#fff6dc'; c.lineWidth = 1; c.globalAlpha = .7;
        const x = touch.x * w, y = touch.y * h; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke(); c.globalAlpha = 1;
      }
      canvas.dataset.frames = String(++renders); canvas.dataset.nodes = String(state.nodes.length); canvas.dataset.flowers = String(state.flowers.length); canvas.dataset.events = String(state.events);
      canvas.dataset.buffers = '8'; canvas.dataset.bufferSize = `${w}×${h}`;
    },
  };
}
