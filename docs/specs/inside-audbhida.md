# Inside Audbhida — a specimen of the signal garden

24 October 2026. An isolated Lab experiment at `/lab/inside-audbhida/`
(specimen 03 in the Lab index): the internal logic of Audbhida presented as
one invented instrument — a modular synth case whose seed becomes timing,
tone and ink growth. If Audbhida were a music box, this would be it.

The artifact reuses the real engine rather than describing it: the same
public seeds, the same `generatePhrase` event pipeline, the same persistent
garden topology the live instrument grows. Nothing on the page is a mock.
The [mechanical passes](inside-audbhida-mechanics.md) document the transport,
schematic resonator and commit-stamper prototype added on 25 October.

## Ownership and boundaries

- `src/lib/inside-audbhida/model.ts` — the deterministic specimen window.
  `deriveSpecimen(seed)` flattens two transport phrases of real
  `SignalEvent`s onto a musical timeline (`step * 60/bpm/4 + microtiming`),
  marks bar-maximum pulse notes as the traveling signal, and derives the
  composition summary (progression with true chord intervals, motif family,
  material slot caps) that the form, motif and grain modules engrave.
  `chamberInk` renders garden topology as grouped SVG strokes; the closing
  bloom reuses the petal primitive's geometry convention.
- `src/lib/inside-audbhida/machine.ts` — the case. A pure function
  `(specimen, profile) -> SVG string` shared by the server plate (no-JS
  truth), the lab-index preview and the live controller. Isometric
  projection with exact flat-disc ellipses (`discPoint`); `renderInk` maps
  garden space into the bay per profile; `machineAnchors`/`machineLandmarks`
  expose the screen-space points the controller animates.
- `src/lib/inside-audbhida/controller.ts` — one timeline. Feeds each event
  to the garden and, in the same instant, advances the tape target, steps
  the clock and bar hands, kicks the VU needle, strikes the voice module,
  flashes the tape mark and heats the patch cables. Owns the run clock
  (`WIND_SECONDS` lead-in, musical duration, `SETTLE_SECONDS` finale),
  lifecycle (offscreen/hidden/immersive/reduced-motion), and sound.
- `mechanics.ts`, `parts.ts`, `mechanical-order.ts` in that same directory —
  pure score-driven poses, actual Anatomy solid geometry and audited painter
  order. The vendored MIT core and its license are isolated in `vendor/`.
- `src/components/lab/InsideAudbhida.astro` — the component: server plates,
  bench controls, module-inspection CSS, progressive enhancement (controls
  ship disabled; the live script mounts only full instances).
- `src/pages/lab/inside-audbhida.astro` — the page. Header carries the
  one-line thesis; a short provenance paragraph sits below the figure.
- `tests/inside-audbhida.test.ts`, `scripts/verify-inside-audbhida.mjs`,
  `docs/verification/inside-audbhida.md` — the verification set.

Untouched by contract: `src/lib/signal/**` (engine, audio, session,
sound-control), Memory Study, hero water, navigation, scrolling, global
motion. The engine and the shared consent model are consumed, never modified.

## Module map — what each part embodies

- **Seed register** — four thumbwheels with sixteen hex detents and an idler
  gear train; the only words on the machine. Enter/Space or tap re-derives
  the whole specimen through the public seed rules.
- **Clock dial + sub-dial** — the transport's sixteen sixteenths; the hand
  steps on every event, the sub-dial counts the sounding bar of the form.
- **Form plates** — the seed's actual progression (major: maj7·add9·min7·sus2;
  minor: min7·sus2·maj7·sus2) with each chord's intervals as dots; the
  sounding section lifts.
- **Motif selector** — the A/A1–A5 family with the eight rhythm cells.
- **Tape cartridge** — every event as a velocity-scaled mark (pulse ticks,
  body chord bars, grain dots, air rules) behind sprocket teeth; the fixed
  reader head has supported capstans. Tape advances continuously on the musical
  clock; capstan angle is distance/radius, and the eye responds to passing events.
- **Voice rank** — pulse is a damped string (Karplus–Strong, damping .996)
  with fixed anchors and a schematic fundamental slowed 64× for display,
  real-time damping and a retracting striker; body is four chord posts lighting in voicing
  order (rose); grain is a reel and the 2 bed / 1 melody / 1 accent material
  slots (mint); air is a bandpass funnel that flares (amber). Pulse alone
  keeps the signal blue.
- **Display** — dark etched screen: `SEED 4C2A`, `E07 PULSE` in the accent,
  `G017 · ENT .31`, plus a blinking caret. The live readout lives here.
  The compact case has an upright screen with shortened entropy notation
  (`G017 · .31`); both faces clip their contents and keep rows separate.
- **Effect strip** — room spring (2.6 s convolution), feedback loop
  (.27, damped 2100 Hz), limiter, honest entropy (.31) and memory (5)
  set-point knobs, and a VU gauge whose needle kicks with real velocities.
- **Patch cables** — six arcs drawn with the engine's own `cable()` Bézier
  math; the struck voice's cable and the commit cable go hot while the pulse
  travels reader → resonator → bay.
- **Ink bay** — an open recessed tray with registration pins and crop marks,
  accumulating the garden topology as ink strokes (body warm-brown, grain
  leaf-green, air/ink graphite). A prototype gantry stamps the origins of
  accented pulses that actually add topology. It does not claim to trace the
  many simultaneously growing strokes; its plan reuses the same event replay.

## Behaviour contracts

- **One event, many consequences.** There are no independent per-module
  animations. Every moving part reads one run clock derived from the musical
  grid; the audio consumes the same untouched `SignalEvent`s.
- **The run.** About 26–30 seconds: a lead-in while the lever-throw and tape
  find position, two phrases of events, then a settle. The finale blooms
  petal by petal over a soft halo, and — with sound consent — the seed's
  tonic chord sounds once beneath it.
- **Idle life.** A paused machine does not move its mechanism; only
  scheduled events may feed the garden. The idle tour is light: every eight
  seconds one module lifts (raking light), pausing on interaction, stopping
  offscreen, hidden, under immersive Audbhida (`audbhida:visibility`), and
  under reduced motion. The power LED breathes and the display caret blinks.
- **Palimpsest.** Running again ghosts the previous record at low opacity
  under the fresh strokes. A new seed starts a clean sheet.
- **Sound.** The bench hosts the site's shared `data-sound-toggle` — the same
  tab consent, one audible owner via `claimSound`. With consent the whole
  run is scheduled on the Web Audio clock up front: pulse, body and air from
  the real engine; grain is a seeded 12 ms mechanical tick from the reader head
  (sample files are never fetched here). Pause/hide cancels; resume
  reschedules what remains; finishing or a competing owner releases. Ownership
  revocation clears local ownership before another renderer takes the engine.
  The finale chord is scheduled up front in both motion modes. Consent enabled
  while covered is deferred until the run is visible again. Without consent
  the run is silent.
- **Performance.** The chamber redraws at the artwork's 30 fps cap; idle has
  no animation-frame loop, only the eight-second raking-light timer. Element-count snapshots
  belong to verification evidence, not the behavioral contract. There are no
  build-time dependency changes.
- **Accessibility.** Regions are focusable with notes; the seed register is
  a real button (Enter/Space); run completion and phase changes announce via
  a `role="status"` region; reduced motion lands events as discrete state
  changes with the bloom fully open; the no-JS page shows the server plate
  paused mid-record with annotations and a noscript note. Its growth readout
  reports the actual committed segments in that plate.
- **Presentation.** Desktop is the full case with wide margins; at 650 px the
  compact portrait case keeps the conceptual path (display, seed, tape,
  voices, bay) with display text verified at ≥9 rendered pixels; page scroll
  stays native (`touch-action: pan-y`).
- **Rendering and lifecycle.** The bay floor paints before the ink; foreground
  hardware paints afterward. Tape moves along the projected cartridge axis
  inside a stationary clip. Mount on `astro:page-load`, dispose before swap,
  and release timers, observers and sound subscriptions on disposal.

## Verification

`node --test tests/inside-audbhida.test.ts` (8 deterministic tests; 116 in
the full suite), `scripts/verify-inside-audbhida.mjs` (35 Playwright checks
against `astro preview` on 127.0.0.1:4321 — run the built site first),
`pnpm verify` gates, geometry/pixel audits, and the repo regression suites
(`test:ui`, `test:browser`, `test:memory`, `test:experience`). Evidence and
the check inventory live in
[docs/verification/inside-audbhida.md](../verification/inside-audbhida.md).

`scripts/verify-inside-audbhida-regressions.mjs` adds raster checks for visible
ink and tape containment, no-JS/mobile coverage, and repeated Astro navigation.
With `IA_DEV=1` against Astro dev, it also observes real shared audio scheduling,
tick cancellation, ownership handoff, deferred consent, and seeded tick buffers
in both motion modes. Audio probes import the source singleton; omit `IA_DEV`
when testing the production build.
Five mechanics unit tests, sixteen dedicated browser checks, and the scoped
Anatomy geometry audit are described in the companion mechanical specification.

## Deliberate limits

- Grain samples, layer sliders, entropy/memory adjustment, density, mutation
  and memory belong to the `/signal` workbench; this specimen is a window,
  not a second control room.
- No infrastructure, dependencies, or routes beyond the one page; the branch
  does not modify the immersive experience or the Sound workbench.
