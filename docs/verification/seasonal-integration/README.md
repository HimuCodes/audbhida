# Seasonal Audbhida integration review

> Superseded 21 October 2026: the seasonal canopy was retired from /signal in
> favour of the [living-ink artwork](../specs/audbhida-living-ink.md). This
> folder remains the historical evidence of the seasonal era; new ink
> verification belongs under `docs/verification/ink-integration/`.

21 October 2026. Implementation contract:
[seasonal integration](../../specs/audbhida-seasonal-integration.md).

The approved mature Canvas2D sheet is now the ordinary immersive Audbhida
artwork and the Home/Lab portal. Existing Signal events feed its persistent
shoots, support, local details, rare flowers and wind. No composer, synthesis,
effects, recording choices or dependencies were added. Sound's authored
workbench retains its legacy artwork, SVG fallback/export and controls through
an explicit `view=workbench` presentation. It still uses the same runtime.

## Evidence and checks

- [Core browser checks](production-v1/checks.json): 41 checks, six saved random
  seeds at 1280x900 and fresh 390x844 mounts, silent entry, replay, keyboard,
  reduced motion, hidden/frozen clock, reset, native PNG print and no-JS.
- [Final preservation/lifecycle checks](preservation.json): 17 checks, legacy
  Sound portal/entry continuity, copied presentation URL, SVG export, seasonal
  Home/Lab, unavailable Canvas fallback, queued audio cancellation on paused
  reset, and zero owned raster bytes after disposal. No uncaught page errors.
  The only console errors are the pre-existing optional favicon 404s.
- `node --test tests/*.test.ts`: **78/78**. Includes unchanged composition
  fingerprints, lookahead-cadence-independent visual timestamps, bounded growth,
  future-only Growth/Entropy settings, attachments and rare flowers.
- Astro check: zero errors/warnings. Static build and content/source/media
  verification pass: 31 pages, 533 local links/assets, original writing intact.
- Existing production browser, full experience, UI, Memory lighting, audio
  loading and offline audio checks pass. Memory's depth blockers, geometric
  wind, penumbrae, birds and deterministic still pass with GL error zero.
- [Protected manifest](protected-before.json): 94 current files unchanged,
  including all original raw SHA-256 values. Its 68 tracked files also match
  Git blobs (66 raw, two text-normalized). Local-only supplied studies are
  checked when present; a clean clone does not require untracked inputs.

The dedicated standalone seasonal study, Memory renderer/route/assets,
previous canopy/light comparisons, hero and ordinary homepage layout were
preserved. “Study B” was a mistaken name, corrected by Himu.

## Reproducibility and growth

Fixed root `C7A2` replays the real composer at 15 and 30 FPS. PNGs at score times
10 and 30 seconds are bit-identical despite different frame counts. Its
accelerated 600-second trace delivers 992 events, reaches 96 shoots and three
musical flowers, and has zero measured scaffold attachment error. Captures at
[60s](production-v1/fixed-seed-60s.png),
[180s](production-v1/fixed-seed-180s.png),
[300s](production-v1/fixed-seed-300s.png) and
[600s](production-v1/fixed-seed-600s.png) are accelerated replay evidence,
not real-time performance measurements.

The saved random roots are `2F61` / Frost, `5114` / Frost, `6397` / Blush Bloom,
`1B54` / Blue Spring, `C873` / Summer Jade and `7127` / Summer Jade. Each has
desktop/mobile captures in `production-v1/`. The standalone study already
holds the full seven-recipe art comparison; integration does not retune it.

## Actual ten-minute run and performance

[Recorded profile](live-v1/performance.json) and
[final state](live-v1/final-state.json) pin the rendering/growth integration at
`3ace1df`. The subsequent changes preserve Sound, handle unavailable Canvas,
release buffers and cancel paused-reset audio; they do not change this draw
path. Edge 155.0.4283.62, headless, local production build, 1280x900, DPR 1.

The real run lasts **600.79 wall-clock seconds**. Root `73F2` / Summer Jade
receives 1,041 events, grows 96 shoots and three musical flowers, has zero
attachment error and starts 1,512 actual audio sources after explicit consent.
The AudioContext is constructed inside the trusted sound click. It is silent
for the first minute, then audible for the remaining nine minutes. See the
[starting sheet](live-v1/start.png) and [ten-minute sheet](live-v1/600s.png).

Only the first 120 seconds are isolated from other browser/test work. Later
samples intentionally remain in the soak record and may include concurrent
regression work; do not use them as isolated performance numbers.

| Isolated phase | Mean visual FPS | Window p95 CPU range | Owned raster bytes |
| --- | ---: | ---: | ---: |
| Sound off, 5–55s | 29.99 | 15.5–20.0 ms | 12,355,344 |
| Sound on, 65–115s | 29.94 | 18.4–19.9 ms | 12,355,344 |

Raster is **11.78 MiB** across the display, portrait painting, sky, paper and
all sprites. The canonical pose arrays add 38,304 bytes. Growth/support/wind
are bounded JS records. CPU submission includes the display copy and excludes
GPU/compositor completion. These are not whole-browser RAM or GPU allocations.
Existing audio-loading checks retain their decoded-bank limit below 24 MiB;
they verify six seed changes and release the bank on exit.

The ~30 FPS target holds in this isolated desktop comparison. The proposed
8 ms visual CPU aspiration is **not met**; p95 is nearer 20 ms here. This leaves
less main-thread headroom than that aspiration. Keep complexity capped. Mobile
layout/caps were emulated, not measured on a physical phone. No claim is made
about low-power phone frame rate or thermals.

## Running the checks

Use Node 24 and the repository's existing dependencies. Start the development
server at port 4350, then run:

```text
node scripts/verify-seasonal-integration.mjs
node scripts/verify-seasonal-preservation.mjs
node docs/verification/seasonal-integration/protected-manifest.mjs
```

Set `BROWSER_PATH` to an installed Chromium browser where bundled Playwright
Chromium is unavailable. On this Windows host it is Edge. The saved core
gallery precedes the final disposal-strengthening assertion; the focused
17-check lifecycle run verifies the final zero-byte disposal behavior.

Build and start production preview on port 4351 before running
`node scripts/profile-seasonal-live.mjs`. It takes ten real minutes and enables
sound by a browser click after one minute. Do not run competing workloads
during its first two minutes if comparing performance.

The static `/signal/` document always has the seasonal poster. Its optional
client-only `view=workbench` query selects legacy art after enhancement; Sound's
own page retains the original SVG before JavaScript. Sharing that query with
JavaScript disabled therefore shows the ordinary Audbhida poster and identity.

No merge, deployment, domain change or new main-site interaction was performed.
