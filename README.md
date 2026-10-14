# hey.himu.me

Version 0.8.0. An Astro personal site with project-specific interfaces, notes,
a small archive, and Signal Field: a seeded audiovisual instrument whose
musical events feed a persistent branching structure.

Read [SPEC.md](SPEC.md) for the current design and implementation contract and
[AGENTS.md](AGENTS.md) for contributor rules. Earlier briefs live in
[docs/archive](docs/archive); preserved runnable prototypes live only in
`public/archive`.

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
pnpm test:audio:loading
pnpm test:audio
```

The default browser check starts `astro preview` against the production build.
It covers navigation, real built assets, consent across pages, global mute,
manual Drawer playback, keyboard planting, pause, growth, exports, mobile,
reduced motion, and no-JS pages. `test:browser:dev` is available for development.
Set `BROWSER_PATH` for an installed browser executable or `PREVIEW_URL` for an
existing server of the chosen type. Results go into ignored `.verification/`.

The separate audio checks use a temporary development server for source-module
inspection. They hold all sample responses open to verify immediate enable
and ten parallel requests, decode every full source, check long playback, and
render three 24-second compositions through the real Web Audio graph. They
also save listening previews and a multi-seed growth sheet. CI runs all three
checks, and each temporary server shuts down on completion.

On Windows, `powershell -File scripts/local.ps1 -Action verify` also works with
the Codex bundled Node runtime if the active nvm shim is unavailable.

## Sound and material

Sound starts off for a fresh browser tab. Enable it once at the top of any
page; the setting carries across navigation in that tab. The visible instrument
then plays automatically. The same global control mutes everything. A browser
that blocks restoration displays one global resume action.
Drawer recordings wait for an intentional Play action.

The default palette contains ten **complete** Oddity sounds supplied by Himu:
three glitches, two melodies, and five tonal textures, about 1.27 MB total.
Their duration and stereo image are preserved in 96 kbps MP3 delivery copies.
There is no temporal chopping or granular re-slicing. Source hashes, duration,
and provenance are in [public/audio/oddity/sources.json](public/audio/oddity/sources.json).
They fetch and decode in parallel after consent, while physical voices start
immediately. Failed files use a short physical fallback individually.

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

The homepage/Drawer photograph is supplied material. There are no invented
notebook scans, project photographs, recording dates, or personal backstories.
Additional personal scraps can be added as Markdown entries in `src/content/drawer`.

Inter and IBM Plex Mono are bundled locally. Their licenses are in
`public/licenses`. `pnpm social` regenerates the 1200×630 social image from the
same Signal event stream. Set `SITE_URL` at build time for a different canonical
origin; the default is `https://hey.himu.me`.
