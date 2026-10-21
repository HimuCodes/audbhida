# Living-ink verification

Run `pnpm test:ink` for the integration and preservation checks against the
real renderer. Set `INK_INTEGRATION_ORIGIN` to reuse a running Astro dev server.

Generated reports and captures are written to ignored
`.verification/ink-garden/integration/`, including `checks.json` and
`preservation.json`. They are local diagnostics, not production source.

The [living-ink contract](../../specs/audbhida-living-ink.md) describes current
behavior. Historical captures and superseded canopy plans remain on the
preserved [`feat/moonwater` branch](https://github.com/HimuCodes/audbhida/tree/feat/moonwater).
