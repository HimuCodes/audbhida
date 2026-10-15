# himu.me — current specification (staging: hey.himu.me)

Version 0.9.0. This document supersedes the historical design documents in
`docs/archive`. The site shell stays Astro, Markdown content collections,
TypeScript, Canvas2D, and Web Audio. Use `TOKENS.css` for visual tokens.

`HimuCodes/audbhida` will become the single canonical `himu.me` at v1;
`hey.himu.me` is staging. `HimuCodes/himu.design` supplies legacy content and
identity, and the older `HimuCodes/himu.me` supplies historical writing.
The current staging origin and deployment remain unchanged. v0.9 consolidates
canonical content on the merged v0.8.3 foundation. The committed repository-safe
[00A registry](docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md) supplies
factual/editorial authority; its uncertainty labels remain in force. No v0.9.5
Signal transition, infrastructure, redirects or domain cutover belongs here.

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
Signal Field lineage contains no private source or sample.

`/notes` keeps Mystery and Repetition unchanged, adds the older original Why
I Build Weird Things essay unchanged, and publishes twelve priority poems.
Published poem wrappers are separate from the 23 untouched local originals;
raw-body rendering preserves spelling, punctuation, spacing and line breaks,
including terminal blank lines. Poems have no invented dates or descriptions.
RSS includes all fifteen entries, with publication dates only for the three
dated prose entries. The two ambiguous fragments and nine other originals
remain held; the approved display title is “You're okay, take your time.”

`/about` uses seven short canonical paragraphs and restrained links.
`/lab` contains experiments that visitors can try, currently Signal Field and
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
All ten files load in parallel after consent, without delaying unmute. Each
successful decode becomes usable independently of failed or pending files.
Full sample duration and stereo image survive delivery encoding. Ambient beds
enter every two bars with 1.8-second attacks, long releases, a gentle amplitude
swell, and slow stereo drift. Melodies enter each four-bar phrase. Glitches
and noisier textures are occasional quiet accents. Sample selection rotates
deterministically through each role and uses key-aware playback rates. At most
six recording voices overlap. Source RMS and peak calibrate playback gain
without compressing each file's internal dynamics; recordings carry the mix,
with generated strings and chords quieter underneath. Supplied sources are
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
device pixel ratio is capped at 2 (1.5 on narrow screens). Custom glyphs mark
the root/instrumentation; they are not icons morphed into plants. Static SVG
fallbacks and Canvas share tangent-directed cubic segments. A curve-prefix
subdivision reveals growth along the actual committed path. Curvature is
stored at birth so moving entropy cannot reshape old branches.

## Accessibility and verification

Every control has keyboard access and visible focus. Arrow keys aim in the
field; Enter plants. Space pauses, M toggles global sound, N makes a new seed,
H holds, G changes growth rate, brackets change entropy, 1–4 toggle layers,
R resets, and ? opens help. Text controls suspend shortcuts.

Reduced motion shows a static generated structure while silent and discrete
event updates with sound. No continuous rendering runs. Metadata is available
in the inspect list, rather than live-announcing every note. The rhythm study
is silent and changes only on input.

`pnpm verify` is the release gate. Default browser checks run against the built
production preview and verify real assets, no audio fetch before consent,
shared consent across navigation, manual Drawer playback, global mute, growth,
keyboard input, mobile, reduced motion, and no-JS readability. Separate dev-only
audio checks verify immediate enable under held network responses, ten parallel
fetches, delayed entry into a running score, full-duration decoding/playback,
and three 48-second offline composition renders. Recording stems must remain
audible through at least 85% of the settled render and have at least 1.5 times
the pluck stem's RMS; this guards against exposing only clicks between textures.
Canonical/Open Graph metadata, a generated social image, sitemap, and robots
output are part of the static build.

Content checks verify all five project routes, twelve exact poem bodies in the
browser, selected media hashes and paths, no private/substitute repository
links, intentional undated RSS, mobile layouts and single-owner opt-in track
playback. A normalized source-hash fixture guards Signal against changes from
merged v0.8.3. `scripts/capture-content.mjs before|after` captures Home, Made,
Sound, Notes, Drawer, About and Signal at desktop/mobile sizes in ignored
`.verification/content-v09/`; Home and Signal must remain visually equivalent.

GitHub Actions publishes the verified `dist` artifact to GitHub Pages only on
successful pushes to `main`. The deployment job depends on every build, audio,
and browser check passing. The Pages custom domain is `hey.himu.me`.
