/* Painted, deterministic plant materials for the standalone canopy study. */
(function (root) {
  'use strict';

  function random(seed) {
    var state = seed >>> 0;
    return function () {
      state = state + 0x6D2B79F5 | 0;
      var value = state;
      value = Math.imul(value ^ value >>> 15, value | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function createAtlas(makeSprite) {
    if (typeof makeSprite !== 'function') throw new TypeError('createAtlas needs makeSprite');
    var rng = random(0xB07A_1CA1);
    var leaves = [], flowers = [], petals = [], leafMeta = [], flowerMeta = [];
    var greens = [
      ['#34552e', '#3d6d38', '#94b565'], ['#3d6333', '#4b7b3e', '#a7c778'],
      ['#4d723a', '#608e49', '#b8cf88'], ['#294c2c', '#345f37', '#87aa61'],
      ['#5a7845', '#719656', '#b0c47c'], ['#597840', '#6f9650', '#b6cc87'],
      ['#38582a', '#466e35', '#91ad69'], ['#677e4a', '#819e5c', '#bfce96']
    ];
    var petalPalettes = [
      ['#fff8e9', '#f1e5d2', '#d7c4a8'], ['#fff5e5', '#f1dfc9', '#d4bba4'],
      ['#fff7ed', '#f2e4df', '#dfc3c4'], ['#fff2e9', '#edcbd0', '#c993a0'],
      ['#fff8ed', '#f4e8dc', '#e5c6c9'], ['#fff4e9', '#e8c5ca', '#bf8f9c']
    ];

    function pathLeaf(g, pose, family, variant) {
      var pal = greens[family], asym = (rng() - 0.5) * 1.2;
      var tipX = 21.5 + (variant - 1) * 0.45;
      var top = pose === 'broad' ? 8.2 : pose === 'curl' ? 6.8 : 3.5;
      var bottom = pose === 'broad' ? 7.0 : pose === 'curl' ? 5.4 : 2.8;
      var bend = pose === 'curl' ? -2.4 : pose === 'edge' ? -1.2 : 0.3;
      // A short, visible petiole flows directly into the asymmetric blade.
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = pal[0]; g.lineWidth = 1.05;
      g.beginPath(); g.moveTo(-1.1, 0.3); g.quadraticCurveTo(0.2, 0.15, 2.8, 0); g.stroke();
      var wash=g.createLinearGradient(2,-5,19,4);
      wash.addColorStop(0,pal[2]);wash.addColorStop(.45,pal[1]);wash.addColorStop(1,pal[0]);
      g.fillStyle = wash; g.beginPath(); g.moveTo(2.25, 0.1);
      if (pose === 'edge') {
        g.bezierCurveTo(7, -2.5, 14, -3.2 + asym, tipX - 1, -1.0);
        g.quadraticCurveTo(tipX + 0.2, -0.2, tipX, 0.45);
        g.bezierCurveTo(14, 1.0, 7, 2.4, 2.25, 0.1);
      } else {
        g.bezierCurveTo(6, -top * .8, 12 + bend, -top - asym, tipX, -0.75);
        g.quadraticCurveTo(tipX + 1.25, -0.15, tipX + .2, 0.75);
        if (pose === 'curl') {
          g.bezierCurveTo(16, 2.1, 12, bottom + 1.5, 7.2, bottom * .62);
          g.quadraticCurveTo(4.3, 4.1, 2.25, .1);
        } else {
          g.bezierCurveTo(15, bottom + asym, 7, bottom + .8, 2.25, .1);
        }
      }
      g.fill();
      // Quiet painted plane; it follows the blade and leaves the edge unlit.
      g.fillStyle = 'rgba(222,231,190,' + (pose === 'edge' ? '.13' : '.18') + ')';
      g.beginPath(); g.moveTo(3.4, -.15); g.quadraticCurveTo(11, -top * .52, tipX - 2.6, -1.05);
      g.quadraticCurveTo(13, -.5, 5.1, 1.15); g.closePath(); g.fill();
      if (pose === 'curl') {
        g.strokeStyle = 'rgba(38,74,47,.58)'; g.lineWidth = .55;
        g.beginPath(); g.moveTo(3, .1); g.quadraticCurveTo(11, 2.8, 18.8, -.35); g.stroke();
        g.fillStyle=pal[2];g.globalAlpha=.30;g.beginPath();g.moveTo(7,3.2);
        g.quadraticCurveTo(13,6.8,18.8,-.35);g.quadraticCurveTo(12,4.2,7,3.2);g.fill();g.globalAlpha=1;
        g.strokeStyle = 'rgba(226,233,195,.30)'; g.lineWidth = .45;
        g.beginPath(); g.moveTo(7, 3.2); g.quadraticCurveTo(12, 5.1, 17.2, 1.5); g.stroke();
      } else {
        g.strokeStyle = 'rgba(34,70,44,.65)'; g.lineWidth = .58;
        g.beginPath(); g.moveTo(2.3, .05); g.quadraticCurveTo(11, -.25, tipX - 1.5, -.15); g.stroke();
        if (pose !== 'edge') {
          g.strokeStyle = 'rgba(221,231,194,.29)'; g.lineWidth = .38;
          for (var v = 0; v < 3; v++) {
            var x = 6.1 + v * 3.45, side = v % 2 ? 1 : -1;
            g.beginPath(); g.moveTo(x, -.12);
            g.quadraticCurveTo(x + 1.5, side * 1.1, x + 3.0, side * (2.5 + (v % 2) * .5)); g.stroke();
          }
        }
      }
    }

    for (var family = 0; family < 8; family++) {
      ['broad', 'curl', 'edge'].forEach(function (pose, variant) {
        var label = ['broad leaf', 'curled leaf', 'edge-on leaf'][variant] + ' · green ' + (family + 1);
        leaves.push(makeSprite(25, 21, 1, 10.5, function (g) { pathLeaf(g, pose, family, variant); }));
        leafMeta.push({ pose: pose, label: label });
      });
    }

    function petal(g, angle, length, width, colors, offset) {
      g.save(); g.translate(offset || 0, 0); g.rotate(angle);
      var wash = g.createLinearGradient(0, -width, length, width);
      wash.addColorStop(0, colors[2]); wash.addColorStop(.35, colors[1]); wash.addColorStop(1, colors[0]);
      g.fillStyle = wash; g.beginPath(); g.moveTo(-1, 0);
      g.bezierCurveTo(length * .16, -width * .8, length * .57, -width * 1.16, length * .91, -width * .48);
      g.quadraticCurveTo(length * 1.08, 0, length * .92, width * .36);
      g.bezierCurveTo(length * .58, width * 1.03, length * .18, width * .7, -1, 0); g.fill();
      g.strokeStyle = 'rgba(151,111,104,.22)'; g.lineWidth = .38;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(length * .54, -.3, length * .91, -.12); g.stroke();
      g.restore();
    }

    function flowerArt(g, family, pose, variant) {
      var colors = petalPalettes[family % petalPalettes.length];
      var centerX = 3.2 + (variant % 3) * 1.15, centerY = (variant % 2 ? -.8 : .65);
      // A slender pedicel and small calyx keep buds and cups attached to a branch.
      g.strokeStyle = '#657c50'; g.lineWidth = .8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-1.4, 1.8); g.quadraticCurveTo(1.1, 1.2, centerX - 1, centerY + 1); g.stroke();
      g.fillStyle = '#728952'; g.beginPath(); g.moveTo(centerX - 1.8, centerY + 1.5);
      g.quadraticCurveTo(centerX - 1.5, centerY + 3.7, centerX + .3, centerY + 3.0);
      g.quadraticCurveTo(centerX + .6, centerY + 1.5, centerX, centerY + .3); g.fill();
      if (pose === 'bud') {
        g.fillStyle = colors[1]; g.beginPath();
        g.moveTo(centerX - 1.7, centerY + 1.2);
        g.bezierCurveTo(centerX - 4.2, centerY - 2.2, centerX - 1.1, centerY - 7.5, centerX + 1.5, centerY - 5.3);
        g.bezierCurveTo(centerX + 4.2, centerY - 2.5, centerX + 2.7, centerY + .6, centerX + .2, centerY + 1.6);
        g.quadraticCurveTo(centerX - .8, centerY + 2.2, centerX - 1.7, centerY + 1.2); g.fill();
        g.strokeStyle = 'rgba(157,116,105,.38)'; g.lineWidth = .45;
        g.beginPath(); g.moveTo(centerX - .5, centerY + .5); g.quadraticCurveTo(centerX + 1.4, centerY - 2, centerX + 1, centerY - 4.5); g.stroke();
        return;
      }
      if (pose === 'cup') {
        // Oblique, partly open corolla: overlapping petals are seen from the side.
        petal(g, -.72, 10.5, 3.5, colors, centerX - 1);
        petal(g, -.12, 11.2, 3.8, [colors[0], colors[1], colors[2]], centerX);
        petal(g, .48, 9.3, 3.4, colors, centerX + .4);
        g.fillStyle = colors[2]; g.beginPath(); g.ellipse(centerX + 1.4, centerY + .2, 2.1, 1.4, -.18, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ad925c'; g.beginPath(); g.arc(centerX + 1.5, centerY, 1.05, 0, Math.PI * 2); g.fill();
        return;
      }
      var count = 5 + (variant % 3 === 1 ? 1 : 0);
      var phase = variant * .27 - .32;
      for (var i = 0; i < count; i++) {
        var a = phase + i * Math.PI * 2 / count;
        var len = 9.0 + ((i + variant) % 3) * .65;
        petal(g, a, len, 3.8 + ((i * 2 + variant) % 3) * .4, colors, centerX);
      }
      g.fillStyle = '#a68b55'; g.beginPath(); g.ellipse(centerX, centerY, 1.4, 1.2, .18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e7d39a';
      for (var s = 0; s < 5; s++) {
        var sa = s * Math.PI * 2 / 5 + .15;
        g.beginPath(); g.arc(centerX + Math.cos(sa) * 2.15, centerY + Math.sin(sa) * 1.75, .43, 0, Math.PI * 2); g.fill();
      }
    }

    // Five petal palettes: sixteen distinct open silhouettes, four cups, four buds.
    for (var fi = 0; fi < 24; fi++) {
      var pose = fi < 16 ? 'open' : fi < 20 ? 'cup' : 'bud';
      var family = fi % petalPalettes.length;
      var variant = fi < 16 ? fi : fi - 16;
      var label = (pose === 'open' ? 'open blossom' : pose === 'cup' ? 'partly open blossom' : 'flower bud') + ' · ' + (family < 3 ? 'ivory' : 'blush') + ' ' + (family + 1);
      flowers.push(makeSprite(32, 30, 12, 15, function (g) { flowerArt(g, family, pose, variant); }));
      flowerMeta.push({ pose: pose, label: label });
    }

    for (var pi = 0; pi < 10; pi++) {
      var palette = petalPalettes[(pi * 3 + 1) % petalPalettes.length];
      var length = 10.5 + (pi % 4) * .7, width = 2.5 + (pi % 3) * .35;
      petals.push(makeSprite(15, 11, 1.5, 5.5, function (g) {
        petal(g, (pi % 2 ? -.08 : .12), length, width, palette, 0);
        g.strokeStyle = 'rgba(255,250,235,.5)'; g.lineWidth = .4;
        g.beginPath(); g.moveTo(1, 0); g.quadraticCurveTo(6, -.8, 10, -.3); g.stroke();
      }));
    }
    return { leaves: leaves, flowers: flowers, petals: petals, leafMeta: leafMeta, flowerMeta: flowerMeta };
  }

  root.CanopyBotanicals = Object.freeze({ createAtlas: createAtlas });
})(globalThis);
