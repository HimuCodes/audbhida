# Inside Audbhida — verification

Route: `/lab/inside-audbhida/` (specimen 03 in the lab index). Branch evidence
for the isolated artifact that exposes the internal logic of Audbhida —
seed → composition → events → tone → bloom — as one isometric machine.

## What is reused versus isolated

Reused (unmodified): `public-seed.ts` seed make/canonicalize, `initialState`,
`generatePhrase` (the real deterministic event pipeline), `createGarden` /
`feedGarden` / `branchCurve` (persistent growth topology), the `flowerPetals`
geometry convention, `glyphGeometry('anchor')` root instrumentation, and the
site lifecycle conventions (IntersectionObserver lazy mount, AbortController
listeners, `audbhida:visibility`, reduced-motion `matchMedia`).

Isolated: `src/lib/inside-audbhida/` (`model.ts` deterministic specimen
window, `machine.ts` SVG parts kit + layouts, `controller.ts` timeline),
`src/components/lab/InsideAudbhida.astro`, `src/pages/lab/inside-audbhida.astro`.
No signal-engine, Memory, hero-water, navigation or scroll file is touched.
v1 is silent by design; the event objects are the exact `SignalEvent`s an
audio renderer would schedule, so sound can attach without rework.

## One event, many consequences

The controller feeds each event to the garden and, in the same instant,
advances the tape target and strikes the matching resonator. Bar-maximum
pulse notes send one visible pulse along the engraved route (bridge →
resonator cap → ink bed) whose arrival coincides with the ink commit in the
chamber. There are no independent per-module animations; every moving part
reads one run clock derived from `step * 60/bpm/4 + microtiming`.

## Checks

- `node --test tests/inside-audbhida.test.ts` — determinism, grid timing,
  per-phrase signal events, chamber cap, ink path bounds, static fallback,
  closing bloom bounds (7 tests).
- `scripts/verify-inside-audbhida.mjs` (Playwright, against `astro preview`
  on 127.0.0.1:4321) — 22 checks: wide/compact profile switching, traveling
  pulse visibility, tape advance, resonator strikes, growth counter, closing
  bloom, completion announcement, keyboard region focus + reseed, URL seed,
  reduced-motion discrete completion with bloom, mobile compact machine with
  native scroll and tap-to-run, lab index static preview without controls.
- `pnpm verify` gates pass (astro check, full node suite, build,
  verify-build: 32 pages, sitemap includes the new route).
- No-JS: the server-rendered plate shows the seeded specimen mid-sequence
  with annotations and the noscript note; controls ship disabled until mount.

## Known bounds

- v1 audio is intentionally absent (shared-consent model untouched).
- The controller fast-forwards a large scheduling backlog when a frame is
  delayed (same exposure class as the instrument runtime); hidden tabs pause
  the run, so ordinary navigation cannot accumulate one.
- Immersive Audbhida covers the page via the existing `audbhida:visibility`
  protocol; the specimen suspends and resumes without losing position.
