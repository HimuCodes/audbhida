# Living ink garden — review

21 October 2026. Approved continuation of ca1f42a on feat/moonwater.

The existing ink specimen now starts a connected musical garden. Its reviewed
paper, pigment, leaves and flower forms remain; actual musical branching,
travelling glyphs and spatial gestures drive its development.

![Real garden print, seed 73F2](../../../public/images/audbhida-ink.webp)

## Observed behavior

The real-score 73F2 replay starts at 101 nodes after the historical preparation,
reaches 260 nodes / 48 connected runs by 30 seconds, and retains those branches
across phrase changes and orientation. At 300 seconds desktop reaches its
1000-node budget and mobile its 420-node budget. Signals, local wet responses
and attached organ renewal continue after structural maturity.

The same replay records 77 lifetime flower births on desktop and 51 on mobile,
with six/four concurrent heads. This is bounded renewal at actual sites, not
77 flowers accumulating on the sheet. Afterimages preserve donor brush identity.

## Verification

- Astro check: zero errors/warnings; 15 existing unused-variable hints in studies.
- Build: 31 pages; verify-build validates 535 local links/assets.
- Unit suite: 101/102 pass, including all 24 new occurrence/model/renderer tests.
- Ink integration: 62 checks pass, six pinned seeds, desktop/mobile real-score
  traces through 300 seconds, exact settled pixels across 15/30 FPS.
- Preservation: 19 checks pass, including Sound living-ink entry, legacy direct workbench, same-Canvas
  continuity, URL/export behavior, sound consent and no-Canvas fallback.
- Existing production browser, experience, UI and audio-loading suites pass.
- Content/provenance and deliberate Signal ledger checks pass.

The one unit failure predates this work: 2f857f8 shortened Why I Build Weird
Things, while its source ledger still requires the original body hash.
Writing, its ledger and its preservation test are untouched. pnpm verify / CI
therefore remain blocked at that existing assertion; this is not a green release.

UI checks now test the genuine responsive Memory fallback rather than a fixed
1000px image, and test its intentionally static shelf preview rather than
attempting to interact with its hidden Canvas. No Memory behavior was changed.

## Performance and resource evidence

Final headless Edge progressive 30 FPS replay records p95 Canvas submission
of 5.6 ms desktop and 3.2 ms mobile, down from the initial uncached 18.6/12 ms.
The live-shape raster cache is explicitly bounded at 16/8 MiB and releases
obsolete shapes, resized surfaces and disposed resources. The 300-second
desktop snapshot retains about 7.1 MB of pigment rasters; mobile about .94 MB.

A cold multi-phrase seek still has a larger first-paint cost: the accelerated
snapshot replay records draw p95 around 62/22 ms. These are synchronous headless
Canvas measurements, not GPU completion or physical-phone/Safari measurements.
They do not replace Himu's visual and listening review.

## Reproduction and artifacts

Run pnpm test:ink for a self-starting development-server integration/preservation
gate, or set INK_INTEGRATION_ORIGIN to reuse Astro dev. On this Windows host
BROWSER_PATH points to the installed Edge executable. npm dependencies are unchanged.

Text evidence is checks.json, preservation.json and summary.json beside this
file. Images remain ignored under .verification/ink-garden/integration/:
desktop/mobile seed captures and actual 10/20/30/60/300-second painting exports.
The shipped poster is regenerated through the real adapter, historical warmup,
immersive Entropy .75, and absolute score-occurrence identities.

The finite ink renderer, seasonal studies, earlier branches and the primary
checkout's untracked experiments remain preserved. This stops at an unmerged
review without deployment.
