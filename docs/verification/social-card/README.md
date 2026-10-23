# Default calling-card social preview

The default is variant C, with the redundant greeting removed. Large Inter
lettering, graphite ink, a cobalt dot and the current himu.me address reflect the
site's identity. No artwork is assigned to pages yet.

## Before

![Old branching card](before.png)

## After

![Calling card](../../../public/social.png)

The actual crawler resource is `public/social.png`: 1200×630, 28,321 bytes.
Open Graph and Twitter reference the same `/social.png?v=2` resource, with
matching descriptive alt text and explicit PNG/dimension metadata. The new URL
provides a fresh image-cache key; existing platform previews may still require
rescraping. The SVG is source artwork, never the og:image resource.

## Regeneration

Run `pnpm social`. It loads `scripts/social/default.svg`, embeds the existing
bundled Inter and IBM Plex Mono fonts, and exports a PNG with Playwright.
Install its Chromium once with `pnpm exec playwright install chromium`, or set
`BROWSER_PATH` to an installed compatible browser. No new dependency is added.
The resolved SVG is saved locally in `.verification/social-card.svg` for review.

Normal builds copy the committed PNG and do not need to launch a browser.
Nothing is added to page rendering or client JavaScript. The wheel experiment
is on a separate local branch and is excluded from this change.

## Validation

- Inspected the full-size rendered card; greeting removed, current domain,
  typography loaded from the site's bundled fonts.
- Two consecutive generations produced identical PNG hashes on this host.
- `pnpm verify` passed: 102 tests, zero Astro errors/warnings, 31 pages/619 links.
- After the greeting correction, rebuilt and reran generated-output checks.
- Built-output checks cover PNG signature/dimensions, shared versioned OG/Twitter
  URLs, PNG metadata and absence of the retired branching alt description.
- Local HTTP check: image URL returns 200, image/png, and a valid 1200×630 PNG.

No merge, deployment or domain changes are included.
