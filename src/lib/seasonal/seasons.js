/* Weighted, seed-stable colour and visibility recipes for the ink garden.
   All recipes now read as ink pigment on the site's warm paper (hima light),
   keeping only the seasonal variation in wash strength, moss/blush balance
   and one late graphite night among the moods. */
  function freezeRecipe(recipe) {
    Object.freeze(recipe.palette);
    Object.freeze(recipe.density);
    return Object.freeze(recipe);
  }

  const recipes = [
    freezeRecipe({
      id: 'blue-spring', name: 'Signal Spring', weight: 24,
      palette: {
        skyTop: '#EFEDE9', skyBottom: '#F4F2EE', surround: '#F8F7F5',
        wood: '#3A3A37', woodLight: '#74726A', twig: '#55604F',
        leaf: '#87A08F', leafLight: '#A8C4AD', leafShadow: '#5F7466',
        petal: '#FDF9F4', petalShade: '#DCC4C7', blush: '#C6A4A6', center: '#B58A4A'
      },
      density: { upperLeaves: 0.76, upperFlowers: 0.84, lowerFlowers: 0.18 },
      mood: 'cobalt pings on warm paper'
    }),
    freezeRecipe({
      id: 'blush-bloom', name: 'Rose Wash', weight: 17,
      palette: {
        skyTop: '#F0EBE7', skyBottom: '#F6F1EC', surround: '#F8F7F5',
        wood: '#4A3F3B', woodLight: '#8B7466', twig: '#6B5A50',
        leaf: '#8AA085', leafLight: '#B3C4A5', leafShadow: '#5D6F57',
        petal: '#FBF1EE', petalShade: '#E3C7C9', blush: '#C68A95', center: '#BC955B'
      },
      density: { upperLeaves: 0.65, upperFlowers: 0.96, lowerFlowers: 0.38 },
      mood: 'dusty rose ink weather'
    }),
    freezeRecipe({
      id: 'summer-jade', name: 'Jade Wash', weight: 24,
      palette: {
        skyTop: '#E9EDE8', skyBottom: '#F0F3EE', surround: '#F8F7F5',
        wood: '#43423C', woodLight: '#7E7A68', twig: '#5D6248',
        leaf: '#789470', leafLight: '#9CB877', leafShadow: '#4E6950',
        petal: '#F6F2E4', petalShade: '#D9D1B7', blush: '#CFA79B', center: '#C0A254'
      },
      density: { upperLeaves: 0.96, upperFlowers: 0.12, lowerFlowers: 0.04 },
      mood: 'moss pooling in shade'
    }),
    freezeRecipe({
      id: 'ember', name: 'Ember Ink', weight: 17,
      palette: {
        skyTop: '#ECE5DD', skyBottom: '#F4EDE2', surround: '#F8F7F5',
        wood: '#46332C', woodLight: '#8A6A4C', twig: '#6F4C39',
        leaf: '#C07845', leafLight: '#D9A153', leafShadow: '#7C4A30',
        petal: '#FBF0E2', petalShade: '#E0C1A6', blush: '#C17A58', center: '#8A633F'
      },
      density: { upperLeaves: 0.82, upperFlowers: 0.22, lowerFlowers: 0.26 },
      mood: 'copper pigment at last light'
    }),
    freezeRecipe({
      id: 'frost', name: 'Pale Frost', weight: 10,
      palette: {
        skyTop: '#F0F0EE', skyBottom: '#F6F5F3', surround: '#F8F7F5',
        wood: '#5A605E', woodLight: '#9AA2A0', twig: '#7B8583',
        leaf: '#8FA6A0', leafLight: '#B8C4BD', leafShadow: '#64766F',
        petal: '#F5F2EC', petalShade: '#D3D8D8', blush: '#CDBFC9', center: '#B3A47C'
      },
      density: { upperLeaves: 0.18, upperFlowers: 0.28, lowerFlowers: 0.10 },
      mood: 'almost no ink at all'
    }),
    freezeRecipe({
      id: 'night-bloom', name: 'Ink Night', weight: 7,
      palette: {
        skyTop: '#23262E', skyBottom: '#2B3038', surround: '#F8F7F5',
        wood: '#2C2B30', woodLight: '#5E564F', twig: '#484549',
        leaf: '#47635C', leafLight: '#7C947E', leafShadow: '#2F4A46',
        petal: '#D5DCEB', petalShade: '#8A99B8', blush: '#B28396', center: '#D8B470'
      },
      density: { upperLeaves: 0.44, upperFlowers: 0.68, lowerFlowers: 0.42 },
      mood: 'graphite flowers after dusk'
    }),
    freezeRecipe({
      id: 'signal-rare', name: 'Signal Rare', weight: 1,
      palette: {
        skyTop: '#EAEBE9', skyBottom: '#F1F2F0', surround: '#F8F7F5',
        wood: '#39353F', woodLight: '#736C80', twig: '#4E4758',
        leaf: '#6A7D5C', leafLight: '#A4B47E', leafShadow: '#40504A',
        petal: '#F5B3B6', petalShade: '#C4687E', blush: '#E98593', center: '#E6C26C'
      },
      density: { upperLeaves: 0.62, upperFlowers: 0.24, lowerFlowers: 0.1 },
      mood: 'one bright cobalt note in the grove'
    })
  ];

  var byName = new Map(recipes.map(function (recipe) { return [recipe.id, recipe]; }));

  function hashSeed(value) {
    var text = String(value == null ? '' : value);
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return hash >>> 0;
  }

  export function all() { return recipes.slice(); }
  export function byId(id) { return typeof id === 'string' ? byName.get(id) : undefined; }
  export function choose(seed) {
    var value = hashSeed(seed) / 4294967296 * 100;
    for (var i = 0; i < recipes.length; i++) {
      value -= recipes[i].weight;
      if (value < 0) return recipes[i];
    }
    return recipes[recipes.length - 1];
  }

  export { hashSeed };
