# himu.me / staging at hey.himu.me

Version 0.9.6. An Astro personal site with project-specific interfaces, notes,
a small archive, and Audbhida / औद्भिद: a seeded audiovisual artwork whose
musical events feed a persistent branching structure.

Read [SPEC.md](SPEC.md) for the current design and implementation contract and
[AGENTS.md](AGENTS.md) for contributor rules. Earlier briefs live in
[docs/archive](docs/archive); preserved runnable prototypes live only in
`public/archive`.

`HimuCodes/audbhida` is the implementation that will become the single canonical
`https://himu.me` at v1. `https://hey.himu.me` is staging during the rebuild.
`HimuCodes/himu.design` is the legacy site and content/identity source; the older
`HimuCodes/himu.me` repository is a writing/history source. They are not parallel
long-term personal sites. The staging domain, metadata origin, and deployment
configuration stay as they are until the canonical release.

The v0.9 consolidation builds on the merged v0.8.3 foundation: five primary
Made projects, two releases with five verified tracks, twelve poems and the
original Why I Build Weird Things essay, five additional Drawer artifacts,
and a grounded About. v0.9.5 gives About a short introduction and native closed
“yap more…” disclosure, names Ginti / गिनती, and lets the existing Signal
engine power an immersive Audbhida artwork. v0.9.6 brightens surfaces, replaces the hero Trace with a quiet authored
glyph signature, promotes Audbhida/Memory Study in Lab (the sun-washed memory
study quietly replaces the earlier photographic Afterimage), and adds real waveform
players. The live portal carries the same Canvas/garden into Audbhida, whose
seed-derived fog, membranes, tissue and larger rare blooms follow the existing
event stream. Music and original writing remain unchanged.
The current [Memory Study reference note](docs/verification/memory-study-reference.md)
records the real-time WebGL2/PCSS reconstruction, Farayan's grass attribution,
fallback print and verification scope. Its visuals remain separate from Audbhida.
See [source map](docs/SOURCE_MAP.md),
[content inventory](docs/CONTENT_INVENTORY.md), [route migration inventory](docs/ROUTE_MIGRATION.md),
and [content schema reference](docs/CONTENT_SCHEMAS.md). Repeated public identity
and homepage links live in `src/data/identity.ts` and `src/data/links.ts`;
the manually curated `src/data/now.ts` remains unchanged.

Supplied originals live in Git-ignored `local-sources/writing/`, outside the web
root and content collections. Their filenames, relative folders, and bytes are
preserved. Vite's filesystem deny rule also blocks development-server access to
`local-sources/`. Astro does not copy them; no post-build deletion is needed.
The release checks verify the inventory hashes when local originals are present
and reject copies in `public/` or `dist/`. CI can run without the private originals.
Twelve priority poems have separate collection wrappers; their bodies retain
every original byte. The other eleven originals remain unpublished. The two
form-ambiguous entries remain held, and no composition dates are invented.

The repository-safe [canonical 00A registry](docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md)
is the persistent factual/editorial source for future phases. It preserves
confidence labels and unresolved conflicts while excluding private operations,
contacts, accounts and raw evidence. The supplied root original stays unchanged
and Git-ignored; only the safe edition belongs in version control.

## Run

Use the Node version in `.node-version` and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm verify
```

`verify` runs Astro check, the Node test suite, a production build, and static
page/link/metadata verification. CI runs this command and the browser checks.

```sh
pnpm exec playwright install chromium
pnpm test:browser
pnpm test:experience
pnpm test:ui
pnpm test:memory
pnpm test:audio:loading
pnpm test:audio
```

The default browser check starts `astro preview` against the production build.
It covers navigation, real built assets, consent across pages, local mute,
manual Drawer playback, keyboard planting, pause, growth, exports, mobile,
reduced motion, and no-JS pages. It also checks all twelve poems against their
exact published text, mobile project pages, and the five tracks' opt-in playback.
Static checks verify media hashes, undated RSS, private-link exclusions, the
homepage structure, unchanged core music/growth sources, and deliberate v0.9.5/v0.9.6
changes against retained v0.8.3/v0.9 fixtures. `test:browser:dev` is available for development.
Set `BROWSER_PATH` for an installed browser executable or `PREVIEW_URL` for an
existing server of the chosen type. Results go into ignored `.verification/`.

The separate audio checks use a temporary development server for source-module
inspection. They hold all sample responses open to verify immediate enable
and a maximum four selected parallel requests, verify that delayed recordings join a running score,
decode every full source, check long playback, and render three 48-second
compositions through the real Web Audio graph. Separate recording and pluck
stems report levels and coverage without imposing a relative mix balance. Checks
retain absolute silence, peak, finite-render and sustained-playback guards. They
also save listening previews and a multi-seed growth sheet. CI runs the browser, experience and two audio
checks, and each temporary server shuts down on completion.

`test:memory` separately checks the actual WebGL depth/light field: geometric
occlusion, contact-hardening penumbrae, sun projection and wind. The manual
`pnpm generate:memory-print` helper regenerates Memory Study's no-JS print
from the current live renderer. Set `BROWSER_PATH` when using an installed browser.

On Windows, `powershell -File scripts/local.ps1 -Action verify` also works with
the Codex bundled Node runtime if the active nvm shim is unavailable.

## Sound and material

Sound starts off for a fresh browser tab. Audbhida entry and recording Play
are explicit sound gestures. They unlock the shared AudioContext synchronously;
normal pages have no global sound button. The local artwork control and M mute
Audbhida. Direct entry stays silent until enabled. One audible owner and hidden-tab
pause remain shared. Sound/Drawer use real precomputed waveform peaks and durations;
keyboard seek and Play/Pause drive real audio elements. Native no-JS controls
remain available. No recording fetch occurs just to display a waveform.
The five legacy tracks keep their filenames, mappings and original bytes.

The default palette contains ten **complete** Oddity sounds supplied by Himu:
three glitches, two melodies, and five tonal textures, 1.30 MB total.
Their duration and stereo image are preserved in 96 kbps MP3 delivery copies.
There is no temporal chopping or granular re-slicing. Source hashes, duration,
and provenance are in [public/audio/oddity/sources.json](public/audio/oddity/sources.json).
Only a small seed-specific set fetches and decodes after consent (up to two
beds, one melody, one accent), while physical voices start
immediately. Delayed textures and melodies enter whole on the next beat when
their selected file is ready; missing recordings never become extra clicks.

Ambient recordings overlap every two bars with slow fades and stereo drift.
Compatible whole melodies enter each four-bar phrase; glitches and noisier textures are
occasional quiet accents. Playback levels account for each source's RMS and
peak while preserving its internal dynamics. The current musical levels remain unchanged; relative balance stays a listening decision. Changing motif settings leaves sustained sounds
playing; mute, pause, and disabling Grain stop them.

The supplied `audbhida/` source folder is kept locally and ignored by Git;
only the ten selected delivery files are committed. To regenerate them:

```sh
pnpm prepare:sounds "path/to/audbhida"
```

FFmpeg is a development-only conversion tool. The browser uses Web Audio.
Visitors can replace Grain with a recording of up to 30 seconds; it stays in
their tab. Seeded motif families repeat before answering with bounded changes
to rhythm, interval, register, accents, or articulation. The sample choice and
key adjustment are also deterministic.

## Publish

GitHub Actions runs the full verification suite on every push and pull request.
A successful push to `main` uploads the verified `dist` directory and deploys
it to GitHub Pages at `https://hey.himu.me`. Feature branches do not publish.
The repository's Pages source must be GitHub Actions, with `hey.himu.me` as its
custom domain. `public/CNAME` records the intended domain; the Pages setting
controls the domain for Actions deployments.

The homepage/Drawer photograph is supplied material. There are no invented
notebook scans, project photographs, recording dates, or personal backstories.
Additional personal scraps can be added as Markdown entries in `src/content/drawer`.

Inter and IBM Plex Mono are bundled locally. A 3,476-byte Noto Sans Devanagari
subset supplies the two approved names; provenance is in `src/data/font-sources.json`. Their licenses are in
`public/licenses`. `pnpm social` regenerates the 1200×630 social image from the
same Signal event stream. Set `SITE_URL` at build time for a different canonical
origin; the default is `https://hey.himu.me`.

## Entering Audbhida

Activate the live Home/Lab Canvas portal with pointer, touch, Enter or Space.
The same Canvas, seed and rooted garden expand into the artwork; Escape, × and
Back return to the same place. Plain text/direct entries use a minimal reveal.
Unseeded public entry gets a fresh four-hex seed and replaces its URL; explicit
seeds reproduce their starting rules. Sound alone retains authored 73F2.
Title/hint disappear after entry; exit, Info and the sound/Tune dock remain.
Touch, hold and drag, or Arrow keys / Enter; Shift+Enter adds texture.
Reduced motion uses discrete semantic updates and no expansion/glitch.

Run `pnpm capture:v096` for the review gallery, transition timings, seed coverage,
eight responsive sizes and desktop/mobile profiles. See
[the v0.9.6 review record](docs/verification/v0.9.6.md) and
[authorized phase brief](docs/specs/v0.9.6_CLARITY_DEPTH_CONTINUITY.md).
Stop at the unmerged v0.9.6 PR for human visual review.
