# Loading and interaction performance

26 October 2026. Audited with the web-perf skill, Playwright and Chrome DevTools
Protocol in installed Edge 156. Dedicated DevTools insight MCP tools were not
available; raw cold-load/scroll traces, network timing, layout-shift sources and
accessibility trees were collected directly. This is local lab evidence, not
field Core Web Vitals or a Lighthouse score.

## Targets

Google's current good thresholds are LCP ≤2.5s, INP ≤200ms and CLS ≤0.1,
assessed at the 75th percentile of real visits separately for mobile and desktop.
One second is the owner's stretch target for the useful first screen, not a
promise that every optional asset finishes downloading on every connection.
Field INP and real visitor percentiles remain unmeasured.

Sources: [Web Vitals](https://web.dev/articles/vitals),
[LCP diagnosis](https://web.dev/articles/optimize-lcp),
[critical preloads](https://web.dev/articles/preload-critical-assets),
[native image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading),
[dynamic imports](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import),
[HTTP caching](https://web.dev/articles/http-cache).

## Final cold-load comparison

Three fresh contexts per route/device/variant, alternating baseline and candidate,
with cache disabled. Baseline: `5800ba4`. Candidate: `d17fee2`.
Desktop: 1440×900, unthrottled. Mobile: 390×844, 4× CPU, 100ms latency,
1.6Mbps down / 750kbps up. Values are median LCP in milliseconds.

| Page | Desktop before → after | Mobile before → after |
|---|---:|---:|
| Home | 252 → 268 | 1236 → 1360 |
| CableScope | 252 → 208 | 840 → 1088 |
| Slipper Zero | 308 → 220 | 904 → 1124 |
| Privacy Pi | 252 → 184 | 1288 → 1052 |

The sub-second mobile stretch target was **not achieved**. Every sampled LCP is
within the good threshold. Some former SVG figures did not count as LCP images;
the new genuine PCB prints do, so the project-page LCP element also changed.
Do not present this table as a universal speed improvement.

Final sampled CLS was zero on all four routes/devices. Sampled input durations
were 24–48ms desktop and 64–128ms mobile; these individual Event Timing samples
are **not field INP**. No recordings were requested before consent.

Initial mobile project payloads fell from 156881 to 127066 bytes (CableScope),
143226 to 114833 (Slipper Zero), and 136737 to 113066 (Privacy Pi). Their initial
JavaScript fell from approximately 23–24KB to 14.4KB. Home's initial payload grew
from 319716 to 348525 bytes on this mobile profile; desktop fell from 559703 to
353970. These include browser-selected nearby lazy images, not the full page.

## Changes tied to evidence

- The first combined implementation emitted 2.55MB of HTML. Native WebP prints
  and deferred geometry reduced final home HTML to about 43.6KB (baseline 35.5KB).
- The main 48KB Inter font was originally discovered through CSS around 600ms
  into a diagnostic mobile load. Its existing self-hosted URL is now preloaded;
  no font was replaced and the preload is not a claim of a fixed time saving.
- The primary model-page image was lazy-loaded despite appearing in the first
  screen. Those images and the first Made preview now load eagerly; offscreen
  images remain lazy and have explicit dimensions.
- The redundant secondary simulations are replaced by small static signal-path,
  capture-format and routing explanations. Their source stays preserved. Removing
  them simplifies the pages but does not remove the homepage's critical costs.
- PCB SVGs and their shared controller are requested in parallel only after a
  deliberate Structure/Principle choice. Scrolling and focus alone fetch none.
  The first print remains useful without JavaScript or on a failed request.
- Music-box initialization and requested PCB DOM insertion use the existing
  140ms scroll-idle signal. Route disposal aborts pending SVG requests. Models
  pause offscreen, in hidden tabs and behind immersive artwork.

| PCB | WebP print | SVG gzip estimate | SVG Brotli estimate |
|---|---:|---:|---:|
| CableScope | 29360 B | 107510 B | 78696 B |
| Slipper Zero | 21572 B | 87621 B | 64798 B |
| Privacy Pi | 19910 B | 28566 B | 21599 B |

Compression figures are calculated from the authored assets; production
negotiation must be checked after publication. The existing live GitHub Pages
HTML and CSS returned `Cache-Control: max-age=600`. Hosting/cache policy was not
changed. Vite continues to fingerprint JavaScript, CSS and fonts; normal browser
HTTP/module caches avoid downloading unchanged resources again when fresh.

## Scroll, accessibility and limits

Cold near-viewport SVG mounting originally produced a 484ms task in the sampled
throttled mobile scroll. After scroll-idle deferral, isolated Home and Notes
samples returned about 16.8ms p95 frame intervals, with no recorded long tasks,
on desktop and the 4× CPU mobile profile. This is not proof of 120Hz presentation.
The final on-request policy further avoids mounting merely because a visitor
scrolls past a PCB.

Cold-load accessibility snapshots reported no unnamed links/buttons. Keyboard,
focus, viewport-fit, no-JavaScript, blocked-asset and reduced-motion checks are
covered by the browser suites. Physical phones, Safari/Firefox and real network
TTFB remain unverified. Do not delete meaningful content for a zero-impact
optimization or equate a single lab run with actual visitor experience.

Raw evidence stays ignored under `.verification/home-discovery/`: `performance/`,
`performance-after-idle/`, `performance-reduced/` and `loading-path/`.
Reproduce with `scripts/audit-site-performance.mjs` (optional `--scroll-only`,
`--load-only`, `AUDIT_ROUTES`, `AUDIT_BASELINE_ROOT`, `AUDIT_OUT`) and
`scripts/audit-loading-path.mjs`. The release snapshot must be built first.

## 27 October release supplement

The final home keeps the Cosmic Day excerpt, main's spacing and quotation,
the two PCB invitations and contact links. The music box is Lab-only and manual.
No timed entrance remains.

A new matched three-run Home/CableScope comparison (before the final excerpt
wrapping and Lab print polish) used the same cold-cache/4× CPU/100ms/1.6Mbps
profile above. Home mobile median LCP was 1.636s on main and 1.640s on the
candidate; CableScope was 1.680s and 1.460s. Desktop medians were 256→272ms
and 288→220ms. Candidate sampled CLS was zero. This does not establish a
universal improvement or meet the owner's one-second stretch target.

Final diagnostic traces, including trace overhead, recorded mobile LCP at 2.232s
on Home, 1.680s on Lab and 1.204s on Inside Audbhida. These are single traced
loads, not medians, field INP or visitor percentiles. All named links/buttons had
accessible names in the captured AX trees. Raw evidence is ignored under
release-performance/ and release-loading-path/ in .verification/home-discovery/.

The substantial new optimization is Lab HTML: Inside Audbhida fell from
1,258,236 to 14,374 bytes; the Lab index from 1,272,987 to 29,124. This removes
duplicated SVG parse/DOM work on initial response. Existing responsive specimen
prints remain useful without JavaScript. The playable controller still mounts
near visibility after scroll idle, stays idle until winding and disposes on
navigation. Preview-only Lab visits do not start the music-box engine.

No changes were made to water, blur, analytics, domains or hosting. Further
first-screen optimization should be based on live response/render measurements;
the evidence does not justify deleting PCB content or adding a loading gate.
