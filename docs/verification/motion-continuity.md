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
## Stage 2 — physical water ripples

Click/tap completion creates a small height-field disturbance at a camera-projected
water coordinate. Its normal changes feed the existing reflection and moonlight
shader. A two-second envelope and a three-disturbance bank bound the work; oldest
entries are replaced. No new sound, texture, renderer or site-wide input effect.

The picker reuses the shader's exact noise bytes, camera and coarse ray-intersection
field. A geometry test round-trips contact rays across multiple times and aspect
ratios. Browser physics checks compare normal renders, deterministic repetition,
expiry and oldest-disturbance replacement against independent clean surfaces.

Pointer displacement above 8px or pointer cancellation prevents ripple activation.
Touch panning remains native. Enter/Space produces a centred disturbance, while
reduced motion draws a single static response without an animation loop. Hidden
and offscreen time is paused with the water; resizing preserves world coordinates.

Stage 2 verification and comparison measurements follow below.

## Stage 2 verification

- Required static gate: 103 unit tests, zero Astro/type errors, production build and content integrity.
- Passed: ripples, motion input, hero physics/lifecycle/fallbacks, browser smoke, cinematic checks, mobile navigation, UI playback/seek/ownership, full Audbhida experience and full Memory expansion/BFCache checks.
- Three alternating Stage 1 / Stage 2 water runs under three activations retained median 60.0 FPS desktop and 30.0 FPS emulated mobile.
- Homepage JS increased by 1,144 encoded bytes and total bodies by 1,149 bytes versus Stage 1. Notes and CableScope payloads were unchanged; all measured loads requested zero audio before consent.
- Scroll rAF p95 remained approximately 16.8ms. Emulated-mobile homepage long tasks were 62ms Stage 1 / 77ms Stage 2; there is no claim that every measured timing improved.
- Median homepage LCP was 156ms → 120ms desktop and 748ms → 764ms emulated mobile. These small three-run samples are lab observations, not field INP or proof of a loading improvement.

Ignored local evidence: `.verification/motion-stage2/`, `.verification/motion-stage2-performance/`, `.verification/ripples/` and `.verification/stage2-*.log`. Hardware/browser and physical-device limitations from Stage 1 still apply.
