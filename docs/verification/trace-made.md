# Trace in Made

20 November 2026. Branch codex/trace-made, based on Phase 3 PR #28.

Trace appears first in Made's more-work list with a static waveform preview;
the curated six primary projects stay unchanged. Its page describes the actual
local application and provides three silent, explicitly synthetic studies:
Trace, Phase and Memory. The local server, file import, media pipeline and
export interfaces are not included in the website.

The three drawing cases are adapted from the original local Trace renderer;
its demo signal generator is reused. A reference comparison transpiled the
original renderer for a local browser check: all three presets in portrait and
landscape at 12.25s matched the adapted renderer pixel for pixel. The original
MIT notice is retained at public/trace-assets/LICENSE.txt and linked on-page.
No private repository URL is published.

The renderer/demo modules load on explicit use. Idle pages show genuine static
posters at six seconds. Play is capped at 30fps, with density capped at 1.5x and
backing width at 1200. Presets can be changed without restarting; Start again
reconstructs the same frame. Hidden/offscreen pages pause and require manual
resume. Reduced motion updates one frame per action. Disposal aborts listeners,
disconnects observers and releases canvas backing. Failed renderer/Canvas setup
leaves the still visible. No audio context, file input, uploads or exports.

Two proof images are frames at 14s and 129s from the existing local full-track
validation render, scaled to 540x960 WebP offline using the already-installed
FFmpeg tool. They show actual audio analysis, unlike the labelled synthetic
interactive demo. No audio or video file is included. Source video SHA-256:
d1fcf44fc3f3caea541f5f222b843a34ba9619830d07a15d06c07435ccfec036

Verification:
- Full repository gate passes: 176 model tests, type check, production build,
  twelve project records, 41 static pages and 915 local links/assets.
- Final production Trace checks pass desktop/mobile, three distinct studies,
  deterministic restart, keyboard activation, pause, visibility/offscreen
  suspension, disposal, reduced motion, no-JS and Canvas-unavailable fallback.
- Zero audio contexts are created; captured page requests include no upload,
  media-file or API requests.
- Production site smoke and retained homepage Memory lifecycle pass.
- Original geometry comparison was run against the local source using
  TRACE_SOURCE_ROOT and the development origin. Normal production verification
  needs no external source tree. Recreate static demo posters with
  scripts/capture-trace-previews.mjs against a development origin.

![Desktop project](trace-made/desktop.png)
![Mobile project](trace-made/mobile.png)

Screenshots show the complete project page, including the site's existing
viewport-focus treatment. This is an unmerged review; Trace remains a separate
local application and its complete private source is not linked from the site.


Palette follow-up: the live demo now reads the site paper token and posters
use matching #fbfbfb. Actual local-export proof frames retain original colours.
See [cohesion correction](site-cohesion.md).
