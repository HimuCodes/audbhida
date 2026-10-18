# Audbhida / sunwashed study

Local visual experiment, 18 October 2026. Branch `codex/sunwashed-audbhida-study`,
based on `31a36b2`. PR #4 remains untouched and unmerged. This is not an approved
replacement for Audbhida or Afterimage.

Question: can a layered, sun-washed Canvas2D meadow provide a more convincing
botanical environment while retaining the existing event-fed rooted specimen?

## Run locally, including without Internet

From the experiment worktree root, with the repository's dependencies installed:

```sh
npm run dev -- --port 4385
```

Open **http://127.0.0.1:4385/experiments/sunwashed/index.html**.
The ordinary `npm run dev` also works; use its printed port (normally 4321).
No package, font, image, audio, CDN, or API is fetched from the Internet by this
page. An initial dependency installation still requires installed packages or a
local package cache. Do not use `npm install` merely to view this study in the
prepared worktree: it already reuses the existing checkout's installed packages.

The single added Astro endpoint has an empty production `getStaticPaths()` list.
The experiment files live outside `src/` and `public/`; the production build emits
neither this route nor these assets. No site navigation, global styles, package
files, deployment configuration, or production Signal modules changed.

The HTML/JS/CSS, fixture and poster can also be served as a plain static folder.
No Astro runtime or server API is needed after serving those static assets.
Opening `index.html` via `file://` is not supported because module/JSON fetches
require an HTTP origin.

## Try it

- Brush with the pointer to bend the nearby foliage and bring out a pool of light.
- Touch/drag does the same. Hold to sustain the response; release to settle.
- Focus the field, use arrow keys to aim, and Enter to touch/hold.
- Space pauses while the field has focus. Play/Pause also has a native button.
- Age scrubs from 0 to 90 seconds and pauses the replay. Choose a different seed
  to reset the scene; seed links are shareable within the local server.
- The three seeds are `08E6`, `10DC`, and `202F`, matching the earlier review.
- Reduced motion begins with a still at 60 seconds. Play then advances only on
  discrete score events; there is no continuous animation loop.
- Hidden tabs stop rendering and progression. Returning does not catch up a backlog.
- With JavaScript disabled, the generated local photographic-style poster remains.

This pass is **silent**. It creates no AudioContext and fetches no recording.
Live gestures affect presentation only; they do not generate new notes or alter
the exported topology. Audio integration and live planted-note growth require a
separate approval after visual review.

## What drives what

`tools/capture.mjs` reads the existing `visualReplay`, `feedGarden`, and
`feedGlyphs` functions unchanged. It exports three 90-second fixtures, including
microtiming, original graph nodes, and original rare Bloom births/attachments.
The fixture records source hashes. No replacement score or topology generator
exists in the experiment.

The cached scenic surround provides an already legible landscape at first load.
It is not a second musical organism. The central rooted specimen grows from the
original graph. Body events accumulate maturity and warmth; Air changes light
and movement. The scenic shadows use the actual foliage buffer's silhouette.
Rare flowers retain their original attachment paths. A small bounded lens sliver
samples the current scene, with no recursive feedback.

There are eight cached buffers. Desktop composition is 1280×800; portrait is
640×900, with fewer plants. Display DPR is capped at 1.5 / 1.25. Painting is capped
at approximately 30 Hz. Texture and botanical geometry are cached per seed/layout.
Continuous rendering is disabled under reduced motion.

## Capture and verify

Keep the dev server running, then from the repository root:

```sh
node experiments/sunwashed-audbhida/tools/capture.mjs
```

The helper uses the existing Playwright dependency/browser installation.
`BROWSER_PATH` can select a local Chromium/Edge executable when needed.
`--origin=http://127.0.0.1:4321` selects a different port.
`--fixtures-only` regenerates just the local data without a browser or server.

The helper blocks all external requests and checks keyboard, actual emulated
touch, same-browser screenshot repeatability, mobile overflow, reduced-motion
idle, hidden-tab suspension, no audio, and a meaningful no-JavaScript poster.
Its hidden-tab check explicitly dispatches hidden visibility in the page; it is
not a physical-device/background-process test.

Review artifacts:

- `review/contact-sheet.png`: all nine desktop states at 10 / 30 / 60 seconds.
- `review/mobile.png`: portrait composition and controls.
- `review/reduced-motion.png`: reduced-motion still.
- `review/no-js.png`: static fallback.
- `review/metrics.json`: measured counts, image hashes, checks and local profile.

The local renderer profile is diagnostic, not a physical-phone or Safari claim.
The replay is bounded at 90 seconds and stops there, preserving its final state.
The age slider and Start again make this explicit and repeatable.

## Review decision still open

This establishes a denser scenic surround and a quieter signal hierarchy than
the earlier three-world gallery. It remains an illustrated 2D optical study;
photographic realism, richer refractive materials, and the overall emotional
quality need Himu's review in the browser. Do not integrate, merge, deploy, or
extend the audio engine based on these captures alone.
