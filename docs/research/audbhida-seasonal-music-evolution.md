# Audbhida seasonal music evolution: main-branch audit

Research note · 2026-10-21

## Scope and audited revision

This note describes the music and growth system on local `main`, resolved to
`4333709ce6eb1a03ec7277e40153628e0fda8dcc` (the same object as
`origin/main`). No checkout, reset, or code edit was made. The seasonal
Canvas2D reference is the standalone art study at local commit
`853f97126e19bc52015aaad3ee9b94494ccb1c00`. Main's Signal visuals and the
seasonal study are separate implementations today. The study's cryptographic
art seed is a sheet-preview convenience; an eventual integrated experience
should have one experience seed, named child streams for score and visual
choices, and one scheduled event stream consumed by audio and visuals.

At this main revision, `SPEC.md` is the v0.9.5 product contract; the later
`docs/specs/audbhida-botanical-environment.md` file is not present in the
commit. This note therefore describes main's existing Sound/Signal design,
then proposes how it could inform the seasonal study.

The labels **Current on main** and **Proposal for the seasonal canvas** below
separate code/spec behavior from a future mapping.

## Current on main

### Score and event stream

The score is seeded. `compose(seed)` chooses an 8- or 16-bar form, tonic,
scale, voice-led chord progression, and motif family from named random
streams. A motif family has a base plus bounded related members. Mutation
controls whether a changed phrase explores a related member; Memory biases
the choice toward familiar family members. Density filters Pulse motif notes.
The generator emits a four-bar window: Body chord events, selected Pulse
notes, Grain recording events, and occasional Air events. Each `SignalEvent`
contains a stable ID, step, layer, pitch/notes, velocity, duration, interval,
microtiming, motif/sample metadata, and visual-only seeded fields. The event
stream is the useful shared seam: audio and visuals receive the same musical
cause. [Composition and motif generation at main](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/composition.ts#L5-L27),
[motif families and transformations](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/motif.ts#L3-L55),
[event shape and four-bar generation](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/generator.ts#L9-L69),
[specification of the composition and controls](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/SPEC.md#L91-L127).

`SignalClock` advances 16 steps per bar and dispatches timed events inside a
four-bar scheduling window. It uses a 25 ms interval with a 150 ms look-ahead,
repeats held phrases, and increases variation at phrase boundaries according
to Mutation. A delayed tab skips old scheduled steps instead of replaying a
backlog. The dispatched timestamp is the time to use for visual growth; the
animation loop does not make musical decisions. [Clock implementation at
main](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/clock.ts#L3-L50).

### What currently grows, reinforces, and persists

The musical garden starts from one left-side root and seeded attractor
territories. On each scheduled event, `feedGarden` can add committed branch
segments. Body extends the primary trunk and reinforces its ancestors. Other
non-Grain/non-Air events choose an available branch near an anchor or
attractor; pitch interval biases direction, velocity/duration shape segment
growth, and Mutation can add a bounded directional variation. Memory can
return growth to a previously successful location. Entropy adjusts how much
the growth follows rigid directions, attraction and deterministic curl. It
changes future geometry; it does not warp existing branches. [Seeded graph
creation and attractors](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/garden.ts#L18-L37),
[event-fed growth and reinforcement](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/garden.ts#L51-L113).

Current code/spec nuance: the SPEC calls Pulse “buds” and Air future
curvature, but `garden.ts` has no bud topology. Pulse falls through to the
ordinary branch-growth path; Grain appends three leaf/spore records at the
chosen node; Air sets a seeded `garden.wind` value and returns. This makes
Air a future-growth bias in the implementation, but not a continuously
modeled breeze object. The SPEC's semantics are useful intent; an adapter
must decide how actual event behavior maps to seasonal shoots and wind.
[SPEC growth semantics](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/SPEC.md#L167-L191),
[current Grain/Air and Pulse branches](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/garden.ts#L51-L83).

Topology is persistent: rendering reveals each segment from its scheduled
birth time and never advances topology itself. Existing paths survive phrase
changes and sliders; only reset replaces the graph. The main spec caps the
graph at 1,000 desktop / 420 narrow-screen nodes, with bounded leaves.
Managed Audbhida entry also pre-feeds a phrase into the Signal garden at
negative musical times, so a substantial visual organism is already present
when the instrument appears. [Growth timing](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/garden.ts#L115-L120),
[managed initial feed and scheduled event dispatch](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/runtime.ts#L56-L90),
[persistence and bounds in SPEC](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/SPEC.md#L167-L191).

### Recurrence and flowering

`feedGlyphs` counts recurrence by the exact key `layer:midi`, not by visual
appearance or motif ID, and keeps a bounded set of recurrence records. A
flower is eligible only on a non-gesture Body event when recurrence is at
least three, Memory is at least three, the garden has at least 140 nodes,
seeded elapsed time is at least 42–58 seconds, and the Body pitch class is the
composition tonic. It must attach to an old, unused branch node with at most
one child, whose branch is already at least eight seconds old. Blooms have a
50–75 second cooldown and cap at three desktop / two
narrow-screen flowers. Petal count, radius, and pollen are seeded. These are
slow maturity landmarks, not chord decorations. [Recurrence path](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/glyph-events.ts#L17-L48),
[bloom gates](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/bloom.ts#L15-L28),
[flower limits in SPEC](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/SPEC.md#L264-L273).

### Seed, sound consent, and lifecycle

Seeded child streams isolate composition, motif, rhythm/density,
orchestration/humanization, visual environment, growth, glyph motion, and
bloom. Visual point counts and visual entropy must not alter musical choices.
Growth randomness is addressed by the seed and event identity/order. For a
replay comparison, hold seed, score controls, event payloads/timestamps, and
visitor actions fixed; compare topology independently of draw cadence.
[Generator's separated streams](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/generator.ts#L21-L38),
[growth stream](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/garden.ts#L51-L54),
[SPEC determinism requirements](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/SPEC.md#L91-L106).

Sound begins muted. An explicit enable creates/resumes the `AudioContext`
synchronously in the trusted gesture; one session-level owner controls
playback. The runtime schedules the same event it later feeds to the visual
queue. It uses the audio clock once sound is enabled and a monotonic
performance clock while muted, reanchoring when the clock source changes.
Pause, exit, hidden tabs, and inactive/offscreen instruments stop the clock,
pending visual events, and audio as appropriate. Reduced motion applies
discrete event updates without a continuous animation loop. Ordinary links
stay silent. [Consent owner](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/session.ts#L1-L44),
[runtime queue, clocks and visibility](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/runtime.ts#L56-L90),
[suspend and visibility handling](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/runtime.ts#L127-L159),
[reduced motion and disposal](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/src/lib/signal/runtime.ts#L270-L297),
[sound contract](https://github.com/HimuCodes/audbhida/blob/4333709ce6eb1a03ec7277e40153628e0fda8dcc/SPEC.md#L71-L86).

## Current seasonal Canvas2D scaffold

The current seasonal study is a standalone, silent Canvas2D scene, not a
music renderer. It uses the authored mature tree as a fixed scaffold and offers
seven named recipes: Blue Spring, Blush Bloom, Summer Jade, Ember, Frost, Night
Bloom, and Signal Rare (weighted at 1%). A newly chosen art seed determines a
recipe and fine twig/organ variation while preserving the major paths; changing
the recipe keeps that seed and branch geometry. Its 18 broad sky-brush shapes
are baked into a cached background. Leaves and flowers are attached to the
posed branches and move with their parent geometry. A gentle breeze is
explicitly opt-in; there are no drifting leaf or petal sprites. The default is
a finished still, and the study has no musical events or audio state.
[Study README and verified behavior at `853f971`](https://github.com/HimuCodes/audbhida/blob/853f97126e19bc52015aaad3ee9b94494ccb1c00/experiments/canopy-season-study/README.md#L5-L19),
[recipe weights and seed selection](https://github.com/HimuCodes/audbhida/blob/853f97126e19bc52015aaad3ee9b94494ccb1c00/experiments/canopy-season-study/seasons.js#L1-L47),
[attached organ poses and cached sky](https://github.com/HimuCodes/audbhida/blob/853f97126e19bc52015aaad3ee9b94494ccb1c00/experiments/canopy-season-study/renderer.js#L1-L120).

That art seed is not yet the future experience seed: it belongs to the
standalone recipe/preview workflow. Once music and plant evolution are
integrated, use one experience seed with named visual child streams so adding
plant-detail decisions cannot perturb the score. Feed visual growth from the
same scheduled event identities and timestamps as audio; do not introduce a
second visual clock or random sequence.

That means the main garden cannot be dropped into the art as-is. Its graph
starts as a horizontal root, grows toward seeded territories, and knows
nothing about the authored branch paths. The study already has parent-first
branch poses and attached organs, but no event-fed graph or musical state. A
seasonal integration needs one topology owner and an attachment map from stable
points on the authored scaffold to event-grown additions. `InstrumentArtwork`
currently receives the legacy `GardenState`; that is not a promise of a raw
drop-in replacement for the study's authored tree model. It should not draw an
independent horizontal Signal tree behind or over the seasonal tree. Existing
musical event dispatch and sound consent are reusable; branch identity,
coordinate projection, attachment selection, and flower presentation need
adaptation. In particular, current Signal flowering is capped at three mature
blooms while the study already has many small authored flowers, so those
systems cannot be equated by counting visible flowers.

## Proposal for mapping music to seasonal growth

The sequence below keeps the mature authored canopy as the initial specimen
and lets the score reveal measured additions. The thresholds and visual
mapping are proposals for a review prototype; do not change the composition,
synthesis, or Sound workbench.

1. **Attach a persistent scaffold.** Give the authored major limbs and
   existing flower clusters stable IDs and parent/tip attachment sites.
   Preserve this geometry as the initial state. Build one normalized mapping
   from the existing event-growth coordinates into those sites, with the
   central sky opening and fixed roots treated as reserved space. The current
   study art seed remains a preview convenience; the integrated experience
   uses one experience seed with named visual child streams. That keeps visual
   placement independent of score generation while allowing both renderers to
   consume the same scheduled events. Drawing and resize do not choose again.
2. **Let Body remember and strengthen.** Body is the slow chord-support
   layer. Use its actual `notes`, `midi`, and recurring `layer:midi` key to
   reinforce a supporting authored limb or an existing event-grown path. Do
   not add a new branch on every chord. The current main graph reinforces
   Body ancestors and stores growth memory; adapting that behavior to stable
   authored branch IDs is a closer mapping than changing the canopy palette
   on chord roots.
3. **Let selected Pulse events start shoots.** Pulse carries motif ID, pitch
   interval, velocity, duration, and accent-like velocity. Use interval to
   bias a short shoot's direction along the local branch frame and velocity
   or duration to bound its length/energy. Limit candidates to eligible tips
   and select with an event-addressed stream. Gate new shoots by motif
   recurrence or phrase/variation boundaries so density can make musical
   texture fuller without forcing one new shoot for every note. Mutation
   opens a related growth alternative at a phrase boundary; Memory favors a
   previously successful attachment/path. Preserve already-grown shoots when
   the phrase changes.
4. **Use Grain for sparse surface detail.** Grain is mostly complete
   recordings (beds every two bars, a melody in a four-bar window, occasional
   accents), not a fine-grained leaf clock. Do not add three fresh leaves
   every time a Grain sample event arrives. If Grain participates, use it to
   reveal a bounded leaf cluster or texture on an existing shoot only at a
   selected repeated/phrase event, with its own visual stream and cap.
5. **Use Air for slow wind response.** Air is a quiet, long-envelope layer
   scheduled once in the four-bar window's answer bar. Let it bias the
   existing shared wind field or begin a restrained gust that decays over
   time. Keep the same deformed branch/leaf positions for visible geometry
   and any later shadows. Do not turn Air into a palette switch.
6. **Move from shoot to bud to flower.** A shoot first becomes a stable
   attached path; after it has aged and survives recurrence/energy criteria,
   it may carry a small bud. Open only a few buds as musical milestones on
   older eligible paths. Start from the existing Bloom gates—repeated
   tonic-class Body event, recurrence of at least three, Memory threshold,
   mature structure, seeded wait and cooldown, and desktop/mobile cap—and
   review whether those exact gates need adaptation for the seasonal
   scaffold. Existing small authored blossoms remain the initial seasonal
   specimen; event-grown blooms are distinct additions, not a per-chord
   repaint of every blossom.
7. **Keep the seasonal palette stable.** Keep the green/ivory/blush/sky
   palette fixed for the study seed or a chosen scene recipe. If musical form
   later informs a subtle material transition, test it only at phrase or
   section scale with a slow fade; do not recolour the scene on each note or
   kick. First verify that topology and growth timing communicate the score
   without colour animation.

For the first visual replay, use one fixed seed, initial controls, generated
event list, scheduled timestamps, and any visitor actions. Capture event IDs
and resulting attachment IDs. Replay that trace at more than one draw cadence;
the same topology must result. Separately compare the accepted static canopy,
Body-only support, Pulse shoot opportunities, recurrence, bud, and flower
milestones. This measures reproducibility and bounds, while Himu reviews
whether the musical changes feel legible and leave the canopy's open shape
intact.

## Open adaptation decisions

- Can stable IDs for authored limbs be derived from the existing paths, or
  should the art model expose attachment metadata alongside them?
- Should new shoots be stored in the current `GardenState` after a projection
  adapter, or should the visual topology implementation change behind the
  shared event seam? `runtime.ts` currently feeds `feedGarden` before it
  calls `InstrumentArtwork.feed`; one owner requires changing that routing
  deliberately.
- Should the seasonal visual reuse only event recurrence and memory
  semantics, or also the precise Bloom gates? Current Bloom count/cooldown
  assume the event-fed Signal graph, whose initial node count and coordinate
  structure differ from the authored tree.
- What node/leaf/shoot/bud/bloom caps preserve mobile responsiveness without
  replacing the canopy's existing plant silhouette? Set them after a
  bounded replay and measurement, not by copying Signal's node cap as a
  prediction.

These are prototype decisions, not reasons to delay Step 1 plant refinement.
The authored seasonal illustration remains unchanged until a reviewed
integration stage.
