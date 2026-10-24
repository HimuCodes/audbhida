# Motion continuity — Stage 1

Baseline: deployed main `6d3590b5f55d824cd27b0ff2536b2f04bceca22f`.
The six masked blur strips retain their resting geometry, blur and halos;
their velocity-driven displacement and animation loop are removed.
Text stays stationary, including during ordinary route fades.

Conservative coarse-wheel patterns ease briefly; ambiguous pixel input,
trackpad, touch, keyboard, nested scrollers and browser zoom remain native.
A wheel device cannot be identified definitively by WheelEvent, so detection
intentionally leaves ambiguous input to the browser.

The water targets 60 FPS desktop / 30 FPS mobile with 100ms elapsed-time
pointer smoothing. UI motion shares the soft cubic easing; musical timing
continues to use the existing Web Audio scheduling clock.

Verification results and comparison measurements are recorded below after runs.

## Stage 1 verification

- Required static gate: 102 unit tests, zero Astro/type errors, 31 pages and 619 local links/assets.
- Passed: motion input, hero physics/lifecycle, browser smoke, cinematic/navigation, mobile navigation, Audbhida experience and full Memory expansion/BFCache checks.
- Actual Edge GPU: ANGLE / AMD Radeon Graphics / Direct3D11.
- Three alternating fresh-context runs per device/route, using the existing audit conditions.

| Water draw cadence | Deployed baseline | Stage 1 |
|---|---:|---:|
| Desktop | 20.0 FPS | 60.0 FPS |
| Emulated mobile | 18.6 FPS | 30.0 FPS |

Scroll rAF p95 stayed about 16.8ms on desktop and emulated mobile. The mobile homepage recorded one 88ms baseline / 72ms candidate long task. Homepage JS grew by 281 encoded bytes; total response bodies grew by 253 bytes. No audio was requested before consent. Three load samples do not establish a loading improvement; mobile Notes LCP was 500ms baseline / 552ms candidate.

Draw-call cadence and main-thread rAF are not GPU presentation timestamps. Physical mobile, Safari, Firefox and 120Hz displays remain unverified.

Ignored local evidence: `.verification/motion-stage1/` (desktop/mobile captures, WebM recordings and GPU data), `.verification/motion-stage1-performance/` (three-run reports, water cadence and DevTools trace), and `.verification/stage1-*.log`. Large captures and traces are deliberately not added to Git.
