# Branch atlas and decision map

Snapshot: 24 October 2026. Read this when resuming an old branch, finding an
experiment, or planning repository cleanup. Read [SPEC](../SPEC.md) and
[TOKENS](../TOKENS.css) before implementation; branch notes describe history,
not permission to override the current contract.

## Where work stands

Fetched remote main is `6d3590b5f55d824cd27b0ff2536b2f04bceca22f`.
The local `main` label still points at `4333709`, 49 commits behind. The earlier
successful production publish is recorded in the motion verification notes;
recheck Actions before any release. PR #18 (`codex/motion-continuity`) is the
active review line, unmerged, with no production publication in this pass.
The snapshot covers **35 branch names / 62 local and remote refs**, excluding
the symbolic origin/HEAD. Ref tips were captured before the direction/audit
follow-up commits on this same branch; their links intentionally preserve that
checkpoint rather than pretending to be a live branch listing. All are accounted for below. Refs can move: use the
recorded commit link to retrieve this snapshot, then compare current Git state.

## Read the code by ownership

| Work | Owner / starting point | Boundary to preserve |
|---|---|---|
| Public routes and real content | `src/pages`, `src/content`, `src/data`, `Base.astro` | Astro/progressive enhancement; useful without JavaScript |
| Site optics, wheel input, page lifecycle | `src/styles/viewport-lens.css`, `src/lib/motion.ts`, `wheel-easing.ts`, `page-lifecycle.ts` | Actual document scrolling, native precision/touch, crisp text, explicit cleanup |
| Water | `src/lib/hero-water.ts`, `hero-water-renderer.ts`, `water-picking.ts` | Silent bounded island; still/context-loss fallback; paused scene time |
| Audbhida | `src/lib/signal/runtime.ts`, `experience.ts`, `preview.ts`, `ink/` | Same Canvas through immersive entry/return; persistent event-fed artwork |
| Composition and sound | `src/lib/signal/{generator,clock,audio,store}.ts` | Seeded shared events; Web Audio clock; shared tab consent; one audible owner |
| Memory | `src/lib/memory-study.ts`, `memory/{renderer,shaders,expansion}.ts` | Separate passive renderer and original fallback; owned lifecycle |
| Provenance / unpublished material | `docs/{SOURCE_MAP,CONTENT_INVENTORY,CONTENT_SCHEMAS}.md` and verify scripts | Original bytes, uncertainty labels, private local sources outside web root |

## Decisions that explain the branch families

- Botanical worlds, seasonal canopy, photograph-based Memory and silent ink
  fixtures are distinct experiments. Current immersive Audbhida uses living ink;
  the current SPEC explicitly preserves the retired research on `feat/moonwater`.
- The refinement stack explored removing blur and changing entry sound policy.
  Those alternatives are not this motion pass: Himu subsequently retained blur,
  requested native trackpads, and retained the current shared-consent contract.
- Motion review moved from an overly brief wheel ease, through desktop Lenis,
  back to mouse-only glide. Scaled notches, stale native positions and negative
  first-frame time each required separate regressions. Water and cold artwork
  initialization yield to scrolling; music remains independently scheduled.
- The soft optical exit combines fixed blur with paper concealment. The latest
  request makes the exit follow travel direction without moving blur kernels.
  The [effects audit](verification/effects-memory-audit.md) records what was
  measured, what was redundant, and what remains a device limitation.

## Complete branch inventory

`+N / -M` means N commits reachable only from that tip and M only from
origin/main. It is **ancestry**, not a feature-gap count or a merge recommendation.
Manually integrated or rewritten ideas can already exist on main. No exact
patch-equivalent unique local commits were found by `git cherry` in this snapshot;
that still does not establish semantic independence. A zero-ahead tip is reachable
from main. Local/remote aliases at one SHA share one committed tree.

### Release

| Branch | Captured refs | Main relationship | Recorded purpose and evidence |
|---|---|---|---|
| `main` | local `4333709`; remote `6d3590b` | +0 / -0 | Canonical remote release line. Local main is stale at 4333709; use fetched origin/main, not a reset of somebody else's checkout. [Read evidence](https://github.com/HimuCodes/audbhida/blob/6d3590b5f55d824cd27b0ff2536b2f04bceca22f/SPEC.md). |
| `codex/v0.8.3-foundation` | local `36814db`; remote `36814db` | +0 / -69 | Identity/content schemas and isolation of unpublished writing. Established provenance and release boundaries. [Read evidence](https://github.com/HimuCodes/audbhida/blob/36814db33e328bb6ce1db03e63fd9593742a42a2/docs/CONTENT_INVENTORY.md). |
| `codex/v0.9-content` | local `a7cd48f`; remote `a7cd48f` | +0 / -63 | Consolidated real projects, releases, poems and Drawer material; preserved supplied writing and dates rather than inventing content. [Read evidence](https://github.com/HimuCodes/audbhida/blob/a7cd48f0e7ae08e1b1318716c2fdcb8aff50e2b8/docs/ROUTE_MIGRATION.md). |
| `codex/v0.9.5-audbhida` | local `77fa6b7`; remote `77fa6b7` | +0 / -50 | Immersive Audbhida, shared controls and review corrections. Historical foundation for deterministic audio/visual continuity. [Read evidence](https://github.com/HimuCodes/audbhida/blob/77fa6b79d64fe066982364ba8f0e5ad1a13cacba/docs/verification/v0.9.5.md). |
| `feat/hybrid-landing-garden` | local `d97184f`; remote `d97184f` | +0 / -72 | Earlier hybrid homepage and publication workflow, including Afters replacing Jeju. Historical deployment/content context. [Read evidence](https://github.com/HimuCodes/audbhida/blob/d97184f163bedf88ed5b759ec4809e4d769c7ed7/SPEC.md). |
| `codex/ci-checks` | remote `4718d55` | +0 / -24 | Lean required CI with optional diagnostics; separates application correctness from browser BFCache admission. [Read evidence](https://github.com/HimuCodes/audbhida/blob/4718d55813b27d3a86925b976ee7dd24e51dc5f3/scripts/verify-memory-expansion.mjs). |
| `polish/mainline` | local `0f8ef68`; remote `0f8ef68` | +0 / -12 | Canonical himu.me domain and earlier edge/depth polish. These commits are reachable from main. [Read evidence](https://github.com/HimuCodes/audbhida/blob/0f8ef68084d990fd86fbedec3f38cf07129a02fd/docs/verification/depth-navigation.md). |

### Optics and presentation

| Branch | Captured refs | Main relationship | Recorded purpose and evidence |
|---|---|---|---|
| `codex/cinematic-depth-wayfinding` | local `c03227a`; remote `c03227a` | +0 / -5 | Six-strip real backdrop lens, readable central field, project navigation and measured compositor stability. Merged into main; basis for this motion pass. [Read evidence](https://github.com/HimuCodes/audbhida/blob/c03227aa6ef4a6c001b6af25b92e0ab042eb36ae/docs/verification/cinematic-depth.md). |
| `codex/default-social-card` | local `e2acc59`; remote `e2acc59` | +0 / -1 | Personal typographic social card, entropy annotation and canonical glyph footer. Merged immediately before the audited baseline. [Read evidence](https://github.com/HimuCodes/audbhida/blob/e2acc599c18aee218726c245f7df5255d2c1050e/docs/verification/social-card/README.md). |
| `polish/current-direction` | remote `ff4e44f` | +4 / -11 | Remote-only four-commit alternative: page pacing, gentler feathered focus, navigation/menu polish. Its old page-focus.css is historical; inspect differences before adopting. [Read evidence](https://github.com/HimuCodes/audbhida/blob/ff4e44fb6710fc2da38bc780cbd9d90c3fdcb13f/src/styles/page-focus.css). |
| `feat/cohesive-site` | local `d26181c`; remote `ee45134` | +6 / -23 | Consolidated presentation and lifecycle checks, directional hero lighting and crisp interactions. Local d26181c has one additional commit beyond remote ee45134; preserve both tips. [Read evidence](https://github.com/HimuCodes/audbhida/blob/d26181c3de3b6ae22ff440adf122d0f37210ed7e/src/lib/presentation.ts). |
| `codex/subtle-wheel-easing` | local `cdb5e1a` | +1 / -4 | Local-only conservative wheel prototype and native fallbacks. Motion continuity adapted the idea without merging the branch; its older implementation is not the current controller. [Read evidence](https://github.com/HimuCodes/audbhida/blob/cdb5e1acf2cd90c7b7ae52fb75b8faee4fea1a6a/docs/verification/wheel-easing.md). |
| `codex/motion-continuity` | local `ecba187`; remote `ecba187` | +6 / -0 | Current unmerged PR #18: native precision input, mouse glide, fixed optics, water cadence/ripples, backstep fixes and cold-mount deferral. This checkout adds directional exits and the effects/repository audits. [Read evidence](https://github.com/HimuCodes/audbhida/blob/ecba18711134e11e88adceb75d64ce817b037b44/docs/verification/motion-continuity.md). |

### Refinement stack

| Branch | Captured refs | Main relationship | Recorded purpose and evidence |
|---|---|---|---|
| `codex/refinement-baseline` | local `b33a54d`; remote `b33a54d` | +1 / -11 | Phase 0 content gate and matching baseline captures; PR #9. Parent for the staged refinement proposals. [Read evidence](https://github.com/HimuCodes/audbhida/blob/b33a54d5f14fe634f4dc613f94095b8f84b621f1/docs/verification/refinement.md). |
| `codex/refinement-readability` | local `7dec3bf`; remote `7dec3bf` | +2 / -11 | Phase 1 removed viewport blur and improved code contrast, links and navigation; PR #10. This is an alternate reading direction, superseded here by Himu's request to retain optical depth. [Read evidence](https://github.com/HimuCodes/audbhida/blob/7dec3bf81b17cf7cdd17718ca29b20c9b3be3705/SPEC.md). |
| `codex/refinement-homepage` | local `0018ce2`; remote `0018ce2` | +3 / -11 | Phase 2 compact experiment-first homepage and revised personal objects; PR #11. Continues readability rather than current motion mainline. [Read evidence](https://github.com/HimuCodes/audbhida/blob/0018ce2b12e4b872fa63879fbc28531bc8c8ceb9/src/pages/index.astro). |
| `codex/refinement-personal` | local `41e7c33`; remote `41e7c33` | +4 / -11 | Phase 3 poetry, nickname origin, contact and Memory context; PR #12. Preserve supplied material and editorial source decisions. [Read evidence](https://github.com/HimuCodes/audbhida/blob/41e7c331fd1b2633b9627bc3c8d3842427c4a4ed/src/data/editorial.ts). |
| `codex/refinement-entry` | local `4638cd6`; remote `4638cd6` | +5 / -11 | Phase 5 explicitly silent entry and discoverable local sound enable; PR #13. Alternate consent policy: current SPEC keeps shared tab consent and one audible owner. Reconcile policy before importing. [Read evidence](https://github.com/HimuCodes/audbhida/blob/4638cd64086bd0552edac3e75a69084a6493b10b/src/lib/signal/entry.ts). |
| `codex/refinement-feedback` | local `84120b0`; remote `84120b0` | +6 / -11 | Phase 6 bounded recurrence/motif feedback owned by the ink renderer; PR #14. Keeps musical mutation independent of visual entropy. [Read evidence](https://github.com/HimuCodes/audbhida/blob/84120b00b90ac0938f7e20b07d6f4cbd9ade8fe0/src/lib/signal/ink/feedback.ts). |
| `codex/refinement-verification` | local `cbe3a98` | +7 / -11 | Local-only integrated handoff atop feedback. Notes record remaining verification and missing approved project evidence. Its active worktree also has eight tracked uncommitted changes. [Read evidence](https://github.com/HimuCodes/audbhida/blob/cbe3a98b0c72c482d842d099849b9618c5c46dc3/docs/verification/REFINEMENT_HANDOFF.md). |

### Research archive

| Branch | Captured refs | Main relationship | Recorded purpose and evidence |
|---|---|---|---|
| `codex/v0.9.6-clarity-depth` | local `31a36b2`; remote `31a36b2` | +14 / -49 | Earlier procedural-world prototypes and handoff/recording refinements. Research context for later botanical/canopy/ink studies, not the current visual authority. [Read evidence](https://github.com/HimuCodes/audbhida/blob/31a36b2cf14612e097c78ce6cad2ff75a7ea112b/docs/verification/v0.9.6-prototype/README.md). |
| `docs/v0.3-planning-bundle` | local `8d31390`; remote `8d31390` | +15 / -49 | Archives the staged v0.3 planning package. Useful for the original intent and sequence; current SPEC supersedes these briefs. [Read evidence](https://github.com/HimuCodes/audbhida/blob/8d31390f9604fa0a59caef2133d2defd2ac1f9af/docs/archive/v0.3-planning-bundle/README.md). |
| `codex/sunwashed-audbhida-study` | local `03b72f3`; remote `03b72f3` | +20 / -49 | Passive WebGL sunlight/grass study: no pointer reaction or audio, reduced-motion still and paused hidden tabs. Last review slowed wind and removed grass/flower specks. [Read evidence](https://github.com/HimuCodes/audbhida/blob/03b72f330c979415a2f2d997433dfeb3eb38738d/experiments/sunwashed-audbhida/README.md). |
| `codex/sunwashed-memory-study` | local `0cddaf1`; remote `0cddaf1` | +22 / -49 | Garden-inspired foliage/pencil lighting and real WebGL fallback prints. Historical renderer/reference provenance; later Memory exists on main under its current contract. [Read evidence](https://github.com/HimuCodes/audbhida/blob/0cddaf113243b29cc4d7296e9428b08df10691d0/docs/verification/memory-study-reference.md). |
| `botanica-water` | local `0cddaf1` | +22 / -49 | Local alias at exactly the sunwashed-memory-study tip, with its own worktree. Same committed idea, different checkout identity. [Read evidence](https://github.com/HimuCodes/audbhida/blob/0cddaf113243b29cc4d7296e9428b08df10691d0/docs/verification/memory-study-reference.md). |
| `codex/audbhida-botanical-environment` | local `34a422c` | +24 / -49 | Deterministic botanical world: fields, geometry, morphology, recipes and shared wind. Local tip is two commits beyond its configured sunwashed-memory upstream. [Read evidence](https://github.com/HimuCodes/audbhida/blob/34a422c1f00250753aeb6ef817ac78ce6412c84d/src/lib/garden/fields.ts). |
| `codex/audbhida-canopy-study` | local `34a422c` | +24 / -49 | Local alias of botanical-environment at 34a422c. Its name does not identify an additional canopy implementation at the captured tip. [Read evidence](https://github.com/HimuCodes/audbhida/blob/34a422c1f00250753aeb6ef817ac78ce6412c84d/src/lib/garden/morphology.ts). |
| `codex/audbhida-pond-light-study` | local `34a422c` | +24 / -49 | Local alias of the same 34a422c botanical tip. Preserve the proposed pond/light intent; no separate committed pond renderer exists at this tip. [Read evidence](https://github.com/HimuCodes/audbhida/blob/34a422c1f00250753aeb6ef817ac78ce6412c84d/src/lib/garden/recipe.ts). |
| `codex/audbhida-canopy-art-direction` | local `aa066c7`; remote `aa066c7` | +29 / -49 | Standalone Canvas2D flowering canopy derived from the supplied Autumn Canopy reference. Green leaves, ivory/blush flowers, shared wind and later lighting/paper work; intentionally separate from music/site integration. [Read evidence](https://github.com/HimuCodes/audbhida/blob/aa066c7aa5fae3ec1a2cde73cbed73f0c6d9c786/experiments/canopy-art-direction/README.md). |
| `codex/memory-canopy-reference` | local `e4b60b9`; remote `e4b60b9` | +31 / -49 | Separate upward-looking photograph reconstruction using layered Memory lighting, transmission and halo. Notes deliberately remove grain and retain source provenance and fidelity limitations. [Read evidence](https://github.com/HimuCodes/audbhida/blob/e4b60b9a781a54c18b0c8fce12c22a3ace76c1dc/experiments/memory-canopy-reference/README.md). |
| `codex/audbhida-canopy-light-hybrid` | local `aeaaf5b`; remote `aeaaf5b` | +54 / -49 | Long seasonal/canopy integration line, then procedural Sparkles-inspired water and sunlight. Original Downloads checkout lives here with five untracked experiment entries; preserve them. Current immersive art is living ink. [Read evidence](https://github.com/HimuCodes/audbhida/blob/aeaaf5b855aad46c9967004d43e6466908a87d3b/docs/verification/hero-water.md). |
| `codex/audbhida-living-ink-study` | local `5ac3c10`; remote `5ac3c10` | +57 / -49 | First silent one-minute living-ink checkpoint and capture review. Source of the paper/graphite/pigment direction; separate fixture, not a replacement composer. [Read evidence](https://github.com/HimuCodes/audbhida/blob/5ac3c10bad6f5f78a1ee1319b50b23bc19e4b8e0/experiments/audbhida-living-ink/README.md). |
| `codex/audbhida-living-ink-afterimage` | local `961763b`; remote `961763b` | +60 / -49 | Second ink study adds connected blooms and remembered exposures, with reproducible interaction replay. Its README/captures preserve the transition from the first study. [Read evidence](https://github.com/HimuCodes/audbhida/blob/961763beed40f03e3fbba0f630f316c586f36f08/experiments/audbhida-living-ink/README.md). |
| `codex/audbhida-spectral-bloom` | local `a1b2a0a`; remote `a1b2a0a` | +64 / -49 | Third silent study: addressed flower morphology, retained exposures and replayable input ledger. Notes explicitly distinguish the fixture from production audio and preserve v1/v2 captures. [Read evidence](https://github.com/HimuCodes/audbhida/blob/a1b2a0acb36fb3b1045dbcfd77d5562f058dced6/experiments/audbhida-living-ink/README.md). |
| `feat/moonwater` | local `f97605b`; remote `f97605b` | +92 / -49 | Largest preservation line: canopy/garden history plus the living-ink port and later quiet flowering integration. Main SPEC points here for retired research and engineering decisions; its old test state is not a current passing release. [Read evidence](https://github.com/HimuCodes/audbhida/blob/f97605b46229e4a5dc0338c6776c4a47209afc4e/docs/verification/ink-integration/README.md). |

## Preserve these before reducing checkouts

- `botanica-water` and `codex/sunwashed-memory-study` share `0cddaf1`.
  The botanical-environment / canopy-study / pond-light-study trio share `34a422c`.
  Alias refs cost very little; their checkouts and captures account for disk use.
- `feat/cohesive-site` has a local-only `d26181c` after remote `ee45134`.
  `codex/audbhida-botanical-environment` is also ahead of its configured upstream.
  The wheel prototype and refinement-verification handoff are local-only refs.
- Ten checkouts are registered. The original Downloads checkout has five
  untracked entries, and refinement-verification has eight tracked changes.
  Counts are snapshot observations, not evidence that the files are disposable.
  The active motion checkout contains this pass's work. Other inspected checkouts
  were clean. Ignored originals/captures require a separate preservation check.
- The six refinement PRs (#9-14) are a stack, as recorded in the handoff. Review
  the integrated head and unfinished verification before lifting a middle phase.
  A clean Git status does not mean that an experiment was approved or all tests passed.

## Resume or refresh this map

1. Fetch without pruning, list local/remote refs, and read `git worktree list`.
   Completion: every live branch name is matched to an inventory entry or added.
2. Inspect `git status` in the intended checkout, including ignored originals when
   archiving. Completion: committed, tracked-uncommitted and untracked ideas each
   have a preservation location; no checkout is reset to recover another branch.
3. Read the branch-owned evidence at its SHA, compare its changed owners with
   current SPEC, and inspect both ancestry and the actual patch. Completion:
   record whether the idea is current, alternate, partly adopted, or historical.
4. Resume in an isolated checkout. Retain the original branch/ref and artifact
   source. Completion: the chosen changes pass their current owner-specific checks
   and their decision/verification notes identify remaining limitations.

For cleanup options and size accounting, read [the cleanup audit](REPOSITORY_CLEANUP.md).
No branch, worktree, idea, test suite, hash guard or history was removed by this inventory.
