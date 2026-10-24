# Motion continuity

The final controller applies Oyin's Lenis curve (0.09 / 0.95) only to clear
mouse-wheel detents. Himu's latest local review restores native precision / trackpad
scrolling. A precision sequence keeps larger subsequent deltas native for 300ms.
Touch, keyboard, nested scrolling, zoom and reduced-motion fallback remain native.
The water holds its existing bitmap during page scrolling and resumes after 140ms
of inactivity; pointer/keyboard input can release that hold immediately.

Baseline: deployed main `6d3590b5f55d824cd27b0ff2536b2f04bceca22f`.
The six masked blur strips remain fixed; their velocity-driven displacement
and animation loop are removed. The latest review strengthens the top exit
into paper and makes the bottom quieter, as documented below. Image halos remain.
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

## Reference glide and subsequent input correction

The public Oyin bundle inspected on 24 October 2026 initializes Lenis with
`lerp: .09` and `wheelMultiplier: .95`, driven by GSAP's ticker. This site
uses those scroll settings directly, without GSAP or Oyin's section animations.
Sources: [Oyin bundle](https://www.oyin.design/assets/index-CjxIzqK1.js) and
[Lenis](https://github.com/darkroomengineering/lenis).

Lenis is dynamically imported only for fine-pointer, non-reduced-motion ordinary
pages. Its split chunk is 18.81KB minified / 5.45KB gzip in this build; it has no
new runtime dependencies. The frame loop runs only while gliding and is primed
after idle so a new gesture cannot snap through elapsed wall time. Input reversal,
keyboard/pointer/touch input, hidden tabs, navigation and immersive entry cancel
old momentum. Actual document scroll positions preserve anchors, sticky layout
and Astro's history/focus restoration.

A 120px input measured 46px at 100ms, 98px at 350ms and settled at 114px,
showing the intended long tail and 0.95 multiplier. The initial full-desktop revision also smoothed fine trackpad deltas; Himu
subsequently requested native trackpads, and those deltas are now bypassed. The updated motion check verifies reversal, cancellation,
native exceptions, repeated navigation and zero scheduled frames at rest.
The earlier three-run per-stage reports describe the pre-Lenis versions; they
are retained as historical measurements, not claimed as a final glide audit.

Final glide verification results follow below.

## Stalled-scroll diagnosis and correction

A real mouse-wheel sequence at 4x CPU stress compared normal, no-blur and
no-art variants across Hero, Lab and Notes, three runs each. Lab and Notes
had no >33ms intervals. In the Hero sequence, disabling the blur still left
long tasks; pausing the live artwork removed them. A second three-run isolation
paused only the water: normal runs reached 50–83ms frame intervals, while
water-paused runs stayed below 18ms with zero long tasks. Removing blur alone
did not remove the stalls. These are lab diagnostics with a shared local GPU,
not field measurements or proof that blur is free on every device.

The water now holds the real existing Canvas bitmap while scroll input / page
motion is active, preserving the paint and pausing scene/ripple time. It resumes
140ms after the last scroll; it still targets 60/30 FPS when stationary and
responds immediately to direct activation. Memory, music and Signal timing
are unchanged.

The diagnosis also reproduced an idle-cancellation bug: after expanding About,
an unconditional Lenis scroll reset could clamp native scrolling to a stale
document height and move the clicked link. Cancelling now writes scroll only
when an actual glide is running. The disclosure/focus regression and full
immersive entry/return checks cover that failure.

WheelEvent has no reliable hardware-device identity. Detection deliberately
prefers native behavior for ambiguous or precision input, rather than smoothing
all desktop wheel events. Native input does not receive redundant scroll writes.

After-fix measurements and verification follow below.

The final wired hold/resume build repeated the same stressed wheel sequence
three times with the blur retained: maximum intervals 16.9 / 17.2 / 17.3ms,
zero intervals over 33ms and zero long tasks. The hero browser check verifies
that draw calls actually stop during page motion and resume afterwards;
keyboard/touch/ripple checks retain the direct interaction behavior.
The static gate passes 103 tests with zero type errors. Final logs are
`.verification/final-*.log`; isolation data remains ignored in
`.verification/glide-isolation.json`, `.verification/water-isolation.json`
and `.verification/water-isolation-after.json`.

Final native-trackpad / scroll-priority verification: full static gate, motion, hero hold/resume, ripples, production browser smoke, cinematic/navigation, mobile navigation, full Audbhida experience and full Memory expansion/BFCache all passed.

## Scaled mouse-wheel recognition

Local review found that accepting only 100/120 CSS-pixel multiples could reject
a physical mouse notch when system scroll distance or display scaling changed
the pixel delta. A browser regression first failed for 53.3px with a full
120-unit notch. Recognition now also uses the browser's legacy notch signal,
accepting raw or DPR-normalized full ticks with rounding tolerance.
[Chromium's WheelEvent implementation](https://chromium.googlesource.com/chromium/src/+/HEAD/third_party/blink/renderer/core/events/wheel_event.cc)
exposes tick and pixel data separately. This non-standard signal supplements
the line-mode/pixel fallback; the native precision-gesture guard still wins.

Browser checks pass for 40/53.3/80px mouse steps, a 1.5x display-scaled notch,
actual settled distances, and a precision gesture whose later event resembles
a notch. The static gate retains 103 passing tests and zero type errors.


## Downward backsteps and cold Lab initialization

Local reproduction caught two controller failures. Native scrolling before its
scroll event reached Lenis left an idle target behind the visible page; a new
positive wheel moved from 600px back toward 114px. Cancellation now uses public
stop/start to reset animation and target without writing or clamping scroll.
A first rAF timestamp older than the wall-clock priming time also gave Lenis a
negative timestep: real positive wheel input produced 3-4px upward first frames.
The clock is now monotonic. Browser regressions cover both event-order and
first-frame clock boundaries, alongside the existing native input guards.

A 4x-CPU profile of scrolling into the Lab found a separate 99-124ms long task
in cold Audbhida artwork initialization. Its existing lazy loader now waits for
shared scroll idle before importing/mounting, rechecking after imports. The
canonical preview and real link remain available; renderer, Canvas ownership,
sound consent and Web Audio scheduling remain independent and unchanged.
A browser regression first failed while the artwork initialized during scrolling,
and now checks that it waits and initializes when motion settles.

Nine real-wheel sequences (three each in Hero, Lab, Notes, 1440x900, 4x CPU)
had zero backsteps and zero long tasks. First-run recording and concurrent
verification affected two maximum intervals (50.6/66.5ms); later runs were
17.1-17.4ms. These are rAF intervals on a shared AMD/ANGLE Direct3D11 GPU,
not physical presentation timings or proof of smoothness on every device.
Ignored diagnostic evidence: `.verification/backstep-stress/` contains the CPU
profile, wheel measurements, GPU status and a hardware-accelerated recording.

Backstep follow-up: the 103-test static gate, expanded motion regression, production browser smoke, cinematic checks, mobile navigation, full Audbhida experience and Memory expansion/BFCache checks passed.


## Fixed top exit into paper

Following Himu's local review, the original top lens now has a stronger, bounded
focus falloff and an unfiltered paper veil. At 1440x900 the zone is 144px high,
with 7px peak blur; at 390x844 it is about 101px with 5px peak blur. Short
viewports use 16svh. The last 14px are opaque paper, so exiting ink is concealed
rather than left as a blurred smudge. The bottom is reduced to a quieter falloff.
The six existing masked blur strips remain; one CSS pseudo-element supplies
paper opacity. There is no new JavaScript, animation loop or per-element filter.
Keyboard focus, menus, navigation and immersive entry clear the entire lens;
high contrast, reduced transparency, forced colors and unsupported CSS retain
the existing clear fallback. Reduced motion retains static geometry.

Three alternating old-lens/new-exit real-wheel runs at 1440x900 and 4x CPU
measured before max 16.8/18.0/17.5ms and after max 17.0/17.0/17.3ms.
All six runs had zero backsteps, zero >33ms intervals and zero long tasks.
These rAF intervals do not establish physical 120Hz performance. Actual GPU:
AMD Radeon via ANGLE/Direct3D11. Local recordings and desktop/mobile screenshots
remain ignored in `.verification/exit-veil/`; the before comparison uses the
previous CSS with identical current JavaScript, not a different deployment.

Exit follow-up passed: the 103-test static gate, motion input/clock/idle-load checks, hero lifecycle, ripple physics, production browser smoke, cinematic pixel/focus/accessibility checks and mobile navigation. The veil adds CSS only, with no new JavaScript, assets or dependencies.


## Directional paper exit

Himu's next review requested a matching exit for upward travel. Two mirrored
CSS paper veils now crossfade on actual document direction: top for down, bottom
for up. Shared passive scroll handling writes the direction attribute only when
it changes after 6px of travel; it creates no rAF loop. The last direction stays
at rest. Native trackpad/touch behavior, nested scrolling, fixed blur kernels,
focus/menu/immersive clearing and route cleanup are preserved. Reduced motion
retains the static top veil. Desktop/mobile direction, tiny reversal deadband,
input without actual movement, reduced motion and route reset checks pass.


## Audited runtime redundancy

The paper-grain layer was pixel-identical when disabled in six original views
and additional 1.5x/2x/3x density checks. Its stylesheet moved intact into
`docs/archive/optics/`; the original SVG and decision history remain. Inert
scroll-displacement markers were removed; verification now checks actual blur
kernels and strip bounds. A failing covered-portal regression also caught
Audbhida painting behind opaque Memory. The Memory owner now emits its existing
visibility event and the portal freezes only drawing via its existing controller;
return resumes the same Canvas and preserves independent scheduling. Detailed
payload, memory, ablation and limitation data: [effects audit](effects-memory-audit.md).

Final mirror validation caught bottom pseudo-element ordering: the paper veil must sit above the fixed blur strips at both edges. Both veils now use the same stacking level; top and bottom pixel fixtures verify exact paper concealment.
