# Inside Audbhida — tactile music-box verification

26 October 2026. Branch: `codex/inside-audbhida-tactile`, based on the pushed
music-box branch. Route: `/lab/inside-audbhida/`. Static preview: `/lab/`.
Contract: [inside-audbhida.md](../specs/inside-audbhida.md).

## Preserved truth

The original specimen model and shared `src/lib/signal/` files are unchanged.
The two-phrase composition, original SignalEvent objects, garden topology/cap,
seeded bloom, shared tab consent, grain ticks and finale voicing remain in use.
A full 4C2A run commits all 47 events exactly once, produces 169 growth segments
and finishes with the seeded bloom. The drum still makes one score revolution.
The six-to-one drive makes six radius-3 feed-roller revolutions, yielding 36 pi
(113.1) world units of material travel.

The score adapter calibrates each pin's trailing release against the actual
radius-4 reader. Tests cover six fixture seeds and arbitrary indexed drum
origins. Reseeding advances the physical index, installs the new pin phases
without rewinding the register, and resets paper while disengaged. Fully
retracted pin heads sit under the shell and cannot lift a follower.

## Executed gates

- `node scripts/verify.mjs`: 126 unit tests pass; Astro/type validation reports
  zero errors and zero warnings; production build creates 32 pages; output
  integrity verifies 638 local links/assets. Existing editor hints remain
  informational.
- `node scripts/verify-inside-audbhida.mjs`: 49 browser checks/measurements pass
  with no browser exceptions. These cover live crank following, short-wind
  cancellation, interrupted-wind cancellation, release-to-start, silent winding,
  native keyboard activation, parked crank, 6:1 transport, 0.2x inspection,
  pause/resume, live mute/unmute, ownership handoff, resize, offscreen/hidden-tab/
  immersive checkpoints, completion, reduced motion, static Lab preview,
  no-JavaScript output and real route cleanup.
- A frozen browser clock checks the reseed sequence at 200, 340, 540 and 940 ms:
  the existing drum/paper stay in place during disengagement, buried pins leave
  all readers unloaded, new paper installs while disengaged, and the indexed
  angle stays continuous when the new score locks.
- A real mobile touch sequence verifies vertical scrolling over the crank
  without winding. Native buttons and the mobile crank retain 44 px targets.
  The 390 px layout retains all four lanes and has no horizontal overflow.
- `node scripts/audit-inside-audbhida-mechanics.mjs --write`: 219 structural
  parts across 178 poses pass with zero unsupported parts, sunk/intersecting
  solids or painter-order failures. Poses include a full drum revolution,
  winding, full follower travel, disengagement, startup and every fixture
  contact/release. Return-spring endpoints are seated on their actual mounts.
- `node scripts/capture-inside-audbhida.mjs`: 94 contact/release captures,
  completed desktop/mobile paper and 4x crops of winding, reader, comb,
  sound/ink linkage and paper slot. Anatomy's line checker reports zero floating
  ends: 213 lines at lift, 214 at release/completion and 213 at 390 px lift.
- `node scripts/verify-audio.mjs`: ten existing stereo samples decode; full
  source playback survives a short event gate; three fixture mixes and their
  recording/pulse stems remain finite, audible and under the existing peak
  limit. No shared audio or sample source changed.

Analytic response tests replay 30, 60 and 120 fps, long frame gaps and repeated
checkpoints. Their poses and event counts match stateless reconstruction.
Fixed-length four-bar/slider tests cover the full stroke. Tangent tests verify
that both belt spans meet both pulley circles. Desktop and mobile use the same
paper coordinates. The leading root is visible at the beginning of transport.
The flat exit meets its radius-160 curl continuously after 64 world units.
The completed sheet's surface normal faces the camera throughout its length,
preventing the leading curl from folding over the blue closing bloom.

The instrument requests zero animation frames while idle, paused or offscreen.
Reduced motion uses discrete event timers and keeps machine and paper still.
Local Edge development measurements were approximately 4.8 ms median and
10.8 ms p95 for instrument callbacks; one-time score installation peaked higher.
These figures describe this local run rather than a cross-device guarantee.

## Geometry and source evidence

The renderer builds static geometry once and reuses existing SVG nodes. Rigid
joints translate; only changing links, wheel apertures, pins and sheet projection
update geometry. The crank and audit share one local ordering function. The
ratchet's near axial plane paints in front of the winding arm.

The physical audit includes hidden continuous shafts and the complete belt;
the drawing contains only exposed runs and near pulley wraps. The handwheel is
one cast extrusion with three apertures. No hand ordering exemptions are used.
Ray measurements can be reused only for geometry equal within 1e-8 world units
and an identical shape/camera fingerprint; the audit still checks every pose.

Actual donor code, authors, source paths and blob revisions are recorded in
[the vendor source record](../../src/lib/inside-audbhida/vendor/REFERENCES.md).
The original MIT notice remains adjacent. Film Projector supplies tangent/arc
and transport adaptations; Enigma supplies case/deck and surface projection;
Debounce supplies input/strike helpers; Jukebox supplies phase sequencing.
Donor clocks, tours and dashboards are excluded.

Generated evidence is Git-ignored under `.qa/` and `.qa/music-box/`:
`tactile-static.log`, `tactile-browser.log`, `tactile-order-full.log`,
`tactile-captures.log`, `tactile-audio.log`, `browser-results.json`,
`mechanical-audit.json`, `contact-capture.json`, `all-event-contacts.png`,
`desktop-idle.png`, `desktop-running.png`, `complete.png`, `mobile-paused.png`,
`reduced.png`, `no-js.png` and the five 4x crop PNGs. Capture-helper readouts
are not controller-state evidence; the browser suite records actual completion.
Shared audio evidence remains under `.verification/`.

Browser scripts accept `IA_BASE` (default `http://127.0.0.1:4325`) and
`PLAYWRIGHT_CHANNEL`. Windows used installed Edge (`msedge`). Audit/capture
scripts resolve Anatomy through `ANATOMY_HOME` or
`%USERPROFILE%/.agents/skills/anatomy`. The shipped site has no dependency on
the installed skill. Unrelated working-tree files are preserved.
