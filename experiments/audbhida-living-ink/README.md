# Audbhida / living ink + afterimage

This is the isolated, silent refinement on `codex/audbhida-living-ink-afterimage`, based on the approved Living Ink checkpoint at `5ac3c10`. Himu liked its existing design and asked to keep that character. The original paper, graphite, translucent cobalt/moss and negative space remain the foundation; the supplied flower photographs inform local translucency and remembered exposure.

The approved checkpoint remains on `codex/audbhida-living-ink-study`. Its captures are preserved in `review/v1-baseline/`; the original first-review files also remain in `review/`. This pass changes no production route, composer, Water, Memory, Sound or site token.

## Run and interact

From the worktree's repository root, with Node 24.19:

```powershell
node experiments/audbhida-living-ink/serve.mjs
```

If this machine's global Node shim has no active runtime:

```powershell
& 'C:\Users\himan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' experiments/audbhida-living-ink/serve.mjs
```

Open <http://127.0.0.1:4426/?seed=73F2&time=0>, or use `time=60` for the finished review print. Play, Replay, seed entry and the 0/5/15/30/45/60-second buttons use native controls and visible focus. Space toggles playback outside text and button controls. `&inspect=1` adds diagnostics outside the artwork.

A short tap/click sets a temporary signal point. Focus the paper, use arrows to aim, then Enter to place the equivalent point. The next three qualifying Pulse/Body events within five score seconds can bend upcoming gestures toward it. Input creates an immediate canonical anchor glyph, never an instant flower. Touch scrolling stays native; a drag is not interpreted as a tap. A completed print remains settled and asks for Replay before new growth input.

Session input is a normalized, time-stamped in-memory ledger. Seek, Replay, reduced-motion changes and resize reconstruct that ledger with the fixture; loading a seed clears it. The URL stores seed and time only, so shared links and canonical captures do not serialize visitor input. There is no persistence, sound context, audio request or production runtime import.

Save PNG exports the exact visible artwork at its live backing resolution, excluding captions, controls and the keyboard aiming crosshair. `poster.png` and `poster-mobile.png` are native exports of the real renderer at sixty seconds; a responsive picture provides the appropriate no-JavaScript/unavailable-Canvas print.

## Event-fed behavior

The authored fixture retains 36 scheduled events and four layers: Pulse, Body, Grain and Air. It is silent test data, not a second musical composer. Completed motif statements carry recurrence provenance; Memory is not invented as a fifth audio layer. Air changes upcoming exposure offsets and the edge of a recent wash. Mutation metadata remains available, but a full mutation control is outside this iteration.

- Abstract gestures and blue origin pings establish the first ten seconds.
- Related returns create recent and distant exposures of real earlier marks. `memoryOf`, `sourceBorn` and shared `sourceId` retain their provenance and brush identity.
- The third main return resolves a first leaf pair at 28s. Main growth and the smaller B trajectory meet at an exact shared node, producing one graceful connected fork.
- Companion/main buds form at 34.5s/42s. A smaller flower opens at 47s and the main flower at 55s; the strong final return remembers the earlier companion's petals.
- At sixty seconds there are three leaf pairs, two current flowers, one unresolved bud and eight capped afterimages, including two flower exposures. These counts do not treat ghost flowers as new living organs.

Current marks have a focused, vivid wet phase, then quietly dry. Recent exposures lose detail; distant ghosts retain broad shape and very little contrast. Afterimages are created at recurrence events, never from frame copies. Broad unequal petal lobes, local concentration and incomplete veins retain the existing ink vocabulary. Glyphs use the canonical origin, echo, branch and bloom geometry, briefly ping in signal blue, then settle as faint graphite registration marks. There is no explanatory text inside the artwork.

The palette has three pigment families—blue/cyan, chlorophyll/moss, blush/coral—with a small pollen accent and graphite. Atmosphere stays attached to the marks; paper remains warm white.

## Architecture and bounds

The original Canvas2D architecture remains: one presentation canvas and one persistent history canvas. Mark geometry, exposure offsets and morphology are chosen at ingestion from addressed seed domains. Frames reveal absolute mark age; dry deposits commit once in insertion order. There are no frame-dependent random choices, blur passes, fluid simulation, texture downloads, brush atlas or new runtime dependencies.

The renderer exposes `reset(seed)`, `feed(event, at, state)`, `draw(at, reduced)`, `constrain(record)`, `exportPrint()`, `statistics()`, `inspect()` and `dispose()`. Projection is chosen at construction. Desktop uses a 1000 x 750 logical field; mobile reprojects the same semantic regions into 750 x 1000, with readable marks and vertical separation rather than a desktop crop. Resize replays the same event/input history.

Drawing is capped at 30 active submissions per second, DPR at 1.5, and backing width at 1200 desktop / 720 mobile. Settled intervals sleep until the next event. Pause, hidden tabs, offscreen artwork and disposal stop playback without catch-up. Reduced motion commits discrete resolved event states without continuous reveals. Afterimages cap at eight and flower exposures at two; constraint influence expires after three qualifying events or five score seconds.

At the fixed sixty-second endpoint, settled marks are consolidated once into a fresh canonical history batch. This makes direct seek, paced rendering and reduced motion produce identical final pixels in the pinned browser. It is not a per-frame history replay or proof of a multi-minute aging policy. Normal rendering does not scan old marks; debug `inspect()` explicitly copies the trace for verification.

`prng.js` copies the existing FNV-1a/Mulberry32 helpers. `glyphs.js` preserves canonical construction geometry and its source SVG hash from `src/lib/signal/glyph-source.ts`.

## Review evidence and verification

With the local server running:

```powershell
node experiments/audbhida-living-ink/capture.mjs
node experiments/audbhida-living-ink/verify.mjs
```

Tools use the existing Playwright package and installed Edge; `BROWSER_PATH` and `LIVING_INK_PLAYWRIGHT` override those locations. The ignored worktree dependency junction reuses the original checkout's installed packages.

Current evidence lives in `review/afterimage-v2/`:

- `review-sheet.png` and the six 0/5/15/30/45/60-second art captures;
- `before-after-60s.png`, using the approved v1 print and the same v2 seed/time;
- afterimage, connected multi-flower and glyph ping/fade close-ups;
- `seed-19BD-60s.png`, desktop page, portrait mobile artwork/page and native canonical print;
- `capture.json` and `checks.json`, including file-by-file runtime transfer and owned raster accounting.

All 43 study browser checks pass. Verification covers source-backed memory, bounded exposures/active marks, flower hierarchy, branch attachment, fresh/dry contrast, glyph ping/fade, exact terminal geometry/pixels across 30 Hz / 10 Hz / irregular rendering, direct seek and reduced motion. It also checks keyboard/touch input, recorded constraint replay, settled-print input, PNG dimensions, no-JS/no-Canvas fallback, mobile overflow/backing bounds, silence, hidden/offscreen pause, idle and disposal.

CPU evidence is a short synthetic feed-plus-draw submission distribution, not a live long-session profile, GPU completion or physical-phone benchmark. Raster bytes count the two owned backings; they exclude browser overhead and JavaScript records. Runtime transfer includes both fallback prints and excludes development tools/review screenshots. The captured run used at most seven active marks. Desktop raster allocation was 7,102,464 bytes (1088 x 816, two canvases); mobile was 2,940,000 bytes (525 x 700). In the synthetic replay, combined submission p50/p95 was 0.1/1.5 ms and maximum 16.6 ms; these are not live phone measurements. Detailed file-by-file transfer values are in capture.json.

Repository `scripts/verify.mjs` passes Astro check, existing unit tests, the 31-page production build and verification of 535 local links/assets. Astro reports zero errors/warnings and fifteen pre-existing hints.

## Visual assessment and limits

The connected fork and unequal blush blooms give the print a stronger focal path while preserving the design Himu liked. Source-shaped afterimages are deliberately faint at full scale and clearer in close-ups. Blue glyph arrival is visibly distinct from dry graphite notation. This is economical layered pigment, not simulated fluid or photographic exposure.

The study still ends at sixty seconds. Audio causality, a real-score adapter, five-minute selective aging, broader palette/seed review and physical-device profiling remain later work. Production integration, merging and deployment are outside this refinement.
