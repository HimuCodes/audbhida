# Audbhida / spectral bloom

This isolated, silent v3 study lives on `codex/audbhida-spectral-bloom`, starting from the latest v2 commit `961763b`. It refines flower morphology and remembered exposures while retaining the paper, graphite trajectories, cobalt/cyan, moss, blush/coral and pollen palette Himu liked. The reference photographs inform translucent layering, not photographic collage.

The full v2 captures remain unchanged in `review/afterimage-v2/`; the earlier checkpoint remains in `review/v1-baseline/`. All v3 changes stay inside this experiment. Production routes, homepage, composer, Water, Memory, Sound and site tokens are untouched. Nothing is merged or integrated.

## Run and interact

From the worktree repository root, using Node 24.19:

```powershell
node experiments/audbhida-living-ink/serve.mjs
```

If the global Node shim has no active runtime:

```powershell
& 'C:\Users\himan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' experiments/audbhida-living-ink/serve.mjs
```

Open <http://127.0.0.1:4426/?seed=73F2&time=0>, or `time=60` for the resolved print. Play, Replay, seed entry and checkpoint buttons use native controls and visible focus. Space toggles playback outside text and button controls. `&inspect=1` adds diagnostics outside the artwork.

A tap/click sets a temporary signal point. Focus the paper, use arrows to aim, then Enter to place the equivalent point. The next three qualifying Pulse/Body events within five score seconds steer upcoming gestures. Already reached branch nodes stay fixed, preserving existing stem, bud and flower attachments. Input gives an immediate canonical anchor ping, never an instant flower. Touch scrolling stays native; a drag is not a tap. A settled print asks for Replay before new growth input.

Input is a normalized, time-stamped in-memory ledger. Seek, Replay, reduced motion and resize reconstruct the ledger with the fixture; loading a seed clears it. The URL stores seed and time only. There is no storage, sound context, audio request or production runtime import.

Save PNG exports the visible artwork at its live backing resolution without controls, captions or the keyboard aiming crosshair. `poster.png` and `poster-mobile.png` are sixty-second native renderer exports. A responsive picture supplies the no-JavaScript/unavailable-Canvas fallback.

## Event-fed morphology

The fixture now has 42 scheduled events across the existing Pulse, Body, Grain and Air layers. Six quieter C Pulse events add the short third offshoot; the original A/B event occurrence IDs remain stable. Completed statements retain recurrence provenance. Memory is returning visual material, not a fifth audio layer; this silent fixture is not a new composer.

- Abstract gestures and canonical origin pings establish the first ten seconds.
- Related returns expose real earlier marks using `memoryOf`, `sourceBorn`, shared `sourceId` and source-event identifiers.
- Main leaves resolve at 28s. B shares A's second junction. C begins at A's already reached third junction at 38.5s and gains leaves at 40s.
- A retained bud sits at B's intermediate node. A terminal B bud forms at 44s after its supporting stem and opens at 47s. The main bud forms at 42s and opens at 55s. The C bud forms at 49s and partially opens at 57s.
- At sixty seconds there are three actual flower heads, four leaf pairs, one unresolved bud and ten bounded exposures, including four flower memories. Memories do not count as living heads.

The dominant bloom is 105 logical pixels across on desktop, 1.5 times v2's 70-pixel main primitive. The companion is 52 pixels at B's terminal node, separated from its blue leaf. The 54-pixel C head opens to 58% on a connected short offshoot. Mobile uses slightly smaller heads within its semantic portrait projection.

Each flower uses five to eight addressed, unequal petal strokes. Their reach, width, angle, curvature, transparency and local warm/cool pigment admixtures vary. Selected broken folds, fine veins and a restrained pollen center give fresh petals definition without a continuous outline. Source-shaped recent memories are rotated and offset, recognizable and translucent; old memories are broader, faint and partially dissolved. Flower exposure strength is tuned independently, preserving the v2 nonflower material. These are event-derived forms, never copied frames or motion blur.

Canonical glyph construction is unchanged. Branch and bloom events receive stronger signal-blue pings before settling into faint graphite registration. There are no labels or explanatory overlays inside the artwork.

## Architecture and bounds

Canvas2D still uses one presentation canvas and one persistent history canvas. Addressed seed domains determine geometry and exposure offsets at ingestion. Frames reveal absolute mark age; completed marks deposit once in insertion order. There are no frame-dependent random geometry choices, full-screen blur passes, fluid simulation, texture downloads, brush atlas or external runtime dependencies.

The boundary remains `reset(seed)`, `feed(event, at, state)`, `draw(at, reduced)`, `constrain(record)`, `exportPrint()`, `statistics()`, `inspect()` and `dispose()`. Pure `flowerForm(mark)` descriptors expose the painter's real morphology for inspection. Desktop uses a 1000 x 750 logical field; mobile reprojects the same connected regions into 750 x 1000 rather than cropping desktop. Resize replays the same event/input history.

Active drawing is capped at 30 submissions per second, DPR at 1.5, and backing width at 1200 desktop / 720 mobile. Settled intervals sleep until the next event. Hidden tabs, offscreen artwork and disposal stop playback without catch-up. Reduced motion commits discrete resolved states. Exposure caps rose from eight/two floral in v2 to ten/four floral to make both main and companion memories legible, without adding a rendering buffer.

At the fixed sixty-second endpoint, settled marks consolidate once into a fresh canonical history batch. This preserves identical final pixels across direct seek, paced rendering and reduced motion in the pinned browser. It is not a per-frame replay or a multi-minute aging policy. Normal drawing does not scan old marks; debug `inspect()` copies the trace explicitly.

The canonical batch is drawn onto a newly allocated software surface rather than by resizing the live one. Chromium's GPU rasterizer returns marginally different antialiasing for an identical draw list when the target canvas carries a different op history, which made a cold page load and a warm replay disagree on eleven edge pixels at the sixty-second print. A fresh surface removes the history and makes the settled print bit-identical by construction. The live history stays GPU backed, so each animation frame is still a plain blit plus the marks that are still wet; only the one-time consolidation pays the software cost. The boundary and the two-canvas model are unchanged.

`prng.js` copies the existing FNV-1a/Mulberry32 helpers. `glyphs.js` preserves canonical construction and its source SVG hash from `src/lib/signal/glyph-source.ts`.

## Review and verification

With the server running:

```powershell
node experiments/audbhida-living-ink/capture.mjs
node experiments/audbhida-living-ink/verify.mjs
```

Tools use the existing Playwright installation and installed Edge. `BROWSER_PATH` and `LIVING_INK_PLAYWRIGHT` can override those locations. The ignored dependency junction reuses the original checkout's installed packages.

Current evidence is in `review/spectral-v3/`:

- Same-seed artwork at 0/5/15/30/45/60 seconds and a timeline sheet.
- `before-after-60s.png`: direct comparison with the frozen v2 60-second print.
- Main-petal, flower-memory, connected multi-head and partial-offshoot close-ups.
- Canonical glyph ping/fade pair, alternate seed `19BD` at sixty seconds, desktop page, and the existing 390 x 844 mobile viewport.
- Native artwork-only print plus `capture.json` and `checks.json` with exact results, transfer files and raster accounting.

The browser suite passes all 54 checks: replay, deterministic cadence, strict terminal pixel equality, reduced motion, input ledger, keyboard/touch, resize, export, no-JS/no-Canvas fallback, silence, hidden/offscreen pause, idle and disposal coverage. New checks inspect actual petal plans, three supported heads, connected C geometry, earlier flower donors with rotated exposures, larger normal-scale floral footprint versus v2, and intact bud/stem/head joins after late constraints. Pixel checks remain exact within the pinned browser; subjective morphology still requires visual review.

Desktop owns 7,102,464 raster bytes (two 1088 x 816 backings); mobile owns 2,940,000 bytes (two 525 x 700 backings). Browser overhead and JavaScript records are excluded. Runtime transfer includes both fallback prints but excludes review images and tooling. CPU figures in `checks.json` are short synthetic feed/draw submission measurements, not GPU completion, live aging or physical-phone performance. Across 1862 paced draw samples the submission cost is 0.2 ms at the median and 2.7 ms at the 95th percentile; the single consolidation draw at the sixty-second seal peaks near 62 ms. Real-time playback advanced 5.97 artwork seconds in 6.01 wall seconds over 109 frames, so the artwork clock keeps pace rather than accumulating lag.

Repository `scripts/verify.mjs` passes Astro check, 78 unit tests, the 31-page production build and 535 local links/assets. Astro reports zero errors/warnings and fifteen existing hints.

## Visual assessment and trade-offs

At full scale, the three heads form a readable asymmetric crown with broad empty paper below and around it. The new left offshoot balances the smaller right bloom; neither floats away from its supporting graph. The main bloom now carries a visible offset petal memory, and the companion has a separate faded exposure. Stronger local intersections and selected fresh folds distinguish present pigment from broad older forms.

More overlapping petals make the main head rounder and softer than v2's sparse lobes. The short current folds preserve some definition, but this remains a restrained ink interpretation of translucent photography. It does not reproduce photographic optics. The partially opening head deliberately has a narrower silhouette; the unresolved bud stays small. Four floral exposures add local complexity, so their number is capped rather than accumulating throughout playback.

The print determinism was bought with a rendering detail, not with a looser assertion. The obvious repair is to keep the whole history on a software surface, which also removes the raster difference but forces every live frame to re-upload a full backing store. The chosen repair pays that price once, at the sixty-second seal, and leaves the animation path untouched. The stricter pixel equality was not relaxed, and the twelve-hundred-pixel proof was repeated across eight fresh browser sessions before the captures were regenerated.

This review still ends at sixty seconds. Audio causality, a real-score adapter, five-minute selective aging, broader palette/seed review and physical-device profiling remain later work. Production integration, merging and deployment are outside this refinement.
