# Audbhida: static hybrid composition study

Phase 1 of the [hybrid specification](../../docs/specs/audbhida-hybrid-implementation.md), with the [approved scope clarifications](../../docs/specs/audbhida-hybrid-phase-one.md). This is an isolated composition prototype, not a production renderer. The next step requires Himu's visual review.

Run from the repository root:

```powershell
node experiments/audbhida-hybrid-composition/serve.mjs
```

Open **http://127.0.0.1:4399/compare.html** to compare the four colour studies, or **http://127.0.0.1:4399/** for one artwork. The seed form, colour links and six review links work by keyboard. The image is static: no animation loop, audio, WebGL, projected shadows, transmission, halo, flowers, clouds or grain. Canvas2D draws the authored forms and cel colour planes once, then only when the viewport, colourway or seed changes. JavaScript-disabled and unavailable-Canvas2D states retain canonical PNGs, seed `73F2`.

## Composition

After reviewing the first pass, Himu supplied a [four-panel canopy reference](review/composition-v2/reference.png) and clarified the hybrid: the original canopy's cute leaf shapes with Memory's cel-shaded leaf treatment. This second composition pass follows that direction rather than retaining the desaturated right-edge poster. The original v1 captures remain intact; its implementation is preserved at commit `98f7fbc`.

The 1200 × 900 upward view has a dominant bough entering from the lower-left and passing overhead, a shorter lower-right counterweight, close upper-right leaves and two distant foliage groups. Five authored groups share three depth bands. There is one broad sky opening with irregular leafy edges. Empty terminal shoots are pruned instead of showing the scaffolding of the opening field.

Four colourways share exactly the same geometry for a given seed. `?seed=73F2&colorway=daylight` selects the default; the other IDs are `amber`, `blush` and `azure`. Switching a colourway preserves the seed; switching seeds preserves the colourway. The comparison page uses all four palettes on the same seed, so material differences can be judged independently of the layout.

| Study | Sky | Foliage | Accent |
| --- | --- | --- | --- |
| Clear light | `#6da4be` | Green / yellow-green | Rare peach |
| Amber canopy | `#a5bdc4` | Olive / pale gold | Copper |
| Blush air | `#adcbd5` | Fresh green / warm light green | Blush |
| Deep blue | `#518aa6` | Jade / warm yellow-green | Ochre |

Backgrounds remain flat colour, with no sky gradient, cloud shader or noise. Warm accents are leaves, not the deferred flower designs.

The opening field is centered at `(650, 445)` with radii `(264, 205)` and a small angular modulation. It affects candidate leaf eligibility rather than clipping drawn leaves. Authored root curves vary by a few pixels; their paired controls are corrected to retain equal derivatives at each join. Shoots and leaves remain attached to their exact parent curve positions. Leaf variation uses independently addressed FNV-1a/Mulberry32 streams matching the existing PRNG construction, without importing or advancing the musical generator.

The leaves have three forms: soft ovate, slender lanceolate and rounded obovate. Petioles, restrained veins, asymmetric silhouettes, scale variation, fold and projected pitch give the still material variety. Two or three flat colour planes reach the blade silhouette, replacing the first pass's smooth gradient surfaces. Distant material is illustrated at lower contrast; that opacity is not a simulation of light transmission. Cel colours are authored material values, not physical scattering or cast shadows.

The six review seeds contain **892–995 leaves** and **126–138 branch paths**, including fine shoots. Canonical `73F2` contains 951 leaves and 135 paths. Hard generation limits are 1,100 leaves, 230 paths and three depth bands; leaf eligibility stops at the cap. A single Canvas backing width is capped at 1,530 pixels with device scale capped at 1.8. These are static-study bounds, not proof of future WebGL performance. The canonical visible matter coverage measures approximately **29.02%** using non-background pixels at 1200 × 900.

## Sources and deliberate exclusions

| Source | Adapted ideas | Deliberately excluded |
| --- | --- | --- |
| `experiments/canopy-art-direction/` | Cute asymmetric green leaf shapes, authored branch hierarchy, exact botanical attachment, restrained petioles/veins, seeded posing | Existing geometry and flower drawings, cyan sky, even/dense filling, sun orb, paper finish, wind and cached light states |
| `experiments/memory-canopy-reference/` | Crisp light/shade planes, depth separation and stored thickness/orientation attributes that can support the next lighting pass | Photo-traced branch paths, ~100k leaves, full-frame coverage, shadow/optical-depth buffers, transmission, halo and debug controls |
| Himu's new four-panel reference | Upward sky framing, uneven foliage pockets, blue/green colour separation, pale gold/copper/blush palette readings | Raster-image background, cloud shader, sun effect, flowers, texture and photographic detail |
| Existing Signal PRNG | FNV-1a/Mulberry32 and addressed visual streams | Audio scheduling, composition generation, legacy growing garden and gesture responses |

Both reference experiment folders, the public homepage, Memory Study and the existing Signal implementation remain unchanged. No dependencies were added. The new geometry is authored for this study; it is not a trace of the photograph or an import of either existing scene.

## Review artifacts

- [Four-colour material sheet](review/composition-v2/four-colorways.png)
- [Six-seed composition sheet](review/composition-v2/six-seeds.png)
- [Desktop comparison](review/composition-v2/desktop-comparison.png) and [mobile comparison](review/composition-v2/mobile-comparison.png)
- [Desktop page](review/composition-v2/desktop-page.png) and [mobile page](review/composition-v2/mobile-page.png)
- Six desktop/mobile seed pairs and four desktop/mobile colourway pairs in `review/composition-v2/`
- [Canonical fallback still](poster.png), plus separate canonical stills for all four colourways
- [Capture metadata](review/composition-v2/capture.json)
- [Browser verification report](review/composition-v2/checks.json)
- [Preserved v1 composition sheet](review/composition-v1/six-seeds.png)
- [Phase 0 baseline record](../../docs/verification/audbhida-hybrid-baseline.md)

Reproduce the captures and checks with the preview running:

```powershell
node experiments/audbhida-hybrid-composition/capture.mjs
node experiments/audbhida-hybrid-composition/verify.mjs
```

The Windows defaults use the installed Edge browser through the existing Playwright package. `BROWSER_PATH` can override the verification browser. Captures are desktop 1440 × 1080 and mobile 390 × 844 at device scale 1. Browser verification checks six distinct seeded layouts, pixel-identical replay, identical geometry across four different palette renders, exact attachment, smooth curve joins, population limits, keyboard/query state, comparison links, mobile overflow, static behavior, reduced motion and fallbacks. All 30 checks pass, including unchanged hashes for all 200 recorded reference/production files. These checks do not establish physical-phone frame performance.

Repository validation also passed: `astro check` returned zero errors and zero warnings (with informational hints in the experiment sources), and `astro build` completed all 31 existing pages. The standalone study adds no public route or production import.

## Review boundary

This pass answers whether the composition, silhouettes, relative leaf scale, negative space and palette deserve to proceed. The lighting reference remains the approved grain-free warm canopy. Advanced lighting, wind, music, flower studies and homepage water each remain later milestones. No site integration, merge or deployment occurs before the required reviews.
