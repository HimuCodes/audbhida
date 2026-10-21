# Audbhida Hybrid Art Direction & Implementation Spec

**Repository:** `HimuCodes/audbhida`  
**Target branch:** create `codex/audbhida-canopy-light-hybrid`  
**Baseline:** `codex/memory-canopy-reference`  
**Status:** implementation spec / requires visual approval before merge

---

## 0. Branch strategy

Create the new hybrid branch **from `codex/memory-canopy-reference`**.

Do **not** merge `codex/audbhida-canopy-art-direction` into it again.

`codex/memory-canopy-reference` already descends from `codex/audbhida-canopy-art-direction` and is currently two commits ahead of it. It also already contains the current Memory Study integration. Therefore it is the cleanest working baseline for this phase.

The two experiment folders remain preserved as references:

- `experiments/canopy-art-direction/`
- `experiments/memory-canopy-reference/`

Do not delete, rewrite, or “clean up” either experiment while building production Audbhida. They are visual/technical evidence.

---

# 1. Locked decisions

These are not open design questions for this phase.

### 1.1 Site structure

There are three distinct artworks/scenes with a shared visual language:

1. **Hero pond**
   - Separate scene.
   - Reflective botanical pond.
   - Simple water/reflection behavior.
   - Sparse sparkle highlights.
   - Calm entry mood.
   - It must not become the Audbhida renderer.

2. **Audbhida / Signal Garden**
   - Final direction: **Option A — living botanical poster**.
   - Hybrid visual language: authored/naturalistic botanical composition + physically convincing light.
   - Calm at rest, generative when active.
   - This is where Canopy Art Direction and Memory Canopy Reference are combined.

3. **Memory Study**
   - Keep as its own Lab artwork.
   - Preserve the current Fara-inspired implementation and look.
   - Do not redesign it as part of this task.
   - Its rendering research may inform Audbhida, but its scene is not merged into Audbhida.

### 1.2 Rendering strategy

Start with **Approach A**:

> Reuse/adapt the proven WebGL2 lighting pipeline from Memory Canopy Reference, but radically simplify the scene geometry and botanical population.

Only move to a new lighter renderer if this approach cannot meet the performance budget after the geometry has already been simplified.

### 1.3 Interaction strategy

Audbhida is **hybrid**:

- beautiful and alive while idle;
- no need for constant user input;
- sound/events subtly alter growth, light, movement and botanical state;
- interaction must not read as a visualizer pasted on top of a garden.

---

# 2. North star

Audbhida should feel like:

> **A quiet botanical print that has somehow become alive.**

The composition should feel authored enough to work as a static poster, while the lighting, wind and musical state reveal that it is actually a living generative system.

The key visual hierarchy is:

- **~70% atmosphere and light**
- **~20% botanical matter**
- **~10% signal/generative behavior**

This ratio is conceptual, not a literal pixel quota.

The final result must not resemble:

- a shader demo;
- a dense procedural forest;
- a doodle canvas;
- a node graph;
- a generative screensaver;
- a recreation of the reference photograph;
- the existing three-world v0.9.6 prototype;
- the rejected water/pond experiments.

---

# 3. What to preserve from each source

## 3.1 From the current website / inherited branch

Preserve:

- current site shell;
- typography;
- navigation;
- content structure;
- current poster/editorial feeling;
- current Memory Study;
- existing Signal/Audbhida lifecycle, seed handling, audio ownership and accessibility behavior where still applicable;
- existing project, writing, sound and Drawer data.

Do not use this phase to redesign the website.

UI/UX cleanup and data/reference work may happen separately, but the art-direction branch should not opportunistically restyle unrelated pages.

---

## 3.2 From `canopy-art-direction`

Use as **art/composition reference**, not as a renderer to merge wholesale.

Potentially reuse/adapt:

- authored canopy composition ideas;
- branch hierarchy and branch posing concepts;
- deterministic wind/gust behavior;
- botanical attachment logic;
- the idea of cached botanical materials;
- portrait/poster framing;
- paper/print finishing concept;
- negative-space-driven composition;
- deterministic seed behavior.

Do **not** carry forward unchanged:

- the saturated cyan sky;
- current flower drawings;
- doodle-like botanical marks;
- the current simplistic surface-light implementation;
- the current sun-orb treatment;
- current heavy paper grain;
- the exact density/composition if it fights negative space.

The existing flowers are specifically rejected as a final asset direction.

---

## 3.3 From `memory-canopy-reference`

Use as the **technical lighting foundation**.

Prioritize reuse/adaptation of:

- directional shadow-map pipeline;
- PCSS-style soft shadowing;
- actual geometry-driven projected visibility;
- wood opacity / separate opaque-depth handling;
- thin-leaf transmission;
- backlighting;
- halo/bloom around real bright canopy gaps;
- depth-aware botanical layers;
- smooth leaf movement;
- fixed-state determinism;
- reduced-motion behavior;
- hidden/offscreen suspension;
- context-loss fallback;
- explicit GPU-resource disposal;
- deterministic verification fixtures.

Do **not** preserve its scene literally.

Reject for final Audbhida:

- the traced reference-photograph branch geometry;
- ~100k-leaf density;
- the “reconstruct a real tree photograph” composition;
- the nearly full-frame canopy coverage;
- complexity that does not contribute visibly to the final poster;
- debug controls in the visitor-facing experience.

The Memory Canopy Reference is a **rendering research source**, not the final scene.

---

# 4. Audbhida visual specification

## 4.1 Composition

The composition must work as a still image before animation is enabled.

Target:

- large open areas;
- asymmetry;
- a small number of intentional branch clusters;
- one dominant visual gesture rather than even coverage;
- enough open sky/light that shadows and transmission have room to breathe;
- no full-frame foliage wall.

Recommended first prototype:

- 3–5 primary authored branch groups;
- 2–4 depth bands;
- botanical matter concentrated around 20–35% of the visible composition;
- the rest should remain visually open.

These numbers are starting constraints, not permanent rules.

### Static-poster test

Disable:

- wind;
- audio;
- input;
- signal-event responses.

If the frame does not already look strong, do not add more effects. Fix composition first.

---

## 4.2 Sky/background

Replace the current strong cyan.

Direction:

- milky pale blue;
- slightly green/cool ambient tint;
- ivory-white highlight range;
- low saturation;
- enough chromatic separation from leaves to retain depth.

Avoid:

- “game sky” blue;
- turquoise/cyan dominance;
- large obvious gradients;
- artificial vignette;
- visible procedural noise.

The background should primarily exist to make botanical silhouettes, sunlight and transmitted color look beautiful.

---

## 4.3 Leaves

Leaves should sit between illustration and realism.

Required qualities:

- convincing silhouette;
- clear stem/petiole attachment;
- asymmetric shape variation;
- limited family count;
- readable midrib/vein structure where useful;
- real depth/orientation;
- thickness variation for transmission;
- natural clustering.

Do not generate thousands of tiny leaves to create realism by brute force.

Prefer fewer, better leaves.

Start with approximately 3–5 botanical leaf families and vary:

- scale;
- curl/fold;
- orientation;
- hue;
- roughness/response;
- thickness.

---

## 4.4 Flowers

**Do not implement final flowers in the first hybrid milestone.**

The current flowers are rejected.

First get:

1. composition;
2. leaves;
3. branch materials;
4. lighting;
5. motion;

approved.

Then create a separate flower pass.

Flower requirements when that pass begins:

- rare;
- botanically attached;
- naturalistic/painterly rather than doodled;
- 2–3 flower families maximum;
- buds and partial states are preferable to a screen full of open flowers;
- Bloom events may mature an existing bud instead of spawning a symbol.

The artwork must still work if final v1 ships with no flowers.

---

## 4.5 Wood

Use authored branches, not the photograph trace from Memory Canopy Reference.

Wood should:

- retain curved continuous geometry;
- feel slightly illustrated;
- remain opaque to transmitted light;
- show soft directional shading;
- stay calmer than the leaves;
- move much less than fine foliage.

Major branches should establish the poster composition.

---

## 4.6 Paper / print texture

The idea is good; the current implementation is too noticeable.

Rules:

- tune lighting **without paper first**;
- paper is a final finishing pass;
- no temporal grain;
- no TV-static appearance;
- no strong darkening of sky;
- texture must remain subordinate to lighting.

Provide an internal A/B switch during development.

Final paper contribution should be subtle enough that removing it changes the material impression more than the composition.

If it muddies transmission or halo, reduce it further or omit it.

---

# 5. Lighting specification

This is the main reason to build on Memory Canopy Reference.

## 5.1 Projected shadow

Use actual scene geometry in the shadow pass.

Required:

- finite-source softness;
- depth/separation-dependent penumbra;
- moving leaves alter their own shadows;
- branch wood remains an opaque blocker;
- no painted moving-shadow texture pretending to be geometry.

Softness must be restrained. The scene should contain both:

- crisp local shadow detail;
- softer distant/overlapping shade.

---

## 5.2 Leaf transmission

Keep the Memory Canopy principle:

- thin edges transmit more;
- veins/base transmit less;
- stacked leaves reduce transmission;
- transmission is green-biased but not neon;
- backlit leaves can become luminous without turning white.

This should be one of Audbhida's signature effects.

Do not attempt a physically complete scattering model. The existing bounded approximation is appropriate.

---

## 5.3 Backlight

Backlight should create:

- a delicate luminous rim;
- soft warm/green body glow where appropriate;
- depth separation between leaf clusters.

Do not apply the same backlight strength to every leaf.

Use orientation, thickness, source direction and layer position.

---

## 5.4 Halo / bloom

Keep the Memory Canopy Reference concept, but use it sparingly.

Halo should come from actual bright gaps / bright transmitted regions.

Avoid:

- global fog;
- full-screen bloom;
- glowing outlines on every object.

It should feel optical rather than “effect layer.”

---

# 6. Wind and motion

Reuse the principles that already work.

Major branches:

- nearly stable;
- subtle low-frequency response only.

Fine branches:

- more responsive;
- remain structurally connected.

Leaves:

- most visible motion;
- small angular flutter;
- depth/phase variation;
- continuous but calm.

No independent floating decorative sprites in the default scene.

The experience should remain interesting at **very low wind**.

Default motion should be slower and calmer than the existing canopy experiment.

---

# 7. Signal / music mapping

The existing Signal engine remains musically authoritative.

The visual layer should respond to the same events, but **do not draw event glyphs prominently over the artwork**.

Canonical glyphs may remain part of the score/inspection/UI language. They should not become the dominant visual language of the final garden.

Suggested environmental mapping:

| Signal concept | Environmental response |
|---|---|
| Pulse / Packet | short local increase in transmitted light or moving highlight through an existing botanical cluster |
| Anchor | establish or awaken a botanical attachment site |
| Body | leaf unfurl / growth / increased botanical maturity |
| Air | increase local brightness, halo radius or diffusion |
| Gate | reveal light through a previously shaded opening |
| Relay | pass a light/motion response to another existing branch cluster |
| Echo | delayed repeat of a prior local light or wind response |
| Noise / Vector | brief leaf tremor, shadow-edge irregularity or directional gust |
| Hold | sustained backlight / sustained subtle motion state |
| Bloom | mature a rare bud/flower once flowers are approved |
| Error | very brief optical/shadow disturbance; never a red error graphic |

Important:

**Events should modify the world, not annotate the world.**

The user should be able to enjoy Audbhida without understanding the event vocabulary.

---

# 8. Growth model

Do not let procedural growth destroy the authored composition.

Use the authored poster as a **constraint field**.

Recommended model:

- branch anchors and major curves are authored;
- seed determines which eligible sites awaken;
- growth selects from bounded authored/procedural sub-branches;
- leaves populate eligible attachment regions;
- events change maturity and local state;
- topology may evolve, but the global composition stays within approved spatial envelopes.

This gives generative variation without sacrificing art direction.

---

# 9. Production architecture

Do not promote experiment files directly into production.

Create a clean production renderer.

Suggested module shape:

```text
src/lib/signal/hybrid/
  renderer.ts
  scene.ts
  composition.ts
  botanicals.ts
  lighting.ts
  transmission.ts
  wind.ts
  event-response.ts
  quality.ts
  fallback.ts
```

Names may change, but responsibilities should remain separated.

### `scene.ts`

Own:

- seed;
- approved scene state;
- depth layers;
- botanical instances;
- maturity;
- light state;
- event response state.

### `composition.ts`

Own:

- authored branch anchors;
- negative-space masks;
- allowed botanical regions;
- camera/projection;
- seed-bounded variation.

### `botanicals.ts`

Own:

- leaf families;
- geometry/material attributes;
- future flower families;
- attachment rules.

### `lighting.ts` / `transmission.ts`

Adapt the proven Memory Canopy Reference pipeline.

Do not copy giant shader strings blindly and then patch them in one file. Split understandable shader/program responsibilities.

### `wind.ts`

Adapt the proven deterministic wind behavior.

### `event-response.ts`

Translate Signal events into environmental changes.

It must not contain audio scheduling.

### `quality.ts`

Centralize:

- shadow-map size;
- backing resolution;
- MSAA;
- transport buffer size;
- target FPS;
- botanical caps;
- halo quality.

This is required so Approach A can degrade gracefully before replacing the renderer.

---

# 10. Quality tiers and performance

Before abandoning Approach A, simplify the scene and quality tiers.

Initial targets:

### Desktop

- visual target: 30 fps;
- frame interval p95 approximately <= 35 ms in the controlled renderer test;
- high-quality shadows/transmission;
- DPR/resolution cap;
- no unbounded botanical population.

### Compact/mobile

- visual target: 24 fps;
- frame interval p95 approximately <= 45 ms in controlled tests;
- smaller shadow/transport maps;
- fewer leaves/depth layers;
- reduced MSAA;
- same composition, not a different design.

### Hard requirements

- hidden tab stops rendering;
- offscreen preview stops rendering;
- fullscreen exit disposes or suspends correctly;
- reduced motion uses a meaningful still/discrete state;
- context loss falls back cleanly;
- no runaway GPU allocations;
- no continuous allocation per frame.

Before moving to Rendering Approach B, attempt in this order:

1. reduce leaf count;
2. lower shadow-map size;
3. lower transport-map size;
4. reduce MSAA;
5. reduce depth layers;
6. lower preview/fullscreen FPS;
7. cache static geometry/material state;
8. remove visually low-value passes.

Only if the scene still cannot meet targets should a new lightweight renderer replace the Memory Canopy foundation.

---

# 11. Hero pond

The hero pond is a separate implementation.

Do not share the Audbhida scene graph.

Shared items may include:

- palette tokens;
- ambient-light values;
- botanical asset family;
- motion timing philosophy;
- sparkle/highlight treatment.

The hero should remain simpler than Audbhida.

## 11.1 Visual

- shallow reflective pond;
- pale blue/green water;
- simple reflected botanical silhouettes;
- sparse plant material at edges;
- rare sparkles;
- large calm negative space.

## 11.2 Water

Do not build full fluid simulation.

Required behavior:

- slow low-amplitude normal distortion;
- simple reflected scene/environment;
- cursor/touch may produce one restrained ripple;
- ripples decay;
- no endless pointer-chasing waves.

## 11.3 Sparkles

Sparkles should derive from:

- view angle;
- bright reflected regions;
- moving water normal;
- thresholded highlight response.

Avoid random star particles floating over water.

## 11.4 Performance

The hero loads on the main page, so it must be substantially cheaper than fullscreen Audbhida.

Lazy-init when near viewport if possible.

Reduced motion should show a polished still or near-static reflective state.

---

# 12. Memory Study protection

Treat the existing Memory Study as **frozen visual behavior** for this branch.

Allowed changes:

- bug fixes;
- accessibility fixes;
- build/lifecycle fixes that do not alter approved appearance.

Not allowed without explicit approval:

- palette changes;
- new effects;
- new assets;
- composition changes;
- replacing its renderer with the Audbhida hybrid;
- changing its attribution/reference presentation.

Add a regression check ensuring the route still mounts, renders, pauses/resumes correctly and keeps its fallback.

---

# 13. Implementation phases

## Phase 0 — branch + baseline

Create:

`codex/audbhida-canopy-light-hybrid`

from:

`codex/memory-canopy-reference`

Record:

- current Memory Study captures;
- Canopy Art Direction reference captures;
- Memory Canopy Reference reference captures;
- current Audbhida captures;
- current homepage/hero capture.

No visual implementation yet.

---

## Phase 1 — static Audbhida composition

Goal:

Build the final poster composition **without** advanced lighting, audio response or flowers.

Implement:

- authored branch composition;
- simplified leaf families;
- final background palette;
- negative-space rules;
- seed-bounded variation.

Review output:

- desktop;
- mobile;
- at least 6 seeds;
- static frame only.

**Stop for visual approval.**

Do not continue if the still composition is weak.

---

## Phase 2 — Memory lighting transplant

Add:

- shadow pass;
- soft-shadow projection;
- opaque wood;
- transmission;
- backlight;
- halo.

Do not add music/event behavior yet.

Provide A/B captures:

- light off/on;
- transmission off/on;
- halo off/on;
- shadow hard/soft;
- combined final.

**Stop for visual approval.**

---

## Phase 3 — wind

Add:

- deterministic low-frequency wind;
- leaf flutter;
- fine-branch response;
- pause/hidden/offscreen/reduced-motion lifecycle.

Provide:

- calm still;
- low wind;
- stronger gust;
- short silent motion capture.

**Stop for motion approval.**

---

## Phase 4 — Signal integration

Connect the existing Signal events through `event-response.ts`.

Do not modify composition/audio fingerprints.

Prove:

- same seed + same event sequence = same visual response;
- sound/event state can alter the environment;
- idle mode remains beautiful and calm;
- visible glyph/doodle overlays are not reintroduced.

---

## Phase 5 — flower study

Only begin after Phases 1–4 are approved.

Create flower studies separately.

Do not integrate until the still flower sheet is approved.

---

## Phase 6 — hero pond

Build the hero pond as a separate small scene.

Review independently from Audbhida.

Required states:

- default;
- hover/pointer;
- one ripple;
- mobile;
- reduced motion;
- no-WebGL/no-JS fallback if applicable.

---

## Phase 7 — site integration / UI polish

Only after art direction is approved:

- replace old hero visual;
- connect final Audbhida portal;
- fix remaining UI/UX inconsistencies;
- add/reference missing data;
- remove obsolete experimental presentation from visitor-facing routes;
- preserve experiments in repo for history.

---

# 14. Verification

The final branch must prove:

### Functional

- build passes;
- existing content remains intact;
- existing audio fingerprints remain intact;
- one audio owner remains;
- seed URLs remain reproducible;
- entry/exit/back/forward remain correct;
- Memory Study remains functional;
- hero does not interfere with Audbhida or audio;
- reduced motion is respected;
- no-JS/fallback remains useful.

### Visual

Capture at minimum:

- home desktop/mobile;
- hero default/ripple/reduced;
- Audbhida initial / 10s / 30s / 60s;
- at least 6 seeds;
- light A/B;
- transmission A/B;
- halo A/B;
- low/high wind;
- mobile Audbhida;
- Memory Study regression.

### Performance

Report separately:

- renderer frame intervals;
- CPU command issue time where measurable;
- logical GPU buffer/target estimates;
- backing sizes;
- leaf/branch counts;
- mobile quality tier;
- hero cost;
- Audbhida cost.

Do not describe headless desktop measurements as physical-phone performance.

---

# 15. Things Codex must NOT do

Do not:

- merge all experimental code into production;
- redesign the whole website;
- rewrite Memory Study;
- keep the dense Memory Canopy photograph reconstruction as final Audbhida;
- restore the cyan Canopy sky;
- restore rejected flowers;
- reintroduce doodles as the main visual language;
- add more visual archetypes;
- add pond/water inside Audbhida;
- add new audio synthesis;
- change musical composition to make visuals easier;
- add R2/cloud infrastructure;
- add dependencies unless technically necessary and explicitly justified;
- optimize before the static composition is approved;
- claim realism/physical accuracy that the renderer does not implement;
- merge the final branch before human visual approval.

---

# 16. Definition of done

The art direction is complete when:

1. The homepage opens with a calm reflective botanical pond.
2. Audbhida opens into a sparse living botanical poster.
3. The poster works beautifully as a still.
4. Wind makes it breathe rather than wiggle.
5. Light creates most of the visual depth.
6. Thin leaves visibly transmit light.
7. Halo appears around genuine bright openings instead of globally glowing.
8. Music/events alter the garden without drawing a visualizer over it.
9. Flowers, if present, look intentional and naturalistic.
10. Memory Study remains visibly and technically intact.
11. The normal website remains quiet and readable.
12. Desktop and compact quality tiers remain bounded.
13. No rejected branch aesthetic is accidentally carried forward.
14. Human review approves composition, lighting and motion separately.

---

# 17. Immediate Codex task

Do **not** begin by implementing the entire hybrid.

First task:

> Create `codex/audbhida-canopy-light-hybrid` from `codex/memory-canopy-reference`. Preserve all existing experiments and Memory Study. Build only Phase 1: a new static Audbhida poster-composition prototype using a simplified authored canopy and new hybrid-naturalistic leaf assets. Do not port shadows, transmission, halo, flowers, paper, signal-event visuals or hero water yet. Produce desktop/mobile captures across at least six deterministic seeds and document which existing Canopy Art Direction geometry/material ideas were reused and which were deliberately rejected. Stop for visual review before Phase 2.

That sequencing is mandatory. The renderer should not be allowed to hide a weak composition behind lighting.
