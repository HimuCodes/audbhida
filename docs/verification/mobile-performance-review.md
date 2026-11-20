# Phone performance review — 28 October 2026

Reviewed after the final Made/Lab composition and footer-contact cleanup. This
review makes no further visual or runtime changes. Candidate source commit:
`ba79b64faaaac91529f597a5e10e3780e28100ed`. Baseline: deployed `2a97ebd` built locally.
The review was initially PR-only. Himu explicitly authorized publication after
the final LoRaPwn refinement on 28 October 2026, superseding that hold.

## Method and coverage

Installed Edge, three alternating cold-cache runs per route/variant/device.
Desktop 1440×900 unthrottled; phone 390×844 with 4× CPU throttling, 100ms latency,
1.6Mbps download and 750kbps upload. No other local browser tests or builds ran
during the comparison. Local production previews isolate the code comparison.

A separate CDP trace/network/accessibility pass inspected Home, Made and Lab.
Native DevTools insight tools are unavailable, so Playwright/CDP collected the
raw browser evidence. Raw traces remain ignored under `.verification/mobile-review`;
[all comparison samples](discovery-depth/mobile-performance.json) and
[loading/network/accessibility details](discovery-depth/mobile-loading-path.json)
are committed for review. None of this tooling runs in CI.

These are lab measurements, not field Core Web Vitals or Lighthouse scores.
The local hostname suppresses the production-only Cloudflare analytics beacon;
that production overhead and real CDN/network cold starts are not included.
There is no field INP, native Safari/iOS/Firefox or physical low-end-phone result.

## Results

LCP medians, in milliseconds. JS is the phone's initially downloaded script
response bodies, before intentional model/artwork activation.

| Page | Desktop baseline → PR | Phone baseline → PR | Phone initial JS baseline → PR |
| --- | ---: | ---: | ---: |
| Home | 288 → 372 | 1800 → 1764 | 23.4 → 23.4 KB |
| Made | 248 → 284 | 1536 → 1580 | 13.5 → 13.5 KB |
| Lab | 228 → 188 | 1664 → 1292 | 52.9 → 14.2 KB |
| CableScope | 208 → 256 | 1528 → 1756 | 14.4 → 17.0 KB |
| Sound | 296 → 292 | 2064 → 2088 | 18.9 → 19.5 KB |

The phone medians are within the [2.5-second LCP reference target](https://web.dev/articles/lcp),
but three local runs do not establish a field 75th-percentile pass or universal
sub-second loading. Home, Made and Sound are broadly similar to the baseline in
this sample. CableScope is 228ms slower at the median after restoring its visible
2D explanation and additional content; that is a real tradeoff, not a speed gain.

Lab is the clearest improvement: 38,692 fewer initially downloaded JS bytes,
**73.1% less** on the phone profile. Its static 2,330-byte Audbhida print avoids
starting the live garden renderer on the listing page. Median LCP is 1664 →
1292ms in this comparison. This should not be generalized to all hardware.

Layout shift: zero across phone runs; maximum desktop shift is 0.00068 on Sound.
Menu interaction samples range up to 224ms under the throttled profile. These
individual event timings are not field INP, and the tail deserves a real-phone
check before claiming uniformly instant interaction.

Controlled programmatic scroll checks on Home and Notes measured p95 request-
animation-frame intervals of 16.8–17.0ms on the candidate phone profile, with no
observed long tasks during the 3.5-second scroll windows. This is not a presented-
GPU-frame measurement or a substitute for native touch testing. It finds no new
scroll regression here, but cannot rule out device-specific blur/GPU cost.

## Findings and next priorities

1. **Keep the on-request boundary.** No recordings load on arrival in any of the
   five routes. Home/Made/Lab network traces do not fetch model SVG geometry,
   PDFs or audio. The hardware's 716KB/548KB/169KB raw SVGs stay behind an explicit
   state choice; 29KB/22KB/20KB prints do the initial work. The existing paper
   suite also verifies no PDF fetch on scroll or hover. There is no evidence
   that deleting the models is needed for initial loading.

2. **The bench photo is the clearest remaining transfer opportunity.** Home
   fetches the same 149,738-byte, 960×720 JPEG for both the photo and its subtle
   halo (one shared resource, not two downloads). It is the largest observed
   Home resource. A local buffer-only trial of a 680px AVIF at quality 65 was
   85,316 bytes, about 43% smaller. That is a candidate size, not an accepted
   quality result. A naive 680px WebP at quality 88 was 152,582 bytes—larger than
   the original. Any follow-up should preserve the original, compare the flower,
   face and grain, serve responsive sources, and let the halo share the selected
   resource. No image replacement is made by this review.

3. **Cold main-thread work still matters on weak CPUs.** Detailed 4× traces
   contain long module-evaluation and layout tasks; the comparison's observed
   long-task-excess totals are roughly 0.76–1.19 seconds on phone loads. This is
   not Lighthouse TBT: the observation window extends after load. Detailed trace
   instrumentation also adds overhead. The traces alone do not isolate one
   removable module as the cause. A later focused profile should separate font
   layout, router initialization and WebGL setup on an actual slow phone.
   Preserve the existing font preload; do not add speculative preloads.

4. **Keep the current motion protections.** Touch remains native; the desktop
   wheel-easing library is not downloaded in the phone profile. Water uses a
   288px surface and a 30fps mobile paint cap, and pauses during scrolling,
   hidden tabs and immersive artwork. Studies are finite; players draw only
   while visibly playing. Blur and water still incur GPU cost, so verify those
   on target hardware before changing their appearance. No water, optics,
   typography or interactive behavior was changed for this review.

5. **Do not expand CI or alter hosting to chase a score.** Live HEAD checks on
   himu.me, the bench photo and Inter font returned 200 with `max-age=600`.
   Those checks do not establish compression behavior or real-user LCP. Hosting,
   domains, analytics and the static-only CI workflow remain unchanged.

The Home/Made/Lab accessibility snapshots found no unnamed links or buttons.
Keyboard, touch, reduced-motion and no-JS behavior have broader verification in
[the release record](discovery-depth.md). This is an observation about those
snapshots, not a complete accessibility conformance audit.

Guidance consulted: [web.dev LCP](https://web.dev/articles/lcp) and
[optimizing LCP](https://web.dev/articles/optimize-lcp), including their distinction
between lab measurements and actual visitor experience.
