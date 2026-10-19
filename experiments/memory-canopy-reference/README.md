# Canopy photograph / Memory lighting study

19 October 2026. Separate review study on
`codex/memory-canopy-reference`, forked from `aa066c7` on
`codex/audbhida-canopy-art-direction` at Himu's request. The earlier flowering
canopy, public Memory page, musical engine and website integration are unchanged.

Run from the repository root:

```sh
node experiments/memory-canopy-reference/serve.mjs
```

Open <http://127.0.0.1:4398/>. This experiment uses native ES modules and needs
the local server. It installs no dependency and belongs to no public route.

## What is reconstructed

Himu supplied the 736×1308 upward-looking tree photograph in this folder as
`reference.png`. Its left S-shaped trunk, central rising bough, lower crooked
bough, major forks and portrait framing are traced in image coordinates in
`geometry.js`. The large wood is a fixed rounded mesh with branch-relative
bark coordinates. Fine twigs and compound leaf sprays are generated from a
fixed seed around that scaffold and in three receding depth layers.

The photograph is available as a comparison link; it is not a background,
animated displacement map or albedo texture in the live renderer. The source
photographer is not identified by the supplied attachment. This is a study
from the user's reference, not a claim of original reference photography.
Reference SHA-256:
`e94ce4546a962cb178aa74fb1396935e6e3cc1a5c428671a437690b1943c912c`.

This is a geometric, illustrated reconstruction, not pixel-identical to the
photograph. The large branch hierarchy follows it closely. Small twig/leaf
positions, depth, bark relief and illumination are authored approximations;
the photographic foliage has more irregular clumps and finer natural material
variation. Those remain visible fidelity differences for art feedback.

## Memory's method, adapted to the upward view

The technical sources are our existing
[`src/lib/memory/renderer.ts`](../../src/lib/memory/renderer.ts),
[`shaders.ts`](../../src/lib/memory/shaders.ts) and
[Memory verification record](../../docs/verification/memory-study-reference.md).
That study credits Fara Yan's [Garden](https://farayan.me/garden) and
[Dappled light](https://farayan.me/dappled).

The live renderer retains the causal method rather than reversing Memory's
ground camera. World XY is the photograph plane, positive Z recedes from the
viewer toward the source. Visible receivers are the actual branches and leaves.
There is no ground/grass plane or invalid upward camera/ground intersection.

1. The same position-based wind function used by both passes deforms the leaf
   geometry. Its sinusoidal frequencies and amplitudes derive from Memory's
   shared deformation, mapped to the new axes. Neighboring sprays use close
   layer phases. Leaf bases and all wood remain fixed; only the leaf tips flex.
   Zero wind gives exactly the same image at different times.
2. The actual moving geometry writes a 32-bit floating-point directional depth
   map, 2048² desktop / 1024² compact. PCSS performs 16 blocker searches and
   24 finite-source visibility samples with blocker/receiver separation.
   This is projected light visibility, not a painted dapple overlay.
3. The camera renders the same geometry with that visibility, warm/cool leaf
   shading, a small wrapped fill on wood, and restrained bark/vein marks. The
   two-sided leaf response is an illustration approximation, not physical SSS.
   Rounded leaf fans are instanced rather than uploading every leaf vertex.
4. A separate color target, quarter-resolution Gaussian luminance passes and
   OKLab tinting follow Memory's separation of light and finish. The tint
   palette/strength are adapted to this green canopy; they are not a claim of
   identical Memory grading parameters. The finish uses original fixed R8 grain
   and restrained desaturation. No grass drawing or Fara leaf image is copied
   into this study. MSAA resolves the small leaf edges before grading.

The Shadows checkbox isolates projected visibility; surface shading remains.
Paper independently toggles the finish. Breeze and Pause/Play are keyboard
controls. The scene is silent, has no sound engine, and uses no cloud shader,
particle sparkle field, visible sun orb or procedural-music integration.

## Lifecycle and bounds

The presentation time advances only while active. Pause, hidden documents,
offscreen artwork and reduced motion stop the render loop without catch-up.
Reduced motion holds a still and permits discrete control updates. Context
loss reveals the canonical print; restoration rebuilds GPU resources at the
held state. Resize reallocates fixed targets only when dimensions change.
Navigation disposes owned programs, buffers, textures, framebuffers and
renderbuffers. The still works without JavaScript or WebGL2.

The fixed seed creates 106,936 instanced leaves and 7,623 wood/twig paths;
the 23 large traced paths have fingerprint `62fb8b6f`. Geometry/instances use
11,468,160 logical buffer bytes. The backing width caps at 736 desktop / 560
compact, with 4× / 2× MSAA and 30 / 24 fps scheduling caps. Shadow maps and
all post-processing/MSAA targets are included in `stats.renderBytes`.
These are logical byte estimates, excluding browser/GPU allocation overhead,
the default framebuffer, CPU generation arrays and decoded stills.
The GPU checks cover the maximum desktop backing size and compact DPR 3;
logical buffers plus targets stay below 64 MiB and 32 MiB respectively.

## Evidence

```sh
node experiments/memory-canopy-reference/verify.mjs
node experiments/memory-canopy-reference/capture-motion.mjs
```

Both use the repository's existing Playwright, local Edge, and (for the silent
video) ffmpeg-static. Captures and results are in `review/reference-v1/`.
`verify.mjs` regenerates the canonical fallback from the real live renderer.

The GPU suite checks exact fixed-state replay; identical zero-wind frames at
3.4 and 9.4 seconds; moving leaves and shadows; an isolated wood-only GPU replay
whose geometry and image stay fixed; hard/soft source differences; keyboard
controls; compact fit; reduced motion; simulated document visibility; real
IntersectionObserver suspension; context loss/restoration; disposal; no-JS and
unavailable-WebGL fallbacks; zero GL/page errors and no remote requests.

An independent aperture fixture places four real opaque panels around a hole,
behind a visible receiver. Raising them from Z=1 to Z=3 increases the projected
finite-source light patch's RMS radius from about 6.10 to 18.89 pixels, while
its centroid stays within one pixel of the expected projection. This checks
the new axis convention and separation-dependent penumbra directly.

`breeze.mp4` is four seconds sampled at 24 fixed frames per second, time 3.4
onward, wind .7. It demonstrates fixed branches with moving leaves/shadows;
offline capture is not a real-time benchmark. `capture.json` separately records
a short headless desktop live sample. Viewport emulation does not establish
physical-phone, GPU-time or thermal performance.
The four-second headless Edge sample at 1440×1080, DPR 1 recorded 121 renders
over about 4.02 seconds (about 30.13 Hz), consistent with the desktop scheduling cap.

Keep this branch as a separate comparison. No public integration, merge or
deployment is part of this study.
