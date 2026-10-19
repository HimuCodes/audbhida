# Audbhida: static hybrid composition study

Phase 1 of the [hybrid specification](../../docs/specs/audbhida-hybrid-implementation.md), with the [approved scope clarifications](../../docs/specs/audbhida-hybrid-phase-one.md). This is an isolated composition prototype, not a production renderer. The next step requires Himu's visual review.

Run from the repository root:

```powershell
node experiments/audbhida-hybrid-composition/serve.mjs
```

Open **http://127.0.0.1:4399/**. The seed form and six review links work by keyboard. The image is static: no animation loop, audio, WebGL, projected shadows, transmission, halo, flowers or grain. Canvas2D draws the authored forms and quiet surface shading once, then only when the viewport or seed changes. JavaScript-disabled and unavailable-Canvas2D states retain the canonical PNG, seed `73F2`.

## Composition

The 900 × 1200 composition has one rising bough along the right, a connected foreground side bough, a fine upper-left counterweight and a small distant fragment at the top edge. Three material depth bands retain space for later lighting. The background is a flat milky blue-green `#e4edef`; it has no sky gradient or noise.

The protected opening is an ellipse centered at `(300, 640)` with radii `(198, 315)`. Candidate leaf centers inside it are excluded. Authored root curves vary by a few pixels; their paired controls are corrected to retain equal derivatives at each join. Shoots and leaves remain attached to their exact parent curve positions. Leaf variation uses independently addressed FNV-1a/Mulberry32 streams matching the existing PRNG construction, without importing or advancing the musical generator.

The leaves have three forms: soft ovate, slender lanceolate and lightly lobed obovate. Petioles, restrained veins, asymmetric silhouettes, scale variation, fold and projected pitch give the still material variety. Distant material is illustrated at lower contrast; that opacity is not a simulation of light transmission. Surface washes are authored color, not physical scattering or cast shadows.

The six review seeds contain **661–688 leaves** and **88–93 branch paths**, including fine shoots. Canonical `73F2` contains 664 leaves and 90 paths. Hard generation limits are 1,100 leaves, 230 paths and three depth bands; a single Canvas backing width is capped at 1,530 pixels with device scale capped at 1.8. These are static-study bounds, not proof of future WebGL performance. The canonical visible matter coverage measures approximately **20.28%** using non-background pixels at 900 × 1200.

## Sources and deliberate exclusions

| Source | Adapted ideas | Deliberately excluded |
| --- | --- | --- |
| `experiments/canopy-art-direction/` | Authored branch hierarchy, exact botanical attachment, asymmetrical green material families, restrained petioles/veins, seeded posing, portrait framing | Existing geometry and flower drawings, cyan sky, even/dense filling, sun orb, paper finish, wind and cached light states |
| `experiments/memory-canopy-reference/` | Depth separation and stored thickness/orientation attributes that can support the next lighting pass | Photo-traced branch paths, ~100k leaves, full-frame coverage, shadow/optical-depth buffers, transmission, halo and debug controls |
| Existing Signal PRNG | FNV-1a/Mulberry32 and addressed visual streams | Audio scheduling, composition generation, legacy growing garden and gesture responses |

Both reference experiment folders, the public homepage, Memory Study and the existing Signal implementation remain unchanged. No dependencies were added. The new geometry is authored for this study; it is not a trace of the photograph or an import of either existing scene.

## Review artifacts

- [Six-seed composition sheet](review/composition-v1/six-seeds.png)
- [Desktop page](review/composition-v1/desktop-page.png) and [mobile page](review/composition-v1/mobile-page.png)
- Six desktop and six mobile artwork captures in `review/composition-v1/`
- [Canonical fallback still](poster.png)
- [Capture metadata](review/composition-v1/capture.json)
- [Browser verification report](review/composition-v1/checks.json)
- [Phase 0 baseline record](../../docs/verification/audbhida-hybrid-baseline.md)

Reproduce the captures and checks with the preview running:

```powershell
node experiments/audbhida-hybrid-composition/capture.mjs
node experiments/audbhida-hybrid-composition/verify.mjs
```

The Windows defaults use the installed Edge browser through the existing Playwright package. `BROWSER_PATH` can override the verification browser. Captures are desktop 1440 × 1080 and mobile 390 × 844 at device scale 1. Browser verification additionally compares all six seeds at identical 900-pixel backing width, checks pixel-identical seed replay, exact attachment, smooth curve joins, population limits, keyboard use, mobile overflow, static behavior, reduced motion and fallbacks. It confirms that all 200 recorded reference/production file hashes still match. These checks do not establish physical-phone frame performance.

Repository validation also passed: `astro check` returned zero errors and zero warnings (with informational hints in the experiment sources), and `astro build` completed all 31 existing pages. The standalone study adds no public route or production import.

## Review boundary

This pass answers whether the composition, silhouettes, relative leaf scale, negative space and palette deserve to proceed. The lighting reference remains the approved grain-free warm canopy. Advanced lighting, wind, music, flower studies and homepage water each remain later milestones. No site integration, merge or deployment occurs before the required reviews.
