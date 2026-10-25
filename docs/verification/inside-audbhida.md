# Inside Audbhida — verification

Route: `/lab/inside-audbhida/` (specimen 03 in the lab index). Branch evidence
for the isolated artifact that exposes the internal logic of Audbhida —
seed → composition → events → tone → bloom — as one isometric **modular synth
case**: side rails; the five assemblies — seed register, tape transport,
reader and follower linkage, resonant comb, ink bay; a transport lever on the
front rail; a dark display; an engraved nameplate. The artifact's contract,
module map and ownership live in
[docs/specs/inside-audbhida.md](../specs/inside-audbhida.md).

## What is reused versus isolated

Reused (unmodified): `public-seed.ts` seed make/canonicalize, `initialState`,
`generatePhrase` (the real deterministic event pipeline), `createGarden` /
`feedGarden` / `branchCurve` (persistent growth topology), the `flowerPetals`
geometry convention, and the site lifecycle conventions (IntersectionObserver
lazy mount, AbortController listeners, `audbhida:visibility`, reduced-motion
`matchMedia`).

Isolated: `src/lib/inside-audbhida/` (`model.ts` deterministic specimen
window + composition summary, `machine.ts` synth-case parts kit and layouts,
`controller.ts` timeline), `src/components/lab/InsideAudbhida.astro`,
`src/pages/lab/inside-audbhida.astro`. No signal-engine, Memory, hero-water,
navigation or scroll file is touched. Sound uses shared tab consent; the event
objects are the exact `SignalEvent`s the audio renderer schedules.

## Modules and their engine truth

- **Seed register** — four thumbwheels with sixteen hex detents and an idler
  gear train; each wheel advances only its own hex digit and re-derives the
  specimen in place, the register plate reseeds fresh, and everything goes
  through the public seed rules.
- **Transport lever** — a real control on the front rail: base, clevis
  pivot, ball-tipped arm and two-notch detent plate; click, Enter or Space
  throws it and starts the run.
- **Tape transport** — every event as a mark: pulse ticks scaled by
  velocity, body chord bars, grain dots, air rules; the tape follows the
  musical grid inside a stationary clip, the two capstans turn by travelled
  distance over radius (no slip), and the fixed reader bridge watches the
  marks pass.
- **Follower linkage** — a pivot column and cap beside the tape, its arm
  resting flush on an anvil post at the soundboard edge; it dips with the
  reader's pressure and springs back.
- **Resonant comb** — one soundboard, four tines (pulse, body, grain, air)
  of decreasing length plucked by their own springs toward a static pick
  hanging from its pillar and overarm; identity tints rose/mint/amber with
  pulse kept for the signal blue.
- **Ink diaphragm** — a taut head on its own bay-floor host, kicked by every
  committing event; the ink reveal trails the kick.
- **Display** — dark etched screen: `SEED 4C2A`, `E07 PULSE`, `G017 · ENT .31`,
  read from the same run state as the bench readout.
- **Case hardware** — carrying handle slots, vent group, corner brackets,
  treaded feet, sprocket teeth on the tape cartridge, the ink roller by the
  bay, and registration pins with printmaker's crop marks at the ink bay
  corners.
- **Sound** — the bench carries the site's shared `data-sound-toggle` (bound by
  Base, same tab consent, single owner via `claimSound`). With consent, the
  entire run is scheduled on the Web Audio clock up front through
  `audio.schedule` — pulse, body and air from the real engine; grain drives
  a seeded 12 ms reader tick, so sample files are never fetched here. Musical
  gaps convert to wall seconds through the viewer's speed, so slow mode moves
  onsets, not pitch. Pause/hide cancels both engine voices and reader
  sources, and resume reschedules what remains; finishing, muting, or a
  competing owner releases playback. Without consent the run is silent.
- **Slow mode** — S toggles the viewer's speed between full and 0.35×. One
  `timeScale` sits at the clock boundary: tape, capstans, event cadence, dot
  and ink timing and audio onsets scale together; musical time is
  checkpointed at the toggle so a mid-run change never jumps the tape; the
  speed persists across reseeds and reduced motion lands its discrete events
  on the same scaled clock. The guard mirrors the signal runtime's global
  shortcuts: never inside form controls, links, summary elements, or with a
  dialog open or a modifier held.
- **Idle life** — a paused machine does not move its mechanism (only
  scheduled events may feed the garden), and nothing animates while idle:
  the case is still until the lever is thrown or a wheel turns.
- **Palimpsest** — running again ghosts the previous run's record at low
  opacity under the fresh strokes; the bay accumulates a layered record the
  way the real garden persists. A new seed starts a clean sheet.
- **Bloom ceremony** — the closing flower opens petal by petal (each petal
  has its own window of the bloom's progress) over a soft halo, and with
  sound consent the seed's own tonic chord sounds beneath it once per run,
  scheduled up front on the Web Audio clock for the closing event's arrival,
  including reduced-motion runs.
- **Ink bay** — open recessed bay accumulating the garden topology; the
  closing event opens a bloom from the petal primitive.

## One event, many consequences

The controller feeds each event to the garden and, in the same instant,
advances the tape and turns the capstans, dips the follower linkage, plucks
the layer's tine, kicks the ink diaphragm and sends the visible dot along
the chain guide; the bay arrival coincides with the ink commit. There are
no independent per-module animations; every moving part reads one run clock
derived from `step * 60/bpm/4 + microtiming` — and S scales that one clock,
so slow mode slows every consequence together. Flat-circle rotation
(capstan spokes) moves through `discPoint()` so it stays projection-true.

## Checks

- `node --test tests/inside-audbhida.test.ts` — determinism, grid timing,
  per-phrase signal events, chamber cap, ink path bounds, static fallback,
  closing bloom bounds, composition summary (8 tests).
- `scripts/verify-inside-audbhida.mjs` (Playwright against `astro preview` on
  127.0.0.1:4321) — 30 checks: wide case carrying exactly the five
  assemblies, display lines idle and live, pre-fed chamber record at boot,
  music-box header, voice identity tints (rose/mint/amber), the narrator dot
  riding the chain, striking voices, growth, display event lines, bloom,
  completion announcement, keyboard region focus + reseed, shared sound
  consent (enable through the site toggle, engine audio scheduled on run,
  ownership released after; silent without consent), URL seed, reduced-motion
  discrete completion with bloom, compact mobile machine with native scroll
  and tap-to-run, lab index static preview without controls.
- `astro check` clean; `pnpm verify` gates pass (full node suite, build,
  verify-build: 32 pages, sitemap includes the route).
- `scripts/verify-inside-audbhida-regressions.mjs` — 37 production checks
  (raster ink/tape containment and display fit at both widths, live and
  no-JS; digit containment through reseed and playback; mobile taps; lever
  focus and Enter throw; the sub-second first-event payoff; per-digit wheel
  advance; navigation disposal and remount; keyboard register). With
  `IA_DEV=1` the source audio probes add 11 checks per motion mode.
- `scripts/verify-inside-audbhida-mechanics.mjs` — 16 browser checks
  (capstan no-slip, reader response, plucked tine and its translation-only
  transform, diaphragm pulses, ghost containment, pause/resume, both
  layouts); `node --test tests/inside-audbhida-mechanics.test.ts` — 4 unit
  tests; the Anatomy audit covers the chain at rest and struck — including
  the lever at rest and throw — plus the diaphragm poses, with one generated
  painter order (see the mechanical passes below).
- `scripts/verify-inside-audbhida-gecko.mjs` — real-pointer digit
  containment plus the keyboard lever run in Gecko.
- **Slow mode (S key)** — verified by a keyboard probe in the final sweep:
  the probe presses S mid-run and confirms the musical clock stays
  continuous — the tape does not jump, capstans and cadence slow by the same
  factor, and the remaining audio is rescheduled with onsets (not pitch)
  scaled — plus the guard leaving form controls, links and open dialogs
  untouched, and the announcement via the status region.
- Earlier element counts and pixel-region percentages are superseded by the
  raster regressions below. DOM path counts alone did not detect the opaque
  floor covering the ink, or tape marks escaping their moving clip.
- Idle cost: rAF frames per second identical to a baseline page — the
  controller loops only during a run. Hidden/offscreen/immersive states
  pause it; reduced motion lands discrete state changes.
- No-JS: the server-rendered plate shows the seeded specimen mid-sequence
  with annotations and the noscript note; controls ship disabled until mount.

## Known bounds

- Sound is silent until shared consent; reader ticks are synthesized rather
  than fetched samples. Reduced motion preserves the scheduled finale chord.
- A large scheduling backlog fast-forwards when a frame is delayed (same
  exposure class as the instrument runtime); hidden tabs pause the run.
- A mid-run S toggle cancels and reschedules the remaining audio, so an
  already-sounding tail is cut once at the toggle — the same exposure class
  as pause/resume. The viewer's speed persists across reseeds by design.

## Review fixes — 25 October 2026

Implementation baseline: `ef948b8`, following `eef1ec9` (ink and projected
tape), `f76d351` (Astro lifecycle), `021d0f6` (sound ownership and scheduling),
and `6a7b0bd` (screen fit). Public copy now describes opt-in sound rather than
calling the specimen silent by design.

The bay floor now paints before the ink, with pins and foreground hardware
afterward. Tape has a stationary outer clip and a projected translation along
the cartridge's axis. Ink stroke widths no longer shrink twice through the
garden-to-bay transform. The string and reader have stronger local contrast;
chord posts have stems and feet. The compact screen sits in an upright housing:
all three rows measure approximately 9.3 CSS pixels at a 390px viewport, without
overlap or overflowing the display face. The server plate's growth count is
derived from the same static garden as its ink.

The controller mounts on each Astro page load and disposes before swaps,
including its observer, timers and sound subscription. Pause cancels reader
sources as well as engine voices. Revocation clears local ownership, so later
resume/disposal cannot cancel a competing owner. Consent enabled while covered
waits until the run is visible. A seed-addressed stream supplies the reader
buffer, and the finale chord is scheduled up front in both motion modes.

Reproduction (Node 24, installed Playwright Chromium):

```powershell
# Required static gate: equivalent to pnpm verify.
node scripts/verify.mjs

# Production browser checks; start pnpm preview --port 4331 separately.
$env:IA_BASE = 'http://127.0.0.1:4331'
$env:IA_DEV = $null
node scripts/verify-inside-audbhida.mjs
node scripts/verify-inside-audbhida-regressions.mjs

# Full source-level audio probes; start pnpm dev --port 4330 separately.
$env:IA_BASE = 'http://127.0.0.1:4330'
$env:IA_DEV = '1'
node scripts/verify-inside-audbhida-regressions.mjs
```

The review used bundled Node 24.22.1 because the machine's default Node shim
could not locate its configured 24.19.0 installation. The same repository
entry points ran directly through that executable; no dependency changes were
needed.

Results:

- Required static gate: 111/111 unit tests, zero type errors, 32 built pages,
  and output integrity/provenance checks.
- Original specimen browser suite: 35/35 checks on the production build.
- Regression suite: 25 production checks; 47 against Astro dev with source
  audio probes, including normal and reduced-motion playback.
- Repository production browser smoke: passed, including shared music consent,
  Audbhida, Memory expansion, mobile and no-JS.

The new raster checks compare one frozen SVG pose with and without its ink or
tape. They require visible painted ink, visible tape, and zero changed pixels
outside the fixed cartridge clip (allowing its antialiased boundary). Font-box
checks require separate rows contained by the screen; mobile rows must reach
9px. The no-JS count must match the annotated static record. Navigation checks
exercise two leave/return cycles and keyboard reseeding. Touch checks target
the tape (run) and register (reseed), rather than the SVG's layout-dependent
geometric center. Audio probes wrap real
scheduling and buffer sources, simulate hidden/covered lifecycle notifications,
and test cancellation, deferred consent, ownership handoff and repeated seeded
buffers. These are render/scheduling checks, not a full Anatomy 3D clearance or
line-end audit.

Local evidence (Git-ignored): `.qa/inside-audbhida-final-static-gate.log`,
`.qa/inside-audbhida-production.log`,
`.qa/inside-audbhida-production-regressions.log`,
`.qa/inside-audbhida-final-regressions.log`, and
`.qa/inside-audbhida-site-browser.log`. Desktop/mobile live and no-JS captures,
plus 4× reader/voice/bay close-ups, are in `.qa/inside-audbhida-review/`.

### Zen dial reseeding — 25 October 2026

Himu reported dial digits floating away after clicking the numbers, persisting
when playback starts. A real pointer click in Zen 1.23.4b reproduced offsets
of 125–256px. The missing condition in earlier checks was pointer hover:
the register's brightness filter interacts with Gecko's implicit CSS
`transform-box: fill-box` rotation pivot. Scripted DOM clicks do not hover and
did not reproduce it.

Digits now sit at a translated local SVG origin, with explicit SVG rotations;
gears carry explicit pivot coordinates. The 900ms animation uses a bounded
time-based loop, skips reduced motion, settles when inactive and cancels on
rebuild/disposal. CSS bounding-box rotation is no longer involved. Zen's
pointer-click test now keeps digit centers within approximately 0.3px of the
dials during reseeding and after playback starts.

`scripts/verify-inside-audbhida-gecko.mjs` uses native WebDriver BiDi with an
isolated `.qa` profile and a real pointer action, sampling the rotation while
the register remains hovered. Run against an already-started local server:

```powershell
$env:IA_BASE = 'http://127.0.0.1:4330'
# Defaults to the installed Windows Zen binary; choose Firefox if needed:
# $env:GECKO_BINARY = 'C:/Program Files/Mozilla Firefox/firefox.exe'
node scripts/verify-inside-audbhida-gecko.mjs
```

The Chromium regression suite also clicks/taps a digit and samples its distance
from the fixed dial during reseeding and playback on both layouts. Current
source regression total: 59/59 (37/37 without the source audio probes). The
static gate passes type validation, production build and output integrity. New
evidence:
`.qa/inside-audbhida-gecko-dials.log`, `.qa/inside-audbhida-dials-regressions.log`,
and `.qa/inside-audbhida-dials-static.log`.

## Mechanical passes — 25 October 2026

Contract, ownership, physical parts and interpretation limits:
[inside-audbhida-mechanics.md](../specs/inside-audbhida-mechanics.md).

- `5a71aff`: tape driven continuously by score time, no-slip capstan indices,
  supported reader bridge and event-fed eye.
- `91e98fe`: pinned pulse string with velocity, pitch-derived slow motion and
  `.996` per-period decay; a retracting striker replaces the generic CSS shake.
- Third pass: a removable commit-stamper prototype, using actual pulse-growth
  origins rather than pretending one pen can trace 15–17 concurrent strokes.
  Ghost ink and blooms retain the garden-to-bed transform.
- `79db313`: the subtraction — dial, form and motif plates, fx strip, patch
  cables, string, stamper and idle tour removed; five assemblies remain.
- `60abb08`: the machine pass — comb chain (soundboard, tines, static pick,
  follower linkage, bay-floor diaphragm), physical lever and per-digit
  wheels, and the 0.45 s wind-up.
- `6f7424e`, `84cf9a8`: the machine pass verified — suites refreshed, the
  lever audited at rest and throw, the sub-second payoff measured.

Verification entry points:

```powershell
node --test tests/inside-audbhida-mechanics.test.ts
node scripts/audit-inside-audbhida-mechanics.mjs --write
$env:IA_BASE = 'http://127.0.0.1:4330'
node scripts/verify-inside-audbhida-mechanics.mjs
```

The geometry audit imports the installed Anatomy kit through `ANATOMY_HOME`
(default `~/.agents/skills/anatomy`). It records the actual runtime solids,
checks their supports/clearance/coverage, and generates one painter order per
layout over the chain's rest and struck poses — tine swung, striker pressed,
follower dipped, lever thrown — plus the diaphragm's rest and struck poses on
their own bay-floor host: eight passing pose/layout audits. The unchanged
paper case outside these assemblies stays outside the audit's scope.

Four mechanics unit tests pass. Sixteen browser checks cover capstan no-slip,
reader response, plucked tines, diaphragm pulses, ghost containment and
pause/resume on both layouts; the comb's tines, follower linkage and ink
diaphragm replaced the earlier string and VU modules. The regression suite
reports 37/37 production checks and 59/59 with the source audio probes, and
the real-pointer Zen test passes, now walking the keyboard to the lever run.
The required static gate passes type validation, build and output integrity.
Anatomy line-end checks report zero
floating ends on desktop and phone, at rest and during playback; the shipping
paper palette is retained under dark-system preference. Desktop, phone and 4×
reader/comb/bay close-ups were inspected.

Slow mode is verified by a keyboard probe in the final sweep: pressing S
mid-run keeps musical time continuous — no tape jump, capstans and cadence
scaled by the same factor, remaining audio rescheduled with onsets moved and
pitch untouched — and the guard ignores the key inside form controls, links,
summary elements and open dialogs.

Local evidence is `.qa/inside-mechanics-audit.log`,
`.qa/inside-mechanics-final-gate.log`, `.qa/inside-mechanics-regressions.log`,
`.qa/inside-mechanics-gecko.log` and `.qa/inside-mechanics-production.log`.
Mechanism captures are `.qa/transport-*.png`, `.qa/string-*.png` and
`.qa/writer-*.png`.
