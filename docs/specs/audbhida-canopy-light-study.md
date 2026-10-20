# Audbhida: denser canopy with Memory lighting

Himu approved this follow-up on 2026-10-20 after rejecting the flat hybrid's direction: “proceed keep dont add halo though lets see”. The resulting canopy was accepted at `d5b2b48`. Himu then requested “add halo and bloom as well just to check keep the toggle please also I love this one”. This is the current standalone art-study scope, following the [earlier hybrid studies](audbhida-hybrid-phase-one.md).

## Direction

Use the existing Memory canopy's geometry-driven soft shadows and thin-leaf transmission as the rendering foundation. Bring back the original canopy's rounded leaf character, create fuller foliage at several scales and depths, and let lighting define the leaf surfaces. Build one green scene before returning to colour variants.

Preserve the accepted geometry, materials and lighting. Add independent Halo and Bloom controls for comparison, both off by default. Switching both off must recover the accepted image exactly. Bloom stays close to bright foliage; halo spreads a warmer, wider glow from the same illuminated regions. Opaque wood interiors remain protected and diagnostic views bypass both effects. Transmission through a leaf continues to follow material thickness, overlap and source visibility. Grain, clouds, flowers, sound, musical integration and growth animation are outside this pass.

## Isolation

The new study is `experiments/audbhida-canopy-light/` on `codex/audbhida-canopy-light-hybrid`. The original canopy, Memory canopy reference, flat hybrid captures, public Memory page, homepage and musical engine remain preserved. The site imports none of the new files. No new package, merge or deployment is required.

## Current implementation

- Authored curved primary limbs and seeded child scaffolds replace the photo-traced tree.
- Three visible foliage scales and depths supply large near leaves, medium clusters and a fine distant canopy. Mid/far roots sample a weighted two-dimensional field rather than concentrating every leaf along the large boughs.
- Parent links, attached shoots and thin tapered connectors retain the structural relationships. Offscreen source leaves project real additional shadows.
- Rounded asymmetric leaf contours are rendered with 16 boundary points and a center fan. Folded, camera-facing normals determine surface light and transmission rather than permanent painted colour bands.
- The Memory-derived PCSS and four-band optical-depth approximation remain bounded, with a separate opaque-wood depth map. The baseline finish performs local colour/tone grading. Optional bloom and halo use thresholded bright extraction and separate quarter-resolution blur targets; every allocation counts toward the existing resource budgets.
- The scene is a deterministic still. Keyboard controls compare shadows, transmission, halo and bloom; seed changes reconstruct the scene. Halo/Bloom selections persist in the URL through refresh and seed changes. The accepted baseline still serves reduced motion, no-JavaScript and unavailable-WebGL states.

This is a stylized thin-material lighting study, not a complete scattering, refraction or photorealistic tree simulation. The large boughs and authored sky opening remain deliberate composition choices for review. A future musical-growth pass needs its own approved integration into the existing event stream.

## Review

The [study README](../../experiments/audbhida-canopy-light/README.md) links six-seed desktop/mobile captures, light/transmission comparisons, GPU-resource estimates and browser checks. The accepted `review/light-v1/` evidence and fallback print remain unchanged; optional-effects evidence lives in `review/optics-v1/`. Review the rendered image before adding motion or musical growth. All earlier art-study evidence remains available for comparison.
