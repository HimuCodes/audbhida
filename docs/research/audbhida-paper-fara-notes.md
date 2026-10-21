# Paper tactility references for seasonal Audbhida

Research note · 2026-10-21

## Scope and evidence

This note considers Fara Yan’s [home/project index](https://farayan.me/) and the first-party project pages for [Garden](https://farayan.me/garden), [Dappled light](https://farayan.me/dappled), [Sparkles](https://farayan.me/sparkles), and [Touch of sun](https://farayan.me/touch). It focuses on drawing/material feel for the current seasonal Canvas2D Audbhida direction. It does not recommend reviving GPU optics or copying Fara’s bitmap or code assets.

Fresh root-agent browser captures on **2026-10-21** revisited Garden, Dappled light and Sparkles successfully (HTTP 200, one canvas each). Research screenshots and request provenance are saved under [`review/paper-v1/references/`](../../experiments/canopy-season-study/review/paper-v1/references/). Garden's fine diagonal drawing marks and irregular pale edge, Dappled light's soft shadows, and Sparkles' much more visible fine stippling remain clearly different material treatments. For the current paper pass, Garden/Memory's quiet drawn surface is the closer reference than Sparkles' stipple contrast. The Touch of sun observation below is the earlier inspection, not a new capture.

“Verified implementation” below is stated in Fara’s public project notes. “Visual observation” describes a rendered page seen during inspection and does not establish how it was made. “Transfer” is a design inference for Audbhida.

| Reference | Verified implementation and page text | Visual observation | Transfer to Audbhida |
|---|---|---|---|
| [Garden](https://farayan.me/garden) (Feb 2026) | Fara calls it a fork of Dappled light and names post-processing color-grading passes, hand-drawn grass, and foliage rules. | **Root visual inspection (2026-10-19):** grass-pencil texture is integrated with dark leaf silhouettes near the top; broad, softly lit pools sit lower in the scene, with yellow-green sunlight and a soft paper edge. This is visual evidence only, not a claim about hidden renderer stages. | Strongest material reference. Let the plant drawing and its substrate share a paper-like finish, but preserve legible silhouettes and keep any light pools broad and quiet. Treat color grading as a separate finishing decision from line/texture work. |
| [Dappled light](https://farayan.me/dappled) (Nov 2024) | The page says it uses Lindenmayer systems and percentage-closer soft shadows from `@react-three/drei`; it exposes XS/M/L wind choices. Its text describes shade/sun gaps as pinholes that make “little dancing suns.” | **Direct visual inspection (2026-10-19):** a restrained warm ground carries dark, soft-edged branch shadows. | Transfer the contrast between crisp organic silhouettes and softened marks around them. The page documents shadow technique, not paper texture; do not treat its softness as proof of a paper shader. |
| [Sparkles](https://farayan.me/sparkles) (Mar 2026) | The page names raymarching, post-processed sparkles, and frequency-modulated halftones. | **Direct visual inspection (2026-10-19):** pale aqua water/sky, fine visible grain, and a few separated soft bright glints. | Grain and glints appear tied to the water/light subject. For Audbhida, borrow the restraint and separation of fine texture from bright marks; avoid importing the aqua palette, raymarching, or a universal grain overlay. |
| [Touch of sun](https://farayan.me/touch) (Oct 2025) | The home page calls it “Doodling sunlight on skin”; its page invites the visitor to squint, poke, and play with the sun. It publishes a sequence of images but no implementation note. | **Direct visual inspection (2026-10-19):** an inspected frame shows a small bright sun patch on a hand against a soft gray field. | Treat a bright mark as something that lands on a surface and belongs to it. This supports a few localized, authored light marks; it does not imply that the Canopy needs a glow filter or that the image itself is reusable. |

## Transferable principles

- **Make the material specific to the mark.** Garden’s page explicitly pairs hand-drawn grass with foliage rules, while Sparkles names a separate halftone treatment. As an Audbhida inference, choose a few distinct drawing cues—such as pencil-soft ground detail and crisp leaf/flower contours—instead of applying the same noise to every pixel.
- **Use texture at more than one scale, with restraint.** The Garden observation has broad light pools and fine grass marks; the Sparkles observation has fine grain and discrete glints. For Audbhida, use broad low-contrast substrate variation plus a smaller number of intentional marks. Keep texture subordinate to plant shape and the seasonal palette.
- **Let edges carry the tactile impression.** The observed soft paper boundary and the hand-marked grass are useful art-direction cues. A paper feel can come from a quiet irregular edge and selective line/shape variation; a strong full-frame grain pass is not required by these references.
- **Keep the material still in image space.** Recommendation for a moving Canvas2D scene: seed and hold the paper/mark pattern steady while foliage moves. This avoids texture shimmer and keeps motion attached to the plants. This is a production recommendation, not a documented Fara implementation.
- **Keep bright marks attached to a cause.** Touch of sun’s patch sits on skin; Garden’s light reads as pools on a field. For Audbhida, any new highlight should be legible as sunlight on a leaf, flower, or ground plane rather than ambient decoration.

These cues fit the current illustrative seasonal Audbhida: retain its approved plant forms and palette, then add paper/mark character as a controlled art layer. Avoid turning the whole image into a filtered photo or letting texture reduce flower/leaf readability. This note does not prescribe any renderer or lighting architecture.

## Local Memory implementation and the adopted pass

Root inspection of [`src/lib/memory/renderer.ts`](../../src/lib/memory/renderer.ts) confirms that Memory loads `memory-grass.webp`, `memory-leaf.png` and `memory-leaves.png`. Its [`compositeFragment`](../../src/lib/memory/shaders.ts) grades lit radiance, combines the pencil drawing with it at the end, applies a warm paper ceiling, and lowers saturation. Inspecting the actual grass asset and canonical `memory-study.webp` makes the important distinction visible: many of the tactile marks are the drawing itself, not a generic noise layer.

The seasonal canopy therefore retains its own painted organ marks and adds an original, stationary paper material. `paper.js` generates coherent tooth at two scales, sparse short fibres and a small broken edge once per seed/backing size. A restrained soft-light composition preserves small cream blossoms; Night Bloom receives less exposure. There are no imported Fara pixels. The Paper finish control restores exact flat `853f971` output, so the material can be judged independently. The 31 existing checks plus 15 paper checks retain topology, time, replay, attachments, accessibility and fallbacks. This is a reviewed implementation choice, not a claim to reproduce Fara's undisclosed paper technique.

## Provenance and limits

Fara’s project pages link no source repository and state no license for reuse of their artwork or implementation. Their public availability does not grant permission to copy assets or code; use these pages as visual and technical references only. In particular, do not transplant Garden grass/leaf images or Touch of sun images into Audbhida. The repository’s [Memory Study / Garden reconstruction](../verification/memory-study-reference.md) separately records Fara-derived assets and visible attribution for that study; that existing provenance does not extend their use to Audbhida.

The page notes establish Garden’s hand-drawn grass and grading, Dappled light’s named implementation, and Sparkles’ named methods. They do not establish how Garden’s paper edge or photographed/painted-looking marks are generated, nor do Touch of sun’s pages explain how its light patch is rendered. The visual descriptions above remain observations, not source-code claims.

## Sources

- Fara Yan, [home / project index](https://farayan.me/).
- Fara Yan, [Garden](https://farayan.me/garden).
- Fara Yan, [Dappled light](https://farayan.me/dappled).
- Fara Yan, [Sparkles](https://farayan.me/sparkles).
- Fara Yan, [Touch of sun](https://farayan.me/touch).
- Local provenance comparison, [Memory Study / Garden reconstruction](../verification/memory-study-reference.md).
