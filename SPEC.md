# himu.me — current specification (staging: hey.himu.me)

Immersive Audbhida and its shared portals follow the
[living-ink contract](docs/specs/audbhida-living-ink.md): the living-ink
garden — washes on the owner's warm paper with graphite lines, travelling cobalt glyphs,
moss and blush pigment, evolving from the same scheduled Signal events as the
sound — is the canonical artwork. Himu's direction on 21 October 2026 retires
the seasonal canopy from /signal entirely; its modules, standalone studies,
and historical plans remain on the preserved `feat/moonwater` research branch.
The Sound workbench, Memory, hero, and ordinary layouts retain their separate
contracts, and the three prototype scene descriptions below are historical for
immersive Audbhida. The [engineering log](https://github.com/HimuCodes/audbhida/blob/feat/moonwater/docs/design/audbhida/living-ink-port.md)
holds the historical port decisions. The
integration remains an unmerged review.

The earlier canopy and orthographic garden contracts stay in the
[research archive](https://github.com/HimuCodes/audbhida/tree/feat/moonwater/docs).
Memory and the separate musical workbench retain their existing behavior; the
living-ink contract above governs immersive Audbhida.

Version 0.9.6. This document supersedes the historical design documents in
`docs/archive`. The site shell stays Astro, Markdown content collections,
TypeScript, Canvas2D, and Web Audio. Use `TOKENS.css` for visual tokens.

`HimuCodes/audbhida` will become the single canonical `himu.me` at v1;
`hey.himu.me` is staging. `HimuCodes/himu.design` supplies legacy content and
identity, and the older `HimuCodes/himu.me` supplies historical writing.
The current staging origin and deployment remain unchanged. v0.9 consolidated
canonical content on the merged v0.8.3 foundation. The committed repository-safe
[00A registry](docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md) supplies
factual/editorial authority; its uncertainty labels remain in force. v0.9.6 adds clarity, custom recording players, a live
Audbhida portal, and event-fed visual depth over the merged v0.9.5 experience.
The historical phase brief is [Clarity, Depth & Continuity](https://github.com/HimuCodes/audbhida/blob/feat/moonwater/docs/specs/v0.9.6_CLARITY_DEPTH_CONTINUITY.md). Infrastructure,
redirects and domain cutover remain out of scope.

The internal records are [SOURCE_MAP](docs/SOURCE_MAP.md),
[CONTENT_INVENTORY](docs/CONTENT_INVENTORY.md), [ROUTE_MIGRATION](docs/ROUTE_MIGRATION.md),
and [CONTENT_SCHEMAS](docs/CONTENT_SCHEMAS.md). Supplied writing is preserved
verbatim in Git-ignored `local-sources/writing/`, outside the web root and content
collections. Release verification checks inventory hashes and rejects writing
raw copies in public/build output; Vite denies development-server access to
`local-sources/`. There is no post-build source cleanup.

## Site

Keep the balance of 60% quiet personal internet, 25% project-specific
interfaces, and 15% concentrated generative interaction. Use soft neutral
page paper (#fbfbfb), a very subtle neutral secondary surface (#f6f6f6), graphite
and softer hairlines. Audbhida alone paints
living ink on its own warm paper — the blue-spring palette with graphite,
cobalt, moss and blush pigments — and its colours stay inside the artwork. Main
type is Inter; IBM Plex Mono is instrumentation. Both are self-hosted.

The homepage introduces Himu, a current note, the supplied photograph, two
substantial projects with their own interfaces, and a writing interruption.
Home runs Hero, Transmissions, Lab, the writing interruption, Made, Drawer,
then About. The hero's onward link targets Transmissions. Audbhida and the Memory
Study are its two primary specimens, with matching captions, preview
proportions and the same shared expansion. The brand is a lowercase `himu`
wordmark whose final dot carries `--signal`; a compact `h.` marks the footer.
The footer carries one line, "life is just dreams turning into entropy", with a
small heart beside it: the heart is a real button, it turns red when pressed,
it exposes its state with `aria-pressed`, and it keeps no count and no
tracking. Links use one treatment. `.text-link` keeps its subtle bottom border
and darkens that border on hover, without also taking the global underline;
every other link takes a single underline on hover.
At Himu's request on 21 October 2026, the hero replaces the glyph signature
with actual procedural water following [Fara Yan's Sparkles](https://farayan.me/sparkles).
It is moonwater: the owner's name Himanshu joins hima "snow" and anshu "ray"
as "one whose rays are cool like snow," so the study is lit by a low moon,
not a sun. The Devanagari name itself is the interactive element: activating
`हिमांशु` reveals that sentence, and the hima/anshu decomposition is never
shown. A bounded WebGL2 island raymarches a moving fractal height field, computes
surface normals and shades reflected night sky, directional moonlight, Fresnel and
transmission. No photograph is used as its surface or lighting. A quiet
local pointer/touch response steers the moonlight; native Enter/Space activation
offers the same input by keyboard. The water moves slowly while visible,
pauses offscreen/on hidden tabs/in immersive Audbhida, and has no sound or
Signal engine. A canonical render print gives the first paint, no-JS and
no-WebGL fallback. Reduced motion keeps that print until activation, then
renders one lighting state per activation. The GPU initializes after the
first page paint. Ordinary touch scrolling remains native. The hero carries
no visible third-party reference; the attribution stays in this document and
in the research notes. See [hero verification](docs/verification/hero-water.md).
Home has exactly one Audbhida entry, a silent live Canvas
in its Lab section. The full controls belong at `/signal`. Navigation and useful content work without
JavaScript.

`/made` contains five primary systems: CableScope, Nirvanagni, LoRaPwn, Ginti,
and Slipper Zero. The original Ginti terminal and Nirvanagni tracker remain.
Three quieter side quests link to verified no-HAL STM32, Privacy Pi and
Especially Safe material. Metrics retain their source and workload context;
unconfirmed CableScope results and Nirvanagni claims remain excluded.

`/sound` places the two known 2025 releases and five explicitly mapped tracks
above the workbench: two Oddity fragments and the existing 73F2 instrument.
Real covers and audio retain their legacy paths and bytes. A short Auralis →
Audbhida lineage contains no private source or sample.

`/notes` keeps Mystery and Repetition unchanged, adds the older original Why
I Build Weird Things essay unchanged, and publishes twelve priority poems.
Published poem wrappers are separate from the 23 untouched local originals;
raw-body rendering preserves spelling, punctuation, spacing and line breaks,
including terminal blank lines. Poems have no invented dates or descriptions.
RSS includes all fifteen entries, with publication dates only for the three
dated prose entries. The two ambiguous fragments and nine other originals
remain held; the approved display title is “You're okay, take your time.”

`/about` shows a short personal introduction, a closed native `yap more…`
disclosure with four short deeper paragraphs, and restrained links.
`/lab` contains experiments that visitors can try, currently Audbhida and
the Memory Study. Both specimens leave the page through the same shared
expansion that immersive Audbhida already plays: the activated element grows
into its full-screen study, the page fades behind it, and Back, Escape,
scroll position and focus all return the visitor where they were. Reduced
motion keeps the same destination without the movement, and entering the
Memory Study never grants sound consent. `/lab/rhythm/` remains as a quiet
earlier study. The Memory
Study (route `/lab/memory-study/`, replacing the earlier photographic
Afterimage) is a passive WebGL2 light study, closely following Farayan's
[Garden](https://farayan.me/garden) and [Dappled light](https://farayan.me/dappled).
Fara Yan's hand-drawn grass and two leaf silhouettes are credited on the study
page, with links to her original works. Its grass pigment sits a little deeper
than the first study so the foliage carries definition, while the sunlit
pools, the leaf shadows and the paper keep their existing brightness. Three bounded parametric L-system
productions follow the reference's fine, middle and broad foliage groups,
camera and sunlight orientation. Curved connected branches carry alternating
or whorled leaves, with their silhouette openings discarded in the depth pass.
Wind deforms this geometry into a floating-point sun depth map each frame.
PCSS blocker search and distance-dependent penumbra filtering compute sunlight
passing through the leaf gaps onto the ground and moving pencil-grass instances.
The receiver light field is rendered separately from the finish. Two small
luminance-blur passes feed the region-aware shadow/midtone/highlight grade;
they do not blur the light field itself. The final pass screen-composites the
actual pencil grass, caps it to warm paper and reduces chroma to 80% once,
preserving luminance. The canonical view contains recognizable near-leaf
silhouettes, soft distant shade and broken pools of sunlight. Sparse
bird passes add wing-animated meshes to that same sun depth map: one bird, or
occasionally a pair, crosses during each seeded 36-second window. Their shadows
receive the same PCSS filtering as the foliage. Birds share the paused scene
clock; the canonical time-zero reduced-motion/no-JS frame has no passing bird.
Live shadows must come from the current geometry. The grass image is a material;
the composed print is a fallback for no JavaScript or unavailable WebGL2.
This scoped WebGL island replaces the insufficient Canvas2D approximation;
it adds no React/Three runtime to the site. It takes no input, never focuses,
has no audio, and never loads the Signal engine. Layout is seed-deterministic;
motion is a capped wall clock. Reduced motion renders a single WebGL frame,
and visitors without JavaScript see a real WebP print
of that same frame. Home and Lab keep it in the former Afterimage slot;
Audbhida retains its independent renderer. See the
[reference and verification note](docs/verification/memory-study-reference.md).
`/drawer` contains kept material: the bench photograph, two
complete Oddity sounds, the real startup source and benchmark/UI screenshots,
and two legacy flower photographs. Captions do not invent dates or backstories.
Four earlier website artifacts are explicitly grouped in a secondary archive.
Home keeps its two featured project artifacts; later sections use tighter gaps.
Drawer opens one current object initially; hash links open and scroll to kept
objects. The four-dot utility menu contains Drawer, About and external Links.
About and Drawer mark that menu active; the primary navbar words stay unchanged.

Project artifact names are registered in `src/data/artifacts.ts`, with a
matching component in `src/components/artifacts/registry.ts`. Content schema
validation rejects unregistered artifacts.

## Typography, continuity and light / 22 October 2026

Himu approved a presentation-only finishing pass. Preserve the living-ink
garden, moonwater, static Memory preview, authored content and section order.
Ordinary pages use #fbfbfb; artwork-owned paper and pigments stay independent.
Greeting, headline and body retain their existing proportions through role
tokens. Small spacing follows a 4px base, with larger gaps generally using
8px steps. The greeting remains 12px and the hero remains fluid at 42–78px.

Both immersive studies retain the shared 650ms expansion and now return to
their real source over 360ms. The actual Audbhida Canvas/controller/organism
survives both directions; sound and scheduling stop at exit initiation. Memory
keeps its Canvas alive until return completes, then disposes. The handoff uses
scaling and opacity without a full-screen blur layer. Loading cancels immediately;
interrupted visible entry returns from its displayed frame. History, focus,
scroll, direct entry, hidden-tab cleanup and reduced motion keep their native
semantics. Missing return targets fall back to a short fade.

A cancelled opening releases the page it claimed: the next study still opens
and no history entry survives it. A cached page returns with its portal alive —
only a real unload disposes the organism — and a returning tab resumes the same
canvas instead of a frozen one. One study at a time owns the document.

Utility opens/closes over 180/140ms; Info/Tune use 220/160ms. Floating paper is
94% opaque with 6px local backdrop blur and an opaque fallback; the utility menu
uses crisp opaque paper. Disclosure text uses opacity and movement without blur. Native flow
disclosures expand over 220ms where supported, and their authored markup is
never re-parented: a closed panel keeps the browser's own hidden semantics, so
its contents never take the keyboard. Link arrows move 2px on hover
or focus. The open four-dot menu has a one-pixel asymmetric spread. Lab preview
hover/focus darkens its existing metadata (cobalt for Audbhida, graphite for Memory)
without moving the artwork. The Sanskrit footnote uses a 3px opacity reveal. Ordinary controls have a small press response; artwork surfaces do
not. Resting text and navigation stay sharp, without sibling dimming.

Ordinary documents opt into native cross-document transitions: a stable nav
and a crisp 180ms opacity crossfade. There is no
client router or general link interception. Direct artwork routes opt out.
Viewport edges have no overlays, blur or scroll observers. Unsupported browsers
retain ordinary navigation and disclosures. No scroll reveals or new continuous
animation loops are introduced.

The moonwater retains its original artwork, cooler palette, proportions and
name reveal. One still directional CSS light field spans 140% of its width, with neutral
falloff toward a white shoulder; no grounding shadow is added. It needs no pointer
input or animation, including on touch screens and in reduced motion.

This pass does not change music, sound consent, artwork geometry, shaders,
rendering framerates, content schemas, hosting or canonical-domain configuration.
Review stays on feat/cohesive-site, unmerged, with a local production preview.

## Shared sound consent

A fresh tab starts with sound off. Consent remains shared in sessionStorage,
with an in-memory fallback, and only one source owns playback. Normal pages
have no global sound button or global M shortcut. Play on a recording and
Audbhida portal activation are explicit sound gestures. They create/resume
the AudioContext synchronously before lazy imports. A fresh direct `/signal/`
entry stays silent until its local sound control or M enables sound. M is
scoped to the active artwork. Hidden tabs stop audio, scheduling and rendering.
Ordinary links have no click sound.

Sound and Drawer recordings use real precomputed 64-bin amplitude peaks,
source hashes and measured durations in `src/data/waveforms.json`. Play/pause,
keyboard seek and elapsed/total time use the real audio element; waveform
construction never downloads/decodes audio in the browser. Enhanced players
hide native chrome; no JavaScript retains native controls with preload none.
`generate-waveforms.mjs` is a manual development helper using existing FFmpeg.
Release tracks use an explicit grid aligned with their cover/spine.

## Composition

Internal thesis: music feeds a synthetic organism. Repetition teaches it how
to grow; mutation changes what it becomes. This is not homepage marketing copy.

The deterministic pipeline is seed → 8/16-bar form → harmonic plan → motif
family → rhythm → orchestration → microtiming → shared scheduled events.

Named, addressed child streams isolate form, harmony, motif, rhythm,
orchestration, humanization, visual environment, and growth. Changing visual
point counts, enabling another layer, or changing entropy must not change a
voice's musical decisions. Whole-recording choices and key adjustment come
from the seed and form, never the wall clock. Body events carry their actual
voice-led notes.

The transport schedules four-bar windows using the Web Audio clock, a 25 ms
look-ahead tick, and a 150 ms horizon. Held phrases repeat while the playhead
and garden continue. Large scheduling backlogs are skipped. Pausing and
resuming preserve position; changing clock sources preserves the garden.

Controls:

- Density: how much of the rhythmic motif is present.
- Mutation: how often related motif members are chosen.
- Memory: how strongly the motif and successful growth paths return.
- Entropy: the environment for future visual growth; it does not change music.
- Growth rate: segment budget per event; it does not change harmony or melody.
- Layers: Pulse, Body, Grain, Air.

Motifs carry a pitch contour, onset contour, accent, register, and articulation.
Each four-bar window states, repeats, varies, then answers. Bounded related
members use drop, tail delay/repetition, octave, transposition, interval change,
inversion, elongation, or a passing event. Variants return over multiple
repetitions; Memory chooses familiar family members instead of new mutations.
Actual melodic intervals travel in the shared events and guide branch direction.

Share links encode seed, density, mutation, memory, entropy, growth rate, and
layer choices. They reconstruct the starting rules; they do not serialize the
elapsed garden or visitors' local recordings/notes. Reset clears event growth
and planted notes; immersive Audbhida restores its authored specimen. Its print
is PNG; the separate Sound workbench retains the current-growth SVG export.

## Voices

- Pulse: seeded noise excitation in a damped Karplus–Strong string.
- Body: voice-led maj7, add9, sus2, or min7 notes, with softened detuned voices.
- Grain: ten complete Oddity sounds supplied by Himu; optional local replacement
  of up to 30 seconds. Three glitches, two melodies, and five tonal textures.
  Afters replaces Jeju in both the instrument and Drawer.
- Air: quiet seeded noise through high-pass and moving band-pass filters, a long
  envelope, and slow stereo motion.

All voices use a shared dry path, filtered feedback delay, diffuse stereo
convolution, gentle saturation, and limiting. Voice-specific sends keep Pulse
dry and tactile, Body roomy, Grain varied by seed, and Air mostly in the room.
Only the deterministic selected set (maximum four files) loads in parallel
after consent, without delaying unmute. Pitch-shifted effective BPM and known
key/root constrain melodic compatibility; an empty compatible pool leaves the
generated voices playing. Unused decodes and stale requests are dropped on seed
changes; mute/exit clear the selected bank. Each
successful decode becomes usable independently of failed or pending files.
Full sample duration and stereo image survive delivery encoding. Ambient beds
enter every two bars with 1.8-second attacks, long releases, a gentle amplitude
swell, and slow stereo drift. Melodies enter each four-bar phrase. Glitches
and noisier textures are occasional quiet accents. Sample selection is deterministic for seed, tonic and tempo; melodic recordings
allow at most three semitones of adjustment and 22% effective tempo distance
(including half/double-time relationships). Unknown key/BPM stays ineligible. At most
six recording voices overlap. Source RMS and peak calibrate playback gain
without compressing each file's internal dynamics. Relative mix balance is left
to listening review, without a CI requirement that recordings dominate. Supplied sources are
played from their beginning, never sliced.

Joining a running instrument, resuming, or completing a delayed decode brings
the current selected bed and melody in at the next beat, unless already
playing. These catch-up events use the same audio/visual dispatch queue. Missing
recordings stay silent while the synthesized layers continue. Motif settings
do not cut sustained voices. Disabling a layer, pause, mute, seed reset, and
hidden tabs cancel the appropriate voices. Instrument timing never comes from
the animation loop.

## Persistent growth

The preserved Sound workbench uses `garden.ts`, which owns a rooted node graph, attractors, leaves, growth memory, and a
bounded event count. It only changes topology when a scheduled event arrives.
Animation reveals committed segments by musical time; frame rate cannot
change topology.

Body extends the primary structure. Pulse creates/extends buds, with pitch
and velocity influencing their direction and energy. Grain makes small leaf
and spore clusters. Air biases future curvature. Attractors, directional
memory, tropism, deterministic curl, and neighbour repulsion guide growth.
Three to five seeded, clustered territories give each seed a silhouette and
leave negative space. Body reinforces existing pathways within a tapered width
limit. Repeated pitches reinforce/continue; melodic ascent and descent bias
growth upward and downward rather than using MIDI parity.
Low entropy quantizes growth toward engineered directions; high entropy
releases those directions. Existing branches are never warped by a slider.

Branches survive phrase changes and mature at a fixed budget: at most 1000
nodes on desktop and 420 on narrow screens. Leaves are also bounded. Canvas
device pixel ratio is capped at 2 (1.5 on narrow screens). The compact instrument and static prints retain their existing root instrumentation.
Audbhida adds the canonical semantic vocabulary and rare mature flowers described below. Static SVG
fallbacks and Canvas share tangent-directed cubic segments. A curve-prefix
subdivision reveals growth along the actual committed path. Curvature is
stored at birth so moving entropy cannot reshape old branches.

## Accessibility and verification

Every control has keyboard access and visible focus. Arrow keys aim in the
field; Enter plants. Space pauses, M toggles local Audbhida sound, N makes a new seed,
H holds, G changes growth rate, brackets change entropy, 1–4 toggle layers,
R resets, and ? opens help. Text controls suspend shortcuts.

Reduced motion in Audbhida uses discrete semantic event updates while silent or
audible, with no continuous animation loop. Compact instruments retain their
static silent fallback. No continuous rendering runs. Metadata is available
in the inspect list, rather than live-announcing every note. The rhythm study
is silent and changes only on input.

Automatic CI has three blocking checks: `pnpm verify` (types, unit tests,
production build and static integrity), `pnpm test:browser` (essential shipping
behavior), and `pnpm test:audio:loading` (trusted enable, selected loading,
late mute, fallback and bounded decoding). The browser smoke shares one
production server and Chromium instance across desktop/mobile, no-JS content,
homepage layout, players, Audbhida entry/exit and the core Memory lifecycle.
Memory's persisted pagehide/pageshow callbacks are exercised deterministically;
the browser's optional choice to use BFCache is not a release condition.

The manual-only `optional diagnostics` workflow retains the exhaustive UI and
experience matrices, offline audio renders, Memory lighting physics, ink replay
and flower raster checks, and hero optics. These remain directly runnable for
audio/renderer work without blocking every content or styling change.
Full audio diagnostics reject silent expected stems, unsafe peaks, non-finite
rendering and prematurely cut playback. RMS and coverage remain diagnostic;
they do not prescribe a relative recording/Pulse level.
Canonical/Open Graph metadata, a generated social image, sitemap, and robots
output are part of the static build.

Content checks verify all five project routes, twelve exact poem bodies in the
browser, selected media hashes and paths, no private/substitute repository
links, intentional undated RSS, mobile layouts and single-owner opt-in track
playback. The original v0.8.3 normalized hash fixture is retained. A documented v0.9.5
fixture and a separate v0.9.6 overlay version only intentional changed sources;
all other hashes remain strict. Original fixtures are never overwritten.
Exact v0.9 synthesized event fingerprints cover six seeds and two variations. `scripts/capture-content.mjs before|after` captures Home, Made,
Sound, Notes, Drawer, About and Signal at desktop/mobile sizes in ignored
`.verification/content-v09/`; Home retains its layout; Signal is intentionally transformed in v0.9.5.
`pnpm capture:audbhida` records the phase-specific review material.

GitHub Actions publishes the verified `dist` artifact to GitHub Pages only on
successful pushes to `main`. The deployment job depends on every build, audio,
and browser check passing. The Pages custom domain is `hey.himu.me`.

## Audbhida experience / v0.9.6

Public identity remains Audbhida / औद्भिद, “a signal garden”; route `/signal/`.
Public unseeded/invalid entries generate uppercase four-hex seeds with crypto
and replace the current URL. Explicit valid seeds are preserved and canonicalized.
Home/Lab portal seeds are generated once per page and survive promotion.
Only the authored Sound workbench is fixed at 73F2. Internal fixture defaults
remain deterministic.
If its seed/settings change in fullscreen, returning remounts the authored
73F2 defaults. Ordinary Home/Lab portals retain their evolved controllers.
Forward reconstructs a changed authored visit from its seeded URL while leaving
the restored Sound specimen canonical.

A silent portal preview shares the actual controller, persistent ink growth,
seed, event stream and Canvas with fullscreen; the mounted instrument root
reports `scene='living-ink'`. It mounts near the viewport with a 30 FPS cap,
and the pre-entry view is the real living-ink poster print. Entry
acknowledges for 110 ms, freezes the backing bitmap, moves the real root into
the shell and expands it over 650 ms. Audio promotes before FLIP and the original
quiet portal Pulse is auditioned without feeding growth twice. Drawing stays
frozen through FLIP. The same living-ink sheet then resumes at full quality.
No cloned SVG/blank surface exists. Sound's explicitly marked workbench retains
its legacy preview and uses `view=workbench` in entry/share/history links.
Direct/plain entries use a restrained 240 ms reveal. Reduced motion skips scaling.
Esc, × and Back restore the original parent, scroll and focus. Forward and repeated
entry reuse the shared AudioContext; ordinary portals retain their controller.
Interrupted entry cleans up.

After entry the title completely disappears (about 1.8 seconds from activation),
and the hint disappears automatically or after interaction, including keyboard.
The resting chrome is three zones: SVG exit top right, Info bottom left, one
sound/Tune dock bottom right. Info carries a small custom botanical sprig
rather than a generic information mark; it keeps an accessible name, a
hover/focus hint and the same 44px hit area as the other controls. Info
contains the supplied meaning/history,
Auralis lineage, current seed and Copy URL. Info/Tune are native disclosures,
mutually exclusive, with default triangles suppressed. Glyph controls retain
accessible text and focus states, without global black pressed styling.
Tune retains all existing seed/settings, transport, layers, entropy, growth,
density, mutation, memory, local Grain replacement, share, reset, clear, export,
score inspection and help controls. No-JavaScript direct entry shows the real
living-ink print, identity and fallback text. Explicit legacy workbench URLs retain their SVG fallback.

The exact twelve source glyph primitives remain authoritative in the preserved
workbench; living-ink Audbhida moves them along the same stored curves that
its ink brushes paint. Its owned persistent graph starts from the reviewed
ink specimen and grows through the proven musical branching rules: one
connected organism with spatial touch steering, meaningful Entropy/Growth,
and gradual, selective development over musical returns. Persistent leaves, buds
and flowers renew beyond three lifetime blooms; bounded afterimages retain
memory. Three named pigments are the flower's public read — blush pink,
washed blue and pollen yellow — and each opens as a full head, at a size that
still reads as a flower inside the small homepage specimen. Later satellites
keep the cup and spray silhouettes, so the three primaries stay legible
without flattening every bloom into the same shape. Normal and reduced motion
share the same progressively revealed seed
graph; historical prefeed retains occurrence identity without populating it.
Mature branches remain while signals, wet responses and organ renewal continue.
Resize reprojects the same organism. No composition, synthesis, effect, sample
or level changes. The living-ink contract defines occurrence identity and bounds.

The preserved workbench's earlier three-world review gallery stays in the research branch
records the superseded immersive prototype. Within that workbench, every seed
deterministically selects Sky Bloom, Botanical Blueprint or Meadow Signal.
The existing topology drives botanical attachments, a simplified vascular stem,
selected branches, transient patch cables, event gestures and crop panes.
Scene projection has a matching inverse for pointer picking; gesture semantics
and the shared event stream remain unchanged. Palette roles distinguish
environment, botanical matter, signal geometry and a focal accent.

Atmosphere stays capped at 512×320 (preview width 180), at 10 Hz / preview 5 Hz.
Botanical material uses one cached 960×720 maximum buffer at 5 Hz (preview 4 Hz),
with 18 meadow clusters / 10 on narrow screens. Two 512×320 maximum snapshots
support local refraction and delayed crops at 5 Hz. There are eight patch ports,
at most seven live cables, four gestures and three crop panes; preview limits
are smaller. Reduced motion retains discrete event updates and skips optical
displacement/delayed feedback. Original Bloom maturity, cooldown and three/two
count caps remain unchanged; only its appearance varies by scene. Static
fallbacks and SVG export retain the structural score representation, rather
than claiming to reproduce the prototype's raster compositing.

The optional `test:experience` diagnostics cover trusted unlock, same Canvas/garden, seeds, panels,
plain links, interruption, repeated contexts/listeners, history, focus/scroll,
mobile, reduced motion and no-JS. `test:ui` covers custom players, no prefetch,
Drawer/hash, the passive Memory Study, its still and fallbacks, and eight
responsive sizes. Depth/palette bounds and
unchanged musical fingerprints are unit-tested. `capture:v096` retains the
earlier phase gallery. `scripts/capture-scene-prototypes.mjs` records exact
10/30/60-second states; `--profile` checks same-browser pixel reproducibility
and measures isolated 60–70-second animation-frame profiles.

No infrastructure, R2, Workers, new musical engine, MIDI, microphone, accounts,
cloud saving, canonical-domain cutover, Made/Notes redesign or unapproved
content migration. Stop at the v0.9.6 PR for human visual review; do not merge.
