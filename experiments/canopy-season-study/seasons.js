/* Weighted, seed-stable colour and visibility recipes for the seasonal canopy study. */
(function (root) {
  'use strict';

  function freezeRecipe(recipe) {
    Object.freeze(recipe.palette);
    Object.freeze(recipe.density);
    return Object.freeze(recipe);
  }

  var recipes = [
    freezeRecipe({
      id: 'blue-spring', name: 'Blue Spring', weight: 24,
      palette: {
        skyTop: '#5E9EC4', skyBottom: '#A8D1D7', surround: '#DCE8E2',
        wood: '#354538', woodLight: '#78846A', twig: '#4B6351',
        leaf: '#4D7B45', leafLight: '#89A960', leafShadow: '#36523B',
        petal: '#FFF6E9', petalShade: '#E7D4C7', blush: '#E7A9AD', center: '#C99348'
      },
      density: { upperLeaves: 0.76, upperFlowers: 0.84, lowerFlowers: 0.18 },
      mood: 'clear spring air'
    }),
    freezeRecipe({
      id: 'blush-bloom', name: 'Blush Bloom', weight: 17,
      palette: {
        skyTop: '#CE939D', skyBottom: '#E5B4B9', surround: '#E7ECE6',
        wood: '#584039', woodLight: '#92705E', twig: '#76584D',
        leaf: '#55784B', leafLight: '#91A96C', leafShadow: '#3C5741',
        petal: '#FFECE8', petalShade: '#E6C4C5', blush: '#CE8B9C', center: '#C99655'
      },
      density: { upperLeaves: 0.65, upperFlowers: 0.96, lowerFlowers: 0.38 },
      mood: 'soft blossom weather'
    }),
    freezeRecipe({
      id: 'summer-jade', name: 'Summer Jade', weight: 24,
      palette: {
        skyTop: '#3C83AE', skyBottom: '#83B9C0', surround: '#D8E7DC',
        wood: '#53422D', woodLight: '#88704A', twig: '#706044',
        leaf: '#356C4B', leafLight: '#78A95F', leafShadow: '#264D3B',
        petal: '#F5F0DE', petalShade: '#DDD1B8', blush: '#D4A59A', center: '#D6B45C'
      },
      density: { upperLeaves: 0.96, upperFlowers: 0.12, lowerFlowers: 0.04 },
      mood: 'deep summer shade'
    }),
    freezeRecipe({
      id: 'ember', name: 'Ember', weight: 17,
      palette: {
        skyTop: '#35677E', skyBottom: '#B67856', surround: '#E6B98D',
        wood: '#4B302B', woodLight: '#896044', twig: '#744333',
        leaf: '#C56A26', leafLight: '#EDAA3D', leafShadow: '#7C3E2B',
        petal: '#FFF0D9', petalShade: '#E2A07A', blush: '#C9664D', center: '#704A32'
      },
      density: { upperLeaves: 0.82, upperFlowers: 0.22, lowerFlowers: 0.26 },
      mood: 'late light and copper'
    }),
    freezeRecipe({
      id: 'frost', name: 'Frost', weight: 10,
      palette: {
        skyTop: '#AFC9D3', skyBottom: '#DCE5E4', surround: '#ECF0EB',
        wood: '#6C7470', woodLight: '#A5ACA3', twig: '#818D8A',
        leaf: '#567B73', leafLight: '#9DB3A0', leafShadow: '#425E5B',
        petal: '#F5F2EA', petalShade: '#CCD3DB', blush: '#D4C3D1', center: '#B8A37A'
      },
      density: { upperLeaves: 0.18, upperFlowers: 0.28, lowerFlowers: 0.10 },
      mood: 'quiet winter morning'
    }),
    freezeRecipe({
      id: 'night-bloom', name: 'Night Bloom', weight: 7,
      palette: {
        skyTop: '#172D48', skyBottom: '#234B65', surround: '#14263B',
        wood: '#302F32', woodLight: '#625752', twig: '#4B4547',
        leaf: '#355D52', leafLight: '#74906F', leafShadow: '#263F3C',
        petal: '#D5DCEB', petalShade: '#8999B8', blush: '#BA8297', center: '#E0B56E'
      },
      density: { upperLeaves: 0.44, upperFlowers: 0.68, lowerFlowers: 0.42 },
      mood: 'still flowers after dusk'
    }),
    freezeRecipe({
      id: 'signal-rare', name: 'Signal Rare', weight: 1,
      palette: {
        skyTop: '#484B69', skyBottom: '#646782', surround: '#E1DDE4',
        wood: '#37313D', woodLight: '#777081', twig: '#51495B',
        leaf: '#6D815A', leafLight: '#A8B681', leafShadow: '#3F5145',
        petal: '#F7A3A7', petalShade: '#C6687E', blush: '#E98394', center: '#EBC46D'
      },
      density: { upperLeaves: 0.62, upperFlowers: 0.24, lowerFlowers: 0.1 },
      mood: 'one bright note in the grove'
    })
  ];

  var byName = new Map(recipes.map(function (recipe) { return [recipe.id, recipe]; }));

  function hashSeed(value) {
    var text = String(value == null ? '' : value);
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return hash >>> 0;
  }

  function all() { return recipes.slice(); }
  function byId(id) { return typeof id === 'string' ? byName.get(id) : undefined; }
  function choose(seed) {
    var value = hashSeed(seed) / 4294967296 * 100;
    for (var i = 0; i < recipes.length; i++) {
      value -= recipes[i].weight;
      if (value < 0) return recipes[i];
    }
    return recipes[recipes.length - 1];
  }

  Object.defineProperty(root, 'SeasonalSheets', {
    value: Object.freeze({ all: all, byId: byId, choose: choose, hashSeed: hashSeed }),
    configurable: true,
    writable: false
  });
})(globalThis);
