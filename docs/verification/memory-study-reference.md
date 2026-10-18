# Memory Study / Garden reference

18 October 2026. Work on `codex/sunwashed-memory-study`.

Himu asked to replace the light-gradient treatment with the supplied
[Garden](https://farayan.me/garden) reference, keeping this in the memory slot
that previously held Afterimage. Audbhida stays on the latest v0.9.6 visuals.
The branch comparison against `codex/v0.9.6-clarity-depth` has no changes in
`src/lib/signal/`, `src/components/signal/`, or `src/pages/signal/`.

## Reference and attribution

- [Garden](https://farayan.me/garden), Farayan, February 2026. The supplied
  screenshots establish pencil grass, green canopy shadows, pale sunlit gaps,
  and uneven drawn edges. Garden names
  [Dappled light](https://farayan.me/dappled) as its source experiment.
- [Dappled light](https://farayan.me/dappled), Farayan, November 2024. Its
  development note describes Lindenmayer foliage and Drei's PCSS soft shadows.
  Live browser inspection confirms both references render with WebGL2. The
  delivered Garden scene configures a 2048² directional shadow map and
  SoftShadows with focus 0, 30 samples and size 15.
- [Drei SoftShadows](https://drei.docs.pmnd.rs/shaders/soft-shadows) documents
  PCSS shader injection and source-size/depth-focus controls. NVIDIA's
  [PCSS whitepaper](https://developer.download.nvidia.com/whitepapers/2008/PCSS_Integration.pdf)
  describes blocker search, penumbra estimation and filtering. The local
  renderer implements these operations for parallel sunlight in its own GLSL.
- The grass drawing is **Farayan's material**, reused following Himu's explicit
  request to copy the reference. The public study credits the artist and links
  both works. It is not represented as Himu's original drawing.
- Texture source: `https://farayan.me/_next/static/media/grass.56271692.webp`.
  The original 4000×3000 WebP was already held in the ignored reference captures.
  SHA-256: `f5ac770e8bc188ac46009e333ef70ee1f5891593ab47af52d5af53976f29ec67`.
- `public/images/memory-grass.webp` is a 1000×750 optimization, 283,146 bytes.
  SHA-256: `62113f1718194b32b7a83f63269630f2a4d29aae73f7ed277b4ea6c601e12edd`.
- `public/images/memory-study.webp` is the local renderer's canonical frame at
  time zero, 1000×746, 218,572 bytes. It is the no-JavaScript/failed-renderer
  fallback. SHA-256:
  `e89a6cda6f11a8b5f40076f1b6dc5494ec3756ea1c5f3eb2d2e45beedab419ed`.

The branch does not embed the remote website or copy its page text, navigation,
React/Three runtime, or branding. The animated canopy is a local WebGL2
reconstruction, not a claim of identical foliage topology or pixel output.

## Implementation

The study stays at `/lab/memory-study/`, with linked previews in Home and Lab.
The two Lab positions remain Audbhida first and Memory Study second. The
old mobile `.specimen-afterimage` selector now names `.specimen-memory`.

The earlier Canvas2D moving-composite implementation did not meet the requested
lighting mechanism. The current runtime uses a bracketed, parallel-rewritten
L-system and a 3D turtle to generate seven plants: 1,385 curved leaf meshes and
273 connected stem segments. Shared junctions receive identical vertex wind
deformation. Only their live geometry enters the sun's depth pass.

Each frame writes a 32-bit floating-point depth texture, 2048² on desktop and
1024² for compact views. The receiver shader searches blockers, estimates
penumbra width from leaf/receiver separation and solar angular radius, and
filters over a disk. Sharp near-leaf shadows and wider distant shadows emerge
from their depths. Pinhole light passes through the actual gaps. A second
receiver pass draws 18,000 pencil-grass blade instances (6,500 compact), bent
by wind and sampling the same depth texture at their own heights. The credited
drawing supplies the material and rough edges; lighting is computed live.

The green grass albedo remains fixed. Stronger, warmer direct illumination
brightens the exposed leaf gaps, while lower, cooler ambient illumination
deepens the shade. The live depth visibility drives both receiver passes;
there is no added glow or gradient. Same-time captures at 0, 8.5, 9.2, 10 and
11 seconds check the stronger highlights and retained bird-shadow passage.
Birds use a separate 27-triangle body/wing/tail mesh in the same sun depth pass.
Wing angles and seeded flight paths change the geometry, and PCSS softens their
shadows according to height. A 36-second window contains at most one short pass,
occasionally a pair staggered by .65 seconds. The first pass starts at scene
time 6 seconds; subsequent starts are seed-addressed. Offscreen, hidden-tab and
reduced-motion behavior comes from the same scene clock. Time zero has no bird.

The final buffer is capped at 1000×746, or 720 wide on narrow screens and 560
in previews. Caps are 30/24/18 fps respectively. The lazy bundle is about 15 kB
before gzip, 6.3 kB compressed; no React/Three dependency is added. Only the
tiny PRNG module is shared with Signal. Its runtime/audio modules are not
requested by the study. There is no new sound system or interactive control.

Reduced motion holds the canonical frame. Offscreen, hidden-tab and immersive
Audbhida states suspend the animation loop. Page restoration can resume the
same drawing. The canvas takes neither focus nor pointer/touch input. A
semantic image label and short caption describe the artwork.
Context loss reveals the print; restoration rebuilds GPU resources. Navigation
disposes programs, textures, framebuffers and buffers. A bfcache visit retains
its scene and resumes when visible.

`pnpm generate:memory-print` captures the real renderer synchronously at time
zero to regenerate the fallback. It needs the Playwright browser, or
`BROWSER_PATH` pointing to the local browser executable. It is a manual helper.

## Verification

`node scripts/verify.mjs` passes Astro check with no diagnostics, all 62 unit
tests, the production build, content/source checks and 530 local link/asset
checks across 31 pages. Musical event fingerprints remain unchanged.

`node scripts/verify-ui-v096.mjs` passes, checking Memory Study at all eight widths,
WebGL2/PCSS availability, ordinary animation, no Signal/audio download, hidden-tab
and Audbhida suspension, reduced-motion frame stability, the actual no-JS print,
failed-texture/unavailable-WebGL fallback, context loss/restoration and normal touch scrolling.
Screenshots are retained under ignored `.verification/v096/` and
`.verification/memory-webgl/`.

`pnpm test:memory` verifies the GPU light field independently of the artwork
texture. At 640×478, a zero-radius sun yields zero intermediate shadow pixels.
With the same canopy and sun direction, increasing height scale from .4 to 1.3
increases intermediate penumbra pixels from 86,790 to 160,807. Held wind
produces identical light fields at time 0 and time 4; enabled wind changes
112,617 pixels. Moving the sun changes 136,835 pixels. The WebGL error is zero.
Enabling the passing bird at the same time/lighting changes 4,000 light-field
pixels, verifying its real depth occlusion independently of the grass texture.
The diagnostics are in `.verification/memory-webgl/lighting.json` with light-only
images. This test is included in CI alongside the production UI checks.

The local browser is headless Microsoft Edge on Windows. Visual reconstruction
is for Himu's review; it is not pixel-identical to Farayan's running scene.
No publication, merge, or infrastructure change is part of this unit.

The tested WebGL device is ANGLE/D3D11 on AMD Radeon integrated graphics. A
five-second local sample recorded 150 desktop renders at 1000×746 and 120 narrow
renders at 519×387, matching the 30/24 fps caps. Render-interval p95 was 34.3/50.1
ms respectively; CPU command issue p95 was .2 ms. This is a brief desktop
headless sample, not a physical-phone or cross-browser performance claim.

`node scripts/verify-experience.mjs` passes desktop, mobile and reduced-motion
entry/return, same Canvas/garden, trusted audio, history and no-JS identity.
No audio engine changes were needed.
