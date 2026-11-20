# Lab presentation review

20 November 2026. Branch codex/lab-presentation, based on the complete flower
work in PR #26 (which includes the accepted hybrid Resonance in #27).

The five studies keep their own materials inside consistent 4:3 preview frames.
Actual generated captures replace the generic fern/plate stills and old garden
poster on this shelf. Captions name the captured state; open-study actions and
full-document entry are consistent. The index is static and silent, including
without JavaScript. It does not instantiate study canvases or audio contexts.

Preview provenance:
- Audbhida: actual seed73F2 180-second real-score capture from Phase 2,
  resized to 900x675 WebP through browser Canvas.
- Sunprint: current Renderer/Exposure and botanical atlas; four specimens,
  23 seconds in place, then the fern moved for five more seconds. Stored dose
  is developed, not reconstructed from the final arrangement. 768x1024 WebP.
- Resonance: actual PlateRenderer and seeded Sand model; 7,000 grains,
  180 fixed steps at 510Hz and .65 excitation. 900-square WebP.
- Memory: existing real postcard and 640/1000 responsive assets; original Fara
  attribution and personal context remain on the study page.
- Inside Audbhida: existing genuine seed4C2A wide/compact responsive prints.

The three new WebP assets total 158,070 bytes. Reproduce them with
scripts/capture-lab-previews.mjs against a development origin. No UI controls
or externally fetched artwork are baked into the new captures.

Connections follow real relationships: light/memory between Memory and
Sunprint, botanical form between Sunprint and Audbhida, shared musical events
between the garden and its instrument, and procedural music/recordings through
Sound. Home retains its two specimens and links to the complete Lab. Audbhida's
info panel links to its instrument and existing Auralis lineage.

Checks:
- All 176 model tests pass. Repository type/check, production build and static
  integrity pass: 40 pages, 884 local links/assets.
- Production Lab presentation checks pass desktop/mobile: real images decode,
  shared aspect ratio, correct responsive music-box image, consistent actions,
  keyboard focus, zero shelf canvases/audio contexts, related-page navigation,
  no horizontal overflow, reduced motion and no-JS.
- Production site smoke passes homepage/layout, sound consent, Audbhida,
  Memory lifecycle, mobile and no-JS. Memory expansion tests now use their
  retained homepage source; the Lab's normal page entry has its own checks.
- Screenshots were visually reviewed in the same Chromium browser. The first
  action is intentionally keyboard-focused in these verification captures.

![Desktop Lab shelf](lab-presentation/desktop.png)
![Mobile Lab shelf](lab-presentation/mobile.png)

No study simulation, audio mapping or personal content was changed in this
presentation phase. Trace's Made page and supplied Drawer photos remain later
work; this branch is an unmerged review.


Palette follow-up: transparent surrounds and a shared hairline border replace
the coloured mats; artwork floats by the existing 2px hover amount without
blur backing or image drop shadows. Ink captures use the shared site paper.
See [cohesion correction](site-cohesion.md).
