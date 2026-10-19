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
