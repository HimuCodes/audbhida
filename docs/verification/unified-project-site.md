# Unified project site verification

Branch: `codex/unified-project-site`, based on completed shareable figures at `ca739e0`. No merge, deployment or domain change.

- Required gate: 115 unit tests pass; Astro check has zero errors/warnings; 37 production pages build; 786 local links/assets pass integrity checks. All eleven Made pages and sitemap entries exist. Private-source/media and Signal baseline checks pass.
- Native browser suite: eleven pages at 1440, 768, 390 and 320px; one primary figure, no horizontal page overflow, unique SVG IDs. Captures are local under `.verification/unified/`.
- Native interaction checks: initially paused even with autoplay query; technical opening pauses primary; close/reopen works; packet selection and individual replay; keyboard zoom/Escape; live reduced motion; hidden-tab settlement; client navigation and remount; disabled completed fallback with JavaScript absent or observer initialization deliberately failing.
- Portable package: 19 model/renderer tests pass. Browser regression passes three figures × four widths × two themes, keyboard, reduced motion, disposal, no-JS, SVG parsing, embeds and offline requests. Existing geometry/line audits remain applicable because scene geometry is unchanged in this integration.
- Existing production browser smoke passes homepage/layout, audio consent, Audbhida, Memory, mobile and no-JS. Homepage, Signal sources and Ginti have no source changes against the shareable baseline.
- Six SVG downloads and the 53-file portable ZIP are present. Archive inventory contains no node_modules, Git data, private media or local sources. Only stills and ZIP are copied to public; the portable HTML gallery stays inside the downloadable package.

Fresh integration captures cover initial light-mode page states. Detailed touch gestures, intermediate 4× mechanism captures and physical line checks are inherited from the previously verified figure package; they were not all repeated in native context during this fast delivery. Native focus/zoom, responsive controls, lifecycle and fallback behavior were rechecked directly.

Preview: `http://127.0.0.1:4420/made/`. Reproduce with Node 24: `node scripts/verify.mjs`, then `astro preview --host 127.0.0.1 --port 4420` and `node scripts/verify-unified-projects.mjs`. Portable tests: `node --test packages/project-anatomy/model.test.mjs packages/project-anatomy/render.test.mjs` and `node packages/project-anatomy/verify-browser.mjs` with its local server running.

## Launch cleanup, 25 October 2026

The updated Anatomy figures remain primary for CableScope, Privacy Pi and Slipper Zero; flat technical views remain secondary. The historical download statement above is superseded: public SVG downloads, ZIP and package promotion are removed. Package source and internal exports remain available for authoring. Nirvanagni now says "interactive study" without a misleading spatial reference. SPEC catalog paragraphs now agree with the eleven published projects and Auralis placement.

## Catalog hierarchy correction

Made now features CableScope, Nirvanagni, LoRaPwn, Ginti, Slipper Zero and Privacy Pi in that numbered order. P&ID Vision, Selene, Dirac and Samsara sit in a quieter more-work section. Auralis is rendered in Sound under Auralis → Audbhida; its old Made URL redirects there, and related links point directly to Sound. Made previous/next navigation excludes Auralis and follows the same six-plus-four order. Home, Drawer and current Lab remain unchanged; Inside Audbhida is deferred.
