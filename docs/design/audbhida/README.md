# Audbhida design system · seasonal sheets

This is a review package for a family of illustrated botanical sky sheets. It describes the standalone seasonal study; it does not replace an existing study, public route, or musical engine. The page keeps a quiet editorial frame around one dominant portrait illustration and a small set of native controls.

Run `node experiments/canopy-season-study/serve.mjs`, then open the [study](http://127.0.0.1:4412/) or the [visual design system](http://127.0.0.1:4412/system/). Rebuild scoped tokens and the exact glyph reference with `node docs/design/audbhida/build.mjs`. The package adds no rendering dependency. The system's seven-print reference uses the study's captured pixels and actual material atlas.

## The seasonal family

One connected branching scaffold carries seven named colour and visibility recipes. Recipe values in [`experiments/canopy-season-study/seasons.js`](../../../experiments/canopy-season-study/seasons.js) are canonical for sheet colours and organ-density factors.

| Sheet | Weight | Direction |
| --- | ---: | --- |
| Blue Spring | 24 | Clear blue sky, fresh green leaves, light blossoms. |
| Blush Bloom | 17 | Rose sky, green foliage, rose-tinted petals. |
| Summer Jade | 24 | Full jade foliage and sparse flowers. |
| Ember | 17 | Gold, copper and warm leaf tones against late light. |
| Frost | 10 | Cool pale sky, subdued foliage and quiet flowers. |
| Night Bloom | 7 | Flat dark blue sky, muted leaves, pale blossoms; no glow. |
| Signal Rare | 1 | Smoky violet and olive with coral blossoms as the unusual accent. |

Weights total 100. `SeasonalSheets.choose(seed)` is deterministic; `hashSeed` supplies the seed-addressed variation used by the scaffold and organ thinning. A visit without an explicit seed starts fresh. A saved seed reproduces its seasonal choice; an explicit sheet link can pin a named recipe. Choosing or linking a sheet never changes the composer seed. There is no automatic seasonal slideshow or note-driven palette cycling.

The density values (`upperLeaves`, `upperFlowers`, `lowerFlowers`) are factors from 0 to 1, applied using stable organ addresses. Leaf and lower-flower factors thin the existing arrays; upper flowers are selected from the original upper-leaf addresses with a maximum candidate probability of .30. They do not re-roll the major branch paths. A recipe is one coherent palette, not a per-leaf colour lottery. Signal Rare stays a single chromatic interruption rather than rainbow confetti.

## Branches and materials

The study retains the supplied [Autumn Canopy.html](../../../Autumn%20Canopy.html) scaffold. Its SHA-256 is `57cfea99e1fc2699ac35c1efa045573d60d986dc5072626f0ec02dcb64f6000c`; keep that source unchanged. The derived scaffold preserves its authored large paths while seed-addressed small twigs and attached organs provide restrained variation. Root relationships and the connected silhouette take precedence over extra density. Leave readable sky between branches, keep the crown hierarchy legible at thumbnail size, and avoid detached flower clouds or filling the centre just to satisfy a coverage target.

[`materials.js`](../../../experiments/canopy-season-study/materials.js) contains the study's cached Canvas2D leaf and flower atlas. It is the current authority for the painted botanical organ shapes: broad, curled and edge-on leaves; attached buds; open and side-facing blossoms. Keep the shapes simple and visibly attached. Use the recipe's wood, twig, leaf, petal, blush and centre roles as solid colours. Uneven contours, sparse directional dabs and overlapping planes provide painted character. Broad sky marks are baked once; bark marks follow the limb's curvature. The canonical presentation is a still sheet; the gentle breeze is optional and small. Rays, halo, bloom, fine grain overlays, subsurface-scattering effects and a WebGL lighting stack are not requirements for this family.

The original signal glyph sheet at [`public/archive/signal-glyphs.svg`](../../../public/archive/signal-glyphs.svg) remains supplemental instrumentation grammar. Preserve its twelve source forms and provenance; it is not the flower atlas and does not define leaf or blossom shapes. Keep glyphs small, sparse and causally attached if they are shown in a future integrated visualizer.

### Paper finish

The optional finish in [`paper.js`](../../../experiments/canopy-season-study/paper.js) follows a fresh visual comparison of Fara's Garden, Dappled light and Sparkles with the local Memory material. Memory's hand-drawn grass image is composed at the end of its lighting pipeline; its tactile drawing is more important than a generic noise filter. The Audbhida pass uses an original generated substrate rather than transferring that grass image. See the [source comparison](../../research/audbhida-paper-fara-notes.md).

Keep the paper's coherent tooth and sparse fibres still in sheet space. Generate it only for a seed/backing-size change. Let the existing painted leaf and petal marks carry their own material character. Soft-light composition keeps cream petals legible; an uneven edge is dimmed for Night Bloom so it does not become a glowing frame. The Paper finish checkbox changes no branch geometry, time or sound state. Off restores the exact flat print at `853f971`; links preserve the chosen finish. Earlier flat comparisons remain under `review/season-v1/`, and new evidence is under `review/paper-v1/`.

## The future musical contract

The seasonal study is silent and owns an independent art seed. Existing musical and glyph architecture remains the contract for a later integration: preserve the named layers Pulse, Body, Grain and Air, and consume the existing scheduled `SignalEvent` stream rather than generating a second musical system. The event already carries note or chord data, interval, velocity, duration, layer, sample role and its scheduled time. Those fields can support a visual response; the seasonal study does not currently map them to its branches.

| Existing event | Possible later response | Keep persistent |
| --- | --- | --- |
| Pulse with interval and velocity | Mark an onset, then extend or reinforce one attached shoot in the direction of the actual interval. | Growth remains after its emphasis fades. |
| Body with actual chord notes | Reinforce an existing fork or develop a locally eligible blossom. | Branch memory survives phrase changes. |
| Grain with sample role | Add bounded local organ detail; distinguish bed, melody and accent without free particles. | Beds settle; accents fade locally. |
| Air with duration | Add a slow, low-amplitude atmospheric movement. Air is a musical layer, not the Entropy control. | No topology changes from the animation frame. |

These are future mappings, not current seasonal-study behavior. Use scheduled event time rather than render-frame timing. Keep musical and visual random streams addressed independently: changing sheet colour, organ density or drawing detail must never alter notes, rhythm, sample choice or composer state. The art seed controls only the illustrated scaffold and its recipe. `bend` and `offsets` in `SignalEvent` are seeded visual values, not measured audio or MIDI pitch bend.

The [main-branch audit and proposed evolution sequence](../../research/audbhida-seasonal-music-evolution.md) pins the existing composer to `4333709`. For integration, one experience seed supplies named musical and visual streams. Stable authored attachment IDs are the seam between the current mature boughs and new event-grown shoots. Keep the two timescales clear: brief local articulation on notes; persistent shoots, reinforcement, buds and rare mature flowers over phrases/minutes. Preserve the current seasonal specimen rather than treating every painted background blossom as one of the engine's three mature-bloom slots. The paper surface stays constant through all those changes.

Sound remains opt-in under the existing shared consent lifecycle. A fresh direct Signal visit is silent; only a trusted sound action unlocks audio. A future visual integration must not make seasonal selection or an animation start play sound.

## Type, controls and fallback

Keep the site shell warm and quiet: paper, graphite and Inter for readable text; IBM Plex Mono only for seed, short values and instrumentation. Let the artwork own its botanical colours, drawn from the ink-garden wash family so every season reads as pigment on the owner's paper. Use a clear heading, one large illustration, a short mood line and native controls for a new sheet, recipe selection and optional breeze. Keep keyboard focus visible and mobile layout intentional. The still seasonal print (Signal Spring) remains meaningful without JavaScript; the seasonal controls progressively enhance it.

No seasonal-sheet work changes public routes. Preserve the Memory Study, the standalone canopy and light studies, the Audbhida musical workbench, existing prints and archived references. This package is a visual review surface, not a migration plan.

## Proposed quality targets

The current seasonal renderer uses cached Canvas2D shapes. For a later combined music-and-visual profile, keep 30 FPS as the target, p95 frame interval at or below 40 ms, and visual main-thread work below 8 ms while the composer and voices run. Keep owned visual resources near 32/16 MiB desktop/compact; retain the existing 64/32 MiB GPU limits if a GPU backend is later justified. These are proposed budgets, not measurements or claims about a phone. Measure backing canvases, cached atlases and typed arrays explicitly, and report CPU time separately.

Before integration, compare all seven still sheets at portrait and thumbnail sizes, check a pinned seed link and a fresh reload, then profile the real event trace with sound muted and enabled. Confirm reduced-motion, keyboard, no-JavaScript, hidden/offscreen and context-loss behavior. Verify unchanged musical fingerprints and topology when only a visual recipe or drawing budget changes.

## Reference files

| File | Authority |
| --- | --- |
| `experiments/canopy-season-study/seasons.js` | Canonical recipe names, weights, palette roles and density factors. |
| `experiments/canopy-season-study/scaffold.js` | Derived Autumn Canopy branch scaffold and source hash. |
| `experiments/canopy-season-study/materials.js` | Cached leaf and flower shape atlas. |
| `experiments/canopy-season-study/renderer.js` | Standalone Canvas2D rendering and mild breeze. |
| `public/archive/signal-glyphs.svg` | Original supplemental signal-glyph construction sheet. |
| `SPEC.md`, `TOKENS.css` | Current site and musical behavior contracts. |

Treat the seasonal sheet set as a consistent family. Changes to the scaffold, recipe roles or musical contract should remain separately reviewable from changes to the renderer.

## Production integration

The canopy is no longer the public /signal artwork: on 21 October 2026 Himu
retired it in favour of the living-ink renderer — see the
[living-ink contract](../../specs/audbhida-living-ink.md) and the
[port log](living-ink-port.md). The integration contract that once wired this
family into production ([../../specs/audbhida-seasonal-integration.md](../../specs/audbhida-seasonal-integration.md))
is superseded, `src/lib/seasonal/` no longer has a live importer, and its
evidence stays a historical record under `docs/verification/seasonal-integration/`.
The standalone seasonal sheet remains silent and unchanged as a study.
