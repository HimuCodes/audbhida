# Home discovery integration

26 October 2026. Integration branch: `codex/home-discovery`.

## Sources and boundaries

- Release baseline: `5800ba42c6ab2f98d5801960b458b943094c93fd` (merged PR #20).
- Approved tactile music box: `e6abdebfb6aa8cbf7892d43bd9bce24c5e7d1104`.
- Hardware: `HimuCodes/projects_svg` at `54e73cdb74ff62b4d2a872fe764af2918311ac10`.
- Preserve the original checkout, unpublished writing, and other worktree changes.
- Stop at a reviewed PR. Publication and release-dependent pruning require the final release decision.

## Preservation

The pre-cleanup all-ref bundle and hash-verified local copies live outside the
web root under the original checkout's ignored `.verification/repository-preservation/2026-10-26-home-discovery/`.
Private originals and patches must never be committed or copied to public output.

## Verification

Baseline `verify` passed: 115 unit tests, zero Astro errors/warnings, 37 production
pages and 763 local links/assets. Production browser smoke passed in installed
Edge, including Memory expansion, sound consent, mobile, and no-JavaScript.
Desktop (1440px) and mobile (390px) baseline captures and resource records are
kept under ignored `.verification/home-discovery/baseline/`.

Preservation completed: verified complete-history bundle, 95 hash-verified local
file copies (including private originals and uncommitted work), and 44 annotated
archive tags verified on GitHub. Local and remote divergent tips have separate
tags. Existing worktrees remain attached; no ignored evidence was removed.

The Windows version-manager launcher could not locate its configured Node.
Verification uses the bundled Node 24.22.1 executable and installed Edge;
neither runtime configuration nor dependencies were upgraded.

## Completed-label cleanup

codex/v0.8.3-foundation | local and remote labels retired
codex/v0.9-content | local and remote labels retired
codex/v0.9.5-audbhida | local and remote labels retired
feat/hybrid-landing-garden | local and remote labels retired
codex/ci-checks | remote label retired; no local label
polish/mainline | remote retired; local deferred (attached worktree)
codex/cinematic-depth-wayfinding | local and remote labels retired
codex/default-social-card | remote retired; local deferred (attached worktree)
codex/microinteraction-timing | remote retired; local deferred (attached worktree)
codex/project-svg-refinement | local and remote labels retired
codex/shareable-project-anatomy | local and remote labels retired
codex/unified-project-site | remote retired; local deferred (attached worktree)
codex/motion-continuity | local and remote labels retired

Local main advanced by fast-forward to 5800ba4. No worktrees or ignored files removed. Research pruning remains release-dependent.

## Integrated verification checkpoint

Final implementation: `d17fee2`. The homepage follows the approved poem, hardware,
artwork, Notes, tactile box and Drawer order. All three authored PCB models retain
Object / Structure / Principle; geometry and controller load only on explicit
request. Made uses assembled prints. Secondary technical studies on these three
pages are static explanations; their earlier source remains preserved.

The final static gate passed 141 unit tests, zero Astro errors/warnings, 38 built
pages and 834 local links/assets. Final Home, hardware and unified-project browser
checks passed, including keyboard, 320–1440px layouts, no JavaScript, reduced
motion, offscreen/hidden suspension, failed asset fallback and navigation cleanup.
Production smoke passed. Tactile, audio-loading, audio rendering, immersive
experience, mobile and UI regression suites also passed during integration.
No Signal engine changes were introduced.

[Performance audit](home-discovery/performance.md) records cold-load medians,
network conditions, payloads and limitations. The one-second throttled-mobile
stretch target was not reached. Real visitor percentiles, physical devices,
Safari and Firefox remain unverified. Linux CI remains a separate release gate.

Review captures: [desktop](home-discovery/home-1440.webp),
[mobile](home-discovery/home-390.webp),
[hardware states](home-discovery/hardware-states.webp),
[desktop music box](home-discovery/music-box-1440.webp),
[mobile music box](home-discovery/music-box-390.webp).
Full-page captures warm lazy content and omit the fixed optical overlay solely
for screenshot stitching; public optics are unchanged. Hardware states and both
music-box compositions were visually inspected.

Publication remains pending review and approval. Do not prune the retained
research, alternate or Inside Audbhida labels until successful publication;
retain feat/moonwater. Attached worktrees and unrelated originals remain intact.

## Laptop rhythm follow-up

Restored the essay interruption to clamp(32px, 4vw, 50px), 1.15 leading and a
760px measure. The homepage music-box figure now has a 760px cap; its desktop
stage also responds to viewport height, reserving space for the controls and
optical edges. At 1366×768 the stage plus control bench measures 538px high;
at 1280×720 it measures 490px. Controls retain their original target sizes.

Production build and homepage browser regression suite passed. Inspected the
1366×768 viewport screenshot with public blur enabled. Checked 1440×900,
1366×768, 1280×720, 1024×600, 768×1024, 390×844 and 320×640 without horizontal
overflow. Homepage checks also cover winding, offscreen pause, no-JS and reduced
motion. Dedicated Lab geometry and interactions are unchanged.

## Main quotation restoration

At Himu's request, the quotation now matches origin/main exactly: 850px measure,
clamp(38px, 5vw, 68px), 1.08 leading and -.05em tracking. Verified the complete
CSS rules against origin/main and checked patch whitespace. All Node processes
were stopped at the owner's request; no browser/server was restarted. Reported
sluggishness remains unconfirmed pending the affected interaction; no speculative
performance change or renewed browser-pass claim is included in this checkpoint.

## Brief arrival signature

Added the requested 300ms “hi.” entrance, with the dot using --signal (#315bd6).
The paper cover fades while the word travels into the header logo. It is home-only,
once per tab, input-dismissible and absent without JavaScript or with reduced
motion. A safety timeout removes it even if enhancement fails. No asset loading
is awaited and the page remains interactive underneath.

Production build passed (38 pages). Browser checks verified both animation
clocks at 300ms, exact dot colour, removal afterward, no replay on reload,
reduced-motion/no-JS fallbacks and no page exceptions.

Arrival follow-up: start the 300ms departure after a painted frame rather than
starting immediately during parsing. Localhost-only ?arrival=1 replays it for
review without altering the public once-per-tab policy. Rebuilt all 38 pages;
300ms clocks, blue dot, completion, repeat visit and accessible fallback checks
passed again. Safety removal and navigation/input cancellation remain intact.

Removed the arrival overlay entirely at Himu's request. Home now opens directly;
no greeting, animation, session-storage check or replay parameter logic remains.
Production build passed (38 pages); checked generated home HTML for absence of
the overlay and its controller.

## Silent looping and refinement cleanup

Inside Audbhida now starts silently when visible and repeats its seeded score.
Its own Sound action is required for audio ownership. Manual pause remains sticky;
reduced motion stays manual and finite. Offscreen/hidden/immersive suspension and
figure ownership remain in force. The production build and complete static gate
passed: 141 tests, 38 pages, 834 links/assets. Home browser checks passed at
1440, 768, 390 and 320px, including accelerated end-of-score restart. A separate
check confirmed reduced-motion idle and manual pause persistence.

Retired the six intermediate refinement labels recorded in BRANCH_ATLAS after
verifying their remotely archived tips, retained checkpoint ancestry and a fresh
135-ref complete-history bundle. No worktrees or unpublished originals removed.
Further research/music-box label cleanup remains gated on approved publication.

## Release audit — 27 October 2026

This section supersedes the earlier homepage music-box/poem and browser-CI notes.
Home now uses the two verbatim lines beginning “I’ve danced with chaos” from
“A Cosmic Day”, with its full-poem link. Inside Audbhida is removed from home;
it remains manual and finite on its dedicated Lab page. Main's photograph gap,
project spacing and quotation scale are restored. Contact uses the approved
identity.email on home, About and the footer.

The code review focused on resource ownership, lazy geometry loading, sound
consent, navigation disposal, fallbacks and content integrity. The concrete
performance issue was duplicated initial music-box SVGs: the dedicated page's
HTML was 1,258,236 bytes and the Lab index 1,272,987 bytes. Exact existing prints
reduce these to 14,374 and 29,124 bytes respectively. The active page enhances
near visibility after scroll idle; the index stays static. No new library,
renderer, audio policy or third-party service was added.

Validation:
- 141 unit tests; zero Astro errors/warnings; 38 pages and 833 local links/assets.
- Production browser smoke, homepage at four widths, and UI at eight widths passed.
- All 48 manual music-box checks passed, including winding, completion, ownership,
  hidden/offscreen checkpoints, reseeding, mobile touch, reduced motion, no-JS
  image/description and route disposal. This diagnostic uses the dev server's
  source-only session hook; production smoke/home/UI used the built preview.
- Desktop/mobile release screenshots were visually inspected. They warm lazy
  content and omit the fixed optical overlay only for full-page stitching.

[Final desktop](home-discovery/release/home-1440.webp) ·
[Final mobile](home-discovery/release/home-390.webp).
The earlier music-box-on-home screenshots are historical evidence only.

CI now runs the static verify gate and publishes verified main. Browser download,
required browser jobs, failure screenshot upload and the optional heavy diagnostic
workflow were removed at Himu's request. Local browser scripts remain available.

Performance measurements and limits are in the release supplement below
[the performance record](home-discovery/performance.md). Physical phones,
Safari/Firefox, field percentiles and real-user INP remain unverified.

## Publication and archival reconciliation — 27 October 2026

PR #21 merged at fadcbd578600b2c29549c468fcb3ab8c293b169e. GitHub main workflow
40494361374 passed verification (1m1s) and deployment (18s). Live smoke passed at
1440px and 390px: correct Cosmic Day excerpt, two mail links, PCB Principle
animation, manual silent Lab winding/pause and no browser exceptions. Made,
Slipper Zero, Privacy Pi, About and the full poem routes returned HTTP 200.

Only after that success, retired 16 remote and 14 unattached local historical
labels. All exact tips were verified against remotely preserved annotated tags;
a fresh complete-history bundle was verified before deletion. Existing dirty and
attached worktrees remain untouched. Main and feat/moonwater are the retained
remote release/research lines; the integration label retires after this final
record publishes. The branch atlas records deferred local checkout labels.

The final screenshot review found a coherent quiet hierarchy. The largest
remaining discovery opportunity is the extremely quiet Audbhida resting preview;
its first actionable cue could be clearer in a future change. On physical phones,
check the small project-state labels and touch affordance before changing their
scale. Do not add another large homepage instrument or a timed loading gate.
