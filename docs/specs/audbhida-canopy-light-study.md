# Audbhida: open-sky botanical colour with Memory lighting

Himu approved this follow-up on 2026-10-20 after rejecting the flat hybrid's direction: “proceed keep dont add halo though lets see”. The resulting canopy was accepted at `d5b2b48`. Himu then requested “add halo and bloom as well just to check keep the toggle please also I love this one”. This is the current standalone art-study scope, following the [earlier hybrid studies](audbhida-hybrid-phase-one.md).

The subsequent three-image clarification identifies this lit, open-sky canopy as **#3 / Hybrid**, the dense Memory reconstruction as **#2**, and the original floral illustration as **#1**. Continue #3 directly: its composition, #2's lighting system and #1's asymmetric leaf character. Himu then explicitly asked for more colour and variation, allowing multicoloured leaves. This later request takes precedence over the initial brief's rare-accent percentages.

## Direction

Use the existing Memory canopy's geometry-driven soft shadows and thin-leaf transmission as the rendering foundation. Preserve the open composition and rounded leaf character while mixing jade, fern, fresh green, lime, sage, copper, coral, blush and peach within one scene. Keep colour coherent along shoots, with gentle variation within each spray. Light operates over two or three subtle material planes; these planes do not replace geometry-driven shading.

Preserve the accepted geometry, leaf population and branch attachment. Change the materials and sky, not the scaffold or canopy coverage. Differentiate olive-brown primary wood, greener secondary wood and lower-contrast fine shoots. Keep a continuous, cleaner summer-blue sky with slight atmospheric whitening toward the light. The brief's 55–65% sky is an approximate compositional aspiration: actual depth-tested baseline coverage is 46.28% sky, so this material pass preserves that coverage rather than claiming the target was already met.

Retain independent Halo and Bloom controls, both off by default. Switching both off restores the current material pass exactly. Bloom stays close to bright foliage; halo spreads a warmer, wider glow from the same illuminated regions. Opaque wood interiors remain protected and diagnostic views bypass both effects. Sky alpha carries a material tag so a brighter sky cannot originate glow. Transmission through a leaf follows material thickness, overlap, source visibility and its pigment's absorption. Grain, clouds, flowers, sound, musical integration and growth animation are outside this pass.

## Isolation

The new study is `experiments/audbhida-canopy-light/` on `codex/audbhida-canopy-light-hybrid`. The original canopy, Memory canopy reference, flat hybrid captures, public Memory page, homepage and musical engine remain preserved. The site imports none of the new files. No new package, merge or deployment is required.

## Current implementation

- Authored curved primary limbs and seeded child scaffolds replace the photo-traced tree.
- Three visible foliage scales and depths supply large near leaves, medium clusters and a fine distant canopy. Mid/far roots sample a weighted two-dimensional field rather than concentrating every leaf along the large boughs.
- Parent links, attached shoots and thin tapered connectors retain the structural relationships. Offscreen source leaves project real additional shadows.
- Rounded asymmetric leaf contours are rendered with 16 boundary points and a center fan. Folded, camera-facing normals determine surface light and transmission over restrained authored leaf planes. Near leaves keep stronger colour/shape cues; far material receives a small cool attenuation.
- The Memory-derived PCSS and four-band optical-depth approximation remain bounded, with a separate opaque-wood depth map. Intervening canopy absorption retains the green approximation; individual leaves select green, copper, blush or gold absorption by pigment. The finish performs local colour/tone grading. Optional bloom and halo use leaf-only bright extraction and separate quarter-resolution blur targets; every allocation counts toward the existing resource budgets.
- The scene is a deterministic still. Keyboard controls compare shadows, transmission, halo and bloom; seed changes reconstruct the scene. Halo/Bloom selections persist in the URL through refresh and seed changes. The accepted baseline still serves reduced motion, no-JavaScript and unavailable-WebGL states.

This is a stylized thin-material lighting study, not a complete scattering, refraction or photorealistic tree simulation. The large boughs and authored sky opening remain deliberate composition choices for review. A future musical-growth pass needs its own approved integration into the existing event stream.

## Review

The [study README](../../experiments/audbhida-canopy-light/README.md) links six-seed desktop/mobile captures, light/transmission comparisons, GPU-resource estimates and browser checks. The accepted `review/light-v1/` and `review/optics-v1/` evidence remain unchanged; this material pass lives in `review/botanical-v1/` and updates the fallback print to match. Review the rendered image before adding motion or musical growth. All earlier art-study evidence remains available for comparison.
