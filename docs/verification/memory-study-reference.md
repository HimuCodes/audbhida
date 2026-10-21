# Memory Study / Garden reconstruction

18 October 2026. Work on `codex/sunwashed-memory-study`.

Himu requested a faithful local recreation of Fara Yan's Garden, with the
hand-drawn finish, 20% lower saturation, and the previously requested sparse
bird shadows. This replaces the rejected smooth-surface experiment. The work
stays in the former Afterimage slot; Audbhida stays on the latest v0.9.6 visuals.

## Reference, source and attribution

- [Garden](https://farayan.me/garden), Fara Yan, February 2026: live foliage
  lighting, post-processing colour grades, pencil grass and paper edges.
- [Dappled light](https://farayan.me/dappled), Fara Yan, November 2024: Lindenmayer
  foliage and percentage-closer soft shadows. Garden names it as its source.
- The public study names **Fara Yan** and links her home, Garden and Dappled
  light. The drawing and leaf silhouettes are explicitly attributed to her.
  The work is presented as a local adaptation, not Himu's original artwork.
- The reference's delivered scene parameters and procedural branch, leaf and
  perceptual-grading behavior informed this local TypeScript/GLSL port. No
  React, Three, Next runtime, remote iframe, page navigation or artist's prose
  is embedded. Its source scene uses three distinct plant configurations,
  a 2048-square directional shadow map and Drei SoftShadows focus 0, samples
  30, size 15. The local PCSS uses an angular source radius in its own units;
  the numerical source size is not interchangeable with Drei's `size`.
- [Drei SoftShadows](https://drei.docs.pmnd.rs/shaders/soft-shadows) documents the
  source-size/sample/depth-focus controls. NVIDIA's
  [PCSS whitepaper](https://developer.download.nvidia.com/whitepapers/2008/PCSS_Integration.pdf)
  explains blocker search, separation-dependent penumbrae and disk filtering.

Assets, requested for reuse by Himu:

| Local file | Source | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `public/images/memory-grass.webp` | `https://farayan.me/_next/static/media/grass.56271692.webp`, optimized to 1000×750 | 283146 | `62113f1718194b32b7a83f63269630f2a4d29aae73f7ed277b4ea6c601e12edd` |
| `public/images/memory-leaf.png` | `https://farayan.me/garden/leaves/leaf.png` | 1401 | `acff2ba020b2e6400718e0c98b35d3591ddc90f4ce0a607646ab82a5a10d5a85` |
| `public/images/memory-leaves.png` | `https://farayan.me/garden/leaves/leaves2.png` | 108543 | `0720f1c3f03720b0ce916674d4e01da52f9882ce0a3e30af1b09632ad183d193` |
| `public/images/memory-study.webp` | This renderer's canonical time-zero frame, 1000×746 | 235516 | `40d277e8125c791f5f985bf022c7fe265500e41b693a169bdfe009b43ea9a6a0` |

The original 4000×3000 grass drawing remains in ignored reference captures:
SHA-256 `f5ac770e8bc188ac46009e333ef70ee1f5891593ab47af52d5af53976f29ec67`.

## Scene and rendering stages

`scene.ts` records the reference camera eye `[1.03,34.83,1.51]`, target
`[2.31,2.46,.87]`, vertical FOV 23 degrees and sun `[-5,42,-42]`. World
coordinates are scaled uniformly by .14. Receiver positions come from camera
rays intersecting the ground, preserving the reference's view orientation.
The ground intersection is evaluated per fragment: linearly interpolating
three perspective-ray intersections shifts the ground away from the actual
camera projection and misregisters it with blade receivers. The aperture's
point-source footprint locks down this alignment in the GPU suite.

Three bounded parametric L-system productions generate curved connected stems,
golden-angle child branches, curved twigs, whorled/alternating leaves, tropism
and light-facing leaf adjustments. They follow the reference's fine, middle
and broad foliage configurations. The canonical seed generates 1,576 leaf
cards and 399 branch/twig stems: 43,280 triangles, 5,193,600 vertex bytes.
Each vertex includes silhouette UVs and a mask selector. The depth pass
samples the two original masks and discards transparent openings; stems are
solid. Continuous position-based wind preserves shared junctions.

Each frame runs these separate stages:

1. Wind-deformed foliage and passing birds write a 32-bit floating-point sun
   depth texture, 2048×2048 on desktop and 1024×1024 for compact views.
2. PCSS blocker search and penumbra filtering compute the receiver's direct
   visibility, using caster/receiver separation and a finite solar disk.
   The ground and 18,000 grass instances (6,500 compact) share that depth map.
3. Linear receiver colour is stored in a separate render target. Two small
   quarter-resolution Gaussian passes provide regional luminance for grading.
   These blurred values guide colour strength, not shadow-edge geometry.
4. The reference's shadow/midtone/highlight tint stops (`#272757`, `#FF2828`,
   `#FF2828`), strengths `[.4,.3,3]`, balance .6 and overall strength .2 are
   blended perceptually in OKLab, with luminance matching. The final pass
   screen-composites the actual pencil drawing, caps the paper colour and
   applies the requested .8 saturation once, preserving display luma.

The source's layout varies on reload. The local seed fixes a reproducible
layout and scene clock; this is not a pixel-identity claim for an arbitrary
source frame. The final image and the light-only view are assessed separately.
Global contrast and coverage measurements remain diagnostics, not artistic
pass/fail thresholds.

Birds remain separate 27-triangle wing-animated depth casters. Their seeded
36-second windows allow one short pass, occasionally a staggered pair. The
first starts at scene time 6 seconds; time zero is bird-free. They share the
same paused clock and PCSS as the foliage. No butterfly feature was added.

## Integration and lifecycle

The route remains `/lab/memory-study/`, with Home and Lab previews. The artwork
is passive, silent, unfocusable and does not consume pointer/touch input.
It loads no Signal or audio runtime; only the tiny seeded PRNG is shared.
The existing renderer/controller interface and public layout are retained.
Inspection modes and the aperture fixture are available to verification scripts
only; they add no public UI.

The final buffer stays capped at 1000×746, 720 wide on narrow screens and 560
in previews. Caps remain 30/24/18 fps respectively. Reduced motion holds time
zero. Hidden/offscreen/immersive Audbhida states stop rendering. Context loss
reveals the print; restoration rebuilds resources. Navigation disposes all GPU
objects; bfcache restoration retains and resumes the scene. Resize reallocates
colour targets only when their dimensions change.
The lazy runtime is 22.05 kB before gzip, 9.04 kB compressed. A five-second
headless Edge/AMD Radeon sample recorded 151 desktop and 120 narrow renders,
matching the 30/24 fps caps. Render-interval p95 was 33.9/50.3 ms and CPU
command issue p95 .3 ms. This is not a physical-phone performance claim.

`node scripts/generate-memory-print.mjs` regenerates the no-JS/unavailable-WebGL
fallback synchronously from the real renderer, using the configured browser.

## Verification

The GPU suite checks hard/soft occlusion, depth-dependent penumbrae, held light,
wind, sun projection and real bird depth occlusion. With the canonical scene
at 640×478, the hard source has zero intermediate pixels. Raising the canopy
from .4 to 1.3 increases intermediate pixels from 29,511 to 39,499. Held wind
changes zero pixels; wind changes 19,763, sun projection 54,517, and the bird
4,028. WebGL reports no errors.

A small-aperture fixture uses actual opaque panels with a physical opening.
At the same source radius, increasing its height from .5 to 2 grows the
projected-light RMS radius from 4.15 to 13.85 pixels, with lit area growing
from 171 to 937 pixels. Peak visibility falls from .471 to .063; integrated
visibility stays approximately 30 pixel units. The point-source footprint
has RMS radius 2.37 pixels, centred on the expected camera projection.
This verifies a projected
finite-source light patch, not a painted circle or global blur.

Fixed-time final captures cover 0, 4 and 9.2 seconds at desktop 1000×746 and
compact 519×387, separately retaining graded light and finished pencil views.
Both renderers and actual desktop/mobile pages reported no GL/page errors.
The page captures show the visible Fara Yan attribution. Artifacts and GPU
reports are in ignored `.verification/memory-webgl/`.

`node scripts/verify.mjs` passes Astro check with no errors, warnings or hints,
all 63 unit tests, the production build, preserved-writing/source checks, and
530 local links/assets across 31 pages. Musical fingerprints are unchanged.
The production UI suite covers eight widths, live/held motion, no Signal/audio
download, no-JS and failed-texture/unavailable-WebGL fallback, GPU context
loss/restoration, immersive suspension and normal touch scrolling.
No publication, merge or infrastructure change belongs to this unit.
