# Audbhida hybrid: current implementation scope

The latest follow-up is the [open-sky botanical colour and Memory-light canopy study](audbhida-canopy-light-study.md), approved after Himu's review of the flat hybrid. Continue its existing open composition with multicoloured foliage, softened wood and independent, default-off Halo and Bloom controls. Earlier captures remain preserved. The phase-one record below is retained as history rather than approval of the flat style as the final direction.

Himu approved proceeding with the [supplied hybrid specification](audbhida-hybrid-implementation.md) on 2026-10-20. That file preserves the supplied document verbatim. This note records the implementation scope agreed in the review conversation.

The branch is `codex/audbhida-canopy-light-hybrid`, created from `codex/memory-canopy-reference` at `e4b60b9`. The earlier art-direction branch is already an ancestor; there is no second merge.

## Current milestone

Only Phases 0 and 1 are authorized for this implementation unit:

1. Record the existing homepage, Memory Study, Audbhida and both standalone canopy studies.
2. Build a separate static composition study with authored branches, attached green leaves, restrained blue-green background, depth attributes and bounded seeded variation.
3. Capture desktop and mobile across six deterministic seeds and stop for composition review.

The study lives in `experiments/audbhida-hybrid-composition/`. Nothing imports it into the public site or existing musical runtime. Canvas2D is sufficient to review the static geometry and materials; this does not replace the specified WebGL2 lighting foundation for Phase 2.

## Clarifications carried into later phases

- Grain remains off. The warm halo and transmitted-leaf qualities Himu approved remain lighting references, localized to illuminated regions rather than removed in the name of restraint.
- Existing audio composition and timing remain authoritative. During Signal integration, choose one visual growth state; the current runtime feeds its legacy garden before forwarding events to artwork, so merely adding a second growing scene is insufficient.
- Map existing musical layers and gesture intents to environmental responses. Do not introduce a new musical generator to match the illustrative event table.
- Set explicit population and render-target memory caps before the lighting transplant. Quality tiers may reduce presentation detail without changing the musical sequence or seed identity.
- Hero water is a separate later milestone. Replacing the currently specified canonical glyph hero requires an explicit site-contract update during integration. The existing Memory Study remains independent.

No shadows, transmission, halo, flowers, paper, wind, signal responses or hero water are part of this milestone. Human composition approval is required before Phase 2; no merge or deployment is part of this unit.

## Evidence

The [baseline record](../verification/audbhida-hybrid-baseline.md) links the eight original captures and source manifest. The study README records material reuse, deliberate exclusions, current geometry limits and review captures.

## Reference refinement after the first composition review

Himu clarified the meaning of hybrid with a [new four-panel canopy reference](../../experiments/audbhida-hybrid-composition/review/composition-v2/reference.png): retain the original canopy's cute leaf silhouettes and combine them with the Memory canopy's cel-shaded leaf appearance. The four panels also establish a stronger blue-sky/green-leaf relationship with pale gold, copper and blush accents.

This revision translates that feedback into stronger colour separation and a fuller upward-looking canopy. The landscape framing and same-seed comparison are implementation choices for reviewing the four colour readings: a shared 1200 × 900 scene makes material differences easier to judge. The first pass remains preserved in `review/composition-v1/` and commit `98f7fbc`.

The change remains a composition/material study. Flat cel colour planes are not the later geometry-driven shadow or transmission pipeline. Flowers, clouds, grain, wind, audio responses and public-site integration remain outside this revision.
