# Source map / v0.8.3

Inventory date: 2026-10-16. Implementation baseline: `HimuCodes/audbhida`
`d97184f163bedf88ed5b759ec4809e4d769c7ed7` (v0.8.2).
This is an internal provenance record, not public copy or permission to publish.
No new project, career, release, or writing content is published in this phase.

## Authority and verification

Latest user corrections take precedence. Use current project code/README for
technical implementation and benchmarks; current résumé/LinkedIn for career
dates; legacy creative source for existing release assets; older writing for
historical voice. A repository's existence proves neither authorship nor merit.

The supplied `00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md` (snapshot 2026-10-15)
is the editorial registry. Its A/B/C/X labels mean current, historical,
confirmation needed, and do not claim. These are separate from verification here:

- **Inspected**: primary source read during this phase; file blob/revision below.
- **Registry only**: supplied profile records the claim; underlying evidence was
  not available/read here. Do not describe it as independently reverified.
- **Decision required**: conflict, missing provenance, or publication permission.
- **Excluded**: private operational material or unsupported authorship.

Private repository access does not authorize making its source or assets public.
Public repository links below are permitted as evidence references; no new links
are added to the site in v0.8.3. Source-backed metrics are reported claims, not
benchmarks rerun in this phase.

## Site, identity, and creative sources

| Source | Use / intended destination | Verification | Public link / metric policy |
| --- | --- | --- | --- |
| [audbhida](https://github.com/HimuCodes/audbhida) | Current implementation, UI, collections, existing Signal; future single canonical himu.me | Local baseline inspected | Existing repo; no new performance claims |
| HimuCodes/himu.design | Legacy portfolio at himu.me: music covers, track names/audio, creative copy, cinema/poetry/experiments, photos, Auralis presentation, old routes | Private default branch master; tree `55f314a905e5ba8bc0cbca5fdf2596fdde8e3c82`; page/content files inspected | Internal source reference only; inspect asset rights before copying |
| [older himu.me](https://github.com/HimuCodes/himu.me) | Historical About, narrative voice, rabbit-hole history; Why I Build Weird Things → notes candidate | Tree `0054ae6fa81c12131f1ed2107294335cc830918a`; original essay inspected | Public source; historical prose is not current role evidence |
| [links](https://github.com/HimuCodes/links) | Canonical calling-card identity and external destinations | Tree `7e32f6226d683b3e64342637e6dab275a1771147`; index.html inspected | Public; contains resume.pdf; no metrics |
| Supplied writing folder: local-sources/writing/ | 23 originals, future notes/poems; exact paths/hashes in CONTENT_INVENTORY | Read locally; no frontmatter; user identifies these as their writing | Preserve byte-for-byte; Git-ignored, outside web root; not a release asset or collection |

The one-site plan is audbhida → **himu.me**, with **hey.himu.me as staging**.
The legacy site remains the live content source until the final release;
it is not a second long-term identity product. Domain/deployment changes are deferred.

## Identity and canonical destinations

Current name: **Himanshu Tiwari**; internet name: **himu**; GitHub: **HimuCodes**.
The calling card says `engineer, musician, writer.` The historical alias
`audbhida` remains in repository/Instagram identity; do not replace public
copy wholesale with it. Name/alias/pronouns are supported by the supplied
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
are centralized in `src/data/identity.ts`; the repeated home link is in
`src/data/links.ts`. No new biography, current-role copy, aliases, résumé/social
links, or location are inserted into the UI. `src/data/now.ts` stays curated as-is.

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

Registry-backed career records (not migrated):
StarTech Networks, Project Coordinator / Network Delivery, Jul 2026–present as
of the registry; Avignon CERI/LIA research fellowship, Jun–Jul 2025;
Pravideon Head of Embedded Systems, 2024–2025; B.E. Electronics &
Telecommunications, University of Mumbai / ViMEET, 2022–2026; Buildspace S5,
Jun–Aug 2024. Public-safe years avoid conflicting month details.

LoRaPwn's 20/20 evaluation and first/top fellow in 12, Echelon'25 P&ID recognition,
ViSION awards, and Aavishkar/CareFusion are registry-backed professional evidence,
not new public award sections. No new career metrics are approved here.

## Primary project and side-quest claims

| Display name | Intended destination | Authority / verification | Public link allowed? | Metrics / publication policy |
| --- | --- | --- | --- | --- |
| CableScope | Future primary made | Private cablescope README inspected, blob `ef1aaffe3f5a23be37616c50a5419864fa7975d7`; STM32 Rust/Embassy → Go gateway → Python/FastAPI/PyTorch → Next.js, Raspberry Pi 5 | Private repo: no new public source link | README reports >95% confidence; not validation accuracy. Manuscript's 96.25% / <240 ms are registry-only and require final-results confirmation. cablescope-paper is not publication proof |
| Nirvanagni / F.L.A.M.E. | Existing made + Home tracker; future fuller story | Private flame/Writerside/topics/System-Design.md inspected, blob `2d7f12bf743206c7519bf4c43d7f8ac2969093d8` (revision `7394396353dc84d56c9802b7daf8e36ba3593340`); private Nirvanagni companion; Pi/Hailo YOLO + GStreamer + Modbus TCP PLC control | Private repos: no new public source links | TensorFlow / 150K images conflict with current docs; patent / Fire India Expo claims unconfirmed. No metrics added |
| LoRaPwn | Future primary made research | Registry + referenced LinkedIn/résumé; no canonical dedicated repo identified | No source link approved; laf is not LoRaPwn | Professional sources report 10× execution / 90% lower cryptographic energy for relevant operations, not entire-system speedup. Registry-only, no new metric published |
| [Ginti](https://github.com/HimuCodes/ginti) | Existing made + Home terminal | README inspected, blob `08cfe50503069befadfd3b9b7ccdbf0362b6e51a`; Go wc alternative, mmap/concurrency | Yes, public repo | Source-backed 1.1 GB workload, 0.25 s vs GNU wc 2.70 s, README-reported ~10.58× on Ryzen 5 5600H / NVMe / 16 GB / Arch / Go 1.24+. Rounded timings do not reproduce the reported ratio exactly; do not generalize |
| [Slipper Zero](https://github.com/HimuCodes/Slipper-Zero) | Future primary made | README inspected, blob `1a1a7809d53cbd70ed598494db25346247e22b61`; ESP32 Wi-Fi capture/testing prototype; credited upstream inspirations/UI | Yes, public repo; DOI is public | DOI `10.1109/GCWOT63882.2024.10805625`, IEEE/GCWOT 2024 publication from registry and historical essay; publisher metadata not rechecked. Do not claim all framework/UI code as original |
| Auralis | Future sound lineage / lab specimen | Private Rust source tree `f10c0d63977c7a0c28d7e0dd22bbafef1eb0984d`, src/bin/pmusic.rs inspected; chord/rhythm/sheet generation, ADSR, playback/WAV output; sample/output.ogg in tree | No private source/sample publication by default | Buildspace/collaboration/cellular-automata history from registry. UI/WASM plans are not shipped features |
| [no-HAL STM32F303RE](https://github.com/HimuCodes/nucleo-f303re-no-hal) | Future drawer / CableScope sub-story | nucleo-f303re-no-hal/src/startup.rs inspected, blob `a58f00cccda14f0e7c508b39b32cda6e82868004` (revision `e5bfe3d24f60dde066d9be47512240ff9d26d0db`); custom reset/data/BSS work and manual vector table | Yes, public repo | 101-entry table is directly source-backed; no performance metric |
| [Privacy Pi](https://github.com/HimuCodes/Privacy-Pi) | Smaller system / drawer candidate | build-branch README inspected, blob `f07497103fabf12ff49c610803d06d8c9f39b7f3`; Pi-hole/Unbound/WireGuard/Tor/Privoxy, Compose, dashboard, Go TUI | Yes, public repo | Smart-contract history is unverified by current README; do not migrate that claim or RAM estimates as tested results |
| [Especially Safe](https://github.com/HimuCodes/Especially-Safe) | Early system / drawer history | README inspected, blob `e5ce4bfdfc9052b05fcece8b81d6ac61ad0d2a03`; ESP32 WiFiClientSecure + root CA verification | Yes, public repo | WPA2/WPA3 are assumptions; optional client-certificate authentication explicitly unimplemented. Award remains registry-backed |

No other repository is promoted based solely on its name or presence in 00A.
Other side quests are candidate inventory entries with verification still due.

The two file blob SHAs above were re-fetched from GitHub at their recorded
revisions during the v0.8.3 correction. A revision identifies the source tree;
the separately labeled blob SHA identifies the exact file. This correction
does not change the supported technical descriptions or metric policies.

## Canonical registry location proposal

**Proposed, not created:** `docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md`,
version-controlled in this repository, outside `public/` and the content loaders.
This would give future phase checkouts a stable editorial reference instead of
depending on the currently supplied, untracked root document.

Before adopting that location, Himu should review a repo-safe edition of the
actual supplied registry: retain its sourced facts, confidence labels, unresolved
conflicts and source references; omit private operational/client details, private
contacts and raw evidence that should not enter repository history. Non-web docs
are still visible to anyone with repository access. Private supporting originals
can remain in Git-ignored `local-sources/`, with their availability stated clearly.

No registry file or substitute profile is added in this phase. The original
root 00A remains untouched and untracked. This proposal does not resolve its
future availability by itself: approval and an actual reviewed canonical edition
are prerequisites before later phases can rely on the proposed path. Until
then, SOURCE_MAP remains the committed evidence/decision record; missing facts
must not be reconstructed or promoted from registry-only status.

## Creative assets and writing evidence

Legacy music source: `src/pages/creative/music.astro` and
`src/components/dual/Sounds.astro` at the legacy revision above. Two named 2025
releases and ten audio filenames are inspected in source/tree, not downloaded.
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

Photos: legacy `public/photos/photo-01.jpg` through `photo-03.jpg` exist in tree;
subjects/context/approval are not established here. The current real
`public/himu-bench.jpg` and Oddity provenance in
`public/audio/oddity/sources.json` are existing implementation sources.
No recording date is inferred from a Drawer entry date.

## Confirmation queue / exclusions

- Choose canonical public email; calling-card and professional sources disagree.
- Pravideon end month: Apr vs May 2025; use 2024–2025 pending confirmation.
- Education start month: Oct vs Nov 2022; use 2022–2026.
- Resolve Nirvanagni model stack/training set and patent/expo claims.
- Confirm CableScope final evaluation/publication status.
- Resolve FreqSync stack, Paletify ↔ Rangvarna relationship, Privacy Pi contracts.
- Confirm release taxonomy, unassigned tracks, photo context/rights, current film favourites.
- Do not publish phone numbers, private accounts, operational/client counts,
  site identifiers, technician/customer details, trackers, or role-source screenshots.
- Do not claim laf (IOActive), revanced-patches, swot, or provenance-unclear
  helix-assist as original projects. Specific contributions need separate proof.
- No content migration, About rewrite, domain cutover, or Signal implementation
  is authorized by this inventory. Stop after the foundation review.

