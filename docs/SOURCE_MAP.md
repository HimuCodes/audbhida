# Source map / v0.9.6

Inventory date: 2026-10-16. Implementation baseline: `HimuCodes/audbhida`
`4333709ce6eb1a03ec7277e40153628e0fda8dcc` (merged v0.9.5; main CI 38864025179 passed).
This is an internal provenance record, not public copy or permission to publish.
v0.9 publishes the selected content recorded below; inventory alone does not
authorize copying every source or publishing private supporting material.

## Authority and verification

Latest user corrections take precedence. Use current project code/README for
technical implementation and benchmarks; current résumé/LinkedIn for career
dates; legacy creative source for existing release assets; older writing for
historical voice. A repository's existence proves neither authorship nor merit.

The repository-safe `docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md`,
derived from the supplied snapshot of 2026-10-15, is the editorial registry.
Its A/B/C/X labels mean current, historical,
confirmation needed, and do not claim. These are separate from verification here:

- **Inspected**: primary source read during this phase; file blob/revision below.
- **Registry only**: supplied profile records the claim; underlying evidence was
  not available/read here. Do not describe it as independently reverified.
- **Decision required**: conflict, missing provenance, or publication permission.
- **Excluded**: private operational material or unsupported authorship.

Private repository access does not authorize making its source or assets public.
Public repository links below are permitted as evidence references. Source-backed
metrics are reported claims, not
benchmarks rerun in this phase.

## Site, identity, and creative sources

| Source | Use / intended destination | Verification | Public link / metric policy |
| --- | --- | --- | --- |
| [audbhida](https://github.com/HimuCodes/audbhida) | Current implementation, UI, collections, existing Signal; future single canonical himu.me | Local baseline inspected | Existing repo; no new performance claims |
| HimuCodes/himu.design | Legacy portfolio at himu.me: music covers, track names/audio, creative copy, cinema/poetry/experiments, photos, Auralis presentation, old routes | Private default branch master; tree `55f314a905e5ba8bc0cbca5fdf2596fdde8e3c82`; page/content files inspected | Internal source reference only; inspect asset rights before copying |
| [older himu.me](https://github.com/HimuCodes/himu.me) | Historical About, narrative voice, rabbit-hole history; Why I Build Weird Things → notes candidate | Tree `0054ae6fa81c12131f1ed2107294335cc830918a`; original essay inspected | Public source; historical prose is not current role evidence |
| [links](https://github.com/HimuCodes/links) | Canonical calling-card identity and external destinations | Tree `7e32f6226d683b3e64342637e6dab275a1771147`; index.html inspected | Public; contains resume.pdf; no metrics |
| Supplied writing folder: local-sources/writing/ | 23 originals; twelve priority poems have separate published wrappers; exact paths/hashes in CONTENT_INVENTORY | Read locally; no frontmatter; user identifies these as their writing | Preserve byte-for-byte; Git-ignored, outside web root; originals never copied as raw release assets |

The one-site plan is audbhida → **himu.me**, with **hey.himu.me as staging**.
The legacy site remains the live content source until the final release;
it is not a second long-term identity product. Domain/deployment changes are deferred.

## Identity and canonical destinations

Current name: **Himanshu Tiwari**; internet name: **himu**; GitHub: **HimuCodes**.
The calling card says `engineer, musician, writer.` Latest explicit user
clarification (2026-10-16) establishes **Himu** as a childhood nickname from
his father, still used mainly by loved ones, and his long-running primary
public identity online. “Everyone calls me Himu” is inaccurate.

**Audbhida / औद्भिद** is a distinct, more personal creative identity predating
the website: Instagram, Twitter/X, an older Botanica piece, and inward/experimental
work. These facts and the meaning (“springing forth, sprouting, breaking through
from the earth, or issuing from”; *ud-bhid*, “to split open / sprout”) come from
the user, not a newly verified etymological source. Exact song URL/date/metadata
remain unresolved; no guessed link or new song sample is published. `/signal/`
keeps its route and internal Signal names while the public artwork becomes
Audbhida. Name/alias/pronouns are supported by the supplied
registry; name/handles also appear in the inspected calling card.

| Destination | Canonical URL / source | Verification / decision |
| --- | --- | --- |
| Final site | https://himu.me | Registry + calling card; current shared home link |
| Staging | https://hey.himu.me | Existing Astro config/CNAME; retain current build origin |
| GitHub | https://github.com/HimuCodes | Calling card inspected |
| LinkedIn | https://www.linkedin.com/in/himanshutiwari17/ | Calling card inspected |
| SoundCloud | https://soundcloud.com/himumusic | Calling card and legacy music inspected |
| Résumé | https://links.himu.me/resume.pdf | Calling-card link and file in tree; PDF contents not reverified |
| Letterboxd | https://boxd.it/59In3 | Exact calling-card destination; no guessed handle |
| Instagram | https://www.instagram.com/audbhida/ | Calling card inspected |
| Public email | Decision required | Calling card and professional sources disagree; do not choose one in code |

The repeated existing greeting, introduction, interests, site title and description
are centralized in `src/data/identity.ts`; canonical home, résumé and social
destinations are in `src/data/links.ts`. About uses the supplied public-safe
facts in a concise introduction and four paragraphs behind a native disclosure. `src/data/now.ts` stays curated as-is.

## Career and education sources

The named archives below were referenced by 00A but **not supplied in this
checkout**. These records remain registry-only; there is no claim of directly
reading those archives here.

| Source | Authoritative for | Safe destination / limitations |
| --- | --- | --- |
| linkedin-profile(1).md (2026-10-15 snapshot) | Role names, dates, Avignon fellowship, education, recognitions, Buildspace | Future About / relevant project context; not technical implementation authority |
| Himanshu_Tiwari_Universal_Resume_Editorial.docx | Current résumé framing, roles, education | Future compact biography; no CV wall |
| Himanshu Tiwari Resume-1.pdf | Supporting professional/benchmark/publication claims | Corroborate against project source; exact private archive unavailable |
| Startech_Role_Description_Himanshu(1).md | Internal understanding of network-delivery work | Excluded from public copying; no operational details |
| site-stats-summary.md | Internal operational snapshot | Excluded; do not publish counts or client/site data |

Registry-backed career records (general public-safe role context used in About):
StarTech Networks, Project Coordinator / Network Delivery, Jul 2026–present as
of the registry; Avignon CERI/LIA research fellowship, Jun–Jul 2025;
Pravideon Head of Embedded Systems, 2024–2025; B.E. Electronics &
Telecommunications, University of Mumbai / ViMEET, 2022–2026; Buildspace S5,
Jun–Aug 2024. Public-safe years avoid conflicting month details.

LoRaPwn's 20/20 evaluation and first/top fellow in 12, Echelon'25 P&ID recognition,
ViSION awards, and Aavishkar/CareFusion are registry-backed professional evidence,
not new public award sections. The latest v0.9 instruction explicitly authorizes
LoRaPwn's narrow operation metrics and fellowship result from these supplied
professional sources. This is user-authorized registry evidence, not a claim
that the missing professional archives were independently read.

## Primary project and side-quest claims

| Display name | Intended destination | Authority / verification | Public link allowed? | Metrics / publication policy |
| --- | --- | --- | --- | --- |
| CableScope | Primary made | Private cablescope README inspected, blob `ef1aaffe3f5a23be37616c50a5419864fa7975d7`; STM32 Rust/Embassy → Go gateway → Python/FastAPI/PyTorch → Next.js, Raspberry Pi 5; firmware Cargo.toml blob `b3da313153cd99d64021f0ab6be6e472e148ff8d` confirms STM32F303RE | Private repo: no new public source link | README reports >95% confidence; not validation accuracy. Manuscript's 96.25% / <240 ms are registry-only and require final-results confirmation. cablescope-paper is not publication proof |
| Nirvanagni / F.L.A.M.E. | Expanded made + unchanged Home tracker | Private flame/Writerside/topics/System-Design.md inspected, blob `2d7f12bf743206c7519bf4c43d7f8ac2969093d8` (revision `7394396353dc84d56c9802b7daf8e36ba3593340`); private Nirvanagni companion; Pi/Hailo YOLO + GStreamer + Modbus TCP PLC control | Private repos: no new public source links | TensorFlow / 150K images conflict with current docs; patent / Fire India Expo claims unconfirmed. No metrics added |
| LoRaPwn | Primary made research | Registry + referenced LinkedIn/résumé; latest user explicitly authorizes narrow reported metrics; no canonical dedicated repo identified | No source link approved; laf is not LoRaPwn | Professional sources report 90% lower energy consumption for cryptographic operations and a 10× execution-speed improvement from custom firmware work; these claims need not share a cryptographic-operation benchmark. Published with those distinct scopes, plus 20/20 and first of twelve fellowship result |
| [Ginti](https://github.com/HimuCodes/ginti) | Existing made + Home terminal | README inspected, blob `08cfe50503069befadfd3b9b7ccdbf0362b6e51a`; Go wc alternative, mmap/concurrency | Yes, public repo | Source-backed 1.1 GB workload, 0.25 s vs GNU wc 2.70 s, README-reported ~10.58× on Ryzen 5 5600H / NVMe / 16 GB / Arch / Go 1.24+. Rounded timings do not reproduce the reported ratio exactly; do not generalize |
| [Slipper Zero](https://github.com/HimuCodes/Slipper-Zero) | Primary made | README inspected, blob `1a1a7809d53cbd70ed598494db25346247e22b61`; ESP32 Wi-Fi capture/testing prototype; credited upstream inspirations/UI | Yes, public repo; DOI is public | DOI `10.1109/GCWOT63882.2024.10805625` from registry and historical essay; publisher proceedings contents corroborate title/authors and GCWOT 2024. Direct IEEE page could not be read. Do not claim all framework/UI code as original |
| Auralis | Restrained sound lineage | Private Rust source tree `f10c0d63977c7a0c28d7e0dd22bbafef1eb0984d`, src/bin/pmusic.rs inspected; chord/rhythm/sheet generation, ADSR, playback/WAV output; sample/output.ogg in tree | No private source/sample copied or linked | Buildspace/collaboration/cellular-automata history from registry. UI/WASM plans are not shipped features |
| [no-HAL STM32F303RE](https://github.com/HimuCodes/nucleo-f303re-no-hal) | Drawer / CableScope sub-story / smaller systems | nucleo-f303re-no-hal/src/startup.rs inspected, blob `a58f00cccda14f0e7c508b39b32cda6e82868004` (revision `e5bfe3d24f60dde066d9be47512240ff9d26d0db`); custom reset/data/BSS work and manual vector table | Yes, public repo; exact public startup.rs copied | 101-entry table is directly source-backed; no performance metric |
| [Privacy Pi](https://github.com/HimuCodes/Privacy-Pi) | Smaller system / drawer candidate | build-branch README inspected, blob `f07497103fabf12ff49c610803d06d8c9f39b7f3`; Pi-hole/Unbound/WireGuard/Tor/Privoxy, Compose, dashboard, Go TUI | Yes, public repo | Smart-contract history is unverified by current README; do not migrate that claim or RAM estimates as tested results |
| [Especially Safe](https://github.com/HimuCodes/Especially-Safe) | Early system / drawer history | README inspected, blob `e5ce4bfdfc9052b05fcece8b81d6ac61ad0d2a03`; ESP32 WiFiClientSecure + root CA verification | Yes, public repo | WPA2/WPA3 are assumptions; optional client-certificate authentication explicitly unimplemented. Award remains registry-backed |

No other repository is promoted based solely on its name or presence in 00A.
Other side quests are candidate inventory entries with verification still due.
Privacy Pi and Especially Safe use restrained smaller-system links rather than
new full pages. Their supported technical descriptions above remain unchanged.

Slipper publisher corroboration: [GCWOT 2024 proceedings contents](https://www.proceedings.com/content/078/078230webtoc.pdf)
lists the Slipper Zero paper and authors at the Málaga conference, 25–27 September
2024. This verifies proceedings context; it is not a fresh review of paper results.

The two file blob SHAs above were re-fetched from GitHub at their recorded
revisions during the v0.8.3 correction. A revision identifies the source tree;
the separately labeled blob SHA identifies the exact file. This correction
does not change the supported technical descriptions or metric policies.

## Canonical registry location

For v0.9, Himu authorized the repository-safe edition at
[docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md](identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md).
It is derived from the actual supplied 00A snapshot, retaining source precedence,
confidence labels, timeline, project/creative facts, conflicts and editorial rules.
It omits private operational/client details, counts, contacts, account data and
raw private evidence. The supplied root original remains untouched and Git-ignored.

Future phases read the committed edition. Named professional archives remain
source references rather than files claimed to be available in the checkout;
missing evidence stays missing and registry-only facts are not silently promoted.
Private supporting originals remain in Git-ignored `local-sources/`.

## Creative assets and writing evidence

Legacy music source: `src/pages/creative/music.astro` and
`src/components/dual/Sounds.astro` at the legacy revision above. Two named 2025
releases and ten audio filenames were inspected in source/tree. The two covers
and only the five explicitly mapped tracks are now copied byte-for-byte.
Covers: `public/images/music/me-and-j.webp`, `public/images/music/avasab.webp`.
Only five track/release mappings are explicit; see CONTENT_INVENTORY.
Album vs EP taxonomy and remaining assignments require confirmation.

Legacy poetry includes **Dylan Thomas**, explicitly credited in
`src/content/blog/do-not-go-gentle-into-that-good-night.md`; it is not Himu-authored.
User-supplied originals have no author/date frontmatter; the user's instruction
establishes their supplied provenance. Filename titles are inventory labels,
not invented in-body titles.

Older original essay:
[Why I Build Weird Things](https://github.com/HimuCodes/himu.me/blob/0054ae6fa81c12131f1ed2107294335cc830918a/notes/posts/Why%20I%20Build%20Weird%20Things.md),
blob `bdf9d93ba4721e14eb8e2d0339c331c917657cb9`, date 2025-08-31 in frontmatter.
The legacy site's adapted version shares the date and slug but differs in
title/formatting. Keep that version distinction; do not overwrite either source.

Photos: legacy `public/photos/photo-01.jpg` and `photo-03.jpg` were viewed and
copied under the user's v0.9 personal-material scope: a white flower with pink
stamens and a blurred pink/yellow flower. Captions describe only visible subjects;
dates, places and circumstances remain unknown. `photo-02.jpg` was not selected.
The current real
`public/himu-bench.jpg` and Oddity provenance in
`public/audio/oddity/sources.json` are existing implementation sources.
No recording date is inferred from a Drawer entry date.

`src/data/media-sources.json` records exact paths, source revisions/URLs, byte
counts and SHA-256/Git blob hashes for the twelve selected assets: two covers,
five tracks, two photos, public Ginti benchmark and credited Slipper UI images,
and public startup.rs. Build verification checks source and delivery bytes.
The Slipper image is the project's credited borrowed UI, not an original UI
claim or a hardware/prototype photograph. No unavailable prototype image is invented.
`src/data/writing-sources.json` records the twelve approved poem bodies and the
older original essay blob/body hash. Their source text is preserved unchanged.

## Confirmation queue / exclusions

- Choose canonical public email; calling-card and professional sources disagree.
- Pravideon end month: Apr vs May 2025; use 2024–2025 pending confirmation.
- Education start month: Oct vs Nov 2022; use 2022–2026.
- Resolve Nirvanagni model stack/training set and patent/expo claims.
- Confirm CableScope final evaluation/publication status.
- Resolve FreqSync stack, Paletify ↔ Rangvarna relationship, Privacy Pi contracts.
- Confirm release taxonomy, unassigned tracks, remaining photo context and current film favourites.
- Do not publish phone numbers, private accounts, operational/client counts,
  site identifiers, technician/customer details, trackers, or role-source screenshots.
- Do not claim laf (IOActive), revanced-patches, swot, or provenance-unclear
  helix-assist as original projects. Specific contributions need separate proof.
- Stop after the v0.9.6 clarity/depth PR for human visual review. Domain cutover,
  redirects, infrastructure and v0.9.8 R2 work remain outside this phase.

## v0.9.5 artwork sources

- Supplied signal-glyphs.svg is the geometric authority. The tracked archival
  copy is identical after newline normalization: SHA-256
  272d7e46fae1a63b5f054d88de09a2b28ae2a6d2870da6a8d855f7f759adde1e.
  Extraction produces individual primitives in glyph-source.ts; the construction
  sheet is never a live-artwork texture. No PNG was present in this checkout;
  the supplied SVG was rendered and visually inspected as the reference.
- The existing ten complete Oddity delivery files and provenance remain intact.
  Family stays “other”: supplied filenames do not prove self-authorship or field
  recording. The selector uses only known root/BPM/duration; missing melodic
  metadata cannot acquire invented defaults. Auralis's private sample stays private.
- Noto Sans Devanagari's official generated subset (गिनती औद्भिद), 3,476 bytes,
  is served locally. Exact source URL/hash and OFL license path are recorded in
  src/data/font-sources.json. It introduces no package or external browser request.

## v0.9.6 sources and preservation

The historical [phase brief](https://github.com/HimuCodes/audbhida/blob/feat/moonwater/docs/specs/v0.9.6_CLARITY_DEPTH_CONTINUITY.md) remains on the research branch; SPEC.md governs the integration.
It governs implementation scope, not new content publication. The repository-safe
00A registry remains factual/editorial authority and retains its uncertainty labels.
System-Design.md and startup.rs exact blob references above and their supported
factual descriptions are unchanged.

Afterimage and waveform players derive only from existing verified media in
media-sources.json and audio/oddity/sources.json. No new musical source, private
Auralis material, project claim or invented photo context is introduced. The exact
canonical SVG primitives supply the six authored hero forms and existing artwork
glyphs. Visual palettes/material models use independent addressed RNG streams;
composition-v0.9 fingerprints and unchanged core music hashes remain release gates.
# Unified project pages

Current public copy for the six added Made pages is grounded in `docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md` and the source notes in `docs/verification/project-svgs.md`. Public repository evidence is linked directly on Privacy Pi, Selene and Samsara. Dirac/Auralis descriptions use approved architecture facts, not private source publication. Demonstrations are schematic/synthetic and make no accuracy, hardware-latency or cryptographic-completeness claims. The isometric package's source and MIT notices are redistributed in the downloadable archive.
