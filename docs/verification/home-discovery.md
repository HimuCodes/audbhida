# Home discovery integration

26 October 2026. Integration branch: `codex/home-discovery`.

## Sources and boundaries

- Release baseline: `5800ba42c6ab2f98d5801960b458b943094c93fd` (merged PR #20).
- Approved tactile music box: `e6abdebfb6aa8cbf7892d43bd9bce24c5e7d1104`.
- Hardware: `HimuCodes/projects_svg` at `54e73cdb74ff62b4d2a872fe764af2918311ac10`.
- Preserve the original checkout, unpublished writing, and other worktree changes.
- Stop at a reviewed PR. Publication and release-dependent pruning require the final release decision.

## Preservation

The pre-cleanup all-ref bundle and hash-verified local copies live outside the
web root under the original checkout's ignored `.verification/repository-preservation/2026-10-26-home-discovery/`.
Private originals and patches must never be committed or copied to public output.

## Verification

Baseline `verify` passed: 115 unit tests, zero Astro errors/warnings, 37 production
pages and 763 local links/assets. Production browser smoke passed in installed
Edge, including Memory expansion, sound consent, mobile, and no-JavaScript.
Desktop (1440px) and mobile (390px) baseline captures and resource records are
kept under ignored `.verification/home-discovery/baseline/`.

Preservation completed: verified complete-history bundle, 95 hash-verified local
file copies (including private originals and uncommitted work), and 44 annotated
archive tags verified on GitHub. Local and remote divergent tips have separate
tags. Existing worktrees remain attached; no ignored evidence was removed.

The Windows version-manager launcher could not locate its configured Node.
Verification uses the bundled Node 24.22.1 executable and installed Edge;
neither runtime configuration nor dependencies were upgraded.

## Completed-label cleanup

codex/v0.8.3-foundation | local and remote labels retired
codex/v0.9-content | local and remote labels retired
codex/v0.9.5-audbhida | local and remote labels retired
feat/hybrid-landing-garden | local and remote labels retired
codex/ci-checks | remote label retired; no local label
polish/mainline | remote retired; local deferred (attached worktree)
codex/cinematic-depth-wayfinding | local and remote labels retired
codex/default-social-card | remote retired; local deferred (attached worktree)
codex/microinteraction-timing | remote retired; local deferred (attached worktree)
codex/project-svg-refinement | local and remote labels retired
codex/shareable-project-anatomy | local and remote labels retired
codex/unified-project-site | remote retired; local deferred (attached worktree)
codex/motion-continuity | local and remote labels retired

Local main advanced by fast-forward to 5800ba4. No worktrees or ignored files removed. Research pruning remains release-dependent.
