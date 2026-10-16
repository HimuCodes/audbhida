# himu.me — current specification (staging: hey.himu.me)

Version 0.9.5. This document supersedes the historical design documents in
`docs/archive`. The site shell stays Astro, Markdown content collections,
TypeScript, Canvas2D, and Web Audio. Use `TOKENS.css` for visual tokens.

`HimuCodes/audbhida` will become the single canonical `himu.me` at v1;
`hey.himu.me` is staging. `HimuCodes/himu.design` supplies legacy content and
identity, and the older `HimuCodes/himu.me` supplies historical writing.
The current staging origin and deployment remain unchanged. v0.9 consolidated
canonical content on the merged v0.8.3 foundation. The committed repository-safe
[00A registry](docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md) supplies
factual/editorial authority; its uncertainty labels remain in force. v0.9.5 adds
the Audbhida experience and a small About/Ginti identity correction. Infrastructure,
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
interfaces, and 15% concentrated generative interaction. Use warm paper,
graphite, restrained mint and rose, and cobalt for an active signal. Main
type is Inter; IBM Plex Mono is instrumentation. Both are self-hosted.

The homepage introduces Himu, a current note, the supplied photograph, two
substantial projects with their own interfaces, and a writing interruption.
Signal appears as a small trace and one static Lab specimen. The full
instrument belongs at `/signal`. Navigation and useful content work without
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
rhythm spacing. `/drawer` contains kept material: the bench photograph, two
complete Oddity sounds, the real startup source and benchmark/UI screenshots,
and two legacy flower photographs. Captions do not invent dates or backstories.
Four earlier website artifacts are explicitly grouped in a secondary archive.
Home keeps its two featured project artifacts and existing visual rhythm.

Project artifact names are registered in `src/data/artifacts.ts`, with a
matching component in `src/components/artifacts/registry.ts`. Content schema
validation rejects unregistered artifacts.

## Shared sound consent

A fresh tab starts with sound off. One global enable/mute control grants
consent for that tab's visit. After consent, the visible instrument starts
automatically, and the trace plays a gentle event and responds to plucking.
Sound tracks and Drawer clips wait for Play; they never start simply by entering the viewport.
Components do not require separate sound-consent controls.
Only one source owns playback at a time.

Consent is stored in sessionStorage, with an in-memory fallback. Browser
autoplay restrictions may require a global resume action on restoration;
previous consent also permits resuming on the next user gesture. No browser
permission dialog is requested. Global mute clears the remembered choice,
cancels voices, and pauses clips. Hidden tabs stop scheduling and rendering.
Ordinary links have no click sound. Native audio controls remain usable
without JavaScript.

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
elapsed garden or visitors' local recordings/notes. Reset clears the garden
and planted notes. SVG export captures the current growth.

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

`garden.ts` owns a rooted node graph, attractors, leaves, growth memory, and a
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
field; Enter plants. Space pauses, M toggles global sound, N makes a new seed,
H holds, G changes growth rate, brackets change entropy, 1–4 toggle layers,
R resets, and ? opens help. Text controls suspend shortcuts.

Reduced motion in Audbhida uses discrete semantic event updates while silent or
audible, with no continuous animation loop. Compact instruments retain their
static silent fallback. No continuous rendering runs. Metadata is available
in the inspect list, rather than live-announcing every note. The rhythm study
is silent and changes only on input.

`pnpm verify` is the release gate. Default browser checks run against the built
production preview and verify real assets, no audio fetch before consent,
shared consent across navigation, manual Drawer playback, global mute, growth,
keyboard input, mobile, reduced motion, and no-JS readability. Separate dev-only
audio checks verify immediate enable under held network responses, selected parallel
fetches, delayed entry into a running score, full-duration decoding/playback,
and three 48-second offline composition renders. Objective guards reject silent
expected stems, unsafe peaks, non-finite rendering and prematurely cut sustained
playback. RMS and coverage remain diagnostic measurements; they do not prescribe
which material carries the mix or a relative recording/Pulse level.
Canonical/Open Graph metadata, a generated social image, sitemap, and robots
output are part of the static build.

Content checks verify all five project routes, twelve exact poem bodies in the
browser, selected media hashes and paths, no private/substitute repository
links, intentional undated RSS, mobile layouts and single-owner opt-in track
playback. The original v0.8.3 normalized hash fixture is retained. A documented v0.9.5
fixture versions only intentional changed sources; all other hashes remain strict.
Exact v0.9 synthesized event fingerprints cover six seeds and two variations. `scripts/capture-content.mjs before|after` captures Home, Made,
Sound, Notes, Drawer, About and Signal at desktop/mobile sizes in ignored
`.verification/content-v09/`; Home retains its layout; Signal is intentionally transformed in v0.9.5.
`pnpm capture:audbhida` records the phase-specific review material.

GitHub Actions publishes the verified `dist` artifact to GitHub Pages only on
successful pushes to `main`. The deployment job depends on every build, audio,
and browser check passing. The Pages custom domain is `hey.himu.me`.

## Audbhida experience / v0.9.5

Public identity is Audbhida / औद्भिद, “a signal garden”; route stays /signal/.
Internal Signal names, composition, clock, voices, effects and rooted garden
remain authoritative. Ordinary pages load only a small entry listener; full
runtime/artwork/gesture modules load on deliberate entry. No runtime dependency
was added. Normal-page layouts, writing, project artifacts and supplied assets
remain intact apart from approved About/Ginti/naming changes.

A clicked specimen expands into a fixed viewport using a temporary SVG surface
and Web Animations. Plain text links without a visible SVG source and reduced
motion switch directly, without a morph surface. Escape, × and Back return
to the prior page, scroll position and focus; Forward reopens. Entry can be
interrupted. Same-document reopen reuses one managed controller. Background
instruments suspend; the sole shared sound control moves into the artwork.

The first state has title, hint, exit, sound and closed Tune/About disclosures.
Tune retains seed/BPM, transport, all four layers, entropy, growth, density,
mutation, memory, local Grain replacement, seed/settings copy, reset, clear,
export, score inspection and keyboard help. No controls or source construction
sheet cover the initial organism. JavaScript-disabled visitors get a static SVG.

The exact twelve source glyph primitives are generated by scripts/extract-glyphs.mjs
from public/archive/signal-glyphs.svg. This geometry matches the supplied root SVG
under newline normalization. Legacy compact/static geometry remains available.
Pulse travels, Anchor docks and attracts local growth, the nine Packet dots queue
individually, Gate marks density/layer filtering, Relay hands recurring motifs
between structures, Body moves slowly, Echo has delayed duplicate rectangles,
Noise follows texture, Vector follows direction, Error is a rare composed accent,
and Hold suspends local motion. Runtime exceptions remain real errors.

Branches are quiet stored memory. Glyph transients expire and are capped at
40 desktop / 24 mobile; recurrence records at 128. Mature, stable recurring Body
harmony may flower after at least 42–58 seconds and established structure. A
50–75 second cooldown and three desktop / two mobile cap keep blooms rare.
Canonical Bloom opens into deterministic four/five-petal geometry. Graphite is
structure, cobalt attack/information, rose harmony/bloom, mint texture/diffusion.
The ten supplied catalog sounds remain family “other”; no self/world origin is
invented. Separate glyphMotion, bloom and visitor-gesture RNG streams preserve
the composition RNG. Tap, drag, hold, Arrow/Enter and Shift+Enter dispatch the
same SignalEvent to garden, glyph ecology and audio; input is bounded.

No global dark mode, homepage opening animation, new route, custom cursor,
shader, R2, Workers, account, cloud saving, microphone or domain migration.
Stop at the v0.9.5 PR for human visual and listening review.
