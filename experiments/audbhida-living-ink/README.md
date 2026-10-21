# Audbhida / living ink study

**First material checkpoint — awaiting Himu's visual review.** This is an isolated, silent prototype on `codex/audbhida-living-ink-study`, based on `aeaaf5b`. It does not participate in Astro routes or import the production Signal runtime.

The question is whether transparent pigment, graphite connections and canonical notation can turn an abstract phrase into a botanical score. This checkpoint deliberately covers only Blue Spring / `73F2` and the first minute. It is not approval of the material or a production replacement.

## Run and review

From this worktree's repository root, with Node 24.19 available:

```powershell
node experiments/audbhida-living-ink/serve.mjs
```

On this machine, if the global Node shim has no active version, the bundled runtime works directly:

```powershell
& 'C:\Users\himan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' experiments/audbhida-living-ink/serve.mjs
```

Open <http://127.0.0.1:4426/?seed=73F2&time=0>. Use Play, Replay, or the 0/30/60-second checkpoint buttons. `?seed=73F2&time=60` opens the review frame; `&inspect=1` exposes statistics outside the artwork. Controls use native buttons and inputs, with visible focus. Space toggles playback outside text/button controls. There is no audio context, audio download, microphone or sound toggle.

Save PNG exports the exact current artwork at the live backing resolution, excluding controls and captions. `poster.png` is the actual renderer's canonical sixty-second PNG, used when JavaScript or Canvas2D is unavailable. State lives in memory; the URL stores the seed and selected score time, not drawing history.

## What this checkpoint implements

The fixture contains 36 scheduled events using the production-compatible Pulse / Body / Grain / Air vocabulary. It is authored silent test data, not a new musical composer. Memory is represented by recurring motifs and a small echoed curve. Mutation metadata is present for the later vocabulary study; a full mutation control is not implemented here.

Main motif closures occur at 7.5 / 18 / 28 / 42 / 55 seconds. A closure-event flag counts completed statements; neither the draw loop nor an elapsed-time branch spawns botanical forms. The third return resolves the first leaf pair at 28s. The fourth supplies two more pairs and a bud at 42s; a secondary return supplies the fourth pair at 47s. The fifth main return opens the existing bud into one flower at 55s. Earlier pigment is retained.

`renderer.js` exposes `reset(seed)`, `feed(event, at, state)`, `draw(at, reduced)`, `exportPrint()`, `statistics()` and `dispose()`. `draw` returns whether unfinished pigment needs another frame. An explicit debug-only `inspect()` copies the semantic mark description for replay comparisons; normal drawing does not scan that trace.

One presentation canvas and one persistent history canvas are used. There is no brush atlas, pixel-readback animation, blur pass or external graphics dependency. Pending gestures reveal from absolute event age, then commit once in insertion order. Old marks are flattened into the history; only wet marks are redrawn during playback. At the fixed sixty-second endpoint, the settled history is rebuilt once in canonical order to seal the print. This one-time consolidation makes direct seek, paced playback and reduced motion use the same Canvas batching path; it is not a per-frame history redraw. Seeking rebuilds from zero using the same ordered event fixture. Air looks up the latest wash in constant time and leaves a local edge deposit.

`prng.js` copies the production FNV-1a / Mulberry32 construction, with addressed domains. `glyphs.js` copies the exact canonical geometry from `src/lib/signal/glyph-source.ts`; it retains the source SVG hash. Both copies keep this experiment independent of production imports.

Playback is capped at 30 active draws per second. A settled interval sleeps until the next event; pause, hidden tabs, offscreen artwork and disposal stop playback. DPR is capped at 1.5 and backing width at 1200. Reduced motion commits discrete resolved marks without a continuous reveal loop.

## Evidence and checks

With the local server running:

```powershell
node experiments/audbhida-living-ink/capture.mjs
node experiments/audbhida-living-ink/verify.mjs
```

These use the existing Playwright dependency and installed Edge. `BROWSER_PATH` overrides Edge; `LIVING_INK_PLAYWRIGHT` overrides the module path if dependencies are installed elsewhere. On this machine the managed worktree reuses the original checkout's ignored dependency directory through a junction.

Review `review/review-sheet.png`, `review/seed-73F2-0s.png`, `review/seed-73F2-30s.png`, `review/seed-73F2-60s.png`, the two pigment close-ups, `review/page-60s.png`, and the artwork-only `review/canonical-print.png`. Capture metadata and browser checks are recorded alongside them.

All 26 browser checks pass. Drawing traces and terminal pixels agree exactly in the pinned browser across direct seek, 30 Hz, 10 Hz, irregular cadence and reduced motion. The one-time terminal seal runs once per reset; there are zero differing terminal pixels. Capture and verification use fixed viewport, backing size and interaction-free fixture; this is not a cross-browser pixel-identity claim.

Timing fields `drawCpuP50` / `drawCpuP95` measure draw submission only. They are checkpoint diagnostics, not the planned event-plus-draw performance profile, GPU completion or physical-device CPU measurements. Raster bytes count both canvas backings, excluding browser overhead and JavaScript records. Review screenshots are excluded from the runtime transfer budget. The captured runtime totals 149,361 uncompressed bytes including the 98,995-byte poster. At 1088 x 816, the two owned canvases account for 7,102,464 raster bytes and no cached brush bytes. The terminal snapshot has 36 events, 58 marks, four leaf pairs, one flower and no wet marks. These measurements do not replace the later age-comparison profile.

The existing repository `scripts/verify.mjs` passed: Astro check, unit tests, 31-page production build and static content/link verification. Production files and the original checkout's unrelated untracked experiments remain outside these commits.

## Visual assessment and next boundary

The actual captures show an obvious progression and improved local pigment concentration. The result remains intentionally provisional: the wash edges can look polygonal, the flower is a quiet rosette, and the composition still reads more like two delicate sprigs than an abstract score. These are visual questions for this review, not claims that the final material has succeeded.

**Stop here for Himu's feedback.** After it is incorporated, the next stage adds the other three ink sets, stronger seed-composition variation, the full checkpoint/six-seed review, portrait mobile reprojection, pointer/keyboard constraints, five-minute selective aging and the full performance/transfer evidence. Mobile currently scales the desktop material study; it is not the planned final mobile composition. Later-session behavior, real-score/audio causality and production integration remain unproven. No merging, publishing or production adapter is part of this checkpoint.
