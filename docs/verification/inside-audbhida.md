# Inside Audbhida — verification

25 October 2026. Branch: `codex/inside-audbhida-music-box`.
Route: `/lab/inside-audbhida/`; inactive specimen preview: `/lab/`.
The current contract is [inside-audbhida.md](../specs/inside-audbhida.md).

## Preserved engine and causal mechanism

The original `model.ts` and shared `src/lib/signal/` files are unchanged. The
existing deterministic fixture tests pass. The two-phrase specimen, original
SignalEvent references, garden cap, seeded bloom, tab consent, grain ticks and
finale voicing remain authoritative.

There is one pin per original event, with four axial voice lanes. The pin's
trailing contact releases at the scheduled onset. Tests check every pin for
six fixture seeds, simultaneous release, seated roller contact throughout lift,
velocity response, fixed four-bar/slider lengths, reseed stages, and a clock
that retains its checkpoint across audio/monotonic sources and speed changes.
A complete browser run of 4C2A feeds all 47 original events once and finishes
with 169 growth segments and the closing flower.

The renderer reuses its SVG nodes. Rigid joints translate their existing shaded
solids; bending links update paths. The cylindrical shell stays static, pins
project around its actual axis and disappear on the far hemisphere. A measured
global painter order and a locally ordered crank use the same solid coordinates
as the renderer. Hidden axle, clutch and plunger runs stay inside their housings.
Contacts darken in neutral graphite; branches, leaves, spores and bloom use blue
ink. There are no blue contact outlines or red diagnostic rings in the figure.

## Executed checks

- `node scripts/verify.mjs`: 121 unit tests pass; Astro reports zero errors and
  zero warnings; production build produces 32 pages; 638 local links/assets pass
  output integrity. Existing JavaScript/editor hints are informational.
- `node scripts/verify-inside-audbhida.mjs`: keyboard wind, first events within
  one second, explicit sound consent, silent winding, pause/resume, half speed,
  mute/unmute mid-run, sound ownership handoff, Escape, reseed lockout, resize,
  immersive/offscreen/hidden-tab checkpoints, disposal, complete score, reduced
  motion, no-JavaScript specimen, static Lab preview, and no browser exceptions.
- `node scripts/verify-audio.mjs`: ten existing stereo samples decode; full-source
  playback survives a short event gate; three fixture mixes and their recording/
  pulse stems remain finite, audible and below the existing peak limit. No shared
  audio or sample files changed.
- `node scripts/audit-inside-audbhida-mechanics.mjs --write`: 185 structural solids
  across 147 poses pass with zero unsupported parts, sunk/intersecting solids or
  painter-order failures. The revolution, every event contact/release, full-stroke
  and disengaged clutch poses drive the
  actual Anatomy support, intersection and ray-cast painter-order checks. The
  resulting keys live in `depth-order.ts`; no hand-tuned ordering exemptions.
- `node scripts/capture-inside-audbhida.mjs`: captures all 47 incoming contacts,
  desktop/mobile finished paper and 4× roller/linkage crops. Anatomy's line-end
  check passes in lift, release, completion and 390 px lift: 184 lines per view,
  zero floating ends. The desktop rest check also passes with zero floating ends.

The browser instrumentation counts zero instrument animation frames while idle,
paused or offscreen. Reduced motion uses discrete event timers and keeps the
paper and drum still. The compact drawing retains all four voice lanes, has no
horizontal overflow at 390 px, preserves vertical touch scrolling and uses native
controls with minimum 44 px targets.

Measured instrument callback work after geometry reuse was about 4.9 ms median
and 11.2 ms at the 95th percentile in the local Edge development run. These are
local measurements, not a device-independent performance guarantee; one-time
score installation may take longer than a steady frame.

## Evidence and repeatability

Generated evidence is intentionally Git-ignored under `.qa/music-box/`:
`browser-results.json`, `browser.log`, `mechanical-audit.json`,
`mechanical-audit.log`, `contact-capture.json`, `all-event-contacts.png`,
`roller-contact-4x.png`, `sound-ink-linkage-4x.png`, `desktop-idle.png`,
`desktop-running.png`, `complete.png`, `mobile-paused.png`, `reduced.png`,
`no-js.png`, `static-gate.log` and `audio-preservation.log`.
The shared audio script writes `.verification/audio.json` and its normal fixture
WAVs. Capture helper readouts are not controller-state evidence; use the live
browser suite's completion capture and event counts for that purpose.

The browser/capture scripts accept `IA_BASE` (default `http://127.0.0.1:4325`)
and `PLAYWRIGHT_CHANNEL`. Windows verification used installed Edge (`msedge`).
The mechanical/capture scripts resolve the installed Anatomy skill from
`ANATOMY_HOME` or `%USERPROFILE%/.agents/skills/anatomy`. They require that kit
for its actual audit and line-end implementation; the shipped site does not.

The historical tape/module renderer, controller, parts, order table and their
machinery-specific tests/scripts have been removed. Behavioral checks replace
those assertions. No unrelated working-tree files are included in these changes.
