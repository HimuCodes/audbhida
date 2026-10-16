# Audbhida — three procedural worlds

Prototype milestone, 17 October 2026. **Awaiting Himu's visual approval. PR #4
stays open and unmerged.** These captures replace the earlier pale-membrane
direction for review; they do not declare the visual design approved.

The references become operations: crop, blur, bloom, connect, refract, scratch,
smear, grow, relay, echo and reveal. All imagery is generated in Canvas2D.

## Compare the same ages

| World / seed | 10 seconds | 30 seconds | 60 seconds |
| --- | --- | --- | --- |
| A — Sky Bloom / `10DC` | [10s](sky-bloom-10s.png) | [30s](sky-bloom-30s.png) | [60s](sky-bloom-60s.png) |
| B — Botanical Blueprint / `202F` | [10s](botanical-blueprint-10s.png) | [30s](botanical-blueprint-30s.png) | [60s](botanical-blueprint-60s.png) |
| C — Meadow Signal / `08E6` | [10s](meadow-signal-10s.png) | [30s](meadow-signal-30s.png) | [60s](meadow-signal-60s.png) |

![Sky Bloom, 60 seconds](sky-bloom-60s.png)
![Botanical Blueprint, 60 seconds](botanical-blueprint-60s.png)
![Meadow Signal, 60 seconds](meadow-signal-60s.png)

All three use **84 BPM, C major, 16 bars**, density 3, mutation 2, memory 5,
entropy .75, growth 0 and all layers enabled. Motifs remain seed-derived;
the music has not been homogenized to produce these pictures. The private
capture harness replays the unchanged four-bar scheduling rules, microtiming
and managed-entry topology prewarm at exact musical ages. It draws the real
renderer at 30 Hz, without creating an AudioContext or adding a public test
route/scene override. Each scene reaches one Bloom under the existing rules.
All nine PNGs repeat pixel-identically in a second run of the same browser.
Fixtures pin director hashes, topology/event counts and Bloom checkpoints.

## Material and event grammar

- **Sky Bloom:** asymmetric blue light field, soft cloud accumulations, broad
  green gradient leaves, a saturated coral Bloom, white cables and gestures,
  two crop panes and a narrow refractive ribbon. The left field stays open.
- **Botanical Blueprint:** a green specimen on a cool pale surface, graphite
  signal paths, drafting arc/ticks, restrained red glyph punctuation, a white
  optical blossom, two crops and a glass ribbon. The right field stays open.
- **Meadow Signal:** blue upper light and chlorophyll below, bounded grass
  clusters in three focus bands, small white/blue floral points, white patch
  geometry and gestures, three crops and a pale radial Bloom. The upper field
  stays open; its soft foreground differs from the exact midground paths.

| Existing event | Prototype presentation |
| --- | --- |
| Pulse / Packet | Traveling cable impulses / queued dots |
| Anchor | Socket punctuation and vascular attachment |
| Body | Leaf unfurling, gradient matter and meadow maturity |
| Gate | Crop aperture reveal |
| Relay | Cable rerouting and a new crop destination |
| Echo | Offset crop of a delayed snapshot |
| Noise / Vector | Seeded, local gestural curves and scratches |
| Air | Cloud brightness and diffusion |
| Error | Brief local crop displacement; disabled with reduced motion |
| Bloom | Scene-specific petals, veins and pollen at the original birth/node |
| Hold | Sustained cable; Body also supplies the refractive ribbon |

The garden remains authoritative. Leaf attachments use its nodes; the stem
is a continuous simplification, and other branches are selected by addressed
visual streams. About **36–38%** of the mature graph is represented as drawn
strokes in these fixtures. Canonical glyph geometry, recurrence, Bloom
eligibility and counts are untouched. The only gesture change is inverse
coordinate picking for the new scene projection; its intents and audio logic
remain intact. The screenshot review caught disconnected stems, which were
joined before the final gallery was recorded.

## Performance and verification

Isolated headless Edge, Windows, 1440×1000, DPR 1, silent 60–70-second replay:

| World | Frames / 10s | Frame interval p95 / maximum | Draw + event feed p95 | Observed JS heap |
| --- | --- | --- | --- | --- |
| Sky Bloom | 601 | 16.8 / 17.6 ms | 2.5 ms | 4.34 MB |
| Botanical Blueprint | 601 | 16.8 / 17.3 ms | 2.1 ms | 4.23 MB |
| Meadow Signal | 600 | 16.8 / 33.2 ms | 2.3 ms | 4.46 MB |

These are local renderer profiles, not a physical-phone/Safari claim or a
controlled comparison with the earlier 1280×900 live-controller baseline.
Meadow dropped one interval. Heap was observed without forced collection and
excludes GPU allocations. Synchronous capture throughput has occasional large
flush/GC outliers; it is not the live-frame metric. Raw [capture metrics](capture-metrics.json)
and [frame profiles](frame-profiles.json) retain those observations.

Expensive botanical blur is cached at 5 Hz in one buffer capped at 960×720.
Atmosphere is capped at 512×320; two snapshot buffers share that cap. Desktop
limits are 18 grass clusters, 8 ports, 7 live cables, 4 gestures, 3 panes and
the original 3 Blooms. Mobile/preview limits are smaller. There is no DOM per
particle, new dependency, remote image or full-screen recursive feedback.

All existing gates pass: Astro (zero diagnostics), **58 unit tests**, unchanged
music/source fixtures, build/content verification (31 pages, 537 links),
production and development browser tests, experience, UI, audio-loading and
three 48-second real audio renders. Ten complete stereo recordings decode;
render peaks are .6045, .6140 and .6311, with finite output and sustained tails.
[Regression evidence](verification.json) retains the suite status and entry/
restoration proof. Entry/history/73F2 restoration, audio sources, mix, composition,
topology and supplied writing remain unchanged.

## Deliberately left for human review

This is a bounded first vocabulary, not the full proposed material catalog.
Clouds currently read as diffuse optical light; the leaf and flower silhouettes
remain graphic. Crop sources can be quiet or similar, especially in Meadow.
The smear/echo is a short local snapshot offset, not an accumulating simulation.
Other flower families, stronger liquid deformation, richer optical imperfections
and broader composition biases are unimplemented. Structural SVG/no-JS output
keeps its existing score representation rather than raster-scene fidelity.

All nine desktop states were visually inspected. Their three colour/material
identities and negative-space biases are clear; whether their botanical
softness, gestures and crop balance feel right remains Himu's decision.
**Stop here. No further archetypes, Crystal/Glass scenes, R2, merge or deployment.**
