# Content inventory / v0.8.3

Inventory date: 2026-10-16. This records current material and future candidates;
it does not publish, import, rewrite, or promise to migrate every item.
See SOURCE_MAP for evidence and visibility. Current public content is left intact.

## Buckets and editorial disposition

| Bucket | Material / source | Present destination | Foundation disposition |
| --- | --- | --- | --- |
| Canonical project | Nirvanagni, Ginti: src/content/projects/*.md | Existing made + two Home artifacts | Preserve current prose/interfaces |
| Canonical project | CableScope, LoRaPwn, Slipper Zero | Future made candidates | Inventory only; no new pages; source/privacy/conflict rules in SOURCE_MAP |
| Smaller system / side quest | no-HAL STM32, Privacy Pi, Especially Safe | Future drawer / smaller systems candidates | Primary sources inspected; no pages/assets migrated |
| Smaller system / side quest | Selene, FreqSync, Paletify/Rangvarna, TRAC, P&ID Vision, Dirac LSP, Samsara/dotfiles, AbleSnatch, voice-control robot | Registry-only candidates | Inspect source/context/permission before choosing placement; do not assume portfolio value |
| Note/essay | mystery.md, repetition.md: src/content/notes | Existing notes | Preserve both unchanged |
| Note/essay | Why I Build Weird Things; About My Blog | Legacy/older writing; future notes candidates | Record source/version; no prose edits or migration |
| Poem | Supplied 23-file writing set below | Local originals only | Preserve bytes, titles and line breaks; form/title ambiguities recorded |
| Poem (borrowed) | Do not go gentle into that good night | Legacy blog/creative poetry | Explicit Dylan Thomas attribution; decision required, not Himu's poem |
| Release/track | Two named 2025 releases + ten audio files below | Legacy creative/music | Inventory only; no audio/covers copied; taxonomy/assignments partly unresolved |
| Sound sketch | src/content/sound/73f2.md | Existing sound, generated 73F2 sketch | Preserve unchanged |
| Sound sketch | Auralis sample/output.ogg + private Rust source | Future sound/lab lineage candidate | Tree/source inspected; private material requires deliberate publication decision |
| Field/personal recording | Ten supplied complete Oddity sounds, sources.json | Existing Signal palette; Afters/Grain Freeze in Drawer | Preserve delivery/provenance. Not labeled field recordings; dates/locations unknown |
| Field/personal recording | Future approved recordings | None supplied for migration | Empty bucket; no invented material |
| Lab experiment | Signal Field + rhythm spacing | Existing lab/signal + lab/rhythm | Preserve unchanged; no Signal work |
| Drawer artifact | bench.md → himu-bench.jpg | Existing Home/Drawer photo | Preserve; entry date is not proof of capture date |
| Drawer artifact | afters.md, grain-freeze.md | Existing Drawer whole sounds | Preserve; no recording-date inference |
| Historical/archive only | glyph-sheet.md, home-prototype.md, signal-prototype.md, original-demo.md | Existing Drawer archive / public/archive | Preserve grouped site history |
| Historical/archive only | Legacy cinema favourites; public/photos/photo-01.jpg–photo-03.jpg | Legacy creative/cinema / source tree | No new film page/gallery; current relevance/photo context requires decision |
| Historical/archive only | CareFusion award, TPO history, older portfolio iterations, coursework/learning repositories | Registry only | Not automatic project pages; missing technical scope stays unknown |
| Reject/do not migrate | Legacy pipeline-test.md | Legacy blog/pipeline-test | Test fixture says delete after testing; do not publish as a real note |
| Reject/do not migrate | Client/operational role material, trackers, accounts, private counts/screenshots | Private professional archives | Exclude from public content |
| Reject/do not migrate | laf, revanced-patches, swot; provenance-unclear helix-assist | External/forked/unclear provenance | No original-authorship claim; inspect specific contributions if ever relevant |

The existing transmission `src/content/transmissions/repetition.md` is homepage
signposting, distinct from the note `src/content/notes/repetition.md`. Do not
deduplicate them as if they were accidental copies.

## Supplied originals / 23 files

Source directory: `local-sources/writing/`, including `most imp ones/`.
The user identifies these as their poems/written work and requests unchanged
preservation. All 23 files were read; none has frontmatter, an explicit author,
or a publication date. Inventory labels below come **only from filenames**.
Dates, setting, addressees, publication history and intended display titles are
unknown unless stated otherwise. Filesystem timestamps are not editorial dates.
The `most imp ones` folder is a supplied grouping, not a ranking invented here.

All are **held for a later content phase**, including the two short fragments
whose note/poem form is unresolved. No spelling, punctuation, spacing, line
breaks, or trailing whitespace has been normalized. In particular the filename
`You_re okay, take your time..md` stays exactly as supplied. Metadata decisions
will not require modifying the source files.

| Filename-derived label | Exact source path | Provisional bucket | Metadata / context | SHA-256 of original bytes |
| --- | --- | --- | --- | --- |
| A Call Across Time | `local-sources/writing/A Call Across Time.md` | poem candidate | No date/context metadata | `8823924bb3d8c1107160ba2fbefbf513412020056cc2f83f3f536486d089d594` |
| Antimatter | `local-sources/writing/Antimatter.md` | poem candidate | No date/context metadata | `a383ee1429c218fd1a074efbda61cc0cca6ea5dd50d27e7dcc6289c6664e2d47` |
| Faint Signal | `local-sources/writing/Faint Signal.md` | poem candidate | No date/context metadata | `3e264f9fce834f0ccf5197c88198b122533d6efe342c2023b0b2747e48c27027` |
| French Kiwi Juice and The Garden Of Words | `local-sources/writing/French Kiwi Juice and The Garden Of Words.md` | poem candidate | No date/context metadata | `eb07dac88723290c45e589f17ff530d61aefbf019c8c81a5c232d649c317a69e` |
| Life Finds A Way | `local-sources/writing/Life Finds A Way.md` | poem candidate | No date/context metadata | `e16b6270532ba35d355d1287bc051a7c3bf917a241e3eadab512a9a87248f6f4` |
| The harmonics of your soul | `local-sources/writing/The harmonics of your soul.md` | poem candidate | No date/context metadata | `532219c2a32fedb2deb23b6c520e1fede996d37d329851376adf6e841c5e9c14` |
| The Life Journal | `local-sources/writing/The Life Journal.md` | poem candidate | No date/context metadata | `ec7da183abda26043d35d897fc940c5af63d10883492016a6d35d660cc907fc6` |
| The most human thing | `local-sources/writing/The most human thing.md` | short note / poem fragment; form unresolved | No date/context metadata | `32b3aa33d1355fd7839e017423015c0e98ea658d6a7198095aa01c31c96461a5` |
| The Shape Of Love | `local-sources/writing/The Shape Of Love.md` | poem candidate | No date/context metadata | `c80d053c4df44b696f2c888661172ccaf51d81118cb41760a3f0fd0912adedc4` |
| The sun | `local-sources/writing/The sun.md` | poem candidate | No date/context metadata | `4c22cdec33c420af78352241f0342657e4960f21116c92c27d4bbf662912b8b9` |
| A Cosmic Day | `local-sources/writing/most imp ones/A Cosmic Day.md` | poem candidate | Do not infer birthday/date from body | `1c785e7fac771af2a1c756cbf3faae11d8546767e20bed1d110e4164f03c2754` |
| Dimensions of love | `local-sources/writing/most imp ones/Dimensions of love.md` | poem candidate | No date/context metadata | `b5919ddc13f5c0e4e98c48209a9ceca904a1c3564042128b683f910ab26e0263` |
| Drown In You | `local-sources/writing/most imp ones/Drown In You.md` | poem candidate | No date/context metadata | `a257528b8383ed2c1c2af6d029967dc9af78cb4554268c038c718dcb3f4dd814` |
| Echoes Of A Forgotten Quiet | `local-sources/writing/most imp ones/Echoes Of A Forgotten Quiet.md` | poem candidate | No date/context metadata | `a1301fdc485235797809387bf857b3b50845c3b9f2faec5aba85a182dcb4ea9f` |
| Familiar Ghost | `local-sources/writing/most imp ones/Familiar Ghost.md` | poem candidate | No date/context metadata | `f4b4f365f3aed5216aecac0e760d91de8f47cf2e0a2b237260a1a3d77a2249d7` |
| Hiatus | `local-sources/writing/most imp ones/Hiatus.md` | poem candidate | No date/context metadata | `252114f18c1c9f3f1cd10f001bc94c2ce0781693609f834bdd2b797db82e400f` |
| I guess | `local-sources/writing/most imp ones/I guess.md` | poem candidate | No date/context metadata | `d535c600cacddbb25de9476493b13bcedf0ee86e5d2b7e9e14060e844eff9017` |
| Innerbloom | `local-sources/writing/most imp ones/Innerbloom.md` | poem candidate | No date/context metadata | `3c011fec7affdbfdcffbf90832ba93f9f95276d5502eb9102bf0feec4b81970e` |
| May ninth | `local-sources/writing/most imp ones/May ninth.md` | poem candidate | Title is not a publication date | `3b0e98f0c579cbc7d4dc908082320f0967bb3263477fa0e4b44989bbbd5120d6` |
| Unfinished Reverie | `local-sources/writing/most imp ones/Unfinished Reverie.md` | poem candidate | Same title as a track; relationship unknown | `2fb47e0a6560e0b4b52adec3cec6a05d044a7dedecb26fc12e8152510f90f054` |
| We Live In Time | `local-sources/writing/most imp ones/We Live In Time.md` | poem candidate | No date/context metadata | `3cc266e964282e956a9986c8cc9857c8923d69810568a81c1580807aa3f5aeb0` |
| Whole new dimension | `local-sources/writing/most imp ones/Whole new dimension.md` | short note / poem fragment; form unresolved | No date/context metadata | `0a2d993f6e80a78640c2109c0a6b7e246094eb42c01ce645d4491e6acf88747f` |
| You_re okay, take your time. | `local-sources/writing/most imp ones/You_re okay, take your time..md` | poem candidate | Filename punctuation retained; display title unresolved | `59c3edc33884e4dd793273a3a7d79eee063d5ce0d5cd1eaab2ef90e942b52b32` |

The folder is Git-ignored and outside the web root and content collections.
The originals were relocated from `public/to be published as is/` without changing
filenames, relative subfolders, or bytes. Astro does not copy them; Vite's
filesystem deny rule blocks development-server access to `local-sources/`,
including filesystem URLs. No post-build deletion is used. No future editorial
permission is inferred from a filename.

`scripts/verify-writing.mjs`, included in the static release check, reads these
23 inventory rows, confirms their paths are Git-ignored, verifies all local
originals against the recorded hashes when present, and rejects byte-identical
copies anywhere in `public/` or `dist/` even if renamed. It also rejects the old
public folder and a leaked `local-sources/` folder. A clean CI checkout without
local originals verifies the location/output rules without fabricating sources.
Browser verification checks that the former public URL, the new source URL,
and Vite's filesystem URL return 403/404 in production and development modes.

## Existing public source files / unchanged

- Projects: `src/content/projects/ginti.md`, `nirvanagni.md`.
- Notes: `src/content/notes/mystery.md`, `repetition.md`.
- Transmission: `src/content/transmissions/repetition.md`.
- Sound: `src/content/sound/73f2.md`.
- Drawer: `src/content/drawer/bench.md`, `afters.md`, `grain-freeze.md`,
  `glyph-sheet.md`, `home-prototype.md`, `signal-prototype.md`, `original-demo.md`.

These are the current inventory, not a request to reinterpret their copy.
`src/data/now.ts` is also preserved; no new current-role material is published.

## Legacy music / source-only inventory

Inspected source: HimuCodes/himu.design at
`55f314a905e5ba8bc0cbca5fdf2596fdde8e3c82`;
`src/pages/creative/music.astro`, `src/components/dual/Sounds.astro`,
and the recursive file tree. The source is private; no audio was downloaded.

| Release name | Source metadata | Cover path | Pending |
| --- | --- | --- | --- |
| Me and the fantabulous emancipation of one J | 2025; legacy label album/LP | public/images/music/me-and-j.webp | Confirm release taxonomy and full track mapping |
| avasab | 2025; legacy label album/LP | public/images/music/avasab.webp | Confirm release taxonomy and full track mapping |

| Track name | Exact legacy audio file | Explicit mapping in Sounds.astro |
| --- | --- | --- |
| Unfinished Reverie | public/songs/unfinished-reverie.mp3 | one J |
| 16-17 | public/songs/16-17.mp3 | Unknown |
| See You At The Equator | public/songs/see-you-at-the-equator.mp3 | one J |
| 2:33 | public/songs/233.mp3 | avasab |
| unfinished symmetries | public/songs/unfinished-symmetries.mp3 | Unknown |
| J.wav | public/songs/j-wav.mp3 | Unknown |
| Tears In Rain | public/songs/tears-in-rain.mp3 | avasab |
| Found Your Peace | public/songs/found-your-peace.mp3 | single |
| demo coda me.wav | public/songs/demo-coda-me-wav.mp3 | Unknown |
| 22 march | public/songs/22-march.mp3 | Unknown |

The music page repeats a generic `me & j · 2025` track label; it is not evidence
that every track belongs to one release. Per-track dates, durations, BPM, credits,
rights and final release URLs are not established by this inventory. The
supplied poem Unfinished Reverie shares a track title; no relationship is assumed.

## Writing versions and deferred decisions

Older `himu.me/notes/posts/Why I Build Weird Things.md` contains the longer
title and Markdown footnotes, date 2025-08-31, slug why-i-build-weird-things.
Legacy `himu.design/src/content/blog/why-i-build-weird-things.md` has an adapted
title/HTML footnotes and the same date/slug. Prefer the original for voice,
but resolve the version explicitly during migration; neither source is edited.

`about-my-blog.md` is dated 2025-08-19 in the legacy source. It is a candidate,
not mandatory new-site copy. `do-not-go-gentle-into-that-good-night.md` and
`pipeline-test.md` use legacy entry date 2026-08-10; that is not the borrowed
poem's original composition date or proof of Himu authorship.

Later review must choose what to publish, resolve short-fragment form and exact
display titles where ambiguous, confirm music metadata/asset permissions,
and decide how borrowed writing and rejected/test URLs are handled.
No About rewrite, content migration, or Signal work begins here.

