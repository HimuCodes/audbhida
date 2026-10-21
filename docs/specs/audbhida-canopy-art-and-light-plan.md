# Audbhida: flowering canopy, plants before light

19 October 2026 · researched plan and standalone implementation record

## Decision and authority

Develop the accepted upward-looking, illustrated flowering canopy. Preserve the
clear blue sky, authored sweeping limbs, green foliage, ivory/blush flowers,
and open space between them. Improve the plants, then add one light layer at a
time. Adapt the resulting botanical language to Memory in a separate study.
Connect the accepted canopy to the existing evolving procedural music only
after the art and material reviews.

This follows Himu's latest direction. It replaces the **future product target**
of the earlier [silent orthographic botanical contract](audbhida-botanical-environment.md).
That contract remains a record of the earlier milestone; it is not a reason to
remove music from the eventual Audbhida. Current public routes, Memory, Sound,
sound-consent behavior, and portal behavior stay as implemented until the
integration phase. Update their detailed SPEC sections with that phase's actual
design before changing them. This document authorizes a sequence of reviewable
studies, not an immediate renderer rewrite or site replacement.
Before immersive integration, replace AGENTS.md's old contract pointer and
retire the old contract's conflicting entry/audio instructions together with
the detailed SPEC update. Standalone plant studies do not depend on that work.

The fixed comparison is local commit **`4054e57`**,
[Canopy art direction](../../experiments/canopy-art-direction/README.md).
Its branch composition and kinematics derive from the user-supplied
`Autumn Canopy.html`; preserve that provenance. The original source remains
unchanged. The rejected pond and shader-canopy experiments are not foundations
for this plan.

## What the research changes

Three research notes contain the evidence, limitations, and direct sources:

- [Fara Yan: all seven projects, light and material](../research/canopy-fara-lighting.md).
- [Rendering libraries and existing projects](../research/canopy-rendering-options.md).
- [Our implementation, main versus this branch, and integration risks](../research/canopy-local-code.md).

Fara's [Dappled light](https://farayan.me/dappled) explicitly uses L-systems
and percentage-closer soft shadows. [Garden](https://farayan.me/garden) builds
on it with foliage rules, drawn grass, and colour-grading passes. In direct
inspection, recognizable leaf shadows, broad soft shade, pencil marks, and
yellow-green light work together. Our transferable lesson is to author the
plant, the illumination, and the drawing finish separately, then judge their
combination. This is our design inference from her work, not a claim that
Garden implements leaf subsurface scattering.

[Touch of sun](https://farayan.me/touch) supplies another material reference:
direct inspection after a poke revealed a warm hand against blue sky, with
a bright source exposed between fingers. Our inference is to study blocked
versus exposed light and warmth around a backlit form in the later leaf/petal
pass. The page does not document its rendering method; this is not evidence
that it uses a scattering shader.

Our [Memory implementation](../verification/memory-study-reference.md) already
demonstrates live geometry, shared wind, silhouette-aware depth, PCSS, separate
light and grading passes, and a static print. Reuse that causal discipline.
Its ground camera, credited grass/leaf assets, colour grade, and measured cost
belong to Memory; they do not automatically fit an upward canopy.

[The Algorithmic Beauty of Plants, chapter 1](https://algorithmicbotany.org/papers/abop/abop-ch1.pdf)
provides branching/organ-placement models. Use those ideas for consistent
growth rules inside the authored composition. A general L-system is not a
substitute for choosing a convincing silhouette.

The library review supports **native Canvas2D for the next passes**. The
accepted composition already exists in it. No package has been installed and
no new-backend payload or performance has been measured.

## Art direction that stays fixed

The tree should read as an intimate illustration of looking upward. The
large dark bough supplies weight; fine flowering branches provide a lighter
counterpart. Sky remains a substantial connected opening. Colour stays inside
the artwork; the site shell retains its quiet paper and graphite treatment.

Keep the approved portrait framing and deliberate fit on mobile. Do not
stretch it into a landscape hero or fill every sky gap. Keep the present blue
background drawing. During Step 3, Himu explicitly requested a visible sun and
more paper texture/grain, citing Touch of sun, Dappled light, Sparkles and our
Memory study. That updates the earlier sky-unchanged constraint: a small warm
source behind the plants and an independently switchable seeded print finish
are now part of this pass. It does not authorize changing the sky composition.
Clouds, pond simulation,
sparkle fields, drifting particle systems, extra interface chrome, and musical
effects are outside those studies.

The current illustration succeeds at composition and colour. Remaining
problems to investigate are visible repeated leaf stamps, uniform flower
facing, twig/limb transitions, and depth relationships. Treat these as art
questions with close-up evidence, not instructions to increase object counts.

Use two coherent botanical families: a leafy upper tree with sparse small
blossoms, and finer, more open flowering branches below. They can be stylized;
do not present an invented mixture as a named botanical species. Leaf
attachment, petioles, bud positions, and flower clusters should follow a
consistent rule within each family.

## The build sequence and its gates

Each row is a separately captured, reviewed, and committed step. Himu's art
judgment is the visual gate; automated checks establish determinism and
behavior, not beauty. When a layer weakens the image, return to its last
accepted state instead of adding another effect to compensate.

| Step | Concrete work and deliverable | Evidence required before advancing |
| --- | --- | --- |
| **1. Plants, still** | A small contact sheet of representative leaves, buds, flowers, and junctions, plus one whole-canopy revision. Preserve major limbs and framing. Refine taper, forks, petiole attachment, asymmetric leaves with a readable midrib, a few curled/edge-on forms, and restrained branch highlights. Flowers get bud, partial-open, and open poses, varied petal overlap and a small readable centre. Vary clusters and gaps rather than scattering more flowers. | Baseline/new whole frame and matched close-ups at the same seed/time. Plants remain convincing with all new lighting disabled. No obvious detached leaves, repeated rosettes, pasted flower discs, or abrupt trunk/twig joins at intended viewing size. |
| **2. Wind** | One settled view and one short breeze recording of that accepted plant pass. Larger limbs stay heavy; finer twigs flex; attached leaves and petals follow their parent before small local movement. Keep the existing shared branch field and remove any motion that makes forms detach. | Calm/breeze/gust comparisons; continuous junctions and fixed roots; pause/resume holds state; reduced motion remains still with discrete input; hidden/offscreen rendering stops. Wind must not create branches or change the seed layout. |
| **3. Surface illumination, sun and paper** | Add one authored sun direction, cool sky fill, and restrained local contact/crowding tone. Lit green leaves can lean warmer; shaded leaves keep shape. Branch light follows curvature. Ivory petals retain cream and blush detail. Use cached material/pose variants in Canvas. Himu's additional request places a visible sun behind the foliage and adds original seeded paper grain as a separate finish. | Light off/on and paper off/on at identical state, plus close-ups of each material. Both off must reproduce the wind pass. Preserve the base sky drawing and cream petals; avoid glowing trunks, a whole-screen light wash, texture shimmer, and loss of the drawn appearance. Source brightness is assessed separately from petal clipping. |
| **4. Cast shadows** | First a small two-depth leaf/branch overlap study. Use actual current silhouettes and the same wind positions to cast onto lower foliage/wood. A Canvas depth-band projection is an explicitly stylized approximation. Wider separation may soften a shadow; same-plane contact stays tighter. Full-canopy adoption waits for this study. | Caster, receiver and sun are identifiable; silhouettes and masks agree; the shadow follows its moving caster and stays on its receiver. If depth-band stamps visibly slide or double the foliage, stop and run the focused GPU comparison below. |
| **5. Leaf/petal transmission** | Compare no transmission with a bounded backlight treatment on the same accepted lit leaves and blossoms. Give thin areas a warmer/greener transmitted contribution, keep veins and thicker bases less transmissive, and respect occlusion. Light visibility and leaf orientation must explain the change. | Side-by-side frontlit/backlit/occluded samples. Only thin materials respond; no halo around all edges or light through opaque wood. Whole-image review must still prefer the result. Label this thin-material transmission, with its approximation stated. |
| **6. Memory companion study** | In a separate experiment, apply the accepted silhouette family, line quality and material restraint to Memory's own ground-facing scene. First test one caster cluster and grass receiver. Compare existing Memory, new plants with old light, then one changed light/material layer. | Preserve Memory's composition, passive silent behavior, original credited baseline and fallback. Verify the new caster masks in its real depth pass. The upward sky image cannot be reused as a ground shadow or a universal scene. Public Memory replacement requires its own visual review. |
| **7. Musical evolution** | A standalone score replay of the accepted canopy using the existing scheduled events. Prove one phrase, then recurrence and a long bounded session. Resolve the graph and flowering decisions below before expanding controls. | Same event trace produces the same topology at different render cadences; music fingerprints remain unchanged; branches survive phrase changes; muted replay still communicates growth. Human review can identify what repeated and what changed. |
| **8. Website integration** | Adopt the accepted artwork behind the existing controller/lifecycle seam. Preserve same-canvas portal continuity, explicit sound consent and the static print. Integrate only the accepted layers; remove study-only controls from the public presentation. | Existing release/browser/audio gates plus new replay, fallback, mobile, context/lifecycle and portal tests. Production output contains no rejected or study-only payload. Finish at an unmerged review PR. |

Step 1 landed in `db3576f`. Himu then requested Step 2, the standalone wind
pass; its behavior and evidence are recorded in the
[study README](../../experiments/canopy-art-direction/README.md#wind--second-pass).
Step 3 now has a standalone surface-light, visible-sun and paper comparison in
`review/light-v1/`; the study README records its method, limits and checks.
The next planned layer after Himu's visual review is Step 4's small overlap
shadow study. The current crowding tone does not implement projected dappled
shadows, and the sun halo does not implement leaf/petal transmission.

## Lighting method and renderer decision

For Steps 1–3, keep native Canvas2D paths and cached painted material variants.
Store stable per-organ pose and material choices with the seed. Do not sample
randomness during drawing. Keep lighting modulation separate from the painted
albedo so veins, petal folds, and colour do not disappear when light changes.
Avoid full-resolution per-leaf blur passes and repeated CPU pixel readbacks.

Use the Step 4 overlap study to decide whether depth is actually needed. A
backend change must preserve the accepted silhouette, palette, marks and
wind; it cannot introduce a new visual style as a side effect.

| Candidate | Role in this plan |
| --- | --- |
| **Existing Canvas2D** | Chosen for plants, wind, and first surface-light study. Zero new runtime dependency. Its physical depth limitations are explicit. |
| **Local native WebGL2 techniques from Memory** | First technical reference if correct live cast shadows require depth. Prototype one small foliage cluster with authored masks and shared deformation, without transplanting Memory's artwork or copying its whole renderer. |
| **PixiJS 8** | Conditional option if measured 2D batching or mesh/filter organization is the problem. Its mesh/shader support does not supply botanical geometry, PCSS, or leaf scattering. See [official Mesh documentation](https://pixijs.com/8.x/guides/components/scene-objects/mesh). |
| **Three.js** | Consider only if accepted artwork requires genuinely spatial leaf geometry and general lighting infrastructure. Its [thickness-map scattering example](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/shaders/SubsurfaceScatteringShader.js) is a useful approximation reference. Glass-like physical `transmission` is a different material behavior. |
| **OGL / regl / Garten** | Studied as source references. They provide no demonstrated advantage for the next art step; do not add them. Garten's seeded Canvas growth is relevant as an existing project, while its meadow composition is different. License/source details are in the research note. |

If needed, compare **Canvas plus one alternative**, using one fixed cluster,
seed, wind time, sun and framing. Compare art first, then frame intervals, CPU
submission, optional asynchronous GPU timing, owned buffers/textures, and built
compressed JS. Do not run a five-engine bakeoff or maintain several production
backends. Do not choose Pixi solely because it uses a GPU when the missing
capability is a geometry-derived depth shadow.

Subsurface light transport includes light entering and leaving at different
surface points; a mask tint alone does not model that transport.
[Physically Based Rendering, surface reflection](https://pbr-book.org/4ed/Radiometry,_Spectra,_and_Color/Surface_Reflection)
provides the distinction. The first transmission pass is a deliberate visual
approximation. A fuller scattering model becomes justified only by a specific
remaining image problem and a comparison that improves it. Likewise,
[PCSS](https://developer.download.nvidia.com/whitepapers/2008/PCSS_Integration.pdf)
addresses shadow visibility and penumbrae, not light transport through leaves.

## Musical growth without losing the authored tree

The accepted HTML builds a mature authored composition on load. It is **not
yet an evolving procedural-music visualizer**. The existing
[`InstrumentArtwork`](../../src/lib/signal/runtime.ts) seam receives scheduled
events but also the older 2D `GardenState`. That coupling makes a direct
renderer swap insufficient.

The proposed solution preserves the large authored limbs as the initial
scaffold. Musical events develop bounded fine twigs, leaf clusters, buds and
flowers at eligible attachment sites inside that composition. They must leave
the central sky opening readable. Settled structure persists when a phrase
changes; an established tree does not restart every four bars.

Before Step 7's implementation, choose one topology owner. Prefer the existing
event-fed musical garden if a projection/attachment adapter can preserve its
parent paths and the accepted composition. If it cannot, replace the relevant
growth implementation deliberately behind the event seam and document/test
the migration. Do not run the musical garden and the autonomous 30 Hz
`GardenWorld` as competing growth systems. No new renderer needs a new score
transport.

This requires inspecting actual dispatch ownership, not only satisfying an
interface: `mountInstrument` currently calls `feedGarden` before calling
`artwork.feed`. If the canopy needs a replacement graph, change that routing
so only the chosen owner mutates topology. An adapter that quietly grows a
second graph while the legacy one continues is not sufficient.

```text
existing seed + composition + SignalClock
                  |
          scheduled SignalEvent
             /             \
    existing audio       one topology owner
                              |
                 authored scaffold + growth state
                              |
                    shared wind evaluation
                     /                \
            visible organs        shadow casters
```

Keep the external interface small: seed/reset, feed a scheduled event, draw a
settled snapshot at an authoritative time, and dispose. Use the current
artwork seam where it fits; one adapter contains legacy garden details. The
module should hide attachment rules, growth state and material caches instead
of requiring callers to orchestrate them. Extract shared canopy/Memory plant
code only after their two real implementations demonstrate common behavior.

The initial musical mapping is a review proposal, grounded in the existing
engine: Body reinforces supporting paths; Pulse develops eligible buds;
Grain adds restrained small foliage/articulation; Air biases future curvature
and a slow breeze response. Repetition revisits a path; mutation opens a
related possibility. Himu's canonical glyphs remain sparse instrumentation at
growth nodes, using the existing source forms. Do not flash the entire scene
or change sunlight on every kick. Musical character is judged by listening
to the existing score alongside the plant; artist references do not justify
silently replacing synthesis, recordings, harmony, or mix.

Resolve flowering explicitly: the art already contains many small blossoms,
whereas `matureBloom` currently allows only two/three rare, recurring-harmony
blooms. During the replay study, treat the small initial blossoms as the
authored specimen and preserve rare musical blooms as distinct growth
milestones. Review that distinction visually and document it in the final
contract; do not bypass the old cap by calling thousands of event flowers
background decoration.

Audio and visuals consume the same scheduled event identity and time. Keep
named visual streams separate from form/harmony/rhythm streams; changing leaf
detail, entropy, lighting or quality must not change notes. If fixed-step wind
is required, derive it from the paused presentation time; render callbacks
neither advance topology nor consume random numbers. Reuse the current
Web Audio scheduling and shared sound owner. Standalone art stays silent;
eventual audio unlock remains explicit and synchronous in its trusted gesture.

## Captures, bounds, and delivery

Keep `4054e57` immutable as the initial comparison. Capture each accepted
revision at seed `73F2`, time `3.4 s`, and an explicit wind value, then at the
same fixed calm/breeze/gust times. Include the full portrait and matched
branch, leaf and blossom close-ups. Add other fixed seeds for diversity once
the canonical illustration passes. A layer toggle changes only that layer;
it must not rebuild or reseed the tree. Record both isolated and cumulative
comparisons. Review all-light-off to catch geometry hidden by effects.

For the standalone art, retain keyboard wind/gust/pause, touch intent, visible
focus, reduced-motion discrete updates, no-JS/no-Canvas print, and hidden/
offscreen pause without catch-up. The existing study's
[checks](../../experiments/canopy-art-direction/review/checks.json) are baseline
evidence; rerun relevant checks after actual changes. Memory keeps its passive,
unfocusable, silent role.

Set measured Canvas limits after the accepted plant pass: draw count, cached
sprite bytes, backing pixels, and p95 frame/CPU intervals. For any later GPU
study, use the previous botanical contract's 1.5M/0.75M pixels,
64/32 MiB resources and 20/40 ms desktop/mobile frame-interval targets as
initial investigation limits, not claims already achieved. Account for all
shadow maps and temporary targets. Reduce presentation detail before changing
topology. Run a bounded long-session replay before musical integration; no
unlimited branches, textures, event history or bloom accumulation.

Viewport emulation does not establish physical phone or thermal performance.
Record browser, device/GPU, viewport, DPR, duration and quality with each
measurement. Existing Memory figures remain historical Memory measurements.

For the Step 7 replay fixture, record the initial seed, all generator settings,
held/layer state, logical topology caps, authored scaffold version, and every
visitor plant/control action with its order and scheduled time. Store the
resulting event identities, payloads, and timestamps relative to transport
start. Replay those events into fresh state without consulting wall time;
compare topology at fixed logical times under several render cadences and a
pause/resume sequence. Compare like logical caps; quality/LOD changes only
presentation detail. Separately test live generation and transitions between
silent and AudioContext time so a fixture-only pass cannot hide a transport
discontinuity.

Keep studies outside `src/pages` and the public dependency graph. Astro
[processes and bundles client scripts](https://docs.astro.build/en/guides/client-side-scripts/#script-processing);
absence of generated experiment HTML alone is insufficient evidence that no
experiment code was bundled. The later integration gate inspects the built
manifest/chunks and network requests, as well as route output. Do not delete
or include the unrelated untracked experiments as part of this planning work.

Commit each verified step separately, including its comparison evidence and
what remains unresolved. No dependency, cloud shader, musical-engine change,
public Memory change, deployment or merge is part of this research revision.
