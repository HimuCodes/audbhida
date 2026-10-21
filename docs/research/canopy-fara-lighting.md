# Fara Yan: light, material, and a plan for the canopy

Research note · 2026-10-19

## Scope and evidence labels

This note reviews all seven projects listed on [Fara Yan’s home page](https://farayan.me/): Touch of sun, Dappled light, Shadows as clocks, Ocean of internet fragments (the page title is “Ocean”), Garden, Sparkles, and San Francisco. The project pages are first-party sources. “Verified implementation” below means a technique the project page explicitly names; “visual observation” means what was visible during direct page inspection; “inference” is a design reading or recommendation, not a claim about Fara’s source code.

I found no source repository linked from the home page or the seven project pages. Dappled light, Garden, and Sparkles expose implementation notes; the other four project pages reviewed do not. I do not attribute an unlisted rendering technique, source file, or asset license to Fara.

## Project survey

| Project | First-party evidence | Verified implementation | Visual observation and relevance |
|---|---|---|---|
| [Touch of sun](https://farayan.me/touch) · Oct 2025 | The page says “Squint at the sky. And poke and play with the sun!” and presents a sequence of images. | No implementation note is published on this page. | **Root visual inspection (2026-10-19):** initially a gray hand with a bright halo; a poke revealed a blue sky, warm skin, and a localized sun between the fingers. **Inference:** a reference for the contrast between blocked light and a small exposed source, plus warmth around a backlit form. This observation does not establish a scattering shader or any other rendering implementation. |
| [Dappled light](https://farayan.me/dappled) · Nov 2024 | Fara describes shade/sun gaps as pinholes that project “little dancing suns”; the page exposes XS, M, and L wind choices. | The page explicitly says it uses Lindenmayer systems and percentage-closer soft shadows from `@react-three/drei`. | **Observation:** the inspected frame is a restrained warm-gray ground plane with dark, soft-edged branch shadows; the shadow field carries most of the image. **Inference:** use causal shadow changes and limited wind as references for the canopy’s response. The page does not say it models leaf translucency or subsurface scattering. |
| [Shadows as clocks](https://farayan.me/sundial) · May 2025 | The page connects a tree’s shadow with quiet attention to the Sun, Earth, and sky, and invites the visitor to “Gaze for a while.” | No implementation note is published on this page. | **Root visual inspection (2026-10-19):** a small green tree is visible with the message, “The sun has set. Come back next sunrise.” The live shadow is not assessable in this sunset state. My earlier browser session showed a blank scene, so the visual evidence is limited to the later observed state. **Inference:** the page frames the scene with a sunrise/sunset cycle; its exact shadow behavior remains unverified. |
| [Ocean of internet fragments](https://farayan.me/ocean) · Aug 2025 | The page describes photos, texts, emails, bookmarks, and receipts as an ocean that can swallow memories; its instruction is “Click Tap to reveal a memory.” | No implementation note is published on this page. | **Observation:** saturated, overlapping, wavy color bands and round bubble-like marks fill the inspected frame. **Inference:** this is a useful precedent for revealing remembered material through a direct action, but its high-saturation palette is not a lighting target for the canopy or Memory. |
| [Garden](https://farayan.me/garden) · Feb 2026 | The page asks the visitor to settle into sun-warmed grass and wait for a butterfly. It names [Dappled light](https://farayan.me/dappled) as its source. | The page calls Garden a fork of Dappled light and names post-processing color-grading passes, hand-drawn grass, and foliage rules. | **Root visual inspection (2026-10-19):** the live scene showed grass-pencil texture, dark leaf silhouettes near the top, broad softly lit pools below, yellow-green sunlight, and a soft paper edge. My earlier browser session showed a blank canvas; this observation is from the later visible rendering. These are visual observations, not claims about hidden implementation. **Inference:** keep authored marks and final color treatment as distinct choices; do not assume Garden’s foliage rules match the proposed Canvas2D system. |
| [Sparkles](https://farayan.me/sparkles) · Mar 2026 | The page evokes lake sparkles, swans, and the visitor’s presence. | The page explicitly names raymarching, post-processed sparkles, and frequency-modulated halftones. | **Observation:** the inspected frame has a pale aqua, visibly grainy field with scattered bright, soft glints. **Inference:** small glints and fine texture can suggest light on water, but the raymarching and halftone treatment are subject-specific and need not enter the canopy. |
| [San Francisco](https://farayan.me/sanfrancisco) · Apr 2026 | The page calls the city a “soft busyness” and asks the visitor to look at the way it twinkles. | No implementation note is published on this page. | **Root visual inspection (2026-10-19):** a soft blue/lilac skyline sits behind a warm amber/ivory bokeh band with grain. My earlier browser session showed a blank scene; this observation is from the later visible rendering. **Inference:** many small lights can read as place and lived experience; no specific city-light rendering method is evidenced. |

The home page supplies project dates, titles, and one-line descriptions for all seven entries. Its framing is personal: Fara says she builds interfaces and is curious about technology that helps people feel more alive and connected. This is a useful context for the pages’ concrete invitations to squint, poke, gaze, wait, click, and look, but it does not establish an implementation detail for any project.

## What the sources say about transmission

The project evidence supports a distinction between **soft shadowing**, **thin-leaf transmission**, and **subsurface scattering**:

- Dappled light verifies percentage-closer soft shadows. That technique softens the projected shadow edge from an area light; by itself it does not show light passing through a leaf.
- A thin-leaf transmission treatment can be a deliberate stylized approximation: use leaf sidedness or a thickness/opacity mask to let backlighting contribute a modest, leaf-colored term. This can suggest light through a thin blade or petal. It is a proposed heuristic for this project, not a Fara technique and not physically complete subsurface scattering.
- True subsurface scattering describes light entering a translucent material, scattering inside it, then leaving at a potentially different surface point. Jensen et al.’s original model combines an exact single-scattering solution with a dipole diffusion approximation for multiple scattering. NVIDIA’s real-time rendering account also distinguishes surface lighting from transport under the surface, and describes translucent shadow maps as a way to handle transmission through thin regions. These sources explain why a bright backside tint or blurred halo alone should not be called volumetric SSS.

For the current illustrated Canvas2D canopy, a small, controllable transmission cue is enough to test the artistic question. Keep it visibly attached to leaf silhouettes and the direction of the light. Escalate to a thickness-aware, cross-surface approximation only if a real rendered comparison shows that the simpler cue cannot produce the intended look. A full volumetric or BSSRDF renderer would be a separate technical and visual decision, not a requirement implied by Fara’s Garden notes.

## Actionable sequence for this project

The approved art baseline is the Canvas2D derivative at `experiments/canopy-art-direction` (baseline `4054e57`): green leaves, ivory/blush flowers, and a clear blue sky. Preserve that authored palette and silhouette language.

1. **Plants:** establish the authored plant forms first. Tune leaf silhouette, branch rhythm, and flower spacing at intended display sizes, using Garden’s combination of grass-pencil texture and dark upper leaf silhouettes as a material/shape reference. Preserve the approved green leaves, ivory/blush flowers, and clear blue sky; compare directly with baseline `4054e57`.
2. **Wind:** add restrained motion to selected plants while preserving branch continuity. Dappled light exposes XS, M, and L wind choices; use that as a precedent for a limited, understandable wind range, not as evidence for any particular Canvas2D implementation.
3. **Surface light:** place a controlled sun direction and broad, softly lit surface pools. Keep the pool attached to the environment and explainable by the light direction. Touch of sun is a reference for light visibly landing on a surface; Garden’s yellow-green sunlight and soft paper edge are visual observations, not hidden implementation claims.
4. **Cast shadows:** let selected leaf groups cast restrained marks whose movement follows plant motion and light direction. Dappled light establishes projected foliage shadow as a central event and explicitly names PCSS. For this illustrated scene, preserve soft shadow edges without letting shadow coverage overwhelm the plant shapes.
5. **Transmission:** compare no transmission, a subtle leaf-mask/backlight tint, and a thickness-aware approximation on the same few leaves under the same light. Judge whether the treatment helps a leaf read as thin while preserving the flat illustrated style. The mask/tint is a stylized cue, not true volumetric SSS.
6. **Memory adaptation:** carry the approved canopy’s line quality, leaf silhouette family, restrained texture, and warm/cool relationships into Memory’s separate ground, grass, and shadow composition. The [Memory study reference](../verification/memory-study-reference.md) records a source-faithful Garden reconstruction with measured PCSS and post-processing; use it as a comparison for that page, not as a reason to turn the canopy into a 3D Garden clone. Keep Memory separate from Audbhida as the current contract requires.
7. **Music and site integration:** after the plant, wind, light, shadow, and transmission art/material choices are approved, connect the canopy to the shared event stream and integrate its site portal. Let seeded note or phrase events drive deterministic growth/light events; preserve existing branches through phrase changes. Entropy may shape conditions for future organic growth while musical mutation, density, and memory remain independent from visual entropy, per the current signal contract. Keep the visual response legible when sound is muted.

This sequence follows the product’s existing constraints: art first, progressive enhancement, one interaction at a time, and no ambient audio. Each added visual response should explain something about growth, light, or the sound event that caused it.

## Asset and attribution caveat

The project pages contain authored illustrations and rendered imagery, but the pages reviewed do not state a reuse license for those assets or for their source code. Treat the pages as visual and technical references; do not copy their images, drawings, or implementation into the product without a separately verified permission or license. The local Memory study already records its own Fara Yan attribution and asset provenance; this note does not expand that reuse scope.

## Sources

- Fara Yan, [home / project index](https://farayan.me/).
- Fara Yan, [Touch of sun](https://farayan.me/touch).
- Fara Yan, [Dappled light](https://farayan.me/dappled).
- Fara Yan, [Shadows as clocks](https://farayan.me/sundial).
- Fara Yan, [Ocean](https://farayan.me/ocean).
- Fara Yan, [Garden](https://farayan.me/garden).
- Fara Yan, [Sparkles](https://farayan.me/sparkles).
- Fara Yan, [San Francisco](https://farayan.me/sanfrancisco).
- Henrik Wann Jensen, Stephen R. Marschner, Marc Levoy, and Pat Hanrahan, [“A Practical Model for Subsurface Light Transport” (SIGGRAPH 2001)](https://graphics.stanford.edu/~srm/publications/SG01-subsurf-abstract.html).
- Simon Green, NVIDIA, [“Real-Time Approximations to Subsurface Scattering” (GPU Gems)](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-16-real-time-approximations-subsurface-scattering).
- NVIDIA, [“Advanced Techniques for Realistic Real-Time Skin Rendering” (GPU Gems 3, Chapter 14)](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin).
- Local comparison: [Memory Study / Garden reconstruction](../verification/memory-study-reference.md).
