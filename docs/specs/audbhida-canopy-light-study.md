# Audbhida: open-sky botanical colour with Memory lighting

Himu approved this follow-up on 2026-10-20 after rejecting the flat hybrid's direction: “proceed keep dont add halo though lets see”. The resulting canopy was accepted at `d5b2b48`. Himu then requested “add halo and bloom as well just to check keep the toggle please also I love this one”. This is the current standalone art-study scope, following the [earlier hybrid studies](audbhida-hybrid-phase-one.md).

The subsequent three-image clarification identifies this lit, open-sky canopy as **#3 / Hybrid**, the dense Memory reconstruction as **#2**, and the original floral illustration as **#1**. Continue #3 directly: its composition, #2's lighting system and #1's asymmetric leaf character. The stronger multicolour pass is preserved at `b2ae225` and `review/botanical-v1/`.

The stronger still at `9ed2067` establishes three foliage masses, fewer wire-like connections, clearer depth and light hierarchy, and sparse warm accents. Himu approved the resulting direction: “i love where this is now honestly”. Himu subsequently approved the sunlight implementation below, retaining that composition and colour.

## Approved sunlight extension

Himu requested implementation of “Sunlight through the Audbhida canopy”: fixed upper-right sun, wind-revealed rays, bloom and faint coloured lens flare, following the observed [Touch of sun](https://farayan.me/touch) reference. This remains a standalone study. Music, procedural growth and public-site integration are later work.

- Preserve the `9ed2067` geometry arrays, strides, foliage colours and Memory-derived lighting. Motion metadata lives in separate attachment maps and a parent-first pose graph. Major limbs/backbones remain fixed; shoots pivot at attached roots, with base-zero leaf flutter and consistent normal transforms. Visible geometry, shadows, transport and the sunlight mask consume the same pose. Zero wind reproduces the approved still exactly.
- Fix the source at bottom-left normalized **(0.802, 0.849)** with radius **1.2% of canvas width**. Use a full-resolution antialiased visible core and independent solar exposure. Half-resolution 2× MSAA RGB-transmission/alpha-gap masking drives a 32-tap exposed-aperture reduction and quarter-resolution 24-sample rays with eight soft aperture streaks. Opaque wood blocks solar energy; thin leaves filter it by pigment. Blue sky cannot originate leaf bloom. Broad source glare, source bloom and existing leaf extraction remain separate.
- Place two faint mint/peach lens spots on the opposite side of image centre from the sun. Source visibility controls their brightness; wind does not move their axis.
- Keep the ordinary preview on the still. A sunlight-preview link enables sun, rays, flare, halo, bloom and wind **0.35**. Retain all material controls and add Wind, Pause/Resume and Gust. Wind changes ease over **350 ms**; a brief gust peaks at **0.75**. Native keyboard controls, selected options and paused state survive seed changes/refresh. Pause holds the current pose; hidden/offscreen time does not accumulate. Reduced motion uses static light. Cap animation at **30 FPS** and keep it silent.
- Preserve the fallback print, earlier evidence and all 39 existing checks. Add deterministic replay, attachment, source-only opaque coverage, fine-wood, clear-sky starburst, control/lifecycle and resource checks. Capture six desktop/mobile seeds, held poses and a short breeze recording under `review/sun-v1/`.
- Count all added GPU allocations, including motion maps and pose storage. Retain **64/32 MiB** desktop/compact limits, with additions below **4/2 MiB**. Use no new dependency or temporal optical history. Commit verified wind, sunlight and final controls/evidence separately, then push the current branch.

The following sections describe the retained still foundation; the sunlight extension supersedes their historical static-only scope.

## Direction

Use the existing Memory canopy's geometry-driven soft shadows and thin-leaf transmission as the rendering foundation. These effects are already active; do not treat their addition as future work or replace them with painted shading. Keep the rounded leaf character and open poster composition. Concentrate foliage into a stronger upper-left mass, an elegant upper-right mass and softer lower-right support, with fewer isolated sprigs around the central opening.

Preserve the authored primary limb paths, widths and parent attachments. Prune and regroup child foliage, shorten field tethers, remove redundant fine shoots and reduce isolated central sprigs. Canonical sky coverage moves from 46.28% to **62.61%**, measured through the depth-tested coverage pass. Every remaining shoot and leaf stays attached.

Keep green families dominant, followed by lime and cool sage; confine blush/copper/amber/peach to two upper pockets. The six review seeds average approximately 69% green, 16% lime, 10% sage and 5% warm accents. Near leaves are richer/darker with more pronounced material planes, mid leaves remain readable, and far leaves are cooler/lighter with less contrast. Fine and secondary wood receive softer material treatment; distant shoots blend toward the same sky colour at their screen position while remaining opaque shadow casters.

Use one shared upper-right light bearing for the sky's broad airlight and the leaf illumination field. Keep the blue continuous and slightly richer, without clouds. The illumination field is an artistic intensity cue over the existing directional shadow/transport system, not a new physical light simulation.

Retain independent Halo and Bloom controls, both off by default. Switching both off restores the current material pass exactly. Bloom stays close to bright foliage; halo spreads a warmer, wider glow from the same illuminated regions. Opaque wood interiors remain protected and diagnostic views bypass both effects. Sky alpha carries a material tag so a brighter sky cannot originate glow. Transmission through a leaf follows material thickness, overlap, source visibility and its pigment's absorption. Grain, clouds, flowers, sound, musical integration and growth animation are outside this pass.

## Isolation

The new study is `experiments/audbhida-canopy-light/` on `codex/audbhida-canopy-light-hybrid`. The original canopy, Memory canopy reference, flat hybrid captures, public Memory page, homepage and musical engine remain preserved. The site imports none of the new files. No new package, merge or deployment is required.

## Current implementation

- Authored curved primary limbs and seeded child scaffolds replace the photo-traced tree.
- Three visible foliage scales and depths supply large near leaves, medium clusters and a fine distant canopy. Mid/far roots sample three concentrated density fields with shorter parent tethers.
- Parent links, attached shoots and thin tapered connectors retain the structural relationships. Offscreen source leaves project real additional shadows.
- Rounded asymmetric leaf contours are rendered with 16 boundary points and a center fan. Folded, camera-facing normals determine surface light and transmission over restrained authored leaf planes. Near leaves keep stronger colour/shape cues; far material is lighter, cooler and less contrasted. Width-based wood classes soften the thin tips of authored limbs without changing their paths.
- The Memory-derived PCSS and four-band optical-depth approximation remain bounded, with a separate opaque-wood depth map. Intervening canopy absorption retains the green approximation; individual leaves select green, copper, blush or gold absorption by pigment. The finish performs local colour/tone grading. Optional bloom and halo use leaf-only bright extraction and separate quarter-resolution blur targets; every allocation counts toward the existing resource budgets.
- The default scene remains a deterministic still. Optional attached wind animates the same renderer. Keyboard controls compare material and solar effects; seed changes reconstruct the scene while retaining selections. No-JavaScript and unavailable-WebGL states use the accepted print, and reduced motion uses a static zero-wind light state.

This is a stylized thin-material lighting study, not a complete scattering, refraction or photorealistic tree simulation. The large boughs and authored sky opening remain deliberate composition choices for review. A future musical-growth pass needs its own approved integration into the existing event stream.

## Review

The [study README](../../experiments/audbhida-canopy-light/README.md) links six-seed desktop/mobile captures, optical comparisons, allocation estimates, browser checks and the breeze recording. The sunlight extension lives in `review/sun-v1/`; `poster.png` and all earlier review folders remain unchanged. The hierarchy still and its evidence remain preserved in `review/hierarchy-v1/`.
