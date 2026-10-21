# Route migration inventory / v0.9.0

**Proposal only. No redirects, compatibility pages, legacy navigation restoration, or
domain cutover are implemented in this phase.** The final host is himu.me;
hey.himu.me remains staging.

## Inspected source and coverage

HimuCodes/himu.design, default branch master, revision
`55f314a905e5ba8bc0cbca5fdf2596fdde8e3c82`. Inspected recursive tree,
`src/pages`, blog glob loader/schema, `src/pages/blog/[slug].astro`, all four
blog frontmatters, creative pages, RSS endpoint and homepage section links.
The source uses `trailingSlash: always`. This accounts for **14 HTML routes**
(including the four generated blog routes and 404) and **one RSS endpoint**.
This is source coverage, not a claim to have crawled deployed traffic/history.

A proposed destination is not necessarily built yet. v0.9 makes selected
destinations exist; it activates no redirects. Routes without migrated
content must stay on the decision list; do not redirect an omitted article to
an unrelated page just to make a URL return 200.

## Pages and feed

| Old himu.me route | Source | Proposed destination | Status / required decision |
| --- | --- | --- | --- |
| / | src/pages/index.astro | / | Same route; keep quiet current homepage |
| /about/ | src/pages/about.astro | /about/ | Same route; canonical grounded copy now exists |
| /now/ | src/pages/now.astro | / (curated lately) | Decision required: snapshot/archive vs new destination; current lately has no stable fragment |
| /creative/ | src/pages/creative/index.astro | / or /about/ | Decision required: old umbrella spans sound, notes, lab, drawer; no new top-level nav |
| /creative/music/ | src/pages/creative/music.astro | /sound/ | Destination now has two releases/five mapped tracks; redirect still deferred to v1 |
| /creative/experiments/ | src/pages/creative/experiments.astro | /lab/ | Proposed; Auralis needs its own deliberate lineage/archive placement |
| /creative/poetry/ | src/pages/creative/poetry.astro | /notes/ | Twelve original poems now exist at /notes/#poems-title; borrowed legacy poetry requires separate treatment |
| /creative/cinema/ | src/pages/creative/cinema.astro | Decision required | No new cinema route by default; choose an appropriate note/Drawer item or deliberate archival treatment; current Letterboxd destination is in SOURCE_MAP |
| /blog/ | src/pages/blog/index.astro | /notes/ | Proposed after retained posts migrate |
| /blog/why-i-build-weird-things/ | src/content/blog/why-i-build-weird-things.md | /notes/why-i-build-weird-things/ | Built from older original himu.me essay, unchanged body/footnotes; no redirect yet |
| /blog/about-my-blog/ | src/content/blog/about-my-blog.md | /notes/about-my-blog/ or archive | Decision required: editorial relevance; not automatically migrated |
| /blog/do-not-go-gentle-into-that-good-night/ | src/content/blog/do-not-go-gentle-into-that-good-night.md | Decision required | Borrowed Dylan Thomas poem; do not relabel as Himu's work or redirect to an unrelated personal poem |
| /blog/pipeline-test/ | src/content/blog/pipeline-test.md | Decision required | Reject as test content; explicit archival/removal/HTTP-status decision before cutover, not silent deletion |
| /404.html | src/pages/404.astro | /404.html | Utility/error page; keep proper 404 response semantics rather than a redirect |
| /rss.xml | src/pages/rss.xml.js | /rss.xml | Same endpoint; current feed includes three dated prose entries and twelve undated poems without fabricated pubDate |

Legacy schema IDs come from Markdown filenames via `glob`, and
`getStaticPaths()` uses `post.id`. All four source blog filenames above are
accounted for. The older himu.me essay frontmatter uses the same
why-i-build-weird-things slug; do not create two competing destinations.

## Homepage fragments

The legacy dock/header link to these section fragments. Fragments never reach
the HTTP server, so ordinary server redirects cannot preserve their meaning
automatically. Record them now; choose any compatibility anchors in the release
phase without restoring the old dual-personality UI.

| Old fragment URL | Meaning | Proposed treatment |
| --- | --- | --- |
| /#top | Entrance | /; no extra interaction needed |
| /#machines | Turntable, photos, radio, terminal experiments | Decision required: split between sound/lab/drawer; no single equivalent |
| /#systems | Major engineering work | /made/ after content consolidation |
| /#elsewhere | Wider identity | Decision required: About or appropriate external link |
| /#sounds | Releases/tracks/Auralis | /sound/ after migration |
| /#verses | Poetry | /notes/ after retained writing is chosen |
| /#wall | Mixed pinned material | Decision required: Drawer or source-specific destinations |
| /#frames | Film favourites | Decision required alongside cinema route; no permanent top-four assumption |
| /#contact | Contact | Decision required with canonical email choice |

Blog footnotes in Why I Build Weird Things have `#fn-*` and `#fnref-*`
anchors. Preserve their relationships when the chosen source is rendered;
do not rewrite supplied prose to make routing easier. Local control IDs
(clock, sequencer, poem carousel, wall board) are not separate content routes.

## Assets and generated endpoints

Meaningful legacy material URLs also deserve a decision before removing the
legacy deployment:

| Family / URL | Evidence | Proposed disposition |
| --- | --- | --- |
| /songs/{ten filenames}.mp3 | Legacy public/songs tree; exact list in CONTENT_INVENTORY | Five selected tracks now retain exact paths/bytes; other five remain held |
| /images/music/me-and-j.webp, /images/music/avasab.webp | Legacy public tree / music pages | Both now retain exact paths/bytes |
| /photos/photo-01.jpg, /photos/photo-02.jpg, /photos/photo-03.jpg | Legacy public tree / Machines component | photo-01/photo-03 retained as subject-only Drawer photographs; photo-02 remains held; no date/place inference |
| /images/cinema/{interstellar,close,before-sunrise,arrival}.webp | Legacy cinema source/tree | Decision required with cinema archival treatment |
| /og.png, /logo.svg | Legacy public tree | Social/identity asset compatibility decision; current build uses /social.png |
| /robots.txt | Legacy public file; current generated robots endpoint | Same path; review canonical host only at release |
| Sitemap endpoint(s) | Legacy @astrojs/sitemap config | Confirm deployed sitemap-index URLs before cutover; current build emits /sitemap.xml |

Old CSS/JS/fonts are implementation assets, not authored content routes. They
need not be transplanted to preserve identity. A direct-file compatibility
decision is still required if old links or embeds rely on them.

The résumé's permanent destination is https://links.himu.me/resume.pdf;
it is not a guessed local /resume.pdf route on himu.me. The inspected legacy
About links to that permanent URL.

## Release-phase checklist / not executed here

- Confirm additional historical URLs from deployed sitemaps, saved links or
  user evidence; source-tree coverage cannot reveal every retired URL.
- Choose destinations for every row marked decision required, including rejected
  content. Record explicit removal/status decisions instead of dropping rows.
- Only activate redirects once the retained destination content exists.
- Preserve query strings where meaningful; account for slashless historic links,
  homepage fragments, article footnotes, feeds and direct media URLs.
- Verify real HTTP statuses, canonical metadata, RSS and sitemap on himu.me after
  cutover. Keep staging deploy configuration unchanged throughout v0.9.


## v0.9.6 route additions

`/lab/afterimage/` is the new local photographic experiment,
registered as /lab/afterimage/ in the sitemap. /lab/rhythm/ remains available,
linked quietly as an earlier study. /signal/ remains canonical for Audbhida;
unseeded/invalid public entries replace their URL with a fresh valid seed,
while explicit valid seeds are retained. No legacy redirects or domain cutover
are activated in this phase.
