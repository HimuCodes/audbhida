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
  development note describes Lindenmayer foliage and soft shadows.
- The grass drawing is **Farayan's material**, reused following Himu's explicit
  request to copy the reference. The public study credits the artist and links
  both works. It is not represented as Himu's original drawing.
- Texture source: `https://farayan.me/_next/static/media/grass.56271692.webp`.
  The original 4000×3000 WebP was already held in the ignored reference captures.
  SHA-256: `f5ac770e8bc188ac46009e333ef70ee1f5891593ab47af52d5af53976f29ec67`.
- `public/images/memory-grass.webp` is a 1000×750 optimization, 283,146 bytes.
  SHA-256: `62113f1718194b32b7a83f63269630f2a4d29aae73f7ed277b4ea6c601e12edd`.
- `public/images/memory-study.webp` is the local renderer's canonical frame at
  time zero, 1000×746, 241,448 bytes. It is the no-JavaScript/failed-renderer
  fallback. SHA-256:
  `678868f104995f981b20c2c3312febab44bc05ea8b6a21a9bcc4057070cbd9cb`.

The branch does not embed the remote website or copy its page text, navigation,
React/Three runtime, or branding. The animated canopy is a local Canvas2D
reconstruction, not a claim of identical foliage topology or pixel output.

## Implementation

The study stays at `/lab/memory-study/`, with linked previews in Home and Lab.
The two Lab positions remain Audbhida first and Memory Study second. The
old mobile `.specimen-afterimage` selector now names `.specimen-memory`.

Three seed-addressed, connected canopy drawings are blurred once and cached.
A 500×373 light map composites their slow sway beneath the screened pencil
texture. The final drawing is capped at 1000×746 and 20 paints per second.
No gradient pool, sky, WebGL, separate sound system, or interactive control is
added. Only the tiny PRNG module is shared with Signal; its runtime and audio
modules are not requested by the study page.

Reduced motion holds the canonical frame. Offscreen, hidden-tab and immersive
Audbhida states suspend the animation loop. Page restoration can resume the
same drawing. The canvas takes neither focus nor pointer/touch input. A
semantic image label and short caption describe the artwork.

## Verification

`node scripts/verify.mjs` passes Astro check with no diagnostics, all 58 unit
tests, the production build, content/source checks and 530 local link/asset
checks across 31 pages. Musical event fingerprints remain unchanged.

`node scripts/verify-ui-v096.mjs` passes, including Memory Study at all eight widths,
Canvas2D availability, ordinary animation, no Signal/audio download, hidden-tab
and Audbhida suspension, reduced-motion frame stability, the actual no-JS print,
failed-texture fallback and normal touch scrolling. Screenshots are retained
under ignored `.verification/v096/` and `.verification/memory-reference/`.

The local browser is headless Microsoft Edge on Windows. Visual reconstruction
is for Himu's review; it is not pixel-identical to Farayan's running scene.
No publication, merge, or infrastructure change is part of this unit.

`node scripts/verify-experience.mjs` passes desktop, mobile and reduced-motion
entry/return, same Canvas/garden, trusted audio, history and no-JS identity.
No audio engine changes were needed.
