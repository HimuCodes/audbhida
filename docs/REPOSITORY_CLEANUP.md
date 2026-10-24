# Repository cleanup audit and preservation plan

24 October 2026. This is an inventory and future plan. Branches, worktrees,
research ideas, original media, tests, provenance hashes and Git history remain
preserved. For the intent and evidence behind every branch, read the
[branch atlas](BRANCH_ATLAS.md). For browser/runtime cost, read the
[effects audit](verification/effects-memory-audit.md).

## What actually occupies space

Sizes are logical file bytes from the captured motion head, not necessarily
allocated disk blocks. Git pack size is compressed storage. Junctions were
excluded from the local directory crawl; hard-linked package files can still
make logical totals larger than physical usage.

| Category | Measured size | Meaning |
|---|---:|---|
| Tracked public assets | 29.63 MiB | Mostly real songs/media, not scroll-effect code. |
| Tracked documentation and evidence | 5.57 MiB | Includes design history and committed review images. |
| Tracked application source | 0.48 MiB | Whole application, including the independent artworks. |
| Tracked scripts | 0.27 MiB | Build, provenance, captures and verification. |
| Tracked tests | 0.10 MiB | About 101 KiB; removing them would save very little. |
| All tracked files | 36.24 MiB | Snapshot before the new atlas/audit documents. |
| Shared Git packs | 420.64 MiB | Reachable history across preserved research and release branches. |
| Ignored `.verification/` in this checkout | 251.18 MiB | 1178 files; local/generated, not an automatic production payload. |
| Ignored `dist/` in this checkout | 30.48 MiB | 117 files; local/generated, not an automatic production payload. |
| Ignored `node_modules/` in this checkout | 265.64 MiB | 15100 files; local/generated, not an automatic production payload. |

The history contains repeated experimental contact sheets, posters, reference
images and review movies, alongside original songs. Reachable examples include
4.12 MiB `experiments/memory-canopy-reference/review/reference-v1/breeze.mp4`,
3.77 MiB `experiments/audbhida-hybrid-composition/review/composition-v2/reference.png`
and several 2+ MiB versions of sunwashed contact sheets. The largest individual
blobs are real song files (up to 7.05 MiB). Their existence is not evidence that
a visitor downloads them at first paint. Historical versions and branches share
objects; adding the same file size per branch would double-count.

## Recommendation

Keep one canonical repository with protected `main`, short review branches and
preserved research references. A second one-branch deployment repository would
not reduce visitor JavaScript, GPU work or the cost of the actual site assets.
The build already selects the site tree; old branch history is not sent to the
browser. A second repo makes it easier to lose decisions or drift between
source and deployment. Reconsider only for a concrete access/hosting boundary.

35 branch names resolve to 62 real local/remote refs in this snapshot. The
symbolic origin/HEAD is excluded. Multiple names at one SHA are cheap pointers;
deleting names is not a useful first step toward recovering disk space.

## Cleanup order for a future authorized pass

1. **Preserve the checkpoint.** Record every ref SHA, worktree state and decision
   evidence, using the atlas. An all-refs Git bundle preserves committed history;
   it does not preserve uncommitted changes, ignored captures or private originals.
   Completion: each of those has a separate verified, recoverable location.
2. **Reduce duplicated local outputs.** Inventory `dist`, installed dependencies,
   captures, traces and movies per checkout. Keep representative before/after
   images, measurement JSON, commands and device limitations for each decision.
   Completion: every removed local artifact is either reproducible or archived
   with its source commit and original path. The current 251 MiB verification
   directory includes baseline/stage builds as well as evidence, not just clutter.
3. **Archive finished managed checkouts.** Use recoverable worktree archival after
   preserving ignored material. Ten checkouts were registered. The original
   Downloads tree has five untracked entries; refinement-verification has eight
   tracked edits. Preserve those before touching either checkout. Completion:
   branch tips, dirty files, local-only commits and selected artifacts are restorable.
4. **Keep production assets intentional.** Audit route references and licensing
   before moving large audio or research media. Keep real songs, canonical stills,
   no-JS fallbacks and source attribution. Completion: media controls and fallback
   routes pass, with provenance and supplied-byte checks intact.
5. **Keep future evidence small.** New raw traces/videos stay in ignored output;
   version concise decision notes and representative evidence. Completion: an
   agent can reconstruct what was tried, what changed, why it changed and what
   remains uncertain without needing every intermediate capture in the default tree.
6. **Treat history rewriting as a separate migration.** It changes commit identities
   and can sever PR/atlas links. Ordinary file deletion does not shrink reachable
   historical blobs. Completion for any later rewrite would require a verified
   original archive and updated collaborators/references; none is performed here.

## Preserve these ideas and contracts

- The `feat/moonwater` research line is already the current SPEC's historical
  archive; canopy, botanical and ink studies retain independent intent.
- The refinement stack includes alternate reading and sound-consent policies.
  Preserve the experiment and its tradeoffs; integrate only the currently chosen
  policy, rather than merging all old branches wholesale.
- Local-only wheel, botanical and refinement tips are accounted for in the atlas.
  The local cohesive tip contains an extra commit not on its remote counterpart.
- Tests and inventory hashes are small, useful guards around sound, deterministic
  artwork, original writing and release provenance. They are not the dominant bloat.
- Git reported one zero-byte administrative garbage entry under worktree metadata.
  This audit did not prune refs, run garbage collection, reset checkouts or rewrite history.

## What was actually simplified in this pass

Only verified runtime redundancy was retired: the paper-grain stylesheet moved
to `docs/archive/optics/` after pixel-identical ablations, and obsolete lens
instrumentation was replaced by checks on real rendered geometry. The original
SVG, experiment source, decision notes and Git history remain recoverable.
This does not claim large repository savings. The measured benefit is one less
fixed decorative layer and noise request, with a very small CSS reduction.

## Refresh before cleanup

Fetch without pruning; compare `git for-each-ref`, `git worktree list`, per-tree
status, `git count-objects -vH` and tracked `git ls-tree -r -l` sizes. The atlas's
branch purpose links are pinned to captured commits. Update its exact inventory
before deleting or archiving anything. Private ignored originals remain local;
public documentation records their preservation requirements, not their contents.

## Completed cleanup (after the historical snapshot above)

The earlier size table remains the 24 October 2026 pre-cleanup snapshot. The approved local cleanup removed 240 ignored files totaling 72,240,631 bytes (68.89 MiB): 229 generated snapshot build files (63,811,295 bytes) and 11 UUID-named WebM copies (8,429,336 bytes). All 11 retained descriptive videos were hash-verified against the removed copies. This is local ignored-output savings only; it does not reduce Git history, tracked files, deployment payload, or visitor downloads.

Source snapshots, package/config/lock files, `src/`, `public/`, root `dist/`, tests, tracked evidence, and decision data remain. Two generated original-demo pages were intentionally kept. Rebuild `.verification/baseline-source/dist/` and `.verification/stage1-source/dist/` before running baseline comparisons. Motion capture scripts now use descriptive recording names to avoid opaque UUID outputs.

`scripts/cleanup-verification.mjs` defaults to a no-change dry run. `--apply` requires the reviewed exact-path SHA-256/byte-count manifest; it refuses to overwrite an existing ledger, so preserve or rotate that ledger before a later cleanup batch. The approved manifest, ledger, result, and retention summary are under ignored `.verification/cleanup/`.
