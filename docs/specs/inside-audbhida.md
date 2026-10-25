# Inside Audbhida — a specimen of the signal garden

24 October 2026. An isolated Lab experiment at `/lab/inside-audbhida/`
(specimen 03 in the Lab index): the internal logic of Audbhida presented as
one invented instrument — a modular synth case whose seed becomes timing,
tone and ink growth. If Audbhida were a music box, this would be it.

The artifact reuses the real engine rather than describing it: the same
public seeds, the same `generatePhrase` event pipeline, the same persistent
garden topology the live instrument grows. Nothing on the page is a mock.
The [mechanical passes](inside-audbhida-mechanics.md) record how the case
became physical across six sequential passes on 25 October; the later passes
supersede the earlier modules, and the machine was subtracted to five
assemblies once they proved the chain.

## Ownership and boundaries

- `src/lib/inside-audbhida/model.ts` — the deterministic specimen window.
  `deriveSpecimen(seed)` flattens two transport phrases of real
  `SignalEvent`s onto a musical timeline (`step * 60/bpm/4 + microtiming`),
  marks bar-maximum pulse notes as the traveling signal, and derives the
  composition summary (progression with true chord intervals, entropy) that
  the finale chord and the display read. `chamberInk` renders garden
  topology as grouped SVG strokes; the closing bloom reuses the petal
  primitive's geometry convention.
- `src/lib/inside-audbhida/machine.ts` — the case. A pure function
  `(specimen, profile) -> SVG string` shared by the server plate (no-JS
  truth), the lab-index preview and the live controller. Isometric
  projection with exact flat-disc ellipses (`discPoint`); `renderInk` maps
  garden space into the bay per profile; `machineAnchors`/`machineLandmarks`
  expose the screen-space points the controller animates.
- `src/lib/inside-audbhida/controller.ts` — one timeline. Feeds each event
  to the garden and, in the same instant, advances the tape and turns the
  capstans, dips the follower linkage, plucks the comb tine, kicks the ink
  diaphragm and sends the signal dot along the chain. Owns the run clock
  (`WIND_SECONDS` lead-in, musical duration, `SETTLE_SECONDS` finale), the
  viewer's speed (the S key, one `timeScale` at the clock boundary),
  lifecycle (offscreen/hidden/immersive/reduced-motion), and sound.
- `mechanics.ts`, `parts.ts`, `mechanical-order.ts` in that same directory —
  pure score-driven poses, actual Anatomy solid geometry and audited painter
  order. The vendored MIT core and its license are isolated in `vendor/`.
- `src/components/lab/InsideAudbhida.astro` — the component: server plates,
  bench controls, module-inspection CSS, progressive enhancement (controls
  ship disabled; the live script mounts only full instances).
- `src/pages/lab/inside-audbhida.astro` — the page. Header carries the
  one-line thesis; a short provenance paragraph sits below the figure,
  including the press-S-for-half-speed hint.
- `tests/inside-audbhida.test.ts`, `scripts/verify-inside-audbhida.mjs`,
  `docs/verification/inside-audbhida.md` — the verification set.

Untouched by contract: `src/lib/signal/**` (engine, audio, session,
sound-control), Memory Study, hero water, navigation, scrolling, global
motion. The engine and the shared consent model are consumed, never modified.

## Module map — what each part embodies

Five assemblies carry the causal chain; the display reports it.

- **Seed register** — four thumbwheels with sixteen hex detents each and an
  idler gear train coupling the register to its socket. Each wheel advances
  only its own hex digit and the specimen re-derives in place; the register
  plate itself reseeds a fresh seed. The only words on the machine.
- **Tape transport** — the protagonist. Every event is a velocity-scaled
  mark (pulse ticks, body chord bars, grain dots, air rules) behind sprocket
  teeth; the tape advances continuously on the musical clock, the two
  capstans turn by travelled distance over their physical radius (no slip),
  and the fixed reader bridge watches the marks pass — its eye responds to
  the same event that sounds and feeds growth.
- **Follower linkage** — a pivot column on the case floor beside the tape,
  its arm resting flush on an anvil post at the soundboard edge. The
  follower dips under the reader's pressure and springs back: the first
  moved part of the chain from tape to ink.
- **Resonant comb** — one soundboard on feet, four tines of decreasing
  length (pulse, body, grain, air) pinned at the bridge, and a static pick
  hanging behind the tips from its own pillar and overarm. Each event
  plucks its layer's tine: a spring kicked toward the pick, ringing back
  along its own axis. Identity tips keep the voice colour language —
  pulse stays signal blue; body, grain and air are rose, mint, amber.
- **Ink bay** — an open recessed tray with registration pins and
  printmaker's crop marks, accumulating the garden topology as ink strokes
  (body warm-brown, grain leaf-green, air/ink graphite). A taut diaphragm
  on its own bay-floor host is kicked by every committing event and gates
  the ink reveal, which trails the kick; the closing bloom opens petal by
  petal from the record's last tip.
- **Display** — dark etched screen: `SEED 4C2A`, `E07 PULSE` in the accent,
  `G017 · ENT .31`. The live readout lives here. The compact case has an
  upright screen with shortened entropy notation (`G017 · .31`); both faces
  clip their contents and keep rows separate.

## Behaviour contracts

- **One event, many consequences.** There are no independent per-module
  animations. Every moving part reads one run clock derived from the musical
  grid; the audio consumes the same untouched `SignalEvent`s.
- **The lever is the run control.** Click, Enter or Space throws it; the arm
  swings between its detent stops, the power LED lights, and the run starts.
  Clicking the case body runs too. Completion returns the lever and the LED.
- **Per-digit wheel cycling.** Each thumbwheel answers click, Enter and
  Space by advancing only its own hex digit, re-deriving the whole specimen
  in place through the public seed rules; the register plate reseeds fresh.
- **The run.** About 26–30 seconds: a 0.45-second lead-in while the lever
  throw and tape find position — the first event lands sub-second (measured
  556 and 547 ms across the two layouts) — then two phrases of events, then
  a settle. The finale blooms petal by petal over a soft halo, and — with
  sound consent — the seed's tonic chord sounds once beneath it.
- **Slow mode.** S toggles the viewer's speed between full and 0.35×. One
  `timeScale` sits at the clock boundary: tape speed, capstan angular
  velocity, event cadence, signal-dot and ink timing and the audio onsets
  all scale by the same factor, and nothing musical changes pitch. Musical
  time is checkpointed at the toggle, so pressing S mid-run never jumps the
  tape; the remaining audio is rescheduled at the new speed. The speed is a
  viewer control, not per-run state — it survives reseeds — and reduced
  motion lands its discrete events on the same scaled clock. The status
  region announces "Half speed" / "Full speed"; form controls, links,
  summary elements, open dialogs and modifier combos never trigger it.
- **Idle life.** A paused machine does not move its mechanism; only
  scheduled events may feed the garden. Nothing animates while idle — the
  case is still until the lever is thrown or a wheel turns.
- **Palimpsest.** Running again ghosts the previous record at low opacity
  under the fresh strokes. A new seed starts a clean sheet.
- **Sound.** The bench hosts the site's shared `data-sound-toggle` — the
  same tab consent, one audible owner via `claimSound`. With consent the
  whole run is scheduled on the Web Audio clock up front: pulse, body and
  air from the real engine; grain is a seeded 12 ms mechanical tick from the
  reader head (sample files are never fetched here). Scheduling converts
  musical gaps to wall seconds through the viewer's speed, so slow mode
  moves the onsets, not the pitch. Pause/hide cancels; resume reschedules
  what remains; finishing or a competing owner releases. Ownership
  revocation clears local ownership before another renderer takes the
  engine. Consent enabled while covered is deferred until the run is visible
  again. Without consent the run is silent.
- **Performance.** The chamber redraws at the artwork's 30 fps cap; the
  springs step on wall-clock dt so the mechanism's feel is independent of
  the viewer's speed; idle has no animation-frame loop. Element-count
  snapshots belong to verification evidence, not the behavioral contract.
  There are no build-time dependency changes.
- **Accessibility.** Regions are focusable with notes; the transport lever
  and every thumbwheel are real buttons (Enter/Space). Tab order follows
  the case — display, register, its four wheels, tape, comb, bay, and the
  lever at the front rail. Run completion and phase changes announce via a
  `role="status"` region; reduced motion lands events as discrete state
  changes with the bloom fully open; the no-JS page shows the server plate
  paused mid-record with annotations and a noscript note. Its growth readout
  reports the actual committed segments in that plate.
- **Presentation.** Desktop is the full case with wide margins; at 650 px the
  compact portrait case keeps the conceptual path (display, seed, tape,
  voices, bay) with display text verified at ≥9 rendered pixels; page scroll
  stays native (`touch-action: pan-y`).
- **Rendering and lifecycle.** The bay floor paints before the ink; the
  diaphragm and other foreground hardware paint afterward. Tape moves along
  the projected cartridge axis inside a stationary clip. Mount on
  `astro:page-load`, dispose before swap, and release timers, observers and
  sound subscriptions on disposal.

## Verification

`node --test tests/inside-audbhida.test.ts` (8 deterministic tests),
`scripts/verify-inside-audbhida.mjs` (30 Playwright checks against
`astro preview` on 127.0.0.1:4321 — run the built site first), and the
repo regression suites (`test:ui`, `test:browser`, `test:memory`,
`test:experience`). Evidence and the check inventory live in
[docs/verification/inside-audbhida.md](../verification/inside-audbhida.md).

`scripts/verify-inside-audbhida-regressions.mjs` adds 37 production raster
and lifecycle checks for visible ink, tape containment, no-JS/mobile
coverage, the lever and wheels, repeated Astro navigation, and the
sub-second payoff. With `IA_DEV=1` against Astro dev, it also observes real
shared audio scheduling, tick cancellation, ownership handoff, deferred
consent, and seeded tick buffers in both motion modes. Audio probes import
the source singleton; omit `IA_DEV` when testing the production build.
Four mechanics unit tests, sixteen dedicated browser checks, and the scoped
Anatomy geometry audit (chain poses at rest and struck, diaphragm poses,
one generated painter order) are described in the companion mechanical
specification.

## Deliberate limits

- Grain samples, layer sliders, entropy/memory adjustment, density, mutation
  and memory belong to the `/signal` workbench; this specimen is a window,
  not a second control room.
- No infrastructure, dependencies, or routes beyond the one page; the branch
  does not modify the immersive experience or the Sound workbench.
