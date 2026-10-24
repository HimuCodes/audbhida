# Inside Audbhida — verification

Route: `/lab/inside-audbhida/` (specimen 03 in the lab index). Branch evidence
for the isolated artifact that exposes the internal logic of Audbhida —
seed → composition → events → tone → bloom — as one isometric **modular synth case**:
side rails, flat modules, patch sockets with pre-patched cables, a dark
display, an engraved nameplate, and an open ink bay. The artifact's contract,
module map and ownership live in [docs/specs/inside-audbhida.md](../specs/inside-audbhida.md).

## What is reused versus isolated

Reused (unmodified): `public-seed.ts` seed make/canonicalize, `initialState`,
`generatePhrase` (the real deterministic event pipeline), `createGarden` /
`feedGarden` / `branchCurve` (persistent growth topology), the `flowerPetals`
geometry convention, `glyphGeometry('anchor')` root instrumentation, the
engine's `cable()` Bézier patch-curve math (scene-patch.ts), and the site
lifecycle conventions (IntersectionObserver lazy mount, AbortController
listeners, `audbhida:visibility`, reduced-motion `matchMedia`).

Isolated: `src/lib/inside-audbhida/` (`model.ts` deterministic specimen
window + composition summary, `machine.ts` synth-case parts kit and layouts,
`controller.ts` timeline), `src/components/lab/InsideAudbhida.astro`,
`src/pages/lab/inside-audbhida.astro`. No signal-engine, Memory, hero-water,
navigation or scroll file is touched. v1 remains silent by design; the event
objects are the exact `SignalEvent`s an audio renderer would schedule.

## Modules and their engine truth

- **Seed register** — four thumbwheels with sixteen hex detents; re-derives
  everything through the public seed rules.
- **Clock dial** — the transport's sixteen sixteenths; the hand steps to
  `step % 16` on every event (clock.ts's 25 ms tick / 150 ms horizon are the
  timing source, not this drawing).
- **Form plates** — the actual progression (major: maj7·add9·min7·sus2;
  minor: min7·sus2·maj7·sus2) with each chord's real intervals
  (maj7 = 0/4/7/11) as dots on a twelve-tick ruler; the sounding section lifts.
- **Motif selector** — the A/A1–A5 family (8 rhythm cells engraved).
- **Tape cartridge** — every event as a mark: pulse ticks scaled by velocity,
  body chord bars, grain dots, air rules; the fixed reader head and the
  sliding tape follow the musical grid.
- **Voice rank** — pulse is a damped string (Karplus–Strong, damping .996),
  body is four chord posts that light in voicing order, grain is a reel plus
  the 2 bed / 1 melody / 1 accent material slots, air is a bandpass funnel.
- **Display** — dark etched screen: `SEED 4C2A`, `E07 PULSE`, `G017 · ENT .31`,
  read from the same run state as the bench readout.
- **Effect strip** — room spring (2.6 s convolution), feedback loop (.27,
  damped at 2100 Hz), limiter block; entropy (.31) and memory (5) set-point
  knobs, honest to `initialState`; a VU gauge whose needle kicks with each
  event's actual velocity and settles back.
- **Case hardware** — carrying handle slots, vent group, corner brackets,
  treaded feet, sprocket teeth on the tape cartridge, pinch rollers under
  the reader, hex nuts on the bus junctions, and registration pins with
  printmaker's crop marks at the ink bay corners.
- **Sound** — the bench carries the site's shared `data-sound-toggle` (bound by
  Base, same tab consent, single owner via `claimSound`). With consent, the
  entire run is scheduled on the Web Audio clock up front through
  `audio.schedule` — pulse, body and air from the real engine; grain stays
  visual so sample files are never fetched here. Pause/hide cancels and
  resume reschedules what remains; finishing, muting, or a competing owner
  releases playback. Without consent the run is silent.
- **Idle life** — a paused machine must not move its mechanism (only
  scheduled events may feed the garden), so the idle tour is light: every
  eight seconds one module lifts as if a lamp passed over the bench
  (raking light), pausing on interaction and stopping offscreen, hidden,
  under immersive Audbhida, and under reduced motion. The display carries a
  blinking caret and the power LED breathes — both honest "machine is on"
  motion, killed by the global reduced-motion switch.
- **Palimpsest** — running again ghosts the previous run's record at low
  opacity under the fresh strokes; the bay accumulates a layered record the
  way the real garden persists. A new seed starts a clean sheet.
- **Bloom ceremony** — the closing flower opens petal by petal (each petal
  has its own window of the bloom's progress) over a soft halo, and with
  sound consent the seed's own tonic chord sounds beneath it once per run,
  scheduled on the Web Audio clock at the moment the final pulse lands.
- **Title block** — removed in v4 at Himu's direction; the page header carries
  "If Audbhida were a music box, this would be it." and the machine's own
  dark display is the live readout.
- **Patch cables** — six pre-patched arcs drawn with the engine's own cable
  curve; the struck voice's cable and the commit cable go hot while the pulse
  travels reader → resonator → bay (≤7-cable cap respected).
- **Ink bay** — open recessed bay accumulating the garden topology; the
  closing event opens a bloom from the petal primitive.

## One event, many consequences

The controller feeds each event to the garden and, in the same instant,
advances the tape target, steps the clock hand, strikes the voice module and
marks its cable hot. Bar-maximum pulse notes send the visible dot along the
real cable curves; its bay arrival coincides with the ink commit. There are
no independent per-module animations; every moving part reads one run clock
derived from `step * 60/bpm/4 + microtiming`. Flat-circle rotation (hands,
pointers, reel spokes) moves through `discPoint()` so it stays projection-true.

## Checks

- `node --test tests/inside-audbhida.test.ts` — determinism, grid timing,
  per-phrase signal events, chamber cap, ink path bounds, static fallback,
  closing bloom bounds, composition summary (8 tests; 111 in the full suite).
- `scripts/verify-inside-audbhida.mjs` (Playwright against `astro preview` on
  127.0.0.1:4321) — 35 checks: nine-module wide case, display lines idle and
  live, pre-fed chamber record at boot, music-box header, voice identity
  tints (rose/mint/amber), hot cables, striking voices, clock and VU
  stepping, tape-mark flash, growth, bloom, keyboard region focus + reseed
  with gear and digit tumble, shared sound consent (enable through the site
  toggle, engine audio scheduled on run, ownership released after; silent
  without consent), URL seed, reduced-motion discrete completion with bloom,
  compact mobile machine with native scroll and tap-to-run, lab index static
  preview without controls.
- `astro check` clean; `pnpm verify` gates pass (full node suite, build,
  verify-build: 32 pages, sitemap includes the route).
- Geometry audit: 0 elements outside the viewBox, 0 NaN coordinates
  (458 elements wide, 286 compact). Pixel-region metrics: ~17–18% inked with
  the dark display as the single focal mass, accent sparse and central.
- Idle cost: rAF frames per second identical to a baseline page — the
  controller loops only during a run. Hidden/offscreen/immersive states
  pause it; reduced motion lands discrete state changes.
- No-JS: the server-rendered plate shows the seeded specimen mid-sequence
  with annotations and the noscript note; controls ship disabled until mount.

## Known bounds

- v1 audio is intentionally absent (shared-consent model untouched).
- A large scheduling backlog fast-forwards when a frame is delayed (same
  exposure class as the instrument runtime); hidden tabs pause the run.
- The set-point knobs are display-only by decision — entropy and memory are
  constants of the specimen, and adjusting them belongs to the /signal
  workbench.
