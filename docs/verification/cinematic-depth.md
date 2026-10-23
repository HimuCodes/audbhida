# Cinematic depth and contextual navigation

Implemented on `codex/cinematic-depth-wayfinding`, based on deployed main
`021529071bb129cc9ac31e718604010d54441f28` (successful deployment run
[39855297494](https://github.com/HimuCodes/audbhida/actions/runs/39855297494)).
Verification date: 24 October 2026, IST.

## Behavior

Six independently masked backdrop strips replace the older homepage blur and
section autofocus. The desktop field is clear between 12svh and 82svh at rest.
Scroll velocity displaces the focus boundaries by at most 6px (3px mobile);
the leading edge gets three times the opposite edge's displacement. Exponential,
time-based smoothing settles in approximately 600ms, then stops requesting frames.
The controller never transforms content or changes native scroll positions.

Keyboard focus, open utility navigation, page transitions and immersive entry
clear the lens. Reduced motion retains its static depth field. Increased contrast,
forced colors and reduced transparency remove the optics. Signal, Memory's
standalone page and experimental routes are excluded. Both immersive controllers,
their audio/growth systems and their same-Canvas handoffs remain unchanged.

Only the bench photograph and HeroWater receive a 3% elliptical halo (1.5% mobile).
The original image stays sharp; HeroWater's live surface uses the existing renderer.
The bench's link allows the halo to extend outside the original rectangle.
The static grain is on a negative background layer, behind text and media.

Notes exposes poems through copy and one anchor, with a count derived from the
collection. Poems and primary projects have ordered contextual navigation without
wrapping. Drawer disclosure state belongs to its browser history entry and is
restored before Astro restores scroll. Opening a raw audio file remains a normal
browser action, distinct from playback in a local recording player.

## Verification

- Full static gate: 102 unit tests, Astro/TypeScript validation, production build,
  provenance/content/hash checks, 31 generated pages and 613 local links/assets.
- Production browser smoke: layout, keyboard, opt-in sound, single ownership,
  mobile, no-JavaScript content and Memory expansion/return.
- HeroWater: canonical still, live renderer, keyboard, touch, reduced motion,
  hidden/offscreen lifecycle and fallbacks.
- Full Audbhida experience suite: trusted sound, Canvas continuity, fixed/evolved
  portals, panels, seeds, repeated entry, interruptions, Back/Forward and no-JS.
- UI suite: waveform playback/seek, native fallback, no prefetch, Drawer hashes,
  Memory still/live/failure/context-loss behavior and eight responsive widths.
- New cinematic suite: both scroll directions, displacement bounds and idle
  settling; exact central screenshot equality with the lens disabled; different
  edge pixels; all poem/project boundaries; Sound anchor without audio fetching;
  Drawer route and raw-file Back; six widths (320, 360, 390, 430, 768, 1440);
  short viewports and the CSS viewport equivalent of 200% zoom; no-JS optics;
  reduced motion, forced colors, hidden tabs and immersive exclusion.

The existing seed rewrite test now counts URL-changing seed writes, excluding
Astro's separate history initialization. A focused comparison confirmed both
deployed main and this branch perform that initialization plus one seed rewrite.
The signal implementation was not changed.

Commands:

```powershell
pnpm verify
pnpm test:browser
pnpm test:hero
pnpm test:experience
pnpm test:ui
pnpm test:cinematic
# With the baseline snapshot present, also refresh before/after captures:
node scripts/verify-cinematic.mjs --capture
```

The new script honors `BROWSER_PATH`, as do the existing browser scripts.

## Evidence and performance

Local review material is retained under `.verification/cinematic/` (Git-ignored):

- `before-*.png` and `after-*.png`: Home, Notes, a poem, Made detail, Sound and
  Drawer at 390px and 1440px. Full-page screenshots contain a fixed lens at its
  captured viewport position; use the viewport captures/video to judge scrolling.
- `notes-viewport.png`: settled reading field.
- `portal-before-entry.png`, `immersive-open.png`, `portal-after-return.png`.
- `scroll-focus.webm`: slow/fast scrolling, reversal, settling, photographic
  passage through the field and Audbhida entry/return.
- `results.json`: latest browser check/profile.
- `isolated-profile.json`: alternating lens-on/off runs in two browser runtimes.

Installed Edge, at 1440x900, held a frame-time p95 of about 16.8ms with optics both
on and off across repeated isolated runs; neither mode produced long tasks.
Playwright's Chromium headless shell was materially slower with backdrop strips
(about 50ms p95 versus 16.7ms without them). Its screenshots and functional checks
pass, but its software/headless compositor is not a smooth-scroll performance
baseline. The installed Edge recording is the visual review artifact. Full
downloaded Chromium could not be launched on this host (`spawn UNKNOWN`).

Safari, Firefox and physical mobile GPU performance have not been verified.
Their CSS fallbacks are present; final aesthetic approval remains a human review.
No infrastructure, domain, merge or production publication changes are included.

## Mobile navigation refinement

The header keeps made / notes / sound / lab visible while giving every link a
44px minimum width and height. Gaps shrink at the narrowest supported width so
these hit areas remain separate. The utility menu keeps its existing position.

Poem/project footer navigation shares one compact row on mobile, with short
previous/next labels and the collection link in the middle. Full destination
titles remain visible on desktop and in accessible names. Only one section
divider remains; full-width link borders and the stacked mobile layout are gone.
The legacy #poems-title anchor receives scroll clearance, and a long Slipper
Zero DOI wraps instead of widening the 320px page. Optics are unchanged.

Validation: full static gate, six-width mobile-navigation browser checks,
keyboard focus/Escape, collection boundaries, Back, plain links and no-JS.
Run `pnpm test:mobile-nav`. Before/after captures are in
`.verification/mobile-navigation/`, including `after-menu-320.png` and
`after-dimensions-of-love.png`.

## Project studies and compositor follow-up

The subsequent [project/performance review](cinematic-projects/README.md) contains
committed before/after screenshots, the three-run comparison with deployed main,
a raw DevTools trace and the mobile scrolling correction. It supersedes earlier
scroll timing observations for the final fixed-size lens implementation.
