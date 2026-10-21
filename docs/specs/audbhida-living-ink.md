# Audbhida living-ink integration

21 October 2026. Direction: Himu — "we don't need this canopy design at all for
/signal; all we need is the ink design which evolves based on sound and
entirely replaces the current canopy design". The ink-garden integration plan
below it (living-ink washes on warm paper, signal-blue glyph pings, afterimages
as memory) is now the canonical Audbhida artwork. This contract supersedes
[also-spec seasonal integration](audbhida-seasonal-integration.md) for immersive
Audbhida and its portals. The seasonal canopy artwork is retired from public
mounting: it stays in-tree as an unmounted variant, and the standalone studies
are untouched WIP in the owner's main checkout — not merged here.

## Where things live

- `src/lib/signal/ink/renderer.js`, `pigment.js`, `palettes.js` — ported
  verbatim from the review study `experiments/audbhida-living-ink`
  (worktree `audbhida-living-ink-study`). Two surgical import edits: prng is
  `../prng.ts`, glyphs come from `../glyph-source.ts`.
- `src/lib/signal/ink/glyphs.js` — rewritten to import the site's
  `canonicalGlyphs` (single source of truth) with the study's `paintGlyph`
  kept verbatim.
- `src/lib/signal/ink/artwork.ts` — the site adapter; every music → ink
  decision lives here, nowhere else.
- `scripts/generate-ink-poster.mjs` + `public/images/audbhida-ink.webp` —
  the no-JS/first-paint poster, generated from the real ported adapter.
- Retired but retained: `src/lib/seasonal/` (createSeasonalArtwork) has no
  remaining live importer; it may be deleted in a later cleanup unit.

## Factory matrix

- direct `/signal/` entry → `createInkArtwork` (living ink).
- `/signal/?view=workbench` and the Sound-page portal → legacy
  `createAudbhidaArtwork` (SVG botanical blueprint; unchanged).
- Home and Lab portals → `createInkArtwork` via the portal default in
  `preview.ts`; `entry.ts` passes `undefined` and inherits it.
- Memory, hero moonwater, ordinary page layout: unchanged.

## Adapter ontology (the only place sound meets ink)

The site composer speaks ONE motif family per seed (`compose(seed).motifFamily`:
a base id plus related member ids, including `vN` variants). The four-bar role
of each pulse note's bar selects the ink family, per the study's grammar
"statement, repeat, related member, answer":

- `familyOf(bar = step >> 4)`: bars 0/1 → A, bar 2 → B, bar 3 → C.
- Statement counters per family wrap `((count - 1) % 5) + 1`, so long sessions
  revisit the backbone; lifecycle dedupe (the renderer's completed sets) makes
  each statement's bloom flower exactly once.
- `memoryOf` anchors new arcs on the A backbone; later arcs stay self-related.
- occurrenceIds are `${family}:${count}:${noteIndex}`; grains and body/air
  events keep separate occurrences (`${event.id}:grain|body|air`).
- A statement whose closing note was eaten by a density drop closes when the
  next pulse at `noteIndex === 0` re-opens the same family — the open
  occurrenceId is re-fed with `closesStatement: true` and
  `noteIndex: max(1, open.index)`; seen-dedupe makes double closure impossible.
- member note counts come once from `compose(state.seed).motifFamily`; an
  unknown `vN` member defaults to 3 notes.
- Planted notes (`event.plant && event.anchor`) call `inkRenderer.constrain`
  and leave one wet mark, steering out of the statement arc. Gesture intents
  anchor/echo/vector land as wet marks (vector moves stay dry). Hold/noise
  fall through to body/air occurrences.
- Live-session duration floor is `.5` s (study fixture used `.15` over a fixed
  60 s minute) so live presses stay visible past the study minute; identity is
  preserved below 57.6 s.

## Runtime seam

`InstrumentArtwork` gains an optional `prefeed?(events, timeOf, state)`.
Only owned-topology mounts in reduced motion use it: runtime calls
`artwork.prefeed?.(clock.events, event => (event.step - 64) * clock.stepDuration, state)`
so a reduced mount prints the whole currently scheduled phrase as one settled
sheet before interaction. Stable occurrenceIds make a later live feed of the
same scheduled events dedupe safely. Normal-motion and garden artworks are
untouched. `statistics()` (shelf segments) reads the ink committed mark count.

## Presentation

The adapter letterboxes the study's design field — desktop 1000×750, mobile
(`max-width: 600px`) 750×1000 — onto the live canvas with `blueSpring.paper`
surround. The private painting backing is capped at
`min(1.5, devicePixelRatio, 1200 / boxWidth)` on desktop and width 720 on
mobile. An orientation change mid-session rebuilds the renderer: arc
bookkeeping survives; remembered blooms restart (deliberate cost). Artwork
reports `fps: 30`, `ownsTopology: true`, and marks
`scene='living-ink'`, `palette='blue-spring'` on the instrument root plus
`strokes` (committed marks), `shoots` (branch count), `flowers`,
`semanticEvents` for the immersive shelf stats. The aim ring stays a cobalt
circle in `blueSpring.blue`, mapped through the 1000×500 gesture world.

Engine invariants worth checking in any future verification: renderer
`statistics().attachmentError` stays below .001 by construction (A2↔B0 and
A3↔C0 region joins), `flowerCount` rides the study arc (main, companion,
offshoot blooms), afterimages are capped, marks commit exactly once when dry,
and seeds are addressed per canvas so paper tooth survives size changes.

## Sound, keyboard, reduced motion, no-JS

Unchanged from the shared contract: sound opt-in with one audible owner;
`M` only inside Audbhida; fresh direct `/signal/` entry silent; hidden tabs
stop the clock and rendering; Space pauses; N reseeds; R resets to the seeded
specimen; export stays a native PNG print (`exportPrint` — the ink adapter
defines no `exportSVG`). Reduced motion renders discrete event updates and no
continuous loop. No-JS direct entry shows the real living-ink poster
(`audbhida-ink.webp`) with identity and fallback text; Sound keeps its SVG
fallback.

## Verification

`astro check` zero errors; `astro build` 31 pages with the poster in
public+dist; live review of `/signal/?seed=73F2` grows the ink garden with zero
console errors, and `scripts/verify-content.mjs` passes with the updated
deliberate-change ledger (`tests/fixtures/signal-v0.9.6.json`:
`runtime.ts`, `Instrument.astro`). Not yet done in this unit: the two
playwright suites still target the seasonal ontology and must be retargeted —
`scripts/verify-ink-integration.mjs` (from `verify-seasonal-integration.mjs`)
and `scripts/verify-audbhida-preservation.mjs` (from
`verify-seasonal-preservation.mjs`). The full check-by-check adaptation map
and the decision/flaw log live in
[docs/design/audbhida/living-ink-port.md](../design/audbhida/living-ink-port.md).
