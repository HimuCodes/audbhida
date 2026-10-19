# Audbhida hybrid composition baseline

Captured before the hybrid composition prototype on `codex/audbhida-canopy-light-hybrid`, commit `e4b60b9a781a54c18b0c8fce12c22a3ace76c1dc`. The browser run was recorded at `2026-10-19T20:16Z` (2026-10-20 01:46 IST) using installed Microsoft Edge through the repository's Playwright package.

The production baselines use 1440×1000 desktop and 390×844 mobile viewports at device scale 1, with reduced motion enabled. The direct Signal route uses seed `0B77`; the page reached `data-stage="open"` with its live canvas visible. Its sound control stayed off (`aria-pressed="false"`); the control was available, but no interaction or audio consent occurred. The standalone studies use 1440×1000 desktop. Page errors were empty for all eight captures. `captures.json` records each URL, viewport, timestamp, HTTP status, browser-visible state, screenshot SHA-256, and any page errors.

| Baseline | Desktop | Mobile |
| --- | --- | --- |
| Homepage hero | [home-desktop.png](../../experiments/audbhida-hybrid-composition/review/baseline/home-desktop.png) | [home-mobile.png](../../experiments/audbhida-hybrid-composition/review/baseline/home-mobile.png) |
| Memory Study | [memory-study-desktop.png](../../experiments/audbhida-hybrid-composition/review/baseline/memory-study-desktop.png) | [memory-study-mobile.png](../../experiments/audbhida-hybrid-composition/review/baseline/memory-study-mobile.png) |
| Current Signal / Audbhida | [signal-audbhida-desktop.png](../../experiments/audbhida-hybrid-composition/review/baseline/signal-audbhida-desktop.png) | [signal-audbhida-mobile.png](../../experiments/audbhida-hybrid-composition/review/baseline/signal-audbhida-mobile.png) |
| Previous canopy art-direction study | [canopy-art-direction-desktop.png](../../experiments/audbhida-hybrid-composition/review/baseline/canopy-art-direction-desktop.png) | — |
| Memory canopy reference | [memory-canopy-reference-desktop.png](../../experiments/audbhida-hybrid-composition/review/baseline/memory-canopy-reference-desktop.png) | — |

`source-sha256.json` records SHA-256 hashes for all 149 tracked files in the two previous experiment folders and the 51 tracked production files under home, Memory and Signal. It also records the baseline Git commit. These hashes provide a check that the earlier studies and independent production systems remain intact through the experiment.

Re-capture with the same local Astro version and Edge installation by setting `BROWSER_PATH` to `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` and running `node experiments/audbhida-hybrid-composition/review/baseline/capture.mjs`. The script expects the site at port 4400, the art-direction study at 4397, and the Memory canopy reference at 4398. It records a new timestamp and hashes when run.
