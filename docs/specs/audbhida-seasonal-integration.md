# Audbhida seasonal integration

**Superseded on 21 October 2026.** Himu retired the canopy from /signal
entirely; the canonical artwork is now the living-ink renderer:
[audbhida-living-ink.md](audbhida-living-ink.md). The Sound-workbench,
seed-understanding, entry/FLIP and consent rules of this document still hold
where the living-ink contract reuses them; the seasonal artwork and its growth
caps no longer mount anywhere public. History kept verbatim below.

Approved request: Himu's pasted audit, 21 October 2026. Art source:
`experiments/canopy-season-study` at `5c1af77`. That standalone study is frozen;
production copies live in `src/lib/seasonal`. Memory Study remains unchanged.
Himu corrected the “Study B” reference: there is no separate Study B.

This contract supersedes the three prototype scenes for immersive Audbhida
and its shared Home/Lab portals. It does not replace the Sound workbench,
Memory, hero, or ordinary page layout. Stop at an unmerged review branch;
deployment and merging main remain outside this task.

Sound marks its authored portal explicitly as `workbench`; entry, history and
copied links preserve `view=workbench`. That selector chooses the existing
legacy artwork without changing seed, composer or controls. Ordinary entries
use the seasonal artwork. Sound's own pre-JavaScript fallback remains SVG;
the static `/signal/` document supplies its common seasonal poster.

## Seed and scheduled state

One four-hex experience seed preserves the existing musical child streams.
`canopy-season` and `canopy-scaffold` are separately addressed visual child
domains; `canopy-growth` addresses event decisions. Recipe names, weights,
colours and densities retain the seven approved sheets. A recipe stays fixed
for its seed. Unseeded entries use crypto and then pin the URL. Share links
store starting rules, not elapsed state or visitor input. Replaying a state
requires the same seed, controls, input/event trace and score time.

`SignalClock` remains the only scheduler. Audio and visuals receive the same
score. The original scheduled score timestamp survives timer lateness. Sample
`join:` events cannot duplicate botanical growth. Frames reveal committed
state; they never compose or choose topology. The adapter owns one botanical
graph and skips legacy `feedGarden`. The Sound workbench retains that legacy
graph and SVG export. There is no second composer, FFT input or WebGL renderer.

## Mature specimen and growth

The authored mature painting appears immediately. Its painted flowers are
background organs, separate from rare musical flowers. Major limb paths stay
exact; seeded fine twigs use the approved rules. Thirty-six sites have stable
named-limb/node addresses while numeric geometry IDs remain intact.

- Body reinforces bounded support at existing sites and accumulates maturity.
- Every third Pulse pitch recurrence may grow a short attached shoot, with a
  per-site cooldown. Growth rate grants one, two or three shoots per eligible
  event. Intervals guide direction; Entropy changes only new length/curvature
  variation. Existing growth survives settings and phrase changes.
- Grain adds at most four attached details to an existing shoot; no particles.
- Air produces bounded wind envelopes with 350 ms attack/fade. Normal strength
  stays within 0.35; stronger visitor texture can reach 0.55.
- Recurrent tonic Body events, Memory >=3, maturity and aged shoots allow a
  bud and then a rare flower. A seeded 120–180 second eligibility gate replaces
  the old empty-garden node threshold. The next suitable event may arrive later.
  Subsequent flowers have a seeded 50–75 second cooldown. Caps: three desktop,
  two compact musical flowers, independent of authored painted blossoms.

Shoots cap at 96 desktop / 48 compact. The tier is chosen from the viewport
at reset, so rotation never deletes committed growth; resetting at another
viewport may choose the other tier. Recurrence has at most 128 records, wind
12 envelopes, and support one record per attachment. Shoots inherit the posed
supporting branch before their own bend/flutter. The base never drifts.

## Presentation, consent and performance

Keep the approved 3:4 sheet undistorted, with palette surround on wide screens.
Pointer/keyboard mapping uses that same sheet frame. The actual controller,
Canvas and growth survive portal promotion/return; FLIP freezes drawing. Sound
retains the established trusted gesture, shared tab consent and one audible
owner. A fresh direct entry is silent. Hidden/offscreen time does not accumulate.
Pause holds pose. Paused reset also clears newly queued lookahead events.
Reduced motion uses discrete event drawings, zero wind and immediate reveals.
Disposal releases the owned canvases, atlas, observers and listeners.

No-JS/unavailable Canvas keeps a real Blue Spring WebP print and readable text.
Save print downloads the current portrait painting as PNG at its native backing
size, excluding viewport surround and aiming UI. Sound still exports SVG.

Canvas2D uses a cached atlas and paper generated only on resize/reset. Calm,
settled paintings are reused until an event changes them. Wind/unfinished
reveals draw current posed geometry. The visual loop caps at 30 FPS and measures
from draw start, not completion. Painting backing width caps at 960; display
backing at 1280x1200 and DPR 1.5 (preview DPR 1). Raster accounting includes both
backings, sky, paper and every sprite. Pose arrays are counted separately;
bounded JS records are reported as counts, not invented byte estimates.

Verification/evidence: `docs/verification/seasonal-integration/`. Keep original
music fingerprints and unrelated source/media hashes strict. Cover real score
replay at different frame cadences, six saved random seeds, desktop/mobile,
rare blooms, paused reset, opt-in sound, lifecycle, PNG, no-JS, disposal and a
ten-minute run. Profile sound off/on. Headless desktop/mobile emulation does
not establish physical-phone performance or GPU memory use.
