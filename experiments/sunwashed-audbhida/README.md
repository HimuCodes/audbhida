# Audbhida / under the canopy — isolated optical study

Second direction, following rejection of the first flat Canvas2D meadow.
Original procedural artwork inspired by Himu's supplied grass, canopy, and
sunlight images. Farayan's Dappled Light was inspected for shadow behavior;
no source code, models, textures, or images were copied from that site.

## Run offline

From this experiment worktree:

```sh
npm run dev -- --port 4385
```

Open http://127.0.0.1:4385/experiments/sunwashed/index.html.
Ordinary `npm run dev` also works at the port Astro prints. Installed packages
are already shared with the original checkout. There are no external runtime
requests, new dependencies, fonts, downloaded textures, or audio.

## What changed

The entire active renderer is now original dependency-free WebGL. Canvas2D is
used only once to generate seeded grass, clover, flowers, and a branching canopy
texture. Three projected canopy planes use 16-tap soft shadow filtering per
plane, with broader penumbrae for more distant foliage. Lighting combines cool
ambient sky illumination and occluded warm direct light in linear color space.
Slow spatial wind deforms the canopy projection. Pointer/touch proximity opens
and displaces a local patch; holding sustains it. Arrow keys aim, Enter holds,
and Space pauses. The age slider provides repeatable 0–90-second light states.

This is a soft-shadow optical approximation, not ray/path tracing, a full 3D
scene, or claimed photographic realism. The scene is a close garden-floor view;
blue is present as ambient skylight rather than an exposed sky horizon. It does
not yet reproduce the original musical organism. Existing event fixtures remain
available for later comparison, but this pass uses only their seed and timeline.
The old botany.js and optics.js are retained as historical files and not imported.

## Isolation and accessibility

Only the dedicated experiment is changed. PR #4, production renderer, musical
engine, topology, dependencies, navigation, global styles, and deployment are
unchanged. The existing dev-only endpoint emits no production route or assets.
The page can also be hosted as a static directory over HTTP. WebGL is required
for animation; a local poster is available without JavaScript or WebGL. GPU
context loss shows that still. Sound remains absent. Reduced motion starts
paused and does not run a continuous loop. Hidden tabs suspend the loop.

## Verification

```sh
node experiments/sunwashed-audbhida/tools/capture.mjs
```

Set BROWSER_PATH to an installed Chromium/Edge executable if needed. The helper
blocks external requests and checks repeatable screenshots, keyboard, touch,
mobile layout, reduced motion, hidden-tab suspension, silent behavior, and the
no-JavaScript poster. Review images and metrics are in review/. Recorded node
counts describe retained fixtures, not visible geometry in this optical study.
Draw timing measures JavaScript submission only, not completed GPU work.
Physical mobile hardware and Safari are not verified.

Visual acceptance remains Himu's decision. Do not integrate or deploy this
experiment on the basis of automated checks.

Additional lighting checks: node experiments/sunwashed-audbhida/tools/check-light.mjs verifies visible motion, held response, GL errors, and context-loss fallback.
