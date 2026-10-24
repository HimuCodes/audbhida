# Effects: performance and memory audit

24 October 2026. Baseline: deployed-main source `6d3590b`, built locally.
Candidate: motion-continuity with directional paper exits and the reviewed
wheel/water pass. The final load table was refreshed after the redundancy
cleanup. Visual ablations and paired filter timings were captured immediately
before cleanup, when the retired grain could still be disabled independently.

## Outcome

The primary new payload is desktop mouse-wheel glide, not the CSS paper fade.
The quiet Notes page schedules no idle animation frames. There was no observed
per-navigation growth in live DOM nodes or event listeners after warm-up.
The audit found two removable costs: an imperceptible grain layer and Audbhida
painting behind an opaque Memory overlay. They are removed from runtime while
their source/decision history remains preserved.

## Method and limits

Installed Edge 156 on AMD Radeon / ANGLE Direct3D11, three alternating
fresh-context loads per route/device. Desktop 1440x900; mobile emulation
390x844 with 4x CPU. Cache disabled, no network throttle. Response bodies are
measured and individually gzipped locally: gzip values estimate delivery size,
not actual server compression. This is a local interaction/payload/memory
audit, not a Lighthouse score or field Core Web Vitals measurement.

Post-GC JS heap, backing storage, DOM and listener counts come from CDP.
They exclude GPU/driver memory and do not prove leak freedom on all browsers.
Automated memory runs use locator waits; the initial prototype's retained
ElementHandles artificially kept old pages alive. Those contaminated numbers
were discarded and the lifecycle run repeated with released handles.

## JavaScript added to first load

| View | Baseline gzip | Candidate gzip | Added gzip |
|---|---:|---:|---:|
| Desktop `/` | 19.44 KiB | 27.15 KiB | 7.71 KiB |
| Desktop `/notes/` | 11.49 KiB | 17.91 KiB | 6.42 KiB |
| Mobile `/` | 19.44 KiB | 21.83 KiB | 2.39 KiB |
| Mobile `/notes/` | 11.49 KiB | 12.59 KiB | 1.10 KiB |

Lenis itself is 18.37 KiB minified / 5.32 KiB gzip. It is not requested on the touch-only mobile emulation. The rest includes the
input/lifecycle adapter, water ripple/picking changes and shared motion state.
The directional veil adds no dependency or texture. Removing Lenis would save
its payload but would also remove the mouse glide Himu requested; it is not
classified as redundant. Gzip sizes summed per response differ from a single
compressed concatenation.

## Frame work and hidden work

Three alternating Notes wheel runs at 4x CPU, current effects versus lens/grain
disabled, had p95 intervals of about 16.7-16.8ms in both variants. Current max
was 16.8/17.1/17.2ms; disabled max 17.6/17.0/17.0ms. Every run had zero >33ms
intervals and zero long tasks. No measurable stall was attributable to the
fixed optics in this sample. rAF intervals are not physical presentation
measurements and do not establish 120Hz performance or eliminate device limits.

The quiet Notes page had zero rAF callbacks during each 500ms idle sample.
Home had about 31 callbacks in 500ms in both baseline and candidate. Actual
stationary water draws increased from about 20 to 60 per second on desktop
and about 18 to 30 on the mobile emulation in the new one-second sample.
That is a real increase in active rendering work, deliberately chosen for
water continuity; it is not a free smoothness claim or a power measurement.
Hidden-tab draws were zero in every sample. During scrolling, water holds its
bitmap and pauses time. Earlier full-viewport hero stalls were isolated to
water/cold artwork work and fixed; the corresponding records remain in
[motion verification](motion-continuity.md).

The new audit reproduced 24 Canvas painting operations in 400ms from the
Audbhida preview while Memory fully covered it. Memory now publishes its
visibility through the existing lifecycle event; the preview uses its existing
`freezeDrawing` API. The same repro is zero painting operations while covered,
then resumes on return. It preserves Canvas identity, the event-fed state and
the existing musical clock. No audio timing moved into the render loop.

## Memory lifecycle

Nine Home/Notes round trips were sampled in the same SPA document after forced
GC, with the first three treated as warm-up. Baseline held at 918 nodes and 189
listeners; candidate held at 902 nodes and 205 listeners for all six warm
samples. Candidate JS heap ended at about 2.19 MiB versus baseline 2.10 MiB.
Both grew modestly during warm-up/JIT work; there was no rising DOM/listener
count in the corrected run. These include automation bookkeeping, so the
small count differences are not presented as visitor-facing savings.

Nine Memory open/return cycles explicitly balanced all 54 programs, 45 buffers
and 63 textures created by that renderer. No audio files were requested.
The live-art run's retained heap rose from about 3.58 to 4.35 MiB, with 965-974
nodes and 241-242 listeners; shader/resource disposal alone does not establish
a flat heap. In a control run with the existing background portal controller
suspended, warm cycles 3-8 retained 3.25-3.39 MiB, with 967 nodes and
241 listeners. That comparison is consistent with ongoing live-art state
contributing to the earlier growth, rather than accumulating Memory WebGL
objects; it is not a complete heap-retainer proof. The largest sampled open
heap in the controlled run was about 56 MiB before GC, settling near 3.39 MiB
after return. Initialization allocations remain a useful future target on
low-memory devices; they belong to the pre-existing Memory renderer, not the
new CSS fade.

The existing full Memory scene has a 2048-square float depth target (16 MiB
before driver overhead), a full-size RGBA light target and two quarter-size
blur targets, plus materials/geometry. It is lazy and predates this motion
pass. Hero water uses a 256-square R8 noise texture (64 KiB) and a triangle;
three ripple uniforms do not add another framebuffer or overlay texture.
These are source-derived storage estimates, not measured VRAM usage.

## Visual redundancy decisions

| Comparison | Measured difference | Decision |
|---|---|---|
| Paper grain off, six real desktop/mobile views | Exactly zero changed decoded pixels | Retire runtime import and fixed pseudo-element; preserve original CSS in `docs/archive/optics/` and original SVG/history |
| Grain at 1.5x / 2x / 3x pixel density | Exactly zero changed decoded pixels in the additional Notes views | Confirms the same decision in these sampled densities |
| Outer lens strips off | Peak channel change 5-45/255 across sampled views | Retain; they contribute visible falloff |
| Lens brightness/contrast modifiers off | Peak change 12/255 | Retain in this pass; this is a visible tonal choice |
| Local image halo off on Home | Peak change 5 desktop / 2 mobile; about 1.6% / 2.1% of pixels changed | Retain the requested local halo; do not call it zero difference |
| Old lens shift variables and always-false active marker | No runtime readers or visual effect | Remove markers; verify actual strip geometry/filter values instead |
| Audbhida behind full Memory | 24 painting calls / 400ms before; zero after | Freeze covered painting through owner API, resume on return |

The grain removal saves one decorative fixed layer, one noise URL request and
a small amount of CSS. No frame-time gain is claimed for it. The covered-paint
fix removes actual repeated work. Stronger visible effects are retained rather
than deleted solely because their implementation is more expensive.

## Reproduce and preserve evidence

`scripts/audit-motion-memory.mjs` performs paired fresh loads, navigation memory,
visual ablation captures and alternating filter-cost runs. Start the candidate
preview on 4400 and build the baseline source in an isolated checkout; supply
`AUDIT_BASELINE_URL` for an independently started baseline. `--loads-only` or
`--memory-only` refresh one part of an existing report.
`scripts/audit-memory-lifecycle.mjs` runs the nine immersive cycles;
`--suspended-control` repeats with the existing background controller suspended.
Set `BROWSER_PATH` to
the installed Edge executable. Raw JSON, decoded-pixel comparisons, screenshots,
heap samples and controlled scripts stay ignored under
`.verification/effects-audit/` and `.verification/`; no large evidence files
are added to the deployable site. Branch and repository preservation context is
in [the atlas](../BRANCH_ATLAS.md) and [cleanup audit](../REPOSITORY_CLEANUP.md).


## Final verification

`pnpm verify` passes 103 tests, zero Astro/type errors, the production build and
31-page / 619-link integrity checks. Motion, hero, ripples, browser smoke,
cinematic/focus/accessibility, mobile navigation, full Audbhida and full Memory
expansion/BFCache checks pass. A final mirror test verifies exact paper pixels
at both physical edges; the bottom veil now sits above its fixed blur strips.
Final directional desktop/mobile screenshots and recordings are ignored under
`.verification/directional-exit/`. Retiring the grain was also checked at the
network boundary: zero noise requests in the final page, one when the archived
stylesheet was temporarily re-enabled for comparison.
