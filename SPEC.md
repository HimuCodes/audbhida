# hey.himu.me — current specification

Version 0.7.0. This document supersedes the historical design documents in
`docs/archive`. The site shell stays Astro, Markdown content collections,
TypeScript, Canvas2D, and Web Audio. Use `TOKENS.css` for visual tokens.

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

`/made` contains finished work. `/lab` contains experiments that visitors can
try, currently Signal Field and rhythm spacing. `/drawer` contains kept
material, currently a real photograph, a supplied sound excerpt, and earlier
website states. Old site versions are grouped below the scraps. Avoid adding
fictional material to reach a content count.

Project artifact names are registered in `src/data/artifacts.ts`, with a
matching component in `src/components/artifacts/registry.ts`. Content schema
validation rejects unregistered artifacts.

## Shared sound consent

A fresh tab starts with sound off. One global enable/mute control grants
consent for that tab's visit. After consent, the visible instrument starts
automatically, the trace plays a gentle event and responds to plucking, and a
visible Drawer clip can play once. Components do not require separate consent.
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
voice's musical decisions. Grain slices come from event parameters, never
the wall clock. Body events carry their actual voice-led notes.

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

Share links encode seed, density, mutation, memory, entropy, growth rate, and
layer choices. They reconstruct the starting rules; they do not serialize the
elapsed garden or visitors' local recordings/notes. Reset clears the garden
and planted notes. SVG export captures the current growth.

## Voices

- Pulse: seeded noise excitation in a damped Karplus–Strong string.
- Body: voice-led maj7, add9, sus2, or min7 notes, with softened detuned voices.
- Grain: four short source excerpts supplied by Himu; optional local replacement.
- Air: subtle seeded brown noise with a long envelope.

All voices use a shared dry path, filtered feedback delay, diffuse stereo
convolution, gentle saturation, and limiting. The bank loads after consent.
Failed sample loads retain a quiet physical fallback. No sound is created on
ordinary navigation. Instrument timing never comes from the animation loop.

## Persistent growth

`garden.ts` owns a rooted node graph, attractors, leaves, growth memory, and a
bounded event count. It only changes topology when a scheduled event arrives.
Animation reveals committed segments by musical time; frame rate cannot
change topology.

Body extends the primary structure. Pulse creates/extends buds, with pitch
and velocity influencing their direction and energy. Grain makes small leaf
and spore clusters. Air biases future curvature. Attractors, directional
memory, tropism, deterministic curl, and neighbour repulsion guide growth.
Low entropy quantizes growth toward engineered directions; high entropy
releases those directions. Existing branches are never warped by a slider.

Branches survive phrase changes and mature at a fixed budget: at most 1000
nodes on desktop and 420 on narrow screens. Leaves are also bounded. Canvas
device pixel ratio is capped at 2 (1.5 on narrow screens). Custom glyphs mark
the root/instrumentation; they are not icons morphed into plants. Static SVG
fallbacks and exports use the same topology as Canvas.

## Accessibility and verification

Every control has keyboard access and visible focus. Arrow keys aim in the
field; Enter plants. Space pauses, M toggles global sound, N makes a new seed,
H holds, G changes growth rate, brackets change entropy, 1–4 toggle layers,
R resets, and ? opens help. Text controls suspend shortcuts.

Reduced motion shows a static generated structure while silent and discrete
event updates with sound. No continuous rendering runs. Metadata is available
in the inspect list, rather than live-announcing every note. The rhythm study
is silent and changes only on input.

`pnpm verify` is the release gate. Browser checks additionally verify real
audio output, no audio fetch before consent, shared consent across navigation,
mute, growth, keyboard input, mobile, reduced motion, and no-JS readability.
Canonical/Open Graph metadata, a generated social image, sitemap, and robots
output are part of the static build.
