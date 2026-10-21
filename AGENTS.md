# AGENTS.md — Rules for Building `hey.himu.me`

This file is for coding / design agents working on the site.

## Mission

Build a personal website that feels inhabited.

The site is internally called **Himu's Signal Garden**. It combines quiet personal-web simplicity, small project-specific interfaces, and one concentrated generative audiovisual system.

Primary design ratio:
- 60% quiet personal internet;
- 25% small interactive artifacts;
- 15% generative signal interaction.

Do not flatten this into a generic portfolio.

---

## Product rules

1. **Content before spectacle.**
   The site must be useful and interesting with JavaScript disabled.

2. **Curiosity over scroll choreography.**
   Prefer interactions that reward exploration over automatic reveal animations.

3. **No universal visual ProjectCard.**
   Shared data is fine. Project presentation should fit the project.

4. **One major interaction at a time.**
   Avoid multiple competing interactive objects in the same viewport.

5. **Sound is always opt-in.**
   Never autoplay audible sound.

6. **Real material beats invented material.**
   Prefer actual photos, code, diagrams, sounds, notes, and unfinished work.

7. **Do not explain the concept on the site.**
   "Signal garden" is an internal design model, not marketing copy.

8. **Strangeness should be discovered.**
   First load must remain calm and readable.

9. **Restraint is a feature.**
   Do not add an effect because the implementation is possible.

10. **Do not design Himu. Document Himu.**

---

## Visual rules

- Warm neutral background, graphite text.
- Accent palette is constrained: pale mint, dusty rose, optional cobalt signal color.
- Most screens should work in near-monochrome.
- Monospace is instrumentation, not the main brand font.
- Avoid glassmorphism, neon cyberpunk, fake CRT effects, giant blobs, and repeated bento grids.
- Texture should be subtle.
- Photography should feel real and lived-in.

---

## Motion rules

Allowed:
- signal travel;
- causal response;
- line growth;
- micro interaction;
- project-specific motion;
- generative motion.

Avoid:
- arbitrary parallax;
- entrance animation on every section;
- infinite floating objects;
- cursor-following decoration site-wide;
- scroll hijacking.

Always support `prefers-reduced-motion`.

---

## Sound rules

- Default muted.
- First interaction must clearly enable sound.
- Use a shared audio engine.
- Use a seeded generator.
- Musical timing uses the Web Audio clock, not the render loop.
- Audio and visuals consume the same event stream.
- Prefer original samples recorded by Himu over generic packs.
- Keep the composition sparse.
- Never play UI click sounds for ordinary links.

---

## Generative rules

The generator must be deterministic by seed.

One event should drive both sound and visual state.

Conceptual pipeline:

```text
seed
  ↓
pattern / note events
  ↓
shared event queue
  ├── audio renderer
  └── visual renderer
```

Do not create separate random systems for audio and visuals.

The generator's purpose is:
- to create a playable object;
- to generate visual identity assets;
- to show the relationship between systems and sound.

It is not decorative ambience.

---

## Technical direction

Preferred stack:
- Astro;
- TypeScript;
- content collections / Markdown or MDX;
- Web Audio API or Tone.js for rapid audio iteration;
- Canvas2D for the first visual generator;
- progressive enhancement;
- very small client islands.

Avoid adding React globally unless a component genuinely benefits from it.

Do not add Three.js/WebGL until Canvas2D has been proven insufficient.

---

## Suggested structure

```text
src/
  components/
    base/
    artifacts/
    signal/
  content/
    projects/
    notes/
    transmissions/
    sound/
    drawer/
  layouts/
  lib/
    signal/
      prng.ts
      clock.ts
      generator.ts
      audio.ts
      visual.ts
      store.ts
  pages/
    index.astro
    made/
    notes/
    sound/
    drawer/
    signal/
```

---

## Signal architecture

`prng.ts`
- deterministic seeded random number generation.

`generator.ts`
- turns seed + current state into scheduled `SignalEvent`s.

`clock.ts`
- look-ahead event scheduler.

`audio.ts`
- Web Audio voices and sample playback.

`visual.ts`
- Canvas/SVG renderer consuming identical events.

`store.ts`
- playing;
- audio enabled;
- entropy;
- held state;
- active layers;
- seed.

---

## Performance budget

Keep the quiet 60% extremely light.

Targets:
- no large hero video;
- no shader on first load;
- lazy-load full `/signal` engine;
- pause rendering on hidden tabs;
- cap device pixel ratio for Canvas where useful;
- reduce particle counts on mobile;
- preload only tiny audio assets required for first interaction.

---

## Accessibility

- semantic HTML first;
- visible focus states;
- keyboard controls;
- no sound without consent;
- reduced-motion mode;
- sufficient contrast;
- alt text for meaningful images;
- decorative generated visuals marked appropriately;
- all critical project information available as text.

---

## Copy rules

Never use:
- "creative technologist";
- "selected works";
- "crafting digital experiences";
- "where technology meets creativity";
- generic résumé phrases.

Prefer concrete sentences.

Bad:
> Developed an edge-AI based autonomous fire suppression system.

Better:
> We taught a camera to see fire and tell a machine where to point water.

---

## Definition of done for any new feature

A feature is not done until:
- it works by keyboard if interactive;
- mobile behavior is intentional;
- sound behavior is respectful;
- reduced-motion behavior exists;
- it does not duplicate another interaction;
- the page remains understandable without the effect;
- the feature reveals something meaningful about the content.

---

## Anti-AI-slop check

Before merging, ask:

- Does this look like a generic "award-winning portfolio" prompt?
- Is there a gradient here only because modern AI sites use gradients?
- Are we adding decorative copy instead of real content?
- Did we create a card because the framework made cards easy?
- Is this interaction demonstrably related to the thing being shown?
- Could this section belong unchanged to 1,000 other developers?

If yes, simplify or replace it.


---

## Current implementation contract

For immersive Audbhida and its portals on this branch, follow the approved
[living-ink contract](docs/specs/audbhida-living-ink.md): the living-ink
renderer (ported from the reviewed spectral-bloom study into
`src/lib/signal/ink/`) is the canonical /signal artwork, evolving from the
same scheduled Signal events as the sound. The seasonal canopy is retired
from /signal — kept in-tree only as an unmounted variant; its standalone
studies are untracked local WIP and must not be committed or "cleaned". The
Sound workbench keeps its legacy SVG artwork under `view=workbench`; Memory,
the moonwater hero and ordinary layouts stay separate. The port's decisions,
known flaws and the outstanding verify-script retarget are recorded in
[docs/design/audbhida/living-ink-port.md](docs/design/audbhida/living-ink-port.md) — read it before touching the ink engine or its verification.

Before changing public UI or the signal engine, read [SPEC.md](SPEC.md) and [TOKENS.css](TOKENS.css). SPEC.md supersedes the historical v0.1–v0.6 design documents in docs/archive/.

Signal Field uses persistent, event-fed growth. Low entropy produces engineered branching; high entropy changes the environment for future organic growth. Existing branches survive phrase changes. Musical mutation, density, and memory remain independent of visual entropy. Custom Himu glyphs are instrumentation at growth nodes.

Sound consent is shared for the current browser tab. Component Play and Audbhida entry unlock sound synchronously in the trusted gesture. Audbhida alone exposes sound/mute and M; ordinary pages use local recording players. Keep one audible owner and stop playback on hidden tabs. A fresh direct /signal/ entry stays silent.

The homepage hero is moonwater — the owner's name light (hima "snow" + anshu "ray"): an authored, silent print of low moonlight on procedural water. Its Lab section exposes one live Canvas Audbhida portal and photographic Afterimage. The same Canvas/controller/garden survives entry and return. /lab means “I made this”; /drawer means “I kept this”. Preserve that distinction. For phase boundaries and verification, read the current SPEC; v0.9.6 stops at an unmerged review PR.

Commit each completed, verified unit as you work, as requested by Himu. Keep unrelated working-tree changes out of those commits.
