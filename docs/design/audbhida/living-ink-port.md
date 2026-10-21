# Living-ink port — engineering log and handover

21 October 2026. Branch `feat/moonwater`, worktree `afterimage-review`. This
is the honest record of how /signal's canonical artwork changed from the
seasonal canopy to the living-ink renderer, what we got wrong, what is left
unfinished, and how a later agent should proceed. The settled contract is
[docs/specs/audbhida-living-ink.md](../../specs/audbhida-living-ink.md); this
file is the history and the outstanding-work map.

> Sections 1–7 describe the initial ca1f42a port. The approved living-garden
> continuation and corrections are recorded in section 8; the linked contract
> governs the current implementation.

## 1. Why the canopy was retired

Himu re-reviewed the ink-garden plan on 21 October 2026 and corrected the
direction outright: "we don't need this canopy design at all for /signal. All
we need is the ink design which evolves based on sound and entirely replaces
the current canopy design." He then quoted back the previously approved
ink-garden integration plan — garden ecology rendered as living-ink washes on
warm paper, signal-blue glyph pings, afterimages as memory — which had already
contained the sentence "The navy canopy should be retired or explicitly framed
as a seasonal variant." He chose full retirement, not the variant framing.

Two useful prior facts made this cheap and correct:

- The seasonal and ink renderers were already event-fed through the same
  seam (`InstrumentArtwork.fetching pool` → artwork `feed(event, garden, at,
  state)` with `capVisualUpdates`), so swapping the artwork object swaps the
  artwork, not the engine.
- The ink study in worktree `audbhida-living-ink-study`
  (`experiments/audbhida-living-ink/`) was already reviewed by Himu as the
  look he wants. His words then: it "looks like love". Porting it verbatim
  instead of re-implementing keeps every reviewed visual decision intact.

## 2. The port, decision by decision

**Port boundary: copy, don't rewrite.** The four engine files
(`renderer.js`, `pigment.js`, `palettes.js`, `glyphs.js`) were copied
byte-for-byte into `src/lib/signal/ink/` and then surgically re-pointed:

- `renderer.js`/`pigment.js` import `{stream, normalizeSeed}` / `{stream}`
  from the site's `../prng.ts` instead of a copied prng. Before choosing
  this, both prng implementations were compared — semantics are identical
  (same LCG constants and output ordering), so a second random system in-tree
  would have been duplication. No clone exists; the site prng is the only one.
- `glyphs.js` was rewritten to import `canonicalGlyphs` from
  `../glyph-source.ts` — the site is the single source of truth for glyph
  forms — while `paintGlyph` stays verbatim from the study.
- Precedent check: no `.js` → `.ts` import existed in repo before this. It
  works (esbuild/Vite resolves it); `astro check` and a full build confirm.

**Careful with stays:** the 60-second seal gate in `renderer.js` is verbatim.
It is harmless in live use (it improves the settled print) and keeps diff
noise at zero. The only live-behaviour edit inside the engine files is
`renderer.js`'s constrain-notation duration floor `.15 → .5` (with comment):
the study showed a fixed one-minute fixture; live presses need the longer
floor, and identity is preserved below 57.6 s. `statistics()` dropped
`fixtureDuration`/`checkpointOnly` for the same reason.

**Adapter ontology.** The site composer has one motif family per seed and a
four-bar form (statement, repeat, related member, answer). The adapter maps
bars 0–3 to ink families A/A/B/C — valid for any bars divisible by 4 — and
wraps statement counters `((count-1)%5)+1`. Bloom lifecycle keys on the
renderer's completed sets, so wrapping cannot re-flower a statement. member
note counts come from `compose(seed).motifFamily` once per seed; unknown `vN`
defaults to 3. Plants and gestures steer (`constrain`) plus one wet mark, out
of the arc, preserving "touch / press / wait".

**The deferred-closure subtlety.** A density drop can eat a statement's last
note, leaving an open branch. The adapter closes it when the same family's
next statement opens, by re-feeding the open `occurrenceId` with
`closesStatement: true` and `noteIndex: max(1, open.index)`. `noteIndex ≥ 1`
avoids double-branching; seen-dedupe makes the attempt safe when the real
closure already fired. Without this, the arc would leak open branches
forever at low density.

**Runtime prefeed seam.** Reduced-motion owned-topology mounts now settle the
whole currently scheduled phrase into one printed frame via a new optional
`prefeed(events, timeOf, state)` — mapping
`(event.step - 64) * clock.stepDuration`. This keeps reduced mounts
meaningful (a settled sheet, not an empty paper) without a continuous loop.
Occurrence ids must be stable across prefeed and live feed — they are, by
construction, and that property is load-bearing (see mistake 8).

**Presentation letterbox.** The adapter centres the study's design field
(1000×750 desktop, 750×1000 mobile at width ≤ 600px) on the live canvas with
`blueSpring.paper` surround; painting backing capped
`min(1.5, dpr, 1200/boxW)` desktop / 720 mobile. This preserves the study's
margins on arbitrary viewports. The immersive shell CSS still makes the
canvas full-bleed, so at extreme aspect ratios the letterbox bars are visible
by design (paper, not black).

**Factory matrix** (all as documented in the contract): direct entry → ink;
`view=workbench` → legacy SVG workbench; portal default → ink; `entry.ts`
untouched (inherits the portal default). `createSeasonalArtwork` currently has
zero live importers but the file is retained — see cleanup note below.

**Poster from the real adapter.** `scripts/generate-ink-poster.mjs` self-spawns
`astro dev` on port 4475, drives five real `generatePhrase` cycles at seed
73F2 (bpm 84) through `feed`/`draw`, dead-settles twice at `last+4` in
reduced (the second draw triggers the renderer's sealed canonical batch), and
exports the painting PNG plus an in-browser WebP. No `sharp` dependency was
added (not in node_modules). Evidence: `.verification/ink-garden/ink-poster/`
(png 114033 B + poster-meta.json, both outside git). The committed asset is
`public/images/audbhida-ink.webp` (2646 B), referenced by Instrument.astro as
the lazy first-paint/no-JS print with width 600 height 450 and an honest alt
text.

## 3. Mistakes made along the way (do not repeat them)

1. **Props interface missed during the prop rename.** Renaming the `seasonal`
   prop to `ink` was done at call sites first; `Instrument.astro`'s `Props`
   interface still declared `seasonal`. Only a later `astro check` caught the
   two type errors. Lesson: run `astro check` immediately after any
   component-prop rename, not after assembly.
2. **Raw-byte hashes vs LF-normalized hashes.** The ledger
   (`tests/fixtures/signal-v0.9.6.json`) is checked with
   `digest(text.replaceAll('\r\n','\n'))`. Hashing files as raw bytes
   produces different (wrong) values because the sources are CRLF on disk.
   Always reproduce the checker's normalization when recording deliberate
   changes.
3. **Poster size panic.** The 2646 B WebP looked impossible next to the
   memory study's photoreal prints. It was verified correct via the PNG
   evidence: smooth low-alpha ink on flat paper compresses drastically. Do
   not "fix" small WebPs; check the PNG against the real canvas first.
4. **Visible-browser fights.** Screenshotting the shared desktop browser
   failed while the owner was using it; the tab even moved under our tool
   calls. Headless Playwright (the verify scripts' own path) is the reliable
   route for evidence; shared-tab screenshots only when the owner isn't
   browsing.
5. **astro check sweeps stray experiments.** `astro check` type-checks
   unused-var warnings in `experiments/*.mjs` in the worktree. Those are
   pre-existing and harmless; only `error` lines matter.
6. **Untracked WIP protection.** `Autumn Canopy.html`,
   `experiments/audbhida-canopy*/`, `experiments/audbhida-pond-light/`,
   `src/pages/experiments/` are the owner's untracked WIP in the main
   checkout — never commit, delete, or "clean" them.
7. **Never commit verification binaries.** PNG/webp evidence goes under the
   git-ignored `.verification/` tree; committed evidence is text ledgers
   (`checks.json`) and the shipped webp in `public/images/`.
8. **Prefeed/dedupe collision for test authors.** A later dispatch of an
   event id already consumed by the prefeed silently dedupes (by design).
   Real sessions don't collide because the live clock advances phrase ids;
   only a test re-dispatching the same id will see `eventCount` freeze. A
   reduced-motion test must dispatch a PLANT gesture
   (`{id:'verify:plant', plant:true, anchor:{x:500,y:250}, layer:'pulse',
   gesture:'down', intent:'anchor', ...}`) to observe a discrete redraw.

## 4. Known flaws and deliberate costs (accepted, not bugs)

- **Orientation rebuild loses remembered blooms.** Rotating a live session
  rebuilds the ink renderer so the design field swaps 1000×750 → 750×1000;
  arc bookkeeping survives but remembered blooms restart. Acceptable for a
  deliberate rotation; documented in the contract.
- **Letterbox bars at extreme aspects.** Paper surround keeps the design
  field's aspect; on very wide/short windows expect visible paper margins.
- **`dataset.shoots` is legacy naming.** The immersive shelf stats read
  `strokes/shoots/flowers`; `shoots` now carries the ink `branchCount`, not a
  garden shoot count. Renaming would touch the shell; kept for minimal diff.
- **Aim mapping anchors on the gesture world.** The cobalt ring maps
  `(65 + aim.step/63*850)/1000` horizontally and `(280 - (aim.midi-72)*8)/500`
  vertically — anchored at y 280 with 8 px per MIDI step. It fits gestures,
  not pitch; don't mistake it for a frequency axis.
- **`prefeed` is a widened interface.** All artworks gain the optional seam
  in their type; only owned-topology reduced mounts call it. Garden and
  workbench artworks ignore it.

## 5. Unfinished gates — exact status and next moves

1. **`scripts/verify-seasonal-integration.mjs` no longer matches reality.**
   It still checks the seasonal ontology (`inspect().sheet`, `growth.events`,
   `shoots`, bloom caps, mobile `canvas.width<=600`) and will fail against
   the ink artwork. Retitled target: `scripts/verify-ink-integration.mjs`,
   evidence into `docs/verification/ink-integration/production-v1`. The
   check-by-check mapping:
   - origin env `SEASONAL_INTEGRATION_ORIGIN` → `INK_INTEGRATION_ORIGIN`
     (default `http://127.0.0.1:4350`, needs a running **dev** server, not
     preview — imports `/src/...` from source).
   - `inspection()` reads: `scene`, `frames`, `at`, `reduced`,
     `segments` (inspect().segments), `events: inkStats.eventCount`,
     `flowers: inkStats.flowerCount`, `afterimages: inkStats.afterimageCount`,
     `attachmentError: inkStats.attachmentError` (keep the `<.001` check),
     `displayBytes`, `rasterBytes`.
   - mounted check: `scene==='living-ink' && attachmentError<.001`.
   - mobile wait: `canvas.width>0 && canvas.width<=720` (ink cap; was 600).
   - replay `summarize()`: events/mark counts/flowers/afterimages from
     `inkStats`; growth-caps check becomes `afterimages<=10 && flowers<=4 &&
     segments>0 && events>0`.
   - cadence-identity checks (`slow.images[t]===fast.images[t]`) are kept
     as-is — ink is deterministic per fed events + `at` (committed-once
     drying is monotonic in `at`, so both draws coincide at the checkpoint).
   - print export: `exportPrint().dataURL` PNG dims equal
     `inkStats.canvasWidth/canvasHeight`, aspect 4:3 desktop, width < 1280.
   - reduced-motion event check: dispatch a PLANT gesture (see mistake 8),
     expect frames+1 and `inkStats.eventCount`+1.
   - New/reset/dispose: scene stays `living-ink`; reset → `events===0 &&
     segments===0 && playing===false`; dispose → `displayBytes===0 &&
     rasterBytes===0` (inspect falls back to 0 when the engine is disposed).
   - no-JS fallback check unchanged (img-naturalWidth + `still` noscript
     text); runtime SVG-fallback string check unchanged (runtime.ts retains
     the `options.artwork?.exportSVG?.(garden, age()) ?? gardenSVG(...)`
     fallback for non-artwork instruments).
2. **`scripts/verify-seasonal-preservation.mjs` partially stale.** Its
   workbench/SVG/Copy-URL/download checks pass unchanged. Three points retarget:
   - L43 workbench scene check: `preview.scene!=='living-ink'` (was
     `!=='seasonal-canopy'`) — label "stays on the legacy SVG-backed
     renderer".
   - L83 direct entry: `scene==='living-ink'`, `exportPrint==='function'`,
     `exportSVG==='undefined'`.
   - L91–94 reset/dispose fields: `inspect().inkStats.eventCount` (0 after
     paused reset) and disposal `displayBytes+rasterBytes===0`.
   - L107 Home/Lab portals: `scene==='living-ink'` (portal mounts on scroll
     via `portalReady`; pre-click shows the static ink poster by design).
   - Evidence path → `docs/verification/ink-integration/preservation.json`.
3. **Old evidence is historical, not new.** `docs/verification/seasonal-integration/`
   stays as the record of the seasonal era (its README will carry a retirement
   note). New evidence goes under `docs/verification/ink-integration/`.
4. **`scripts/profile-seasonal-live.mjs`** still writes
   `docs/verification/seasonal-integration/live-v1` and profiles the now
   unmounted seasonal renderer. Retire or repoint it in the ink-verification
   unit; do not run it expecting relevance.
5. **Full suites not re-run after the swap in this session:** `node --test
   tests/*.test.ts`, `test:experience`, `test:ui`, and the production browser
   checks. The unit tests are artwork-agnostic and expected to pass (verified
   fingerprints/patches are untouched); the two playwright suites above are
   the real open work.
6. **Seasonal removal is optional, separate cleanup.** `src/lib/seasonal/`
   has no live importer; deleting it is a separate deliberate unit only after
   Himu confirms nothing wants the seasonal variant back.
7. **Verification PNG/archive hygiene.** After a reproducible run, copy
   evidence into `.verification/ink-garden/`, then
   `git restore docs\verification` so binaries never land in the repo, then
   commit only text ledgers.

## 6. Commands that worked

```text
node node_modules/astro/astro.js check         # type gate (only 'error' lines matter)
node node_modules/astro/astro.js build         # 31 pages
node scripts/verify-content.mjs                # ledger gate (now green)
node node_modules/astro/astro.js dev --host 127.0.0.1 --port 4350   # for verify scripts
$env:BROWSER_PATH='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node scripts/verify-ink-integration.mjs        # after retarget
node scripts/verify-audbhida-preservation.mjs  # after retarget
node scripts/generate-ink-poster.mjs           # poster regeneration (spawns dev on 4475)
```

## 7. Regression envelope to re-verify after any engine edit

- Sound workbench: `?view=workbench` still renders the SVG blueprint, keeps
  SVG download and Copy URL; fixed 73F2 restores on settings change.
- Memory study untouched; hero moonwater untouched.
- Sound consent: fresh direct `/signal/` silent; M only inside Audbhida; one
  audible owner; hidden tab stops clock+pixels.
- Mobile: fresh mount ≤720 canvas width, no horizontal overflow.
- Reduced motion: settled prefeed, no RAF loop, plant gesture → one redraw.
- Poster: `audbhida-ink.webp` in public and dist; Instrument.astro lazy img
  with correct alt; homepage portal shows the poster pre-click and mounts
  living ink at entry/scroll.

## 8. From a finite specimen to the approved living ink garden

Himu compared the hosted main-branch organism with the port and clarified the
missing behavior: a proper garden with musical branching, moving glyphs and
spatial sound/geometry response, retaining the ink traces. He chose to expand
the existing connected specimen, with substantial growth in 20–30 seconds,
and explicitly approved implementation of that plan. A fixed settled specimen
was too limited; the sound tempo should remain unchanged.

The audit found three real defects in the initial port: deferred closure was
rejected by the renderer's seen guard; mutable pulse counters defeated claimed
prefeed dedupe; Entropy/Growth controls were inert. The new model retires that
finite ontology rather than adding more A/B/C slots. The old renderer remains
a preserved study. Normal/reduced initialization now shares one explicit
historical phrase, and optional absolute-step occurrence metadata distinguishes
held performances without changing musical events or their audio timestamps.

The ten authored stem nodes now form an actual connected graph. Existing main
growth and glyph semantics operate on it inside the ink module. The painter
reuses the reviewed pigment/flowers, extends strokes to connected piecewise
cubics, and samples glyph motion on those same curves. Existing single-cubic,
leaf and flower drawing commands are regression checked against ca1f42a.
Bounded organ sites renew rather than retaining every historical mark.

Orientation now reprojects the same graph, organ sites and afterimages. The
previous accepted loss of remembered blooms is resolved. Lower budgets constrain
future additions without truncating existing biology. Reset has an authored,
prepared nonempty baseline; the old sections' zero-segment assertion was wrong.

The new integration and preservation scripts leave seasonal evidence historical.
Experience's existing holding/glyph assertions are meaningful again. UI's
Memory no-JS check accepts a genuinely loaded responsive image instead of
requiring 1000px when the browser correctly selects the 640px asset. Its shelf
touch check now targets the visible still and asserts that its Canvas remains
hidden, matching the approved earlier preview change.

The unrelated writing test remains intentionally visible: 2f857f8 removed two
passages from Why I Build Weird Things, while its provenance ledger still
requires the original body. This work does not edit writing, its source ledger
or that test, and must not report the complete unit suite as green.

Verification results, captures, measured performance and limitations for this
continuation are recorded under docs/verification/ink-integration/. Binary
evidence stays ignored. No historical study or branch is deleted; no merge or
deployment is part of this work.

Final independent review also corrected donor afterimage seed identity, paused
input beyond the bounded occurrence window, reduced-motion whole-run settling
and up-to-3ms early event delivery, and quiet unsupported-Canvas fallback.
The pigment cache avoids repainting unchanged brush geometry while preserving
exact settled pixels across drawing cadences. The verification README records
measured streaming and cold-paint costs separately.

## 9. Quiet flowering after Himu's visual review

The faster persistent garden met its functional brief, but Himu found it too
busy. He preferred the first ink approach because it was slow and modest, and
asked for that feeling together with more flowers, leaves, colours and subtle
afterimages. He clarified that blue, pink and yellow should coexist within
each seed, then requested a broader soft colour set and combined the discussion
with a supplied ChatGPT audit. The audit was design input, not a replacement
for inspecting the actual code and real-score captures.

This supersedes section 8's substantial-growth-by-30-seconds art target.
The graph, occurrence seam, gestures and musical engine remain. Seed geometry
reveals progressively. Negative prefeed now keeps bookkeeping without
pre-growing the current composition. Musical returns drive sparse extensions;
all notes still reach the same audio/visual occurrence handling.

Leaves now have independent, stable pigment identities and coexist with buds
and flowers. Local site support and recurring motifs select staggered
transitions. The earlier global short leaf/bud/flower timer is removed.
One anchor, a few companions and small satellites share a six-colour ink set.
Optional cup and spray plans preserve the original open painter's command hash.

Memory retains donor shape and pigment, with small offsets and bounded life.
Its cached overlay fades continuously without invalidating the dry sheet.
Growth echoes recall earlier connected runs. Glyph position and vector cues
respect the currently revealed portion of a stem, including initial seed growth.

Actual captures caught two compositional issues during this refinement:
foliage crowded the heads, and the first quiet ecology left too few sites
eligible for flowers. Leaf attachments now sit slightly back on their true
parent curves; motif visits rotate through unfinished sites. Significant
flower sites return after a quiet interval instead of leaving the mobile
drawing with only tiny blossoms for a long stretch.

Sound's public portal now opens ink at fixed 73F2. Home, Lab and unseeded direct
entries remain fresh; explicit seed links reproduce their garden. Legacy
view=workbench URLs remain available separately. Gesture guidance stays until
input, while the sound state stays readable. Memory, moonwater, writing and
ordinary page layouts are preserved.

Final evidence and measured limits are in docs/verification/ink-integration/.
The known unrelated essay-source assertion remains visible. No merge,
deployment or historical-study deletion is part of this refinement.
