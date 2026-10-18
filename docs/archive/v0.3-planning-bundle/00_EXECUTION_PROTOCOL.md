# himu.me v1 — staged execution protocol

**Status:** active roadmap index  
**Current baseline:** `HimuCodes/audbhida` `main` at `d97184f163bedf88ed5b759ec4809e4d769c7ed7` (`v0.8.2`)  
**Current staging domain:** `hey.himu.me`  
**Final canonical domain:** `himu.me`

## Purpose

This folder deliberately does **not** contain one giant implementation specification.

The site is now mature enough that the main risk is no longer lack of ideas. The risk is scope creep, context drift, AI hallucination, over-design, or implementing later ideas before the current layer is proven.

Work through the phase documents **in order**:

1. `01_v0.8.3_FOUNDATION.md`
2. `02_v0.9.0_CONTENT_CONSOLIDATION.md`
3. `03_v0.9.5_SIGNAL_EXPERIENCE.md`
4. `04_v0.9.8_REMOTE_MATERIAL_LIBRARY.md`
5. `05_v1.0.0_CANONICAL_RELEASE.md`

`06_PARKING_LOT.md` contains ideas that are intentionally **not** part of the active phase.

## Codex execution rule

When implementing a phase:

> Read this file, `00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md`, the current repository `AGENTS.md` / `SPEC.md`, and **only the active phase specification**.  
> Do not proactively implement requirements from later phase documents.  
> Do not reinterpret a later idea as an opportunity to "prepare" the UI early.  
> Stop when the active phase's acceptance criteria pass.

If the repository's current implementation conflicts with an old document, precedence is:

1. User's latest explicit instruction.
2. Current code and verified behavior.
3. Active phase specification.
4. Current repository `AGENTS.md` / `SPEC.md`.
5. Older phase documents and archived design documents.

## One-site product definition

The final product is **one canonical `himu.me`**.

`audbhida` is the new implementation that will eventually replace the currently deployed `HimuCodes/himu.design` site at `himu.me`.

`hey.himu.me` is staging/preview, not a second long-term personal site.

The final site should tell a visitor nearly everything important about Himanshu **through depth and discovery, not through information density**.

A useful test:

- 30 seconds: "interesting engineer who makes unusual things."
- 3 minutes: "serious systems/embedded/network background; music is real too."
- 10 minutes: "there is research, telecom, industrial systems, low-level work, generative music, albums, writing, photos."
- 30 minutes: "this person has a world."

Never optimize for "all facts visible immediately."

## Product grammar that must survive every phase

The current structure is the foundation:

- `/` — quiet living entrance
- `/made` — finished/serious systems
- `/notes` — writing, essays, poetry
- `/sound` — releases, sketches, recordings, generative sound
- `/lab` — experiments and interactive specimens
- `/drawer` — scraps, evidence, artifacts, unfinished/personal material
- `/signal` — concentrated audiovisual environment
- `/about` — concise thread connecting the identities

Do **not** add new top-level navigation unless the user explicitly requests it.

The site's internal design ratio remains approximately:

- **60% quiet personal internet**
- **25% project-specific artifacts**
- **15% concentrated generative interaction**

## Core aesthetic rule

**Do not design Himu. Document Himu.**

The visual system should make real material feel intentional; it should not manufacture personality with decorative effects.

The homepage remains restrained. It should not become a demo reel, Awwwards page, Patatap clone, sequencer dashboard, 3D hero, or résumé wall.

## Motion rule

> Nothing moves unless the movement communicates **cause, state, material, or time**.

Use three internal interaction levels:

### Level 0 — content

Text, photos, notes, album covers, project prose, drawer entries.

Motion: essentially none beyond subtle focus/hover/opacity transitions.

### Level 1 — artifacts

Small objects with an intrinsic reason to respond: Signal trace, Ginti terminal, Nirvanagni tracker, audio player, rhythm experiment.

Motion: local and causal. It stays inside the object.

### Level 2 — environments

Only Signal Garden is currently allowed to become an immersive environment.

It may use full-screen transition, Web Audio, keyboard/pointer gestures, generative motion, persistent state, and richer time behavior.

**Signal is allowed to break the site's rules. Nothing else is.**

## External references and what they mean

References are principles, not skins.

### Patatap

Take:
- immediate causal response
- almost zero instruction
- "magic first, explanation later"
- playfulness within seconds

Do not take:
- visual language
- full-screen primary color flashing
- literal key-to-sample mapping
- generic geometric explosions

### `seq.halfof8.com`

Take:
- authored randomness
- procedural constraint
- repeatability
- musical/visual logic sharing a system

Do not take:
- sequencer grid UI
- visual styling
- control density

### Current Signal Field

Preserve:
- deterministic composition
- named independent RNG streams
- motif memory / transformation grammar
- voice-led harmony
- physical/synthetic voices
- semantic musical events
- persistent synthetic organism
- event-driven topology
- deterministic seed identity
- accessibility and reduced-motion support
- production verification

The engine is an asset. The visible control-panel-first presentation is what later changes.

## Source-of-truth policy for personal facts

Never invent or "improve" facts.

Preferred source order:

1. User's latest correction/instruction.
2. Project repository/source for technical implementation and benchmarks.
3. Current LinkedIn/resume archive for career dates/roles/education.
4. `HimuCodes/himu.design` for the existing music/creative identity and assets.
5. older `HimuCodes/himu.me` writing for historical voice/narrative.
6. old social posts only when no newer source supersedes them.

A repo existing does **not** imply it deserves a project page.

## Review loop

Each phase should be implemented on its own branch/PR.

Suggested branches:

- `phase/v0.8.3-foundation`
- `phase/v0.9-content`
- `phase/v0.9.5-signal`
- `phase/v0.9.8-materials`
- `release/v1.0`

At the end of a phase:

1. run all required checks;
2. provide a concise diff summary;
3. provide screenshots/test artifacts if relevant;
4. stop;
5. have the user request an external review before beginning the next phase.

Do not merge a later phase into the same PR "because it was easy."

## Definition of v1

v1 is not "every idea implemented."

v1 means:

- the canonical identity/content is present;
- Signal is delightful before it is technical;
- sound/material selection is reliable;
- important old URLs are handled;
- accessibility/performance/browser behavior are verified;
- `himu.me` points to the new build;
- the old portfolio implementations are no longer required for identity completeness.

After v1, the site should grow mostly through **content and accumulated material**, not redesigns.
