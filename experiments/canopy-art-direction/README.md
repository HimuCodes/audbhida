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

Changes are limited to painted leaf and blossom materials, a few upper-tree
blossoms, three drifting leaves/petals, local controls below the image, and
basic lifecycle/accessibility support. It uses no external font, image,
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

Run `node experiments/canopy-art-direction/verify.mjs` with the preview running
to capture `review/plants-v1/`. This uses the existing Playwright dependency
and local Edge. It compares branch-layout fingerprints with the baseline,
captures matched whole frames and junction/leaf/flower details, updates the
fallback print, and verifies keyboard controls, deterministic stills, reduced
motion, mobile fit, no-JS/no-Canvas fallback, and source preservation. The
hidden-state check simulates `document.hidden` and `visibilitychange` to
exercise our handler; it does not claim a physical background-tab test.
