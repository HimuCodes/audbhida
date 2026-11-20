# Study palette and preview cohesion correction

20 November 2026. Follow-up on codex/trace-made / PR #29.

The shared site tokens are the authority: paper #fbfbfb, secondary surface
#f2f2f2, white surface, graphite text, hairline borders and cobalt focus.
Sunprint and Resonance now import those tokens for their document chrome and
use them for page backgrounds, primary controls, selected states and sliders.
Trace's live renderer reads the inherited paper token once; static demo
posters have been regenerated on the matching neutral surface.

Lab preview surrounds are transparent with a 1px var(--hairline) border. The
existing 2px artwork lift and motion tokens are reused for all five previews;
the blurred backing pseudo-element and special image drop shadows are removed.
Reduced motion suppresses the lift. Materials inside the objects remain their
own: cyanotype paper, blue exposure, coloured ink, natural sand and dark metal.

The live ink sheet and its outer display now read the site's paper token at
creation, preserving the original pigment painter and model. Current Lab and
600x450 homepage posters were generated from the verified neutral-paper
180-second score replay. The capture pipeline now keeps both poster sizes in
sync. Actual documentary frames from the separate local Trace application keep
their original artwork colours.

The new browser palette guard initially failed on the ink poster corner:
248,246,245,255. After capture refresh, neutral paper and shared surfaces pass.
It also checks transparent hover backgrounds, the retained 1px border, absent
blur backing/image shadows, neutral default control surfaces and the exact
live Trace canvas corner 251,251,251,255.

Verification passes: 176 unit tests, zero type errors/warnings, production
build (41 pages), 917-link/asset integrity, 85 seeded ink integration checks,
desktop/mobile Lab presentation, no-JS/reduced motion, and production site/
Memory lifecycle smoke. The final dropdown-only CSS fix was rebuilt and the
palette/presentation checks rerun. Current screenshots are in the Lab review
record; Trace screenshots are refreshed with the same palette.

No simulation timing, grain counts, exposure history or musical generation
changed. All changes remain in the unmerged review.
