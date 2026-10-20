# Audbhida: canopy light study

A standalone open-sky canopy using Memory's geometry-driven lighting, following [Himu's direction](../../docs/specs/audbhida-canopy-light-study.md). The sunlight pass extends the approved `9ed2067` still with attached wind, a fixed upper-right sun, occluded rays and faint lens flare. New effects remain off by default. There is no grain or cloud shader.

Run from the repository root:

```powershell
node experiments/audbhida-canopy-light/serve.mjs
```

Open [the approved still](http://127.0.0.1:4404/) or [the sunlight preview](http://127.0.0.1:4404/?sun=1&rays=1&lensFlare=1&halo=1&bloom=1&wind=0.35). Compare Shadows, Transmission, Sun, Rays, Lens flare, Halo and Bloom independently. Wind strength, Pause/Resume and Gust control the same renderer. Selections persist in the URL through seed changes and refresh; pausing records the held time and strength. Everything is silent. Music, growth and public-site integration remain later work.

## Sunlight and attached wind

The wood and leaf geometry buffers remain byte-identical to `9ed2067` for all six review seeds. Separate Uint16 attachment maps associate vertices and instances with a parent-first motion graph. Major limbs/backbones stay fixed; small shoots rotate around their roots. A reused RGBA32F pose texture supplies the same transforms to visible geometry, soft shadows, leaf transport and the camera mask. Leaf flutter is zero at the blade base and modifies surface normals consistently. Wind zero explicitly bypasses deformation and restores the approved poster exactly.

The fixed sun is at bottom-left UV **(0.802, 0.849)**, radius **0.012 of canvas width**. The visible core is evaluated at full resolution with a one-pixel antialiasing width. A separate quarter-resolution source feeds solar bloom. A half-resolution RGBA8 camera mask with 2× MSAA accumulates coloured leaf transmission in RGB and clear gaps in alpha; all wood multiplies both to zero. No depth buffer is needed for this order-independent transmission product toward an infinitely distant source.

A 32-tap source aperture reduction gates 24-sample radial gap shafts, eight soft aperture streaks, broad source glare and two faint mint/peach ghosts opposite the sun across the image centre. Complete opaque coverage removes their energy. The mask is rebuilt from the current pose; there is no temporal optical history. Leaf-highlight extraction remains separate, so ordinary blue sky does not originate bloom. Dark wood cores retain their material contrast.

The approach is informed by the observed light behaviour in Fara Yan's [Touch of sun](https://farayan.me/touch) and the primary [GPU Gems screen-space scattering reference](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process). This is our own screen-space approximation; it does not reproduce Fara's unpublished implementation or simulate full volumetric scattering/refraction.

The preview uses wind **0.35**. Changes ease over **350 ms** of active time; Gust peaks at **0.75** and returns over one second. Animation draws at most 30 FPS. Pause holds the visible pose; hidden/offscreen/context-lost time does not accumulate. Reduced motion uses static light with wind zero. The ordinary still schedules no continuing animation. All owned GPU resources and listeners are disposed.

| Backing canvas | Sun + pose + attachment additions | Total logical GPU bytes | Limit |
| --- | ---: | ---: | ---: |
| Desktop 1000 × 727 | 3,542,010 (3.38 MiB) | 57,440,162 (54.78 MiB) | 64 MiB |
| Compact 640 × 465 | 1,610,010 (1.54 MiB) | 20,596,786 (19.64 MiB) | 32 MiB |

Both additions are below the requested 4/2 MiB targets. These are allocation estimates, excluding browser/driver overhead. Headless Edge results do not establish physical-phone frame rate.

New evidence lives only in [review/sun-v1](review/sun-v1/): [effect comparisons](review/sun-v1/effects-comparison.png), [six desktop seeds](review/sun-v1/six-seeds-desktop.png), [six mobile seeds](review/sun-v1/six-seeds-mobile.png), [three paused breeze poses](review/sun-v1/breeze-poses.png), [three-second breeze recording](review/sun-v1/breeze.mp4), [capture metadata](review/sun-v1/capture.json), [retained checks](review/sun-v1/checks.json), [wind checks](review/sun-v1/checks-wind.json), [complete sunlight verification](review/sun-v1/checks-all.json), and [independent visual review](review/sun-v1/visual-review.md). The existing 39 checks and unchanged fallback poster are retained. Earlier comparisons below remain preserved.

```powershell
$env:HYBRID_REQUIRE_POSTER = '1'
node experiments/audbhida-canopy-light/verify.mjs
$env:SUN_VERIFY_PHASE = 'all'
node experiments/audbhida-canopy-light/verify-sun.mjs
node experiments/audbhida-canopy-light/capture-sun.mjs
```

The capture script writes only new sunlight evidence and never changes `poster.png`. The historical `capture.mjs` below recreates the earlier hierarchy pass; do not run it for sunlight evidence.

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
- Five quarter-resolution RGBA8 targets supply leaf extraction and two separable blur pairs. Targets start at 1 × 1, resize when enabled and remain accounted for after toggling off. Default leaf strengths are 0.28 Bloom and 0.32 Halo.

These are bounded artistic approximations, not a full BSSRDF, volumetric diffusion model or refractive distortion. Shadows change visible leaf colour; transmission does not lower the leaf geometry's alpha to make transparent stickers. Local grading changes colour without spreading light into neighbouring pixels.

## Bounds and lifecycle

Desktop backing width is capped at 1000 pixels, compact at 640, with device scale caps 1.75/1.5 and 4×/2× MSAA. Desktop shadows use 2048² depth, compact 1024²; optical and opaque maps use 512²/256². Every colour, MSAA, depth and transport allocation contributes to the renderer's resource estimate.

Canonical geometry arrays occupy 7,941,784 logical bytes. Before the sunlight pass, canonical desktop geometry plus targets occupied 53,898,152 bytes with both leaf effects enabled at 1000 × 727 backing resolution, including 910,000 bytes for optional optics. Current totals, including attached wind and solar targets, are in the table above. Compact limits are checked at DPR 3 as well as the ordinary mobile capture. Estimates exclude driver overhead, the browser's default framebuffer, CPU construction arrays and decoded fallback PNGs.

Render scheduling runs only for active wind, easing or gusts. Hidden/offscreen updates defer until visible, seed changes dispose previous GPU resources, and context loss reveals the canonical print. Restoration rebuilds the same seed, held time and material options. No-JavaScript and unavailable-WebGL states retain the unchanged print.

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
