# Default calling-card social preview

The default is a restrained calling card. Large Inter lettering reads `himu.`
with the existing cobalt dot. A quiet 30px line below reads exactly
`life is just dreams turning into entropy`. The small himu.me remains in the
corner. A small “hey, I’m” introduces the large name; navigation labels
are omitted. Three small canonical signal glyphs (pulse, echo, bloom) sit in the
footer. No artwork is assigned to pages yet.

## Before

![Old branching card](before.png)

## After

![Calling card](../../../public/social.png)

The actual crawler resource is `public/social.png`: 1200×630, 21,971 bytes.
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

- Inspected the full-size rendered card: one large name, exact entropy sentence
  in 30px type, small “hey, I’m”, current domain, no navigation labels, and bundled fonts.
- Two consecutive generations produced identical PNG hashes on this host.
- `pnpm verify` passed: 102 tests, zero Astro errors/warnings, 31 pages/619 links.
- After the entropy-copy correction, reran the full verification gate; after
  restoring the small greeting and canonical footer glyphs, rebuilt and reran
  generated-output checks.
- Built-output checks cover PNG signature/dimensions, shared versioned OG/Twitter
  URLs, PNG metadata and absence of the retired branching alt description.
- Local HTTP check: image URL returns 200, image/png, and a valid 1200×630 PNG.

No merge, deployment or domain changes are included.
