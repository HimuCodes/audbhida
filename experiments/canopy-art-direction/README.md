# Canopy — art direction only

A standalone Canvas2D colour study for visual feedback. Open `index.html`
directly, or run `node experiments/canopy-art-direction/serve.mjs` from the
repository root and visit <http://127.0.0.1:4397/>.

This version derives directly from the supplied `Autumn Canopy.html`, whose
authored branch paths, layered composition, forward kinematics and clear blue
sky are retained. Himu chose green leaves with ivory/blush flowers for this
pass. The supplied source is unchanged. No claim of wholly original branch
construction is made for this derivative.
Reference SHA-256: `57cfea99e1fc2699ac35c1efa045573d60d986dc5072626f0ec02dcb64f6000c`.

The initial colour study added painted leaf and blossom materials, a few
upper-tree blossoms, three drifting leaves/petals, local controls below the
image, and basic lifecycle/accessibility support. The later wind pass retires
those three loose sprites. It uses no external font, image,
framework, shader, audio engine or website route. The local still remains
available without JavaScript or Canvas2D.

Wind changes the shared branch field. Pause/Play holds/resumes the scene.
Tap the artwork or focus it and press Enter for a small gust; Space pauses.
Reduced motion starts with a still and allows discrete control updates.
Hidden/offscreen views stop drawing. The portrait composition fits the screen
without cropping into a landscape banner.

Review captures are in `review/`. `?inspect=1` exposes a small local capture
hook with exact time, wind and pause controls. Seed 73F2 preserves the supplied
layout; other seed values vary the fine twigs while retaining the authored
large branches. The current scene is not connected to procedural music.
That work and website integration wait for art-direction feedback.

## Plants / first pass

The first plant pass follows the [canopy plan](../../docs/specs/audbhida-canopy-art-and-light-plan.md).
The authored and procedural branch paths, ancestry, wind phases, 862-branch
count, and sky drawing remain identical to local baseline `4054e57`. Short
collars blend child widths into their parent. Existing organs get staggered
attachment positions and independent, addressed pose/size variation; the
original layout random stream is not advanced for the new variation.

`botanicals.js` builds cached painted materials: 24 broad/curled/edge-on leaf
variants and 24 open/cupped/bud flower variants, with visible petioles and
pedicels. The accepted green palette is retained. This pass adds no dynamic
lighting, shadow, transmission, musical mapping, or website integration.
`specimens.html` is a review sheet using those same materials; it is served
at <http://127.0.0.1:4397/specimens.html>.

The historical `verify.mjs` run at `db3576f` captured `review/plants-v1/`.
Use the wind harness below for current code; the old harness writes into the
plant review folder. That harness uses the existing Playwright dependency
and local Edge. It compares branch-layout fingerprints with the baseline,
captures matched whole frames and junction/leaf/flower details, updates the
fallback print, and verifies keyboard controls, deterministic stills, reduced
motion, mobile fit, no-JS/no-Canvas fallback, and source preservation. The
hidden-state check simulates `document.hidden` and `visibilitychange` to
exercise our handler; it does not claim a physical background-tab test.

## Wind / second pass

Himu approved the plant pass and requested the next step. `wind.js` supplies
one analytic spatial field to the hierarchical branches and attached organs.
Wide wood resists bending, finer distal twigs respond more, and small local
leaf/petal rotations follow each deformed parent pose. The accepted plant
shapes, materials, layout and sky remain unchanged. The three independent
drifting sprites are retired; zero wind is now truly still and has no
continuous render loop.

Tap sends a localized gust from that point; Enter uses the canopy centre.
At most four impulses exist, each with a smooth 3.8-second envelope evaluated
at scene time. Drawing does not integrate impulse decay. A paused or reduced-
motion gust shows one repeatable pose; resizing preserves it, and resuming
continues the envelope from that held time. Pause, hidden and offscreen states
hold time without catch-up. The visible loop is capped at 30 fps and uses
elapsed active time rather than accumulating one delta per frame.

Run `node experiments/canopy-art-direction/verify-wind.mjs` to generate
`review/wind-v1/` and update the canonical fallback print. It checks calm,
breeze and gust poses; accepted layout; fixed roots, connected joints and
constant segment lengths; event replay and expiry; bounded rapid inputs;
pause/resume, hidden/offscreen stop; reduced-motion gust/resize; mobile and
no-JS/no-Canvas/no-material/no-wind fallbacks. Document visibility is simulated
to test our handler; the offscreen check uses the actual IntersectionObserver.

`node experiments/canopy-art-direction/capture-wind.mjs` records a silent
six-second `breeze.mp4` and a three-frame sheet in the same review folder.
It samples the paused deterministic scene at 24 fixed frames per second,
seed 73F2, wind .85, from time 3.4 seconds. This is a motion reference, not a
real-time performance benchmark. It uses the existing local Playwright and
ffmpeg-static dependencies. `plants-v1/` remains the earlier comparison.
