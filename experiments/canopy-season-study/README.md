# Audbhida — botanical sky sheets

A standalone, silent Canvas2D art study. Run `node experiments/canopy-season-study/serve.mjs`, then open [the study](http://127.0.0.1:4412/) or [the design system](http://127.0.0.1:4412/system/). No public route, prior canopy, Memory renderer or musical engine changes.

The family has seven bounded recipes: Blue Spring, Blush Bloom, Summer Jade, Ember, Frost, Night Bloom and Signal Rare. An ordinary reload generates a fresh cryptographic art seed and chooses a weighted sheet. A short tab-local history avoids an immediate repeat where possible by choosing another seed; the recipe remains a pure function of seed. Signal Rare has 1 of 100 selection weight. Explicit `?seed=73F2&sheet=blue-spring` links reproduce exact prints. Changing a recipe holds the same seed and branch geometry. New sheet varies the fine twig/organ construction while retaining the authored major paths.

## Drawing and provenance

`scaffold.js` derives from Himu's supplied `Autumn Canopy.html`, SHA-256 `57cfea99e1fc2699ac35c1efa045573d60d986dc5072626f0ec02dcb64f6000c`. The source is preserved unchanged and remains a local attachment. `prepare-scaffold.mjs` documents and reproduces extraction when that exact file is available; the committed study runs without it. The large boughs, smaller hanging fork and four lower stems retain that source's composition. This is a derivative study, not a claim of original branch construction.

`seasons.js` owns recipe roles, visibility factors and weights. `materials.js` authors 24 rooted leaf sprites, 24 flower sprites and eight small petal specimens. Broad leaves lead; occasional curled/edge poses vary a spray. Five unequal notched petals, localized blush, stamens, cupped views, buds and side views supply the blossom vocabulary. The new references inform shape and grouping; no reference image is used as a runtime texture, tracing or collage asset. The painterly pass adds uneven overlapping petal contours and a few directional leaf dabs, plus 18 broad, quiet sky shapes baked into one cached background. Variable wood planes and short curved bark marks follow the posed limbs. These are painted values, not dynamic illumination or fine pixel grain.

`renderer.js` owns one output canvas, one baked-sky canvas and one current sprite atlas. It releases the previous atlas and sky on scene changes, caps backing width at 960 px and DPR at 1.5, and uses parent-first branch poses for attached organs. There are no ray, bloom, halo, shadow, transmission, grain or temporal-history buffers. All cached canvases are counted, including the unused petal specimens. Pose typed-array bytes are reported separately; ordinary JS objects, browser surfaces and total heap are not claimed as measured memory.

## Lifecycle and controls

The default is a finished still with no continuing frame loop. New sheet, the sheet selector and the reproducible print link work by keyboard. Gentle breeze is optional and capped at 30 FPS. Pause holds time and pose; hidden and offscreen states stop rendering without catch-up. Reduced motion produces discrete stills even if Breeze is selected. A canonical Blue Spring PNG remains without JavaScript, Canvas or a required module. Sound is never initialized by this study.

The art seed is independent of the existing composer. Musical growth will consume the established shared event queue at a later integration milestone. The [design system](../../docs/design/audbhida/README.md) records shape, role, typography, lifecycle and musical-causality rules for that step.

## Evidence and limits

`node experiments/canopy-season-study/verify.mjs` uses the existing Playwright dependency and local Edge. It captures all seven recipes, the actual material atlas, desktop/mobile, the design reference and no-JS fallback under `review/season-v1/`. It checks seed/palette replay pixels, recipe-only geometry stability, exact print links, still idling, moving attachments, keyboard controls, mobile fit, pause, reduced motion, simulated hidden state, missing Canvas, source preservation and bounded canvas/atlas bytes. Hidden state is simulated; this is not a physical background-tab test.

At the canonical desktop size (600 × 800, DPR 1), the output, baked sky and current atlas use about **4.01 MiB logical RGBA**, plus **39,332 pose typed-array bytes**. The 350 × 467 compact check uses about **1.40 MiB logical RGBA**. These exclude total browser memory. A short local headless Edge breeze run was approximately **30 FPS**; measured p95 CPU submission varied from roughly **4 to 9 ms** across local runs. CPU submission time is not completed GPU/compositor time. The current report is in `checks.json`.

No procedural music ran during these measurements. The proposed combined budget, named physical-phone checks and a 30-minute growing musical session remain integration gates. A still image being inexpensive does not establish the eventual instrument's performance.

Independent visual review found the family coherent, the organ stages legible and mobile framing intentional. Remaining art questions are the thin lower stems in sparse sheets and the repeated open-flower face. The source scaffold is intentionally available for review before another composition pass.
