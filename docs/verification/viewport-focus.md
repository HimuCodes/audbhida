# Viewport focus and lighter interfaces

Historical verification of the initial edge treatment. The later coordinated
focus and ClientRouter pass is recorded in [depth-navigation.md](depth-navigation.md).

Continues `polish/mainline` from `2f22c3f`, checked against the matching remote
before editing. The original experimental checkout and its four untracked
paths remain untouched. Three Luna subagents handled menu/tokens, ordinary
arrows, and focused browser assertions; the primary agent integrated and
visually inspected the result.

## Implementation

| Files | Change |
| --- | --- |
| `src/components/base/ViewportFocus.astro`, `src/layouts/Base.astro` | Homepage-only, CSS-only fixed top and bottom backdrop masks. No new framework, client script, scroll polling or observer. Only the utility menu's external Links entry retains an arrow. |
| `TOKENS.css` | 6px desktop / 3px mobile blur; bounded zone heights; replace the layered shadow with one 3%-ink shadow. |
| `src/styles/global.css`, `src/pages/lab/index.astro` | Remove the old horizontal margin fog, specimen shadow and framing lines; keep nav above edge zones and lighter utility text/underline feedback. |
| `src/pages/index.astro` | Internal Drawer arrows now use → and the shared animation, replacing their local diagonal transform. |
| `src/pages/{404,about/index,lab/rhythm,made/index,made/[id],notes/index,notes/[id],sound/index}.astro` | Wrap existing navigation arrows in the same shared classes, including inline-block/transition on external arrows. Destinations, body copy and back-arrow meaning remain intact. |
| `scripts/verify-browser.mjs` | Four small assertions inside the existing smoke: passive/accessible backdrop, unfiltered main, immediate keyboard clarity and reduced-motion removal. No new test files or CI steps. |
| `SPEC.md`, this note | Record behavior and actual verification. |

The desktop bands are `clamp(64px,10svh,100px)` high; mobile bands are
`clamp(36px,6svh,50px)`. Each pseudo-element samples only its narrow edge with
`backdrop-filter`; a feathered CSS mask and 24%-paper wash blend it into the
clear center. The main element and its sections have no blur/filter. The
earlier left/right blurred atmosphere was removed so it cannot stack.

The zones have no pointer targets and are hidden from assistive technology.
Any `:focus-visible` in the document clears them immediately. Hovering an
artwork, specimen or photograph clears them with the existing short opacity
transition. Reduced motion, increased contrast and both immersive body states
remove them. A CSS feature query requires backdrop filtering and `:has` focus
handling; unsupported browsers retain an entirely clear page. There is no
separate menu-open main-content blur or scroll-driven section blur.

The menu keeps its four dots, native disclosure, destinations, Escape/focus
return, immediate Tab access, 44px targets and opacity/3px opening/closing
motion. Resting labels use soft graphite; hover/focus adds ink and a fine
underline. Drawer and About have plain labels; only external Links keeps ↗. The
single shadow is `0 8px 24px` at 3% ink; its 8px backdrop blur affects only the
surface behind crisp menu text. Solid grey row fills are gone.

Specimens retain the previous 2px artwork lift inside a stationary activation
frame. The ambient layer keeps its existing 0.5px blur without a shadow.
The separator rules, corner ticks and portal instrument borders are removed
from the Home/Lab specimens; visible keyboard outlines remain. Existing botanical
and sound instrumentation stays in its current context. Shared arrow travel
remains 2px in the corresponding direction over 140ms, including focus, with
reduced-motion transitions disabled.

The hero's renderer, artwork, dimensions and Sanskrit reveal, all personal
content, the approved lately copy, footer, audio engine and immersive controllers
are preserved. Nothing was merged or deployed.

## Verification

Before/after captures use identical **1440×1000** and **390×844** viewports and
matching scroll positions. Canonical no-JS artwork prints keep wave phases
from confusing the CSS comparison. Actual renders were inspected for closed
and open menus, top/bottom section boundaries, central reading clarity and
keyboard focus. The mobile focus capture shows a crisp Memory specimen and
its existing blue keyboard outline with the backdrop cleared.

Local evidence lives under ignored `.verification/ambient/{before,after}/`.
The existing production browser smoke uses the real JavaScript/Canvas/audio
lifecycle, reduced motion, touch emulation and no-JS routes. It passed the new
focus assertions, immediate menu Tab/Escape, content integrity, opt-in/selected
audio loading, same-Canvas Audbhida return and Memory's core lifecycle. All
102 unit tests and generated output checks passed (31 pages, 541 local links).

The final required gate was **28.33s locally**, with installed dependencies
and Edge: static/type/unit/build/output **17.88s**, production browser/audio
smoke **10.45s**. Build process wall time was **4.39s** (Astro's internal build
timer: **2.91s**). No required checks or meaningful tests were removed; the
existing two-command CI gate and manual diagnostics remain unchanged. These
are local observations, excluding installation, upload and publication; no
hosted deployment timing is claimed.

Physical mobile hardware and Safari were not tested. No new continuous client
work or continuously animated filter was introduced. The final CSS-support
guard was rechecked successfully by the same required gate before push.
