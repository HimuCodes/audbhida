# Canopy direction: local code evidence

Research note · 2026-10-19 · planning only

This note maps the accepted upward flowering-tree art direction to code already
in this repository. It records existing behavior separately from proposed
work. The art study and its supplied source remain untouched by this audit.

## Repository state and authority

The current local baseline is commit
`4054e573f1722467fdee01a7b98f7be2681062f0`; it adds the standalone
`experiments/canopy-art-direction` study. The earlier local-main reference is
`4333709ce6eb1a03ec7277e40153628e0fda8dcc`, the v0.9.5 merge that does not
contain the study. These local commits were compared with `git show`; neither
is linked as a published GitHub commit. The [study README](../../experiments/canopy-art-direction/README.md#L7-L30)
and the local code paths cited below are the reviewable baseline.

The approved study preserves the supplied authored branch paths, keeps the
clear sky, and changes the foliage to green with ivory/blush flowers. It adds
seeded fine-twig variation and shares one wind field across branches and the
few drifting leaves/petals. It is standalone Canvas2D, has a still fallback,
and is not connected to music. Its recorded checks report repeatable stills,
keyboard wind, stopped hidden-tab frames, reduced-motion still, mobile fit,
no-JavaScript and no-Canvas poster, and an unchanged source hash. This is
review evidence for the study, not evidence that a production integration or
musical mapping already exists. [Study README, lines 7–30](../../experiments/canopy-art-direction/README.md#L7-L30),
[captured checks, lines 1–26](../../experiments/canopy-art-direction/review/checks.json#L1-L26).

The latest user direction makes the art-first upward flowering-tree music
visualizer the planning authority. The current local AGENTS instruction and
`docs/specs/audbhida-botanical-environment.md` describe the prior silent,
fixed orthographic environment with a CPU plant graph, a 30 Hz simulation,
and music kept on Sound. That is evidence about existing behavior and
implementation constraints; it does not govern the new product direction.
Keep existing public behavior in place until the separately planned
integration milestone. Memory remains its own study and route. [Prior
botanical contract, lines 1–33](../specs/audbhida-botanical-environment.md#L1-L33),
[current Audbhida behavior in SPEC.md](../../SPEC.md#audbhida-experience--v096).

## Reusable local evidence

**Tree and canopy material.** Memory provides the closest existing plant
implementation: three bounded plant configurations, curved connected stems,
twig/leaf placement, a named seeded stream, and an L-system-like expansion.
Its source leaf masks and camera are explicitly derived from and attributed
to Fara Yan's Garden. Treat the modeling and geometry organization as local
technical precedent; do not reuse Memory's silhouettes, textures, camera, or
finished look as the new canopy's art direction. The new canopy has its own
authored branches and leaves. [Memory geometry in `scene.ts`, lines 1–38](../../src/lib/memory/scene.ts#L1-L38),
[`foliage.ts`, lines 9–16 and 48–106](../../src/lib/memory/foliage.ts#L9-L16),
[Memory provenance and limitations, lines 43–61](../verification/memory-study-reference.md#L43-L61).

**Wind and geometry consistency.** Memory computes wind displacement from
stable vertex attributes, then uses its live canopy geometry for the sun-depth
pass. Receivers use that same depth texture. This provides a concrete local
pattern for avoiding a visual mismatch between swaying leaves and stationary
shadows. The contract's CPU garden also has a seeded spatial wind field and
separate plant response; its reduced-motion path settles positions. For a
Canvas illustration, the approved art study's shared branch field is a simpler
starting point: derive attached leaves and any cast marks from the same
deformed branch/leaf positions. [Memory shader, lines 7–25 and 88–114](../../src/lib/memory/shaders.ts#L7-L25),
[Memory render stages, lines 97–139](../../src/lib/memory/renderer.ts#L97-L139),
[garden wind field](../../src/lib/garden/fields.ts#L1-L25),
[plant response](../../src/lib/garden/response.ts#L1-L24).

**Light.** Memory proves a complete custom WebGL2 path is possible locally:
live geometry writes a floating-point depth texture, PCSS estimates
soft-shadow visibility, ground and grass consume that map, and separate
grading passes compose the pencil material. The verification note records
GPU fixtures and renderer timings for that study. These are Memory-specific
measurements; they do not predict canopy cost or establish a need for WebGL.
The most transferable principle is causal consistency: light and shadow
should respond to the geometry and sun that the visitor sees. For the
approved illustrated tree, defer shadow/transmission work until shape,
framing, and wind pass review. If a light layer is then needed, test a small
2D light/shadow cue tied to those silhouettes before considering a second
renderer. [Memory renderer, lines 13–18 and 97–139](../../src/lib/memory/renderer.ts#L13-L18),
[Memory verification results, lines 113–142](../verification/memory-study-reference.md#L113-L142).

**Musical events and visual growth.** The existing Sound workbench already
has a single `SignalClock` that dispatches `SignalEvent`s at scheduled times.
`mountInstrument` sends each event to audio and queues it for visual feeding;
its `InstrumentArtwork` interface currently receives that same event along
with the legacy 2D `GardenState`. It is therefore not a drop-in interface for
a new upward tree graph. The approved art study is currently an authored,
static large-branch composition with seeded fine-twig variation, not an
event-fed topology. Glyph ecology consumes the same event stream, but its
`matureBloom` rule is rare and allows at most two or three large flowers; it
does not implement a canopy with hundreds of small flowers. These are
different topology and visual-density decisions, not interchangeable
renderers. [Signal scheduler, lines 3–50](../../src/lib/signal/clock.ts#L3-L50),
[runtime interface and event dispatch, lines 13–18 and 62–96](../../src/lib/signal/runtime.ts#L13-L18),
[glyph event ecology, lines 17–48](../../src/lib/signal/glyph-events.ts#L17-L48),
[mature bloom rules, lines 15–28](../../src/lib/signal/bloom.ts#L15-L28).

**Determinism.** Both garden implementations use named seeded streams for
distinct decisions. The contract's 3D plant placement, leaf geometry and
growth likewise use separate named streams. Keep this approach in any
music-linked canopy: visual density, added leaf detail, or another renderer
must not consume a shared sequential random stream and thereby change musical
choices. [Signal PRNG call sites in `garden.ts`, lines 18–37 and 51–60](../../src/lib/signal/garden.ts#L18-L37),
[botanical placement and growth streams](../../src/lib/garden/world.ts#L14-L40),
[botanical leaf and growth streams](../../src/lib/garden/morphology.ts#L18-L60).

## Proposed sequence

These phases are recommendations, not completed work or performance claims.

1. **Plants:** refine the upward tree silhouettes, branch hierarchy, leaf
   shapes, and flower scale/spacing over the supplied authored tree. Keep the
   clear sky and the accepted green, ivory, and blush palette. Compare a few
   fixed seeds at desktop and portrait mobile sizes; keep the still fallback.
2. **Wind:** preserve the study's shared branch field and derive attached
   leaves and petals from it. Verify keyboard gust, pause, reduced motion,
   offscreen stop, and no-JavaScript/Canvas fallback at both sizes.
3. **Surface illumination:** add a restrained, local lighting cue only after
   plants and wind pass review. Compare the same fixed scene with and without
   the cue, keeping it attached to visible leaf/flower surfaces and a stated
   light direction.
4. **Cast shadows:** only after surface illumination reads well, test shadows
   from the same wind-deformed geometry. Review the moving silhouette against
   the receiver; use Memory's live-depth-map pipeline as evidence that this
   causal relationship is achievable, not as a requirement to port WebGL.
5. **Transmission:** test a restrained leaf/petal transmission cue after
   direct illumination and shadows are legible. Compare no transmission,
   simple silhouette/thickness tint, and a more detailed approximation on
   identical geometry and light. Do not label a tint as full subsurface
   scattering.
6. **Memory art adaptation:** after the new canopy's visual language is
   accepted, decide whether Memory should receive a separate art adaptation.
   Preserve its own route, renderer, attribution, and fallback; do not let
   canopy work silently replace Memory's current artwork.
7. **Music:** prototype event-to-growth mappings against the actual
   `SignalEvent` stream. Resolve where topology lives, how scheduled event time
   maps to simulation steps, and whether flowers remain rare mature blooms or
   become many smaller blossoms. Replays and seeds must reproduce the same
   growth; rendering must not grow the tree. Existing branches survive phrase
   changes, and visual entropy affects future visual growth only.
8. **Site integration:** once art and event mapping pass review, integrate
   the canopy through a deep module and lazy Astro island. Preserve sound
   consent, keyboard/touch access, reduced-motion behavior, visibility
   pausing, no-JS content and static fallback. Existing public behavior stays
   in place until this milestone is implemented and reviewed.

The music gate must settle whether to adapt the legacy graph, move ownership
to a new event-fed canopy graph, or define a migration between them. Do not
run an autonomous `GardenWorld` growth loop beside a second event-fed graph:
that would create duplicate topology and time authorities. The current
`GardenWorld` does autonomous periodic growth on its own 30 Hz tick, while
`SignalClock` schedules musical events; resolve the ownership and tick mapping
before combining those modules. Root's final plan owns the detailed choice.

For Codebase Design terms: the proposed canopy module earns its seam if it
hides topology, seeded growth and rendering snapshots behind a small
interface. A pass-through wrapper around `GardenWorld` would add no depth.
There is one relevant variation today (legacy horizontal Signal garden versus
upward botanical canopy), so keep any adapter internal until a second real
consumer exists. [Current artwork seam](../../src/lib/signal/runtime.ts#L13-L18),
[current standalone passive island](../../src/lib/memory-study.ts#L1-L16).

## Lifecycle, accessibility, and delivery risks

- Sound remains opt-in. A visualizer must not enable audio on mount or on
  ordinary interaction. If it adopts the Sound workbench, preserve the
  existing shared-consent owner and unlock behavior; stop audio, event
  scheduling and rendering for hidden/inactive sessions. Memory is silent
  and passive; it is a lifecycle reference, not an audio owner. [SPEC shared sound
  consent](../../SPEC.md#shared-sound-consent), [Memory lifecycle, lines
  10–17 and 47–66](../../src/lib/memory-study.ts#L10-L17).
- Keep topology mutation event-driven. Do not let render cadence or resize
  create branches. Hidden/offscreen scenes should pause without catch-up;
  reduced motion should render settled/discrete updates. Keep a readable
  still and meaningful text without JavaScript or Canvas/WebGL. The art study
  and Memory already provide local examples of these fallback behaviors.
- Avoid importing renderer, shader, audio, or experimental files from a
  global Astro layout. Memory is dynamically imported only when its observed
  island enters view; Signal's runtime is also loaded from the instrument
  island. This keeps expensive code out of unrelated routes. Actual new
  canopy chunk size and frame cost are unknown until built and measured.
  [Memory island import, lines 10–17](../../src/components/lab/MemoryStudy.astro#L10-L17),
  [Signal lazy import, lines 28–33](../../src/components/signal/Instrument.astro#L28-L33),
  [Astro/Vite config](../../astro.config.mjs#L1-L14).
- The current `GardenWorld` advances on its own 30 Hz tick and emits growth
  periodically. Directly combining it with `SignalClock` without an ownership
  decision would create parallel topology and time authorities. Reuse its
  bounded graph and geometry ideas only after deciding how one graph consumes
  scheduled events and how any simulation tick derives from their time. [Garden
  world, lines 8–19 and 35–43](../../src/lib/garden/world.ts#L8-L19),
  [SPEC composition and transport](../../SPEC.md#composition).
- The approved Memory shader and Fara Yan artwork have explicit provenance.
  Keep that attribution with Memory and create the flowering canopy from the
  accepted supplied tree/art direction. Do not silently transplant Memory's
  credited leaf masks or Garden camera into the new work. [Memory reference
  and assets, lines 10–38](../verification/memory-study-reference.md#L10-L38).

## Target status

The current botanical contract lists renderer limits and desktop/mobile frame
interval targets, and explicitly says they are targets rather than
measurements. Memory's recorded sizes, counts, and timings belong to that
renderer. No canopy production payload, mobile thermal behavior, or integrated
music/visual timing has been measured in this audit. [Botanical contract,
lines 33–44](../specs/audbhida-botanical-environment.md#L33-L44), [Memory
verification note, lines 99–108](../verification/memory-study-reference.md#L99-L108).
