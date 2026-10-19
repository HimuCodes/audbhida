# Canopy photograph / Memory lighting study

19 October 2026. Separate review study on
`codex/memory-canopy-reference`, forked from `aa066c7` on
`codex/audbhida-canopy-art-direction` at Himu's request. The earlier flowering
canopy, public Memory page, musical engine and website integration are unchanged.

The current pass follows Himu's subsequent request: remove grain, strengthen
layered light and shade, add thin-leaf transmission, then increase the soft halo
around bright canopy gaps. The grain texture, random leaf speckle and Paper
control are removed. Shadows, Backlight and Halo can be compared separately.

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
3. An additional 1,008 source-side leaves sit completely outside the camera,
   above the pictured canopy. Their larger real silhouettes cast broader
   dappled pools onto the visible leaves and branches. They use the same wind
   deformation and shadow projection. Removing them with illumination disabled
   changes zero camera pixels; enabling light reveals their shadows. The
   original 106,936 canopy leaf placements and 23 traced limbs are retained.
4. A separate wood-only depth map prevents light from passing through opaque
   branches. A small additive RGBA8 field accumulates leaf optical depth in four
   source-height bands: 1.45–2.25, 2.25–3.4, 3.4–4.6 and 4.6–7. Each receiver
   integrates the bands above it, subtracting its own contribution in its band.
   Beer–Lambert attenuation reduces light through deeper stacks. This is a
   bounded four-band approximation; ordering within a band is interpolated and
   optical depth saturates at eight units per channel.
5. One shared thickness profile keeps fine blade margins transmissive and veins
   and leaf bases thicker. An authored 1.4 refractive index adjusts the internal
   optical path length, and green-biased absorption colors the transmitted
   sunlight. A forward backlight lobe supplies the thin-leaf scattering cue.
   Front reflection and backlit transport have separate weights. Wood receives
   surface light and stays opaque. These are illustrative thin-leaf transport
   approximations, with no full cross-surface BSSRDF/diffusion simulation or
   refractive background distortion. The absorption coefficients, thickness
   units and index are art parameters rather than measurements of a species.
6. A separate color target, quarter-resolution Gaussian luminance passes and
   OKLab tinting follow Memory's separation of light and finish. The tint
   palette/strength are adapted to this green canopy; they are not a claim of
   identical Memory grading parameters. The widened blur also carries a
   thresholded highlight field in its alpha channel. Warm bloom spreads from
   actual bright leaf/gap radiance. Resolved material coverage protects the
   dark wood core while allowing soft falloff at its outline; a highlight
   shoulder keeps pale leaf pools colored. This halo needs no extra targets.
   There is no grain composite or grain texture. MSAA resolves leaf edges before
   grading. No grass drawing or Fara leaf image is copied into this study.

The depth-dependent transmittance model is informed by
[Deep Shadow Maps](https://graphics.pixar.com/library/DeepShadows/paper.pdf).
The thin-material approximation follows the distinction between surface
reflection and internal transport discussed in
[GPU Gems, chapter 16](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-16-real-time-approximations-subsurface-scattering).
Neither reference is a claim that this four-band illustration implements its
complete scattering or visibility model.

The Shadows checkbox isolates projected visibility; surface shading remains.
Backlight switches the thin-leaf material response, and Halo isolates highlight bloom.
Breeze and Pause/Play are keyboard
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

The fixed seed creates 107,944 instanced leaves and 7,695 wood/twig paths;
the 23 large traced paths have fingerprint `62fb8b6f`. Geometry/instances use
11,544,192 logical buffer bytes. The backing width caps at 736 desktop / 560
compact, with 4× / 2× MSAA and 30 / 24 fps scheduling caps. Shadow maps and
all post-processing/MSAA targets are included in `stats.renderBytes`.
The two transport maps use 512² desktop / 256² compact and together add
2,097,152 / 524,288 bytes; paper allocation is zero.
These are logical byte estimates, excluding browser/GPU allocation overhead,
the default framebuffer, CPU generation arrays and decoded stills.
The GPU checks cover the maximum desktop backing size and compact DPR 3;
logical buffers plus targets stay below 64 MiB and 32 MiB respectively.

## Evidence

```sh
node experiments/memory-canopy-reference/verify.mjs
node experiments/memory-canopy-reference/verify-transmission.mjs
node experiments/memory-canopy-reference/capture-motion.mjs
```

These use the repository's existing Playwright, local Edge, and (for the silent
video) ffmpeg-static. Current captures/results are in `review/transmission-v1/`,
with the lifecycle suite in its `lifecycle/` subfolder. `review/reference-v1/`
is the archived grain-on `b2c391d` study. `verify.mjs` regenerates the canonical
fallback from the real live renderer.

The GPU suite checks exact fixed-state replay; identical zero-wind frames at
3.4 and 9.4 seconds; moving leaves and shadows; an isolated wood-only GPU replay
whose geometry and image stay fixed; hard/soft source differences; keyboard
controls; compact fit; reduced motion; simulated document visibility; real
IntersectionObserver suspension; context loss/restoration; disposal; no-JS and
unavailable-WebGL fallbacks; zero GL/page errors and no remote requests.

The transmission suite uses a visible receiver leaf behind one, two, three,
then four additional leaves. Mean diagnostic intensity decreases from about
105 to 34; increasing optical thickness also dims the result. Adding opaque
wood reduces the measured transmitted light to zero. It checks exact replay,
the above-camera shadow contribution, separate keyboard Backlight/Halo
controls, and zero grain allocation. Four trunk-core samples change zero RGB
values when Halo is toggled. Matched halo-on/off, transmission-on/off and the
old paper-on baseline captures support visual review.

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
The current short live sample, settings and observed render count are recorded
in `capture.json`; no physical-device or GPU-time claim follows from it.

Keep this branch as a separate comparison. No public integration, merge or
deployment is part of this study.
