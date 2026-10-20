# Audbhida: canopy light study

A standalone open-sky canopy using Memory's actual geometry-driven lighting, following [Himu's latest direction](../../docs/specs/audbhida-canopy-light-study.md). The current pass brings clustered botanical colour and softer wood to the accepted composition. Independent **Halo** and **Bloom** controls remain off by default. There is no grain or cloud shader.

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
| Near | 24–55 image pixels | 1.5–2.25 |
| Middle | 12–27 image pixels | 2.5–3.4 |
| Far | 6–13 image pixels | 3.5–5.9 |

Lengths refer to the 1100 × 800 authored image plane, not CSS screen pixels. Root placement uses uneven spatial density fields and separate middle/distant backbones. Exact parent anchors and curved thin connectors keep shoots attached. Distant connectors taper to a fraction of a pixel instead of drawing a dark wireframe across the sky.

Canonical seed `73F2` contains **12,655 leaves**: 842 near, 3,845 middle, 7,817 far and 151 offscreen source leaves. The six review seeds contain 12,655–13,488 leaves. Generation has a hard cap of 22,000. The source leaves sit outside the camera footprint but cast shadows onto visible receivers; they are not painted shadow textures.

Leaf instances store root position, angle, size, tilt, fold, phase, RGB, wind weight, blade width and asymmetric shape variation in 14 floats. The renderer submits a 16-point outline with a center fan, 48 vertices per instance/pass. Normals account for the folded surface; the visible camera side faces away from the sun so thin-leaf backlighting can contribute. Two or three restrained material planes sit beneath the real lighting; distant material receives a small cool attenuation.

Jade, fern, fresh green, lime, sage, copper, coral, blush and peach share one scene. A seeded spatial hash selects a family per spray, while a smooth 8–12% colour gradient varies leaves within that group without consuming geometry randomness. Canonical shares are 53.2% green, 13.4% lime, 9.1% sage and 24.4% warm families, reflecting Himu's later request for stronger multicoloured foliage. Primary wood is olive-brown, secondary wood greener, and fine shoots lighter and lower contrast. All wood remains opaque to the lighting system.

Across all six seeds, the scaffold and every non-colour wood/leaf attribute remain identical to `7be7d94`. Actual depth-tested sky coverage for `73F2` is **46.28%**, unchanged from the accepted composition; the brief's rough 55–65% sky estimate was higher than the existing scene. This material pass does not increase coverage or fill the central aperture.

## Light and optional optics

The renderer adapts the native WebGL2 depth/shadow, optical-depth and thin-leaf techniques in `experiments/memory-canopy-reference/renderer.js`, themselves informed by the independently preserved public Memory renderer. That study credits Fara Yan's [Dappled light](https://farayan.me/dappled) and [Garden](https://farayan.me/garden). This study copies none of Fara's plant images or artwork.

- Actual geometry writes a directional depth map. Percentage-closer soft shadows use blocker/receiver separation to control penumbra width.
- A separate opaque depth map stops leaf transmission behind wood.
- Four optical-depth bands approximate attenuation through overlapping leaves. Fine blade margins are thinner than the vein/base. Intervening canopy retains the green absorption approximation; each visible leaf selects green, copper, blush or gold absorption from its pigment, keeping warm backlit leaves from turning muddy green.
- Leaf and branch surface light, a modest sky ambient contribution, restrained chroma and tone mapping establish contrast.
- With both effects off, the finish reproduces the current botanical print exactly. The previous green look remains preserved in the earlier review folders and `7be7d94`.
- Optional bright extraction accepts illuminated leaves only. Scene alpha tags sky as 0.5, wood as 0 and leaves as 1; the final output remains opaque. The brighter blue sky can receive nearby leaf glow but cannot originate it. Bloom uses a narrow blur; Halo uses a wider blur with a warm tint. Both protect opaque wood interiors and bypass all diagnostic views.
- Five quarter-resolution RGBA8 targets supply extraction and two separable blur pairs. Targets start at 1 × 1, resize when enabled and remain accounted for after toggling off. Default strengths are 0.28 Bloom and 0.32 Halo; there is no continuous animation.

These are bounded artistic approximations, not a full BSSRDF, volumetric diffusion model or refractive distortion. Shadows change visible leaf colour; transmission does not lower the leaf geometry's alpha to make transparent stickers. Local grading changes colour without spreading light into neighbouring pixels.

## Bounds and lifecycle

Desktop backing width is capped at 1000 pixels, compact at 640, with device scale caps 1.75/1.5 and 4×/2× MSAA. Desktop shadows use 2048² depth, compact 1024²; optical and opaque maps use 512²/256². Every colour, MSAA, depth and transport allocation contributes to the renderer's resource estimate.

Canonical geometry arrays occupy 12,709,448 logical bytes. Canonical desktop geometry plus targets occupy 58,665,816 bytes with both effects enabled at 1000 × 727 backing resolution, including 910,000 bytes for optional optics. Compact estimates are checked at DPR 3 as well as the ordinary mobile capture. Logical totals remain below the review budgets of 64 MiB desktop and 32 MiB compact; these estimates exclude driver overhead, the browser's default framebuffer, CPU construction arrays and decoded fallback PNGs. Static desktop/headless evidence is not a physical-phone frame-rate measurement.

There is no continuous render scheduling. Hidden/offscreen updates defer until visible, reduced motion uses the same still, seed changes dispose the previous GPU resources, and context loss reveals the canonical print. Restoration rebuilds the same seed and material options. Disposal releases owned WebGL resources. No-JavaScript and unavailable-WebGL states retain the print.

## Evidence

Current botanical material pass:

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

The scripts use the existing Playwright package and installed Edge on Windows; `BROWSER_PATH` overrides the executable. New captures and checks write only to `review/botanical-v1/`; capture also updates the current fallback print. Both earlier review folders remain unchanged. Captures cover desktop 1440 × 1080 and mobile 390 × 844 at device scale 1. Browser verification checks fixed-state replay, six seeds, preserved geometry/coverage, palette diversity, light/transmission differences, stacked-leaf attenuation, opaque blocking, independent optics, a sky-only glow fixture, resource caps, hidden/offscreen defer, keyboard use, reduced motion, fallback, context restoration, disposal and the 200 recorded baseline source hashes.

The preserved baseline required-poster browser run passed **26/26 checks**. The canonical print matched all 727,000 pixels of the live render. All six seeds passed actual scaffold/leaf attachment and off-frustum source-silhouette checks; all 200 baseline hashes matched. The optical fixture dimmed successively through one to four additional leaf layers and measured zero transmitted light behind opaque wood. Current optional-effects results are recorded separately above.

The preserved optional-effects run passed **34/34 checks**. The botanical pass passes **37/37 checks**, including identical non-colour geometry across six seeds, current-poster pixel matching, stacked-leaf attenuation and zero glow generated by sky alone. Astro check reports zero errors/warnings and the 31-page build passes; informational hints remain in experiment sources. Both effects active use 58,665,816 logical GPU bytes on desktop and 23,754,440 at the compact DPR 3 cap. These allocations are unchanged by the material pass.

This lighting pass remains a study for human review. Its large dark limbs and authored sky opening retain an illustrated composition; it makes no claim of photorealism. Music, growth and site integration are later work.
