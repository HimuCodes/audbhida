# Sunlight verification

The standalone study extends approved commit `9ed2067`. No public page, musical engine, Memory implementation, earlier comparison folder or fallback print changes in this pass.

## Automated results

| Verification | Result |
| --- | --- |
| Retained browser suite, required poster | 39/39 passed |
| Wind, sunlight and controller suite | 42/42 passed |
| Astro check | 0 errors, 0 warnings, 25 existing informational hints |
| Astro production build | 31 pages built |
| Recorded baseline source hashes | 200/200 unchanged |

The retained suite verifies the unchanged no-JavaScript/WebGL fallback and exact poster pixels, material controls, optical transport, fine-wood shadows, six-seed structure, keyboard controls, context restoration and disposal. The sunlight suite adds exact pose replay, parent/leaf-root attachment, independent solar controls, source-only ordinary/fine-wood occlusion, clear-sky aperture streaks, selected-state and paused-pose refresh, hidden/offscreen held images, easing, gusts, reduced motion, capped rendering and allocation limits. Complete opaque source coverage changes **zero** finish pixels in the adjacent clear sky. A fresh posed render is pixel-identical to its repeat; paused seed changes are also checked through compositor screenshots before any explicit redraw.

The sun edge uses an explicit one-pixel antialiasing width at each pass resolution. This avoids undefined derivative behaviour at material boundaries. Solar inspection restores the canonical visibility texture and GL bindings after a requested read; the animation loop never reads GPU pixels back to the CPU.

## Allocations

Canonical desktop 1000 × 727: **57,440,162 logical GPU bytes**, including **3,542,010 bytes** added for solar targets, motion IDs and the pose texture. Canonical compact 640 × 465 at DPR 3: **20,596,786 bytes**, including **1,610,010 bytes** added. These are below the 64/32 MiB totals and 4/2 MiB addition targets. MSAA storage statistics use the actual renderbuffer sample count; Edge allocated the requested two samples for the solar mask. Estimates exclude browser and driver overhead.

## Visual evidence

Six seeds appear at desktop and mobile sizes, with separate sun, rays, bloom and halo comparisons. Three held breeze poses accompany a silent three-second, 30 FPS fixed-time replay recording. The recording demonstrates the deterministic rendered movement; it is not a real-time performance benchmark. See [capture metadata](capture.json), [complete checks](checks-all.json), [retained checks](checks.json) and [independent visual review](visual-review.md).

Run from the repository root with the preview on port 4404:

```powershell
$env:HYBRID_REQUIRE_POSTER = '1'
node experiments/audbhida-canopy-light/verify.mjs
$env:SUN_VERIFY_PHASE = 'all'
node experiments/audbhida-canopy-light/verify-sun.mjs
node experiments/audbhida-canopy-light/capture-sun.mjs
node node_modules/astro/astro.js check
node node_modules/astro/astro.js build
```

The native WebGL2 screen-space optics remain a stylized approximation. Headless Edge checks and captures do not establish physical-phone frame rate or identical rendering across GPU vendors.
