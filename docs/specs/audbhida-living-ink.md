# Audbhida living-ink garden

21 October 2026. Himu approved a persistent musical garden with the reviewed
ink materials: retain the paper, brushes, pigment and flower forms, restore
main's musical branching and travelling glyphs, and make spatial interaction
immediately meaningful. The existing ink specimen begins one connected
organism. Substantial new branching should appear within 20–30 seconds at
ordinary tempo. This supersedes the finite A/B/C integration in ca1f42a and
the earlier [seasonal integration](audbhida-seasonal-integration.md).
Seasonal studies and the original ink study remain preserved research.

## Module ownership

- src/lib/signal/ink/model.ts owns the persistent graph, glyph ecology,
  attached organ sites, afterimages, wet responses and occurrence dedupe.
- garden-renderer.ts paints that state; projection.ts supplies the same
  reversible camera for branches, glyphs, touch and keyboard aim.
- pigment.js, palettes.js and glyphs.js retain the reviewed materials and
  the site's canonical glyph source. Piecewise cubic paths extend the
  painter; existing single-cubic, leaf and flower output stays unchanged.
- artwork.ts implements InstrumentArtwork and owns the model and Canvas
  resources. The runtime's workbench graph remains bypassed for living ink.
- renderer.js is the preserved finite study renderer, no longer the live
  organism. Its fixed regions and five-statement lifecycle are historical.

The model reuses the existing feedGarden, branchCurve and glyph semantics.
No separate random plant skeleton or per-frame topology is allowed. The three
reviewed stem paths become ten real seed nodes with valid parent attachments;
A/B/C are initial paths, not lifetime branch or flower limits. The site's one
seeded PRNG supplies addressed growth, pigment, organ and input streams.

## Events and interaction

Scheduled score occurrences carry score:absoluteStep:eventId identity.
The absolute step continues through held phrases even when musical event IDs
repeat. Input occurrences have their own namespace. Optional occurrence
metadata never enters musical event objects or changes audio scheduling.
Dedupe runs before growth, ecology and material changes. Recent IDs are bounded
at 512 with a retired frontier. Sample-join events are audio-only. Portal
audition does not feed growth twice; a remembered plant performed in a later
score cycle is a new occurrence.

Normal and reduced-motion mounts prepare the same preceding historical phrase
at negative score times through prefeed; positive step zero is a distinct
performance. Reset restores the same seeded preparation. The former claim
that mutable statement counters deduped prefeed/live pulses was incorrect.

- Pulse intervals guide new connected branching. Repetition retains its paths.
- Growth changes future segment count; Entropy changes future geometry without
  moving existing nodes or changing Density, Mutation, Memory, tempo or audio.
- Tap plays and plants a local note. Drag emits visible vector feedback and
  steers the following eligible shoots rather than adding a branch per move.
- Hold has a sustained glyph/sound response; release changes glyph state without
  adding geometry. Shift Enter adds texture; arrows aim and Enter plants.
- Body support reinforces stored stems. Leaves, buds and flowers attach to real
  nodes and renew on accepted musical events. Frames never advance biology.

## Materials, maturity and budgets

Paint connected event runs along their stored piecewise cubics. Glyph travel
samples those same curves, including packet-dot and echo sequencing. Fine
stems preserve paper space; richer washes and flower heads stay selective.
The original main/companion/offshoot flower forms remain available, while new
sites can flower and renew beyond the former three lifetime blooms.

Persistent node budgets begin at 1000 desktop, 420 mobile and 220 for a portal.
Promotion allows further growth. Lower budgets retain existing nodes, organs
and memories; they constrain future additions. Glyphs are capped at 40/24,
organ marks at 96, afterimages at 10, wet responses at 24. Concurrent flowers
normally cap at six/four; existing desktop flowers survive a portrait change
and return naturally to the lower budget. After structural maturity, branches
remain while travelling signals, wet input and bounded organ renewal continue.
No endlessly growing committed-mark list or repeated baking of pigment is used.

Dry pigment is reconstructible from bounded state. Cache invalidation includes
Body reinforcement and replaced organ sites. Cached pigment rasters are bounded
at 16/8 MiB desktop/mobile and retain only live shapes. Resizing and rotation repaint the
same organism. Raster resources are released on dispose. Rendering is capped
at 30 FPS, display DPR at 1.5, and backing width at 1200 desktop / 720 mobile.
Portrait turns the same world upward with matching inverse input mapping.
Paper margins preserve the sheet's proportions.

## Public behavior and preservation

Direct /signal and Home/Lab/Sound portals use the living-ink garden. Sound's
portal keeps its fixed 73F2 seed and opens the ink route without view=workbench.
Home, Lab and unseeded direct entries choose fresh seeds; explicit shared seeds
remain reproducible.
Explicit legacy view=workbench URLs retain their graph, SVG fallback/export
and musical behavior. Memory, moonwater, ordinary layouts, recordings,
composition, synthesis, effects and samples remain unchanged.

Sound is opt-in; fresh direct entry is silent. Consent stays shared for the tab,
with one audible owner. Portal activation unlocks audio inside the trusted
input gesture. Hidden tabs stop scheduling and pixels. The actual portal
Canvas/controller/organism survives entry and return. Reduced motion uses
settled discrete event updates without a travelling animation loop. PNG export
uses the real painting; no-JS and no-Canvas entry retain its generated poster,
identity and readable fallback. Ordinary links have no click sounds.

## Verification

pnpm test:ink starts a local dev server and runs integration and preservation
checks. Set INK_INTEGRATION_ORIGIN to reuse a running dev server. Integration
imports real source through Vite, so a production preview is insufficient.
Node model/renderer tests cover occurrence identity, controls, connected curves,
shared input projection, resize, renewable organs and long-session bounds.
Browser replay checks representative seeds, normal/reduced parity, exact settled
pixel equality across cadences, real input/audio behavior and native PNG export.

Review captures include entry, 10, 20, 30, 60 and 300 seconds on desktop/portrait.
Binary evidence stays in ignored .verification/ink-garden/; text ledgers live
under docs/verification/ink-integration/. Physical-device/Safari subjective
listening and motion review remain distinct from headless measurements.
The [port log](../design/audbhida/living-ink-port.md) records history and corrections.
Stop at an unmerged review; do not deploy or delete historical branches/studies.
