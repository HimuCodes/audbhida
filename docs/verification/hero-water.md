# Hero water / 21 October 2026

Himu requested replacing the glyph signature with a restrained adaptation of
[Fara Yan's Sparkles](https://farayan.me/sparkles), then clarified that the
water and sunlight must be rendered, rather than animating a photograph.

## Reference and adaptation

The live reference and its delivered water shader were inspected in Edge.
The local implementation follows its actual rendering method and scene:

- Camera `[-2.22,20.84,11.94]`, target `[-3.68,7.85,-4.34]`, 60° vertical FOV.
- Seeded 256×256 value-noise field; fractal wave height 2.7, scale .08,
  frequency multiplier 1.75 and octave amplitude multiplier .5.
- Three coarse octaves for bounded ray/height-field intersections; seven for
  finite-difference surface normals. At most 24 marching steps and six
  intersection refinements.
- Sun azimuth -2.8, elevation .85, warm `#ffe6cc` sunlight, strength 3,
  and a 256-exponent specular lobe. Surface/depth/scatter colours follow
  `#2F5F6B`, `#496e87`, `#7ddbca`, converted to linear light.
- Schlick Fresnel with water reflectance .02, reflected sky, diffuse light,
  crest transmission and ACES tone mapping.

This ports the water, rather than adding the reference's large sparkle species,
feedback masks, dense halftones and broad blur. Slow wave time and smaller sun
steering retain Himu's requested restraint. A small public link credits Fara Yan.
No artist images, typography, prose, React/Three runtime, iframe, or remote
runtime requests are embedded.

## Actual geometry and light

`src/lib/hero-water-renderer.ts` computes water intersections and normals for
every fragment. Pointer/touch changes the sun direction, with a damped response;
native Space/Enter moves the same sun. Wave motion changes the normals and
therefore the specular light. The only GPU texture is a locally seeded R8 noise
array. It receives no photograph or rendered print as a texture.

The hidden diagnostic views expose the same normals, specular light and
surface without direct specular light for browser verification. They have no
public UI. At identical times, changing sun direction preserves normals but
changes highlights. Changing time changes normals. The canonical frame is
deterministic.

## Lifecycle and fallback

The first page paint uses `public/images/hero-water.webp`, a canonical time-zero
frame generated from this renderer. The WebGL module initializes after two
animation frames and only for visible water. No JavaScript or unavailable
WebGL keeps that print. Reduced motion keeps it until explicit activation,
then renders one still per input, with no continuous loop. The print is never
the enhanced scene's source.

Canvas buffers cap at 480 pixels wide on desktop and 288 on mobile, with
24/20 fps caps. Offscreen, hidden tabs, and immersive Audbhida suspend rendering;
returning preserves the paused scene clock. Context loss reveals the canonical
print and restoration reconstructs the renderer. Touch retains native vertical
panning. No audio or Signal controller is created.

A Canvas2D trial measured approximately 77 ms/frame at 360×390; it was
insufficient for realistic moving light. This is one scoped dependency-free
WebGL2 island, matching the precedent of the independent Memory Study.

Verification: `node scripts/verify.mjs` and `node scripts/verify-hero-water.mjs`.
Canonical print generation: `node scripts/generate-hero-water-print.mjs`.
Browser captures are in ignored `.verification/hero-water/`.

Verified in production Edge: evolving normals; sun movement preserves geometry
while changing specular light; identical time/light reproduces pixels; zero
photo uploads; pause/resume on hidden tabs, offscreen and Audbhida; keyboard,
reduced motion, context recovery, no-JS/no-WebGL, five viewport widths and
native touch scrolling. The compressed fallback differs from its actual
canonical frame by a mean 2.39 channel values out of 255. The release gate
passed 78 tests, Astro diagnostics, static build and content/link checks.
