/* Fixed, seeded paper tooth for the standalone canopy study. */
(function (root) {
  'use strict';

  var REFERENCE_WIDTH = 900;
  var REFERENCE_HEIGHT = 1200;

  function hashSeed(seed) {
    var text = String(seed == null ? 'canopy-paper-1' : seed);
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function makeRandom(seed) {
    var state = seed >>> 0;
    return function () {
      state = state + 0x6D2B79F5 | 0;
      var value = state;
      value = Math.imul(value ^ value >>> 15, value | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function create(seed) {
    var canvas = document.createElement('canvas');
    canvas.width = REFERENCE_WIDTH;
    canvas.height = REFERENCE_HEIGHT;
    var ctx = canvas.getContext('2d');
    var image = ctx.createImageData(REFERENCE_WIDTH, REFERENCE_HEIGHT);
    var pixels = image.data;
    var rng = makeRandom(hashSeed(seed));

    // A softly interpolated low-frequency tooth field keeps the surface from
    // reading as television static while the independent grain stays fine.
    var toothWidth = 300, toothHeight = 400, tooth = new Int8Array(toothWidth * toothHeight);
    for (var t = 0; t < tooth.length; t++) tooth[t] = Math.round((rng() - .5) * 12);

    // Sparse, short fibres sit inside the grain rather than forming long lines.
    var fibres = [];
    for (var f = 0; f < 420; f++) {
      fibres.push({
        x: rng() * REFERENCE_WIDTH,
        y: rng() * REFERENCE_HEIGHT,
        length: 1 + Math.floor(rng() * 3),
        slope: (rng() - .5) * .55,
        tone: rng() < .5 ? -1 : 1,
        strength: 2 + rng() * 4
      });
    }

    function toothAt(x, y) {
      var gx = x / 3, gy = y / 3;
      var x0 = Math.floor(gx), y0 = Math.floor(gy);
      var fx = gx - x0, fy = gy - y0;
      var x1 = Math.min(toothWidth - 1, x0 + 1), y1 = Math.min(toothHeight - 1, y0 + 1);
      var a = tooth[y0 * toothWidth + x0], b = tooth[y0 * toothWidth + x1];
      var c = tooth[y1 * toothWidth + x0], d = tooth[y1 * toothWidth + x1];
      return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }

    // Texture is generated once at the reference size; draw() only scales this
    // fixed sample, so neither frame cadence nor render order changes the grain.
    for (var y = 0; y < REFERENCE_HEIGHT; y++) {
      for (var x = 0; x < REFERENCE_WIDTH; x++) {
        var index = (y * REFERENCE_WIDTH + x) * 4;
        var value = 128 + Math.floor(rng() * 91) - 45 + toothAt(x, y);
        pixels[index] = value;
        pixels[index + 1] = value;
        pixels[index + 2] = value;
        pixels[index + 3] = 255;
      }
    }

    fibres.forEach(function (fiber) {
      var startX = Math.round(fiber.x), startY = Math.round(fiber.y);
      for (var i = 0; i < fiber.length; i++) {
        var x = startX + i, y = Math.round(startY + i * fiber.slope);
        if (x < 0 || y < 0 || x >= REFERENCE_WIDTH || y >= REFERENCE_HEIGHT) continue;
        var index = (y * REFERENCE_WIDTH + x) * 4;
        var value = Math.max(0, Math.min(255, pixels[index] + fiber.tone * fiber.strength));
        pixels[index] = value;
        pixels[index + 1] = value;
        pixels[index + 2] = value;
      }
    });

    ctx.putImageData(image, 0, 0);

    return {
      draw: function (target, width, height) {
        if (!target || !(width > 0) || !(height > 0)) return;
        target.save();
        target.setTransform(1, 0, 0, 1, 0, 0);
        target.globalCompositeOperation = 'soft-light';
        target.globalAlpha = .28;
        target.drawImage(canvas, 0, 0, width, height);
        target.restore();
      },
      info: {
        width: REFERENCE_WIDTH,
        height: REFERENCE_HEIGHT,
        bytes: REFERENCE_WIDTH * REFERENCE_HEIGHT * 4
      }
    };
  }

  root.CanopyPaper = Object.freeze({ create: create });
})(globalThis);
