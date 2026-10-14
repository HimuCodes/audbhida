# hey.himu.me

Version 0.7.0. An Astro personal site with project-specific interfaces, notes,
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
```

The browser check starts its own local Astro server. Set `BROWSER_PATH` to an
installed browser executable when needed, or `PREVIEW_URL` to use an existing
**development** server. Screenshots and results go into ignored `.verification/`.
It covers sound consent, consent across navigation, global mute, keyboard
planting, pause, growth, exports, mobile, reduced motion, no-JS pages, and an
offline render of the actual Web Audio graph.

On Windows, `powershell -File scripts/local.ps1 -Action verify` also works with
the Codex bundled Node runtime if the active nvm shim is unavailable.

## Sound and material

Sound starts off for a fresh browser tab. Enable it once at the top of any
page; the setting carries across navigation in that tab. The visible instrument
then plays automatically. The same global control mutes everything. A browser
that blocks restoration displays one global resume action.

The four default grains total about 110 KB and load after consent. They were
prepared from the sound folder supplied by Himu, containing royalty-free
Floral / bespoke material and his own sounds. Exact excerpt provenance is in
[public/audio/sources.json](public/audio/sources.json). To prepare them again:

```sh
python scripts/prepare-samples.py "path/to/bespoke - Floral v.1"
```

This offline script needs numpy. There is no Python dependency in the website.
Visitors can replace Grain with a local recording; it stays in their tab.

The homepage/Drawer photograph is supplied material. There are no invented
notebook scans, project photographs, recording dates, or personal backstories.
Additional personal scraps can be added as Markdown entries in `src/content/drawer`.

Inter and IBM Plex Mono are bundled locally. Their licenses are in
`public/licenses`. `pnpm social` regenerates the 1200×630 social image from the
same Signal event stream. Set `SITE_URL` at build time for a different canonical
origin; the default is `https://hey.himu.me`.
