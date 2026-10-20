# Audbhida: canopy light study

A standalone open-sky canopy using Memory's actual geometry-driven lighting, following [Himu's latest direction](../../docs/specs/audbhida-canopy-light-study.md). The current pass strengthens foliage grouping, branch hierarchy, depth and upper-right illumination. Independent **Halo** and **Bloom** controls remain off by default. There is no grain or cloud shader.

Run from the repository root:

```powershell
node experiments/audbhida-canopy-light/serve.mjs
```

Open **http://127.0.0.1:4404/**. The view is a still. Use the Shadows, Transmission, Halo and Bloom checkboxes to compare light on the same geometry, or use the form/links to choose one of six review seeds. Open **http://127.0.0.1:4404/?halo=1&bloom=1** to preview both effects. Halo and Bloom selections persist through refresh and seed changes. Everything is silent. There is no animation loop, music, growth animation or public-site import.

## Art and geometry

The original [canopy art-direction study](../canopy-art-direction/README.md) supplies the rounded, asymmetric leaf character. The [Memory canopy reference](../memory-canopy-reference/README.md) supplies the rendering method. New authored limbs and seed-generated child branches replace its photograph trace. All prior studies remain unchanged.

Three scale/depth bands build the visible canopy:

| Band | Approximate blade length | World depth |
| --- | --- | --- |
| Near | 27–58 image pixels | 1.5–2.25 |
| Middle | 13–29 image pixels | 2.5–3.4 |
| Far | 6–14 image pixels | 3.5–5.9 |

Lengths refer to the 1100 × 800 authored image plane, not CSS screen pixels. Root placement uses uneven spatial density fields and separate middle/distant backbones. Exact parent anchors and curved thin connectors keep shoots attached. Distant connectors taper to a fraction of a pixel instead of drawing a dark wireframe across the sky.

Canonical seed `73F2` contains **5,765 leaves**: 579 near, 1,969 middle, 3,136 far and 81 offscreen source leaves. The six review seeds contain 5,765–6,014 leaves. Generation has a hard cap of 22,000. The source leaves sit outside the camera footprint but cast shadows onto visible receivers; they are not painted shadow textures.

Leaf instances store root position, angle, size, tilt, fold, phase, RGB, wind weight, blade width and asymmetric shape variation in 14 floats. The renderer submits a 16-point outline with a center fan, 48 vertices per instance/pass. Normals account for the folded surface; the visible camera side faces away from the sun so thin-leaf backlighting can contribute. Two or three restrained material planes sit beneath the real lighting; distant material receives a small cool attenuation.

Jade, fern, fresh green, lime and sage dominate. Copper, blush, amber and peach appear in two upper pockets. A seeded spatial hash selects a family per spray, while a smooth 8–12% colour gradient varies leaves within that group without consuming geometry randomness. Six-seed averages are 69.1% green, 16.2% lime, 9.8% sage and 4.9% warm, following the latest request for rarer intentional accents. Canonical warm share is 2.7%. Primary wood is olive-brown, secondary wood greener, and fine shoots lighter and lower contrast. Thin authored limb tips receive secondary/fine material classes based on width. All wood remains opaque to the lighting system.

Across all six seeds, primary limb paths, widths and attachments remain identical to `b2ae225`. Child foliage concentrates into upper-left, upper-right and lower-right masses with a smaller supporting cluster. Pruned shoots and shorter tethers reduce visible scaffolding; canonical fine wood drops from 133,788 to 81,180 vertices, even after reclassifying thin primary tips. Actual depth-tested sky coverage is **62.61%**, up from 46.28%; the center grid cell is 99.36% sky. This opens the composition without detaching the remaining leaves.

## Light and optional optics

The renderer adapts the native WebGL2 depth/shadow, optical-depth and thin-leaf techniques in `experiments/memory-canopy-reference/renderer.js`, themselves informed by the independently preserved public Memory renderer. That study credits Fara Yan's [Dappled light](https://farayan.me/dappled) and [Garden](https://farayan.me/garden). This study copies none of Fara's plant images or artwork.

- Actual geometry writes a directional depth map. Percentage-closer soft shadows use blocker/receiver separation to control penumbra width.
- A separate opaque depth map stops leaf transmission behind wood.
- Four optical-depth bands approximate attenuation through overlapping leaves. Fine blade margins are thinner than the vein/base. Intervening canopy retains the green absorption approximation; each visible leaf selects green, copper, blush or gold absorption from its pigment, keeping warm backlit leaves from turning muddy green.
- Leaf and branch surface light, a modest sky ambient contribution, restrained chroma and tone mapping establish contrast.
- A shared upper-right bearing places a broad illumination field over the leaf material and the sky airlight. Near leaves darken and retain stronger facets; far material is cooler/lighter and less contrasted. Distant fine/secondary wood blends toward the exact sky colour at its screen position, preserving opaque depth/shadow contributions. This is local atmospheric perspective, not a full-frame fog pass.
- With both effects off, the finish reproduces the current botanical print exactly. The previous green look remains preserved in the earlier review folders and `7be7d94`.
- Optional bright extraction accepts illuminated leaves only. Scene alpha tags sky as 0.5, wood as 0 and leaves as 1; the final output remains opaque. The brighter blue sky can receive nearby leaf glow but cannot originate it. Bloom uses a narrow blur; Halo uses a wider blur with a warm tint. Both protect opaque wood interiors and bypass all diagnostic views.
- Five quarter-resolution RGBA8 targets supply extraction and two separable blur pairs. Targets start at 1 × 1, resize when enabled and remain accounted for after toggling off. Default strengths are 0.28 Bloom and 0.32 Halo; there is no continuous animation.

These are bounded artistic approximations, not a full BSSRDF, volumetric diffusion model or refractive distortion. Shadows change visible leaf colour; transmission does not lower the leaf geometry's alpha to make transparent stickers. Local grading changes colour without spreading light into neighbouring pixels.

## Bounds and lifecycle

Desktop backing width is capped at 1000 pixels, compact at 640, with device scale caps 1.75/1.5 and 4×/2× MSAA. Desktop shadows use 2048² depth, compact 1024²; optical and opaque maps use 512²/256². Every colour, MSAA, depth and transport allocation contributes to the renderer's resource estimate.

Canonical geometry arrays occupy 7,941,784 logical bytes. Canonical desktop geometry plus targets occupy 53,898,152 bytes with both effects enabled at 1000 × 727 backing resolution, including 910,000 bytes for optional optics. Compact estimates are checked at DPR 3 as well as the ordinary mobile capture. Logical totals remain below the review budgets of 64 MiB desktop and 32 MiB compact; these estimates exclude driver overhead, the browser's default framebuffer, CPU construction arrays and decoded fallback PNGs. Static desktop/headless evidence is not a physical-phone frame-rate measurement.

There is no continuous render scheduling. Hidden/offscreen updates defer until visible, reduced motion uses the same still, seed changes dispose the previous GPU resources, and context loss reveals the canonical print. Restoration rebuilds the same seed and material options. Disposal releases owned WebGL resources. No-JavaScript and unavailable-WebGL states retain the print.

## Evidence

Current hierarchy pass:

- [Before / after](review/hierarchy-v1/comparison.png)
- [Current canopy](review/hierarchy-v1/desktop-baseline.png) / [six seeds](review/hierarchy-v1/six-seeds.png)
- [Four optics states](review/hierarchy-v1/optics-comparison.png)
- [Desktop controls](review/hierarchy-v1/desktop-both-page.png) / [mobile controls](review/hierarchy-v1/mobile-both-page.png)
- [Depth-tested sky mask](review/hierarchy-v1/coverage.png)
- [Capture metadata](review/hierarchy-v1/capture.json) / [browser verification](review/hierarchy-v1/checks.json)

Preserved botanical material pass:

- [Before / after](review/botanical-v1/comparison.png)
- [Current canopy](review/botanical-v1/desktop-baseline.png) / [six seeds](review/botanical-v1/six-seeds.png)
- [Four optics states](review/botanical-v1/optics-comparison.png)
- [Desktop controls](review/botanical-v1/desktop-both-page.png) / [mobile controls](review/botanical-v1/mobile-both-page.png)
- [Depth-tested sky mask](review/botanical-v1/coverage.png)
- [Capture metadata](review/botanical-v1/capture.json) / [browser verification](review/botanical-v1/checks.json)

Preserved optional-effects comparison:

- [Four-state comparison](review/optics-v1/comparison.png)
- [Both effects](review/optics-v1/desktop-both.png) / [Halo only](review/optics-v1/desktop-halo.png) / [Bloom only](review/optics-v1/desktop-bloom.png)
- [Desktop controls](review/optics-v1/desktop-both-page.png) / [mobile controls](review/optics-v1/mobile-both-page.png)
- [Capture metadata and resource counts](review/optics-v1/capture.json)
- [Browser verification](review/optics-v1/checks.json)

Preserved accepted baseline:

- [Canonical lighting-on image](review/light-v1/desktop-73F2.png)
- [Desktop page](review/light-v1/desktop-page.png) / [mobile page](review/light-v1/mobile-page.png)
- [Six seeds](review/light-v1/six-seeds.png)
- [Lighting off](review/light-v1/desktop-light-off.png)
- [Transmission off](review/light-v1/desktop-transmission-off.png)
- [Shadows off](review/light-v1/desktop-shadows-off.png)
- [Transmission diagnostic](review/light-v1/desktop-transmission-view.png)
- [Capture metadata and resource counts](review/light-v1/capture.json)
- [Browser verification](review/light-v1/checks.json)

Reproduce with the preview running:

```powershell
node experiments/audbhida-canopy-light/capture.mjs
$env:HYBRID_REQUIRE_POSTER = '1'
node experiments/audbhida-canopy-light/verify.mjs
```

The scripts use the existing Playwright package and installed Edge on Windows; `BROWSER_PATH` overrides the executable. New captures and checks write only to `review/hierarchy-v1/`; capture also updates the current fallback print. All earlier review folders remain unchanged. Captures cover desktop 1440 × 1080 and mobile 390 × 844 at device scale 1. Browser verification checks fixed-state replay, six seeds, primary scaffold preservation, pruned fine wood, sky-mask comparison, palette hierarchy, light/transmission differences, stacked-leaf attenuation, opaque blocking for fine wood, depth-based wood contrast, independent optics, a sky-only glow fixture, resource caps, hidden/offscreen defer, keyboard use, reduced motion, fallback, context restoration, disposal and the 200 recorded baseline source hashes.

The preserved baseline required-poster browser run passed **26/26 checks**. The canonical print matched all 727,000 pixels of the live render. All six seeds passed actual scaffold/leaf attachment and off-frustum source-silhouette checks; all 200 baseline hashes matched. The optical fixture dimmed successively through one to four additional leaf layers and measured zero transmitted light behind opaque wood. Current optional-effects results are recorded separately above.

The preserved optional-effects and botanical runs passed **34/34** and **37/37** checks. The current hierarchy pass passes **39/39**, including current-poster pixel matching, retained primary scaffolds, stacked-leaf attenuation, equal light blocking by primary/fine wood, and reduced distant wood contrast. Astro check reports zero errors/warnings and the 31-page build passes; informational hints remain in experiment sources.

This lighting pass remains a study for human review. Its large dark limbs and authored sky opening retain an illustrated composition; it makes no claim of photorealism. Music, growth and site integration are later work.
