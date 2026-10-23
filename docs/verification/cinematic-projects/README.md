# Project studies and performance review

Baseline: deployed main `021529071bb129cc9ac31e718604010d54441f28`, built locally
with the same dependencies and served beside the candidate. No CDN comparison.

## What changed

- CableScope: idealised outgoing/reflected pulse SVG with a native termination
  select. Updates only on change; no animation loop, acquired signal, ML prediction,
  distance calculation, radio access or network activity.
- LoRaPwn: native disclosure study of physical, firmware and research layers.
- Slipper Zero: native disclosure study of PCAP and HCCAPX capture formats.
- CableScope and Nirvanagni: semantic HTML architecture flows replace faint
  light-on-paper code blocks. Future text fences explicitly inherit graphite ink.
- Ginti and the Nirvanagni control study keep their existing behavior.

Project stages and claims come from the existing project Markdown and canonical
profile source. Reflection polarity was cross-checked against
[TI's TDR application note](https://www.ti.com/lit/an/snla428/snla428.pdf).
The reflection study is an illustration, not a calibrated electrical simulation.

![Faint original flow](flow-before.png)
![Readable authored flow](flow-after.png)
![CableScope reflection study](reflection.png)
![LoRaPwn layers](radio-layers.png)
![Slipper Zero formats](capture-formats.png)

## Browser checks

`pnpm test:projects` checks five project pages at 320, 390 and 1440px,
label contrast, keyboard selection/disclosures, no-JS content, horizontal overflow,
no pre-consent audio and no idle trace mutations. The full static gate passes
102 tests, Astro reports zero errors/warnings, and 31 pages/619 local links verify.
Production browser smoke, UI, HeroWater, mobile navigation, immersive Audbhida,
Memory and cinematic lifecycle checks passed during this branch review.
The final cinematic rerun verifies a pixel-identical central reading field,
actual edge blur, bounded scrolling displacement, settling, lifecycle reset,
collection links, history and accessibility fallbacks.

## Performance method

`pnpm audit:performance` is an explicit manual audit, not part of the simple test
suite. It requires `.verification/baseline-source/dist` built from the baseline
commit, the current production `dist`, free ports 4390/4391, and Playwright's
Chromium (or `BROWSER_PATH` pointing to installed Edge).

Three fresh contexts per route/variant; caches disabled; alternating order.
Desktop 1440x900 is unthrottled. Emulated mobile 390x844 uses 4x CPU,
100ms latency, 1.6Mbps down and 750kbps up. Scroll runs are isolated from
screenshot capture and other tests; mobile keeps 4x CPU throttling.
These are lab observations on this host, not field INP, field Core Web Vitals,
a Lighthouse score, or evidence of 120Hz performance on a physical device.
Payloads are encoded response bodies including the document and preloaded JS;
HTTP headers are not included. LCP is the three-run median, CLS the largest run.

## Scroll correction

The first throttled mobile homepage audit exposed 33-50ms p95 frame intervals
while the live water and lens ran together. Isolation identified per-frame
filtered-strip height changes. Fixed-size strips now extend 3px/6px offscreen
and translate by the existing capped displacement. Mask stops account for this
overscan. Resting coverage, blur radii, halo strength and native content motion
are preserved. This corrects the cost without substituting a static haze.

The earlier report is preserved as `before-compositor-optimization.json`.
Final results are in `performance.json`; the compressed raw CDP trace
`notes-scroll-trace.json.gz` opens after decompression in DevTools Performance.
Screenshots are review evidence in docs, never public page assets.

## Limits

Headless Edge on this Windows host is the measured browser. Older Chromium's
headless software compositor behaved differently in an earlier run; physical
mobile GPUs, Safari and Firefox remain unverified. Emulation cannot establish
their frame pacing. A few individual scroll long tasks can still occur, and
three samples do not establish a statistically meaningful loading improvement.
No merge, production deployment or domain changes are included.

## Final measured comparison

Measured browser: Edge 155.0.4283.62. Milliseconds unless labelled bytes.

| Device / page | LCP main → branch | CLS main → branch | JS bytes main → branch | Total body bytes main → branch |
|---|---:|---:|---:|---:|
| desktop / | 124 → 128 | 0.0283 → 0.0284 | 20919 → 20944 | 550694 → 551163 |
| desktop /notes/ | 68 → 76 | 0.0004 → 0.0065 | 11776 → 11795 | 82664 → 83514 |
| desktop /made/cablescope/ | 60 → 92 | 0.0004 → 0.0004 | 11776 → 12360 | 83920 → 87767 |
| mobile / | 672 → 740 | 0.0068 → 0.0062 | 20919 → 20944 | 316152 → 316621 |
| mobile /notes/ | 464 → 504 | 0.0000 → 0.0000 | 11776 → 11795 | 82664 → 83514 |
| mobile /made/cablescope/ | 444 → 556 | 0.0000 → 0.0000 | 11776 → 12360 | 83920 → 87767 |

| Scrolling | p95 main → branch | Long tasks main / branch |
|---|---:|---:|
| desktop /notes/ | 17.0 → 16.8ms | [] / [] |
| desktop / | 16.8 → 16.8ms | [] / [] |
| mobile /notes/ | 16.8 → 16.8ms | [] / [] |
| mobile / | 16.8 → 16.8ms | [64] / [68] |

All measured loads requested zero audio files before consent. CableScope adds
584 encoded bytes of project JavaScript; the other two new studies add none.
The homepage remains within about 0.5KB of main in total encoded body payload.
Interaction duration samples and load long-task totals are in the JSON; the
CableScope selector and baseline utility menu are different interactions, so
their maxima must not be read as an INP improvement.

The automatic-frame scrolling probe measures main-thread rAF pacing, not GPU
presentation timestamps. The raw wheel-scroll trace and visual recording
complement it; physical-device checks remain necessary for a cross-browser
performance claim.
