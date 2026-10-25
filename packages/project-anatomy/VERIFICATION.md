# Verification — 25 October 2026

The package is separate from the production website's artifact mappings. Its three figures are explanatory isometric instruments; their static geometry is generated once and their controllers update only trace paths, markers, dial pointers, capture rows, indicators and readout.

- **Model checks:** 10 tests pass. Signed reflection/source voltage, proportional round-trip timing, matched load, carriage support range, independent DNS/application routes, incomplete capture output gating, deterministic initial stills, each packet's travel/arrival agreement, explicit sender/receiver roles, selection invariance, observer acknowledgment/paper timing and individual replay intervals.
- **Geometry audit:** CableScope 54 solids, Privacy Pi 62, Slipper Zero 76. All three pass Anatomy audits with zero support, intersection, tube, depth-order or stand-in-shape problems. CableScope's route also uses a recorded true tube. Other dotted paths are explicitly informational overlays, not physical pipes.
- **Line ends:** zero problems in both themes for all three figures using Anatomy `LINE_ENDS` on their SVGs. Printed content, waveforms, pointers and software signal overlays retain intentional graphic conventions.
- **Browser checks:** Chromium at 1440, 768, 390 and 320px; separate light/dark checks, keyboard playback, native selectors, rapid CableScope changes, matched-load disabling, missing-M2 gating, route selection, live reduced-motion change, hidden-tab clock stop and controller disposal. No horizontal overflow or JavaScript errors in normal operation.
- **Fallbacks:** JavaScript disabled, deliberate initialization failure with disabled controls, XML parsing of all three standalone SVGs, direct offline `file:` opening of all three animated HTML files, no external network requests.
- **Visual review:** initial stills, active sequence samples, mobile captures and 4× SVG captures of all three figures in both themes inspected. Screenshot evidence is local under `.verification/shareable/`, outside the consumer ZIP.
- **Embedding:** gallery/iframe rendering and automatic height messages checked. The helper verifies both source window and origin before applying bounded heights. Animation is initially paused; explicit autoplay and looping remain available.

Reproduce with `node --test model.test.mjs`, `node build.mjs --audit`, then `node serve.mjs`. The optional `verify-browser.mjs` uses the authoring repository's Playwright dependency. Set `BROWSER_PATH` for a custom Chromium executable and `ANATOMY_LINES` to the upstream `scripts/line-ends.mjs` path to include line checks.

Browser automation covers Chromium; Safari/Firefox have not been separately exercised. The package uses standard inline SVG, native controls and DOM animation rather than a browser-specific rendering engine.

The labeled revision additionally verifies four or more attached component labels and HTML guide entries per figure, keyboard expansion of the beacon fields, missing-M2 capture state, animated beacon visibility, packet type labels and signal trails. The expandable inspectors use native details/summary elements and remain usable without JavaScript. Source references for decoded packet fields are recorded in README. Embed height observes the figure itself so expanding and collapsing packet rows can resize the parent iframe.

## Slipper-only checkpoint

`verify-slipper.mjs` additionally passes all four packet directions and individual replays, broadcast origin, pending/missing selection invariance, single-row selection, loop isolation, full-sequence output timing, live reduced motion during individual replay, keyboard zoom/pan, Escape/focus restoration, view reset, touch panning, normal touch page scrolling and disposal while the inspector is open. The inspector moves one SVG, restores its original viewBox, and creates no duplicate clip IDs. Pending paper text is labeled PREVIEW and does not advance capture state.

Before/after captures are local: `.verification/slipper-upgrade/before-light.png` comes from the previous package ZIP; `after-light.png` and upgraded interaction captures are in the same directory. Current four-width/theme/4× regression captures are regenerated in `.verification/shareable/`. All are excluded from the consumer ZIP. The six CableScope/Privacy Pi figure exports compare byte-identical with the checkpoint's parent commit. No production-site mappings changed.
