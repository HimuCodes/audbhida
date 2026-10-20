/* Deterministic, painted seasonal sprites for the standalone canopy study. */
(function (root) {
  'use strict';

  var DEFAULTS = {
    leaf: '#e59a28',
    leafLight: '#f4c65b',
    leafShadow: '#a84f24',
    petal: '#fff4e6',
    petalShade: '#e1bbb7',
    blush: '#d58b8d',
    center: '#8b592b',
    wood: '#543a27'
  };

  function colorsFor(palette) {
    var colors = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      colors[key] = palette && palette[key] ? palette[key] : DEFAULTS[key];
    });
    return colors;
  }

  function leafArt(g, pose, variant, palette) {
    var cycle = variant % 8;
    var asym = (((variant * 3) % 7) - 3) * 0.18;
    var tip = 19.2 + (cycle % 4) * 0.42;
    var top = 6.3 + (cycle % 3) * 0.38;
    var bottom = 5.2 + ((cycle + 1) % 4) * 0.32;
    var start = 2.1;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = palette.wood;
    g.lineWidth = 0.85;
    g.beginPath();
    g.moveTo(-1.2, 0.2);
    g.quadraticCurveTo(0.4, 0.05, start, 0);
    g.stroke();

    g.beginPath();
    g.moveTo(start, 0);
    if (pose === 'edge') {
      g.bezierCurveTo(6, -1.5, 12, -2.4 - asym * 0.4, tip - 1, -0.45);
      g.quadraticCurveTo(tip + 0.4, 0, tip, 0.35);
      g.bezierCurveTo(12.5, 1.7 + asym * 0.3, 5.8, 1.1, start, 0);
    } else if (pose === 'curl') {
      // Narrower blade with a rolled, re-entering tip instead of a smooth point.
      g.bezierCurveTo(6, -top * 0.62, 11, -top - asym * 0.45, 16, -top * 0.88);
      g.bezierCurveTo(18.2, -top * 0.74, tip - 0.5, -2.8, tip, -0.8);
      g.bezierCurveTo(tip + 1.4, 1.7, tip - 0.9, 4.1, tip - 3.4, 3.6);
      g.bezierCurveTo(tip - 6.1, 3.1, tip - 6.7, 0.3, tip - 4.4, -1.1);
      g.bezierCurveTo(tip - 2.1, -2.4, tip - 0.1, -0.1, tip - 2.7, 1.6);
      g.bezierCurveTo(14.8, bottom * 0.65, 8.4, bottom * 0.72, start, 0);
    } else {
      g.bezierCurveTo(5.5, -top * 0.72, 12.7 + asym, -top - asym, tip - 1.2, -0.8);
      g.quadraticCurveTo(tip + 0.9, -0.05, tip, 0.4);
      g.bezierCurveTo(14.7, bottom + asym, 7.1, bottom + 0.25, start, 0);
    }
    g.closePath();
    g.fillStyle = palette.leaf;
    g.fill();

    // A clean painted plane occupies one continuous side of the blade.
    g.beginPath();
    if (pose === 'edge') {
      g.moveTo(3.6, -0.1);
      g.quadraticCurveTo(11, -1.65, tip - 2.8, -0.65);
      g.quadraticCurveTo(12, -0.1, 4.5, 0.45);
    } else if (pose === 'curl') {
      g.moveTo(3, -0.2);
      g.quadraticCurveTo(9, -5.2, 15.4, -6.1);
      g.quadraticCurveTo(19, -5.7, tip - 1.6, -2.7);
      g.quadraticCurveTo(14.2, -1.1, 5.2, 1.1);
    } else {
      g.moveTo(3.1, -0.1);
      g.quadraticCurveTo(9, -5.7, 17.2, -5.4);
      g.quadraticCurveTo(13.7, -1.5, 5.1, 1.15);
    }
    g.closePath();
    g.fillStyle = palette.leafLight;
    g.globalAlpha = pose === 'edge' ? 0.48 : 0.78;
    g.fill();
    g.globalAlpha = 1;

    if (pose === 'curl') {
      // The rolled lip is a small shadow plane with a clear crease at its tip.
      g.beginPath();
      g.moveTo(tip - 6.5, 1.1);
      g.quadraticCurveTo(tip - 3.8, 3.2, tip - 2.2, 1.5);
      g.quadraticCurveTo(tip - 1.1, 0.2, tip - 3.1, -0.4);
      g.quadraticCurveTo(tip - 1.4, 2.6, tip - 5.8, 0.6);
      g.closePath();
      g.fillStyle = palette.leafShadow;
      g.globalAlpha = 0.86;
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = palette.leafShadow;
      g.lineWidth = 0.48;
      g.beginPath();
      g.moveTo(tip - 8.4, -1.1);
      g.quadraticCurveTo(tip - 4.4, 0, tip - 5.2, 3.1);
      g.stroke();
    } else {
      g.strokeStyle = palette.leafShadow;
      g.globalAlpha = 0.67;
      g.lineWidth = 0.48;
      g.beginPath();
      g.moveTo(start, 0);
      g.quadraticCurveTo(10.5, -0.35 + asym * 0.2, tip - 2.2, -0.1);
      g.stroke();
      g.globalAlpha = 1;
      if (pose === 'broad' && cycle % 3 === 0) {
        g.strokeStyle = palette.leafLight;
        g.globalAlpha = 0.48;
        g.lineWidth = 0.34;
        g.beginPath();
        g.moveTo(7.3, -0.25);
        g.quadraticCurveTo(9.1, -1.2, 11.1, -2.4);
        g.stroke();
        g.globalAlpha = 1;
      }
    }
    g.restore();
  }

  function petal(g, angle, length, width, fill, blush, variant) {
    var v = ((variant % 7) + 7) % 7;
    var lean = (v - 3) * 0.075;
    var shoulder = 0.94 + (v % 3) * 0.045;
    var tipX = 0.96 + ((v + 1) % 3) * 0.025;
    g.save();
    g.rotate(angle);
    g.translate(lean, 0);
    g.beginPath();
    g.moveTo(0, 0);
    // Unequal shoulders and a shallow split tip keep each petal from reading
    // as a repeated five-lobed badge.
    g.bezierCurveTo(length * 0.12, -width * (0.48 + lean), length * 0.38, -width * (1.02 + (v % 2) * 0.08), length * shoulder, -width * 0.58);
    g.quadraticCurveTo(length * (tipX + 0.045), -width * 0.24, length * tipX, -width * 0.11);
    g.quadraticCurveTo(length * (0.91 + lean * 0.12), -width * 0.015, length * (0.87 + lean * 0.08), width * (0.07 + (v % 3) * 0.018));
    g.quadraticCurveTo(length * (1.01 - lean * 0.12), width * 0.27, length * 0.83, width * 0.6);
    g.bezierCurveTo(length * (0.49 + lean), width * (0.98 + (v % 2) * 0.1), length * 0.17, width * (0.55 + lean * 0.25), 0, 0);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = 'rgba(116,76,56,0.34)';
    g.lineWidth = 0.34;
    g.beginPath();
    g.moveTo(length * 0.31, -width * 0.82);
    g.quadraticCurveTo(length * 0.62, -width * 0.98, length * 0.84, -width * 0.62);
    g.stroke();

    // Uneven blush at the base and one small shoulder plane read like paint.
    g.beginPath();
    g.moveTo(0.5, 0);
    g.quadraticCurveTo(length * (0.19 + lean), -width * 0.43, length * (0.35 + lean), -width * 0.22);
    g.quadraticCurveTo(length * (0.43 + lean), width * 0.04, length * 0.28, width * 0.29);
    g.quadraticCurveTo(length * 0.13, width * 0.32, 0.5, 0);
    g.closePath();
    g.fillStyle = blush;
    g.globalAlpha = 0.66;
    g.fill();
    g.globalAlpha = 1;
    if (v % 3 !== 1) {
      g.beginPath();
      g.moveTo(length * 0.3, -width * 0.3);
      g.quadraticCurveTo(length * 0.58, -width * (0.66 + (v % 2) * 0.08), length * 0.8, -width * 0.51);
      g.quadraticCurveTo(length * 0.62, -width * 0.31, length * 0.38, -width * 0.18);
      g.closePath();
      g.fillStyle = fill;
      g.globalAlpha = 0.38;
      g.fill();
      g.globalAlpha = 1;
    }
    g.restore();
  }

  function tinyLeaf(g, x, y, angle, palette, size) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(size * 0.44, -size * 0.66, size, 0);
    g.quadraticCurveTo(size * 0.45, size * 0.42, 0, 0);
    g.fillStyle = palette.leaf;
    g.fill();
    g.strokeStyle = palette.leafShadow;
    g.lineWidth = 0.38;
    g.stroke();
    g.restore();
  }

  function blossom(g, stage, variant, palette) {
    var centerX = 3.1 + (variant % 4) * 0.42;
    var centerY = (variant % 2 ? -0.45 : 0.45);
    var angleSets = [
      [-1.54, -0.31, 0.9, 2.08, 3.18],
      [-1.36, -0.12, 1.02, 2.23, 3.32],
      [-1.62, -0.42, 0.74, 1.87, 3.06],
      [-1.42, -0.22, 0.83, 2.16, 3.4]
    ];
    var angles = angleSets[variant % angleSets.length];
    var lengthSets = [
      [8.7, 9.5, 8.4, 9.1, 8.6], [9.5, 8.1, 9.7, 8.4, 9.2],
      [8.1, 9.8, 8.6, 9.6, 8.2], [9.2, 8.7, 9.3, 8.2, 9.6]
    ];
    var lengths = lengthSets[variant % lengthSets.length];
    var widths = [3.8, 4.4, 3.7, 4.1, 3.8];
    var i;

    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = palette.wood;
    g.lineWidth = 0.82;
    g.beginPath();
    g.moveTo(-1.2, 1.4);
    g.quadraticCurveTo(0.8, 0.95, centerX - 0.7, centerY + 1.5);
    g.stroke();

    if (stage === 'bud' || (variant % 5 === 0 && stage === 'open')) {
      tinyLeaf(g, 0.7, 0.95, -0.82, palette, 4.6);
      tinyLeaf(g, 1.1, 0.8, 2.95, palette, 4.1);
    }

    if (stage === 'bud') {
      g.beginPath();
      g.moveTo(centerX - 2.2, centerY + 1.8);
      g.bezierCurveTo(centerX - 4.3, centerY - 1.6, centerX - 1.7, centerY - 7.2, centerX + 1, centerY - 6.1);
      g.bezierCurveTo(centerX + 4.1, centerY - 4.5, centerX + 3.1, centerY + 0.4, centerX + 0.8, centerY + 1.8);
      g.quadraticCurveTo(centerX - 0.8, centerY + 2.7, centerX - 2.2, centerY + 1.8);
      g.fillStyle = palette.petal;
      g.fill();
      g.strokeStyle = palette.petalShade;
      g.lineWidth = 0.58;
      g.stroke();
      g.beginPath();
      g.moveTo(centerX - 2.4, centerY + 1.4);
      g.quadraticCurveTo(centerX - 0.6, centerY - 0.4, centerX - 0.7, centerY - 3.2);
      g.lineTo(centerX + 0.4, centerY + 1.3);
      g.quadraticCurveTo(centerX + 1.5, centerY - 1.4, centerX + 3, centerY - 2.8);
      g.quadraticCurveTo(centerX + 2.9, centerY + 0.4, centerX + 1.3, centerY + 1.7);
      g.closePath();
      g.fillStyle = palette.leafShadow;
      g.fill();
      g.restore();
      return;
    }

    if (stage === 'cup') {
      g.save(); g.translate(centerX, centerY);
      petal(g, -1.98, 8.6, 3.2, palette.petalShade, palette.blush, variant);
      petal(g, -0.66, 9.2, 3.5, palette.petal, palette.blush, variant + 1);
      petal(g, 0.44, 8.3, 3.0, palette.petal, palette.blush, variant + 2);
      petal(g, 1.28, 7.6, 2.65, palette.petal, palette.blush, variant + 3);
      g.restore();
      g.fillStyle = palette.center;
      g.beginPath();
      g.ellipse ? g.ellipse(centerX + 1.1, centerY - 0.15, 1.3, 1, -0.2, 0, Math.PI * 2) : g.arc(centerX + 1.1, centerY - 0.15, 1.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return;
    }

    if (stage === 'side') {
      // Side-facing blossoms compress into a cupped profile with the centre at the lip.
      g.save(); g.translate(centerX, centerY);
      petal(g, -1.12, 8.7, 1.85, palette.petalShade, palette.blush, variant);
      petal(g, -0.54, 9.5, 2.05, palette.petal, palette.blush, variant + 1);
      petal(g, 0.12, 8.9, 1.8, palette.petal, palette.blush, variant + 2);
      petal(g, 0.72, 8.2, 1.75, palette.petal, palette.blush, variant + 3);
      g.restore();
      g.fillStyle = palette.center;
      g.beginPath();
      g.arc(centerX + 4.6, centerY - 0.2, 1.05, 0, Math.PI * 2);
      g.fill();
      for (i = 0; i < 4; i++) {
        var sx = centerX + 4.5 + Math.cos(i * 0.6 - 1) * 1.5;
        var sy = centerY - 0.2 + Math.sin(i * 0.6 - 1) * 1.2;
        g.strokeStyle = palette.center;
        g.lineWidth = 0.38;
        g.beginPath(); g.moveTo(centerX + 4.2, centerY - 0.2); g.lineTo(sx, sy); g.stroke();
        g.fillStyle = palette.petalShade; g.beginPath(); g.arc(sx, sy, 0.38, 0, Math.PI * 2); g.fill();
      }
      g.restore();
      return;
    }

    // Five unequal overlapping petals, painted from rear to front.
    g.save(); g.translate(centerX, centerY);
    for (i = 0; i < 5; i++) {
      var petalIndex = (i + variant) % 5;
      var angle = angles[petalIndex] + ((variant % 4) - 1.5) * 0.035 + ((i % 2) ? 0.035 : -0.018);
      var length = lengths[petalIndex] + ((variant + i) % 3) * 0.42;
      var width = widths[(petalIndex + (variant % 2)) % 5];
      // Keep cream dominant; a muted shade appears on one tucked petal only
      // in selected flowers, avoiding the evenly striped badge effect.
      var fill = i === ((variant * 3 + 1) % 5) && variant % 3 === 1 ? palette.petalShade : palette.petal;
      petal(g, angle, length, width, fill, palette.blush, variant + i);
    }
    g.restore();

    g.fillStyle = palette.center;
    g.beginPath();
    g.arc(centerX, centerY, 1.25, 0, Math.PI * 2);
    g.fill();
    for (i = 0; i < 7; i++) {
      var a = i * Math.PI * 2 / 7 + (variant % 5) * 0.11;
      var sx = centerX + Math.cos(a) * 2.25;
      var sy = centerY + Math.sin(a) * 1.95;
      g.strokeStyle = palette.center;
      g.lineWidth = 0.42;
      g.beginPath(); g.moveTo(centerX, centerY); g.lineTo(sx, sy); g.stroke();
      g.fillStyle = palette.petalShade;
      g.beginPath(); g.arc(sx, sy, 0.42, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  function createAtlas(makeSprite, palette) {
    if (typeof makeSprite !== 'function') throw new TypeError('createAtlas needs makeSprite');
    var colors = colorsFor(palette || {});
    var leaves = [], flowers = [], petals = [];
    var poses = ['broad', 'curl', 'edge'];

    for (var li = 0; li < 24; li++) {
      (function (index) {
        var pose = poses[index % poses.length];
        leaves.push(makeSprite(26, 22, 2, 11, function (g) { leafArt(g, pose, index, colors); }));
      })(li);
    }

    for (var fi = 0; fi < 24; fi++) {
      (function (index) {
        var stage = index < 12 ? 'open' : index < 16 ? 'cup' : index < 20 ? 'bud' : 'side';
        var variant = index % 8;
        flowers.push(makeSprite(34, 32, 15, 16, function (g) { blossom(g, stage, variant, colors); }));
      })(fi);
    }

    for (var pi = 0; pi < 8; pi++) {
      (function (index) {
        var length = 8.4 + (index % 4) * 0.42;
        var width = 2.7 + (index % 3) * 0.22;
        petals.push(makeSprite(14, 11, 1, 5.5, function (g) {
          petal(g, index % 2 ? -0.12 : 0.12, length, width,
            index % 4 === 3 ? colors.petalShade : colors.petal, colors.blush, index);
        }));
      })(pi);
    }

    return { leaves: leaves, flowers: flowers, petals: petals };
  }

  root.SeasonalMaterials = Object.freeze({ createAtlas: createAtlas });
})(globalThis);
