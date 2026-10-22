# Mainline polish

Baseline: `origin/main` at `ed37040c88f551bc832a97987e8a52f619a70b4e`
(merged CI checks), on the fresh `polish/mainline` branch. Work lives in
`.qa/polish-mainline/`; the original `codex/audbhida-canopy-light-hybrid`
checkout and its four untracked paths were preserved. No experimental branch
was cherry-picked. No merge or deployment is part of this work.

## Changes

| Files | Purpose |
| --- | --- |
| `TOKENS.css`, `src/styles/global.css` | Neutral #FBFBFB page, white floating surface, #F2F2F2 secondary surface, lower-contrast hairlines, graphite text, pink #D85B8B heart; existing artwork pigments and dark overrides retained. |
| `src/components/home/HeroWater.astro`, `src/lib/hero-water.ts` | Larger desktop moonwater and a narrow outer mask; initial live render honors the current light input, including activation during loading. Same shader, image, aspect ratio, Sanskrit reveal, easing and lifecycle. |
| `src/layouts/Base.astro`, `src/lib/footer-clock.ts` | Keep h., quote and toggling heart. Remove redundant external home link and, following Himu's follow-up, About, RSS and the year. Add local IST time with minute-aligned updates, visibility/pagehide cleanup and BFCache resumption. RSS discovery remains in the document head. `links.home` remains defined. |
| `src/data/now.ts` | The four supplied current-life entries, in the existing lately layout. |
| `src/pages/index.astro`, `src/pages/lab/index.astro`, `src/pages/drawer/index.astro` | Wrap existing arrows for 2px directional feedback, add 1.012× photographic response and gentle Drawer row feedback. Preserve section order, specimens, writing and content routes. |
| `scripts/verify-browser.mjs`, `scripts/verify-ui-v096.mjs` | Update the pink-heart assertions to wait for the actual color transition; check footer clock, final link set, immediate menu Tab access and Escape/focus return in the existing smoke. |
| `scripts/verify-memory-expansion.mjs` | Move five injected-failure/interruption cases behind the existing full diagnostic option; keep the real mobile study, focus, return, Forward, render cleanup, reduced-motion and cached lifecycle in shipping smoke. |
| `tests/ink-renderer.test.ts`, `tests/ink-model.test.ts` | Remove one self-comparison test and one unused variable; retain all actual painter fingerprints, deterministic replay, graph, budget and occurrence coverage. |
| `scripts/verify.mjs` | Run read-only unit tests alongside Astro/type validation, then build and verify output; print each stage's actual duration. |
| `.github/workflows/verify.yml`, `.github/workflows/diagnostics.yml` | Move the separate full audio-loading matrix to manual diagnostics; production browser smoke retains trusted enable and bounded loading with held sample responses. |
| `README.md`, `SPEC.md` | Markdown publishing guide and accurate descriptions of the polished surfaces, footer and current verification boundaries. |

## Interaction and optical treatment

The utility dots move by 1px on hover/focus and spread slightly when open.
Its white surface has an 8px backdrop blur, a hairline and diffuse shadow;
text remains sharp. Opacity and 3px vertical movement take 180ms. Opening
exposes keyboard targets immediately; supported browsers defer the native
closing hide to allow the fade. Other browsers retain native details behavior.

Lab artwork lifts 2px inside its stable activation frame over 240ms on hover
or keyboard focus. Keeping the activation frame still preserves interrupted
Memory entry and scroll restoration. Only its
empty ambient pseudo-layer receives 0.5px blur and a diffuse shadow. No image
is duplicated or blurred. Quiet outer-page atmosphere uses isolated, static
16px-blurred pseudo-elements beyond the content at desktop widths; its pigment
is only 1% graphite and it is absent below 1280px. It was reduced after inspecting
the first desktop comparison. The center, text and controls stay unfiltered.

Existing link underlines darken over 140ms; existing arrows travel 2px.
Photography scales inside its original boundary. Drawer rows change color
without new cards. The heart has a 260ms, 1.16× glyph pop, retains pink fill
while pressed, and toggles back. Reduced motion removes CSS animation and
transitions; the existing hero and immersive reduced-motion modes remain.

## Hero comparison

Before and after were captured at **1440×1000** and **390×844**, using the same
canonical reduced-motion print to avoid comparing different wave phases.
The larger desktop size was retained after visual inspection. Additional
responsive checks cover 320, 390, 650, 760, 768, 1050, 1280, 1440 and 1920px.

- Desktop above 1050px: **370×258.88px** (previously 340×237.89px).
- Tablet through 1050px: **220×153.92px**.
- Mobile through 760px: **210×146.92px**, capped at 66% of its column; at
  320px the measured width is approximately 187.56px.

The two intersected linear masks feather only the outer 3% horizontally and
4% vertically. The image and Canvas use the same mask; the focus outline is
outside that layer. No new lighting system, halo or audio was introduced.

## Copy and footer

The existing lately heading and labels remain, with:

- working — Network operations at StarTech Networks
- learning — Generative art, sound, and systems that grow from simple rules
- making — Modular synthesis, one patch at a time
- thinking — When does a system start to feel alive?

The footer keeps “life is just dreams turning into entropy” verbatim. Its
clock uses `Intl.DateTimeFormat`, `Asia/Kolkata`, and a 24-hour clock. Space is
reserved before enhancement; no JavaScript shows `IST`. No geolocation,
network time request, live announcement or persistent heart tracking was added.
All existing transmissions and writing remain unchanged; the optional extra
fragment was omitted to preserve the compact composition.

## Verification audit

Latest mainline had already separated most exhaustive diagnostics. Both GitHub
workflows and all package commands were audited. The final required path is
Astro/types and units in parallel, followed by the production build, static
content/output integrity, and one production browser/audio smoke. Astro check
and build stay sequential because both sync `.astro` content/types. No
production asset, test file or dependency was deleted.

The separate `pnpm test:audio:loading` step moved from required verification to
the existing manual diagnostics workflow to meet the requested sub-minute
deployment-check budget. Shipping smoke now holds the selected sample responses,
asserts that sound enables while they remain pending, and enforces the four-file
loading bound in the real production bundle. Its existing no-fetch-before-consent,
trusted AudioContext, fresh silent direct entry, single owner and hidden-tab stop
checks remain. The manual command still covers late mute, failed recordings,
delayed joins, sustained settings and six-seed decoded-bank eviction; it passed
before the move. Full offline audio renders, hero optics, UI matrices, Memory
physics and the exhaustive immersive diagnostics also remain manual. No useful
diagnostic was deleted.

The one removed test concatenated `reviewedPigmentCalls` over three kinds,
then compared it to concatenating that same helper once per kind. It was a
self-comparison of the test helper, already subsumed by the three independent,
pinned painter fingerprints. Those fingerprints remain unchanged. Unit count
is 102, down from 103 solely for that reason.

Five Memory failure-injection cases (Escape/Back during animation, Escape/Back
during loading, and a thrown expansion animation) now run only with `full:true`.
They remain in `pnpm test:experience` and the manual diagnostics workflow. The
shipping smoke still exercises actual immersive rendering and cleanup.

## Measurements and results

Measurements use Node 24.19.0 on this Windows machine, installed dependencies,
and the installed Edge browser. They are local observations, not GitHub-hosted
runner timings. Before: static gate **50.20s**, browser **22.21s**, focused
audio loading **22.68s**. The initial run includes colder caches; differences
must not be attributed solely to the removed self-comparison test.

Final required gate, run sequentially without concurrent diagnostics:

| Check | Result | Duration |
| --- | --- | --- |
| Static/type/unit/build/output gate | Pass; 102/102 units, no Astro errors/warnings/hints, 31 pages and 541 local links/assets | 38.38s |
| Production build within that gate | Pass; Astro's own build timer is 7.19s | 11.36s process wall time |
| Required production browser/audio smoke | Pass, including held-response loading | 18.28s |
| Entire required gate | Pass | **56.66s** |
| Full standalone audio-loading matrix, now manual | Pass when last run | 21.60s |

The user's final **under-one-minute required-check budget was met locally**,
after dependencies/browser installation. It includes the production build;
it excludes install, artifact upload and Pages publication. No deployment or
Linux CI timing is claimed. The earlier approximately 30-second aspiration
was superseded by that limit. The initial 50.20s static baseline and final
38.38s observation include cache/runtime variability as well as concurrency.
There is no promise that a slower CI runner or future change takes the same time.

Additional checks passed:

- Hero optics and deterministic print; light steering, keyboard/touch/native
  pan, hidden/offscreen/immersive pause, context loss/restore, reduced-motion
  and no-JS/no-WebGL fallbacks.
- Full Audbhida experience: trusted sound during FLIP, same Canvas/garden,
  fixed/evolved portals, settings/seed/history, interrupted and repeated entry,
  keyboard, mobile, reduced motion and no-JS identity.
- Full Memory expansion: all five cases moved out of shipping smoke, failed
  history push, HTTP/markup failure, prior inert/body/title state, actual desktop,
  mobile/landscape/reduced rendering, Forward, focus/scroll restoration, cleanup,
  and the browser's real BFCache return.
- Existing eight-size UI matrix: recording players, seek, one owner, hidden-tab
  stop, no audio prefetch, native fallback, Drawer deep links, Memory motion,
  stills, context restoration and touch scrolling.
- Focused polish checks: exact lately copy, fast menu Tab/Escape/outside/touch
  and no-JS operation, ambient-only specimen blur, photograph focus, pink-heart
  state/keyboard/touch, nine responsive hero widths, dark surface override,
  reduced-motion styling, IST minute rollover, hidden-tab pause, BFCache resume,
  stable clock width and static fallback. No uncaught page errors.

The first optical pass exposed two issues that were corrected before delivery:
the native details closing transition briefly withheld keyboard targets on
opening, and transforming Memory's activation frame caused browser automation
to reposition it before activation. Opening now exposes links immediately;
the artwork lifts inside an untransformed activation frame. Both corresponding
diagnostic paths passed afterward. Optional UI's old red-heart assertion was
also updated to wait for the intentional pink transition, rather than sampling
its initial frame. Existing source/media/writing fingerprints all pass.

The implementation and diagnostic cleanup were committed separately as
`2306d5d` and `fac6a21`; the final sub-minute gate and documentation form
separate subsequent units. Feature-branch push does not publish the website.

Local evidence is retained under ignored `.verification/polish/` (matching
before/after captures, interaction captures, dimensions, clock/lifecycle
results and required-gate timings). Browser emulation is not a physical-device
or Safari test. No new publishing schema, route convention or framework exists.
