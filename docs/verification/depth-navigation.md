# Final depth and navigation pass

Branch: `polish/mainline`, starting at pushed `caa4f33`.
No merge, publishing, domain or workflow changes.

## Result

The current content, #FBFBFB canvas, page geometry, artwork and footer sentence
remain. The header and footer use the owner's existing outlined `h.` from
[links.himu.me](https://links.himu.me/assets/favicon.svg), in the site's existing
graphite/signal tokens; no extra font or bitmap is downloaded. No additional
decorative glyphs, corner marks, frames, shadows or artwork effects were added.
The preceding restrained arrow hierarchy remains: external ↗, a few experience
entry → actions, the homepage ↓ invitation, and meaningful prose/diagram arrows.
Ginti's outer hairline stays neutral; its textarea retains the blue keyboard
outline.

## Focus and menu

`page-focus.ts` and `page-focus.css` coordinate three small treatments:

- The homepage edge backdrops keep their 6px desktop / 3px mobile maximum blur,
  with separate, broader bottom zones and gradual multi-stop masks. Paper tint
  is reduced to 7% to avoid washout.
- IntersectionObserver selects the section crossing 45% of viewport height.
  Adjacent visible photographs/specimens can soften by 0.5px. A separate
  observer allows that only when the entire visual wrapper is inside the clear
  central band, so it cannot overlap an edge backdrop. Text never receives
  section blur. Hovered/focused visuals stay crisp.
- The open utility menu isolates main content by 0.5px while navigation stays
  clear. It clears section and edge effects, closes on Escape/outside click or
  navigation, and returns keyboard focus on Escape. No gray row fills or new
  menu arrows were added.

The effects yield to immersive entry, route transitions, keyboard interaction,
reduced motion and increased contrast. Unsupported backdrop/mask CSS leaves the
edge treatment absent; missing IntersectionObserver leaves sections clear.
There is no scroll listener or animation loop for focus. Observers and toggle /
resize listeners belong to the current page and disconnect before a route swap.

## Navigation and lifetime

`Base.astro` uses Astro's built-in
[ClientRouter](https://v5.docs.astro.build/en/guides/view-transitions/).
Only main content gets a 200ms outgoing / 380ms incoming opacity and small
vertical movement. Navigation and the canvas have no route animation. Reduced
motion removes animation; browsers without native View Transitions use a plain
Astro swap. Edge focus pauses until the route transition finishes. There is no
artificial fetch delay, additional router/framework or blanket prefetching.

`page-lifecycle.ts` gives bundled scripts one `astro:page-load` registration
with cleanup on `astro:before-swap`. Artifact controls, hero, Memory, players,
Drawer hash handling, instrument/portal observers, footer clock, heart and menu
all mount for each visited document. Their owned listeners, subscriptions,
observers, timers, audio and renderer resources are released before swapping.
Async imports check page/activation ownership before mounting.

Audbhida and Memory retain the separate expansion in `transition.ts`. Their
history entries keep Astro's metadata but are consumed before the router's
ordinary traversal handler. Returning preserves the source/scroll/Canvas;
stale Memory origins cannot intercept an Audbhida return. Direct immersive
entry remains silent. Signal controllers suspend for persisted BFCache pages
and dispose for permanent departure. Shared tab consent and one audible owner
remain in the existing sound session.

Media parsed in a detached document can initially fail Chromium's URL safety
check. Play retries failed resource selection in the live document, within the
trusted click, before playback. This adds no media request before consent.
File/media/download links receive `data-astro-reload`; external destinations
remain normal links. Direct immersive Leave retains its existing full-page
return home. Ordinary routes, anchors and route scroll restoration use Astro.

## Files and verification

Integration lives in Base, BrandMark, the page lifecycle/focus modules
and two page stylesheets. The artifact, player, hero, Memory and Signal component
scripts have lifecycle adapters; Signal entry/experience/preview and Memory
expansion own immersive history and disposal. No composition, generator, audio
schedule, artwork source, content collection, media byte or dependency changed.

The three existing preserved Signal sources changed only for page/BFCache
lifetime. Their reviewable hashes and reasons are in
`tests/fixtures/signal-mainline-polish.json`; all historical fixtures remain
untouched and all other musical hashes/fingerprints remain strict.

Live before/after evidence is in the ignored `.verification/depth/` directory:
desktop 1440×1000, mobile 390×844, narrow 320×740, reduced-motion mobile, menu
open, section boundary, Ginti focused, Notes and Drawer. Separate canonical
no-JS captures are under `.verification/restraint/depth-before/`. Visual review
checks legibility, artwork continuity, neutral Ginti frame, navigation clarity
and horizontal overflow. Automated checks use the existing required gate;
broader navigation diagnostics remain local rather than expanding CI.

Final required gate on 23 October 2026:

| Existing command | Result | Wall time |
| --- | --- | ---: |
| `node scripts/verify.mjs` | Pass: 102/102 units; Astro 0 errors/warnings/hints; 31 pages; 574 local links/assets and content/provenance checks | 18.970s |
| `node scripts/verify-browser.mjs` | Pass: production browser smoke, including client navigation, Sound playback, same-Canvas Audbhida Back/Forward, Memory, mobile/reduced motion and no-JS | 14.733s |
| Combined required gate | Pass | **33.703s** |

The separate ignored navigation helper passed in approximately 17.3s. It checks
Home → Made → Ginti and Home → Notes → note with Back/Forward, menu → Drawer /
About, Lab/Home, Memory → Audbhida and reverse history, repeated Sound/Home
playback with detached audio stopped, the no-native-View-Transitions fallback,
and touch/reduced-motion navigation. No CI workflow or new unit suite was added.

Final visual measurements confirm no horizontal overflow at all four captures;
normal menu main filter is 0.5px and nav filter is none. Reduced motion has no
main or edge blur. The mobile adjacent specimen can soften inside y=487–747
while the edge backdrop remains enabled; a specimen crossing the clear-band
boundary stays unfiltered. Notes/Drawer text and Ginti counts/focus remain clear.

Evidence and timings are local Windows Edge/Chromium results. The unsupported
transition case disables the native API in that engine; separate Safari/Firefox
devices were not available. Hosted setup, browser installation and deployment
were not run or included in the local gate timing. Deployment remains unrequested.
