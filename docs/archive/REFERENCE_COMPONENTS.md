# Reference & Component Strategy — Signal Garden

Status: **v0.2**

## What the new references change

### seq.halfof8.com — procedural score / visual grammar
Take the structural idea, not the visual skin:
- strict grid gives generated material structure;
- a small vocabulary of symbols creates many compositions;
- visible controls expose the generator;
- randomness stays inside a designed system;
- musical events and visual events can share one timeline.

For Signal Garden, this evolves `Signal Bloom` into **Signal Field**: a sparse technical score at low entropy that gradually becomes organic as entropy rises.

### anishfn.ink — quiet personal homepage
Take:
- direct personal intro;
- work without portfolio theater;
- lab, writing, GitHub and guestbook coexisting naturally;
- a site that feels current and inhabited.

### lab.anishfn.ink — interface specimens
Take:
- experimental objects get their own home;
- simple masonry/grid wrapper;
- every tile can contain a completely different interaction;
- experiments do not need to become formal case studies.

Adaptation:
- `/lab` = “I made this.” Curated interactive specimens.
- `/drawer` = “I kept this.” Photos, scraps, sounds, unfinished ideas and files.

---

# Revised generative visual concept — Signal Field

The full system sits on one continuum:

## Score state — low entropy
- columns / bars / time;
- sparse guides;
- custom glyph events;
- strong alignment;
- deliberate empty space;
- tiny instrumentation.

## Bloom state — high entropy
The same marks begin escaping the scaffold:
- lines bend;
- glyphs connect;
- delays leave ghosts;
- nodes branch;
- gradients diffuse;
- particles cluster.

The visitor watches **order become organism**.

Do not crossfade between unrelated visual modes. Each glyph should interpolate from rigid to organic.

---

# Himu glyph vocabulary

Build 8–12 original Canvas/SVG primitives instead of using an icon pack.

| Family | Low entropy | Higher entropy | Meaning |
|---|---|---|---|
| pulse | square/notch | bud/node | beat / trigger |
| gate | crossed square | split branch | state change |
| packet | dotted tile | dispersed cluster | data / grain |
| body | filled block | diffuse field | chord / sustained layer |
| relay | paired bars | linked stems | control / handoff |
| echo | hollow duplicate | ghost branch | delay / memory |
| noise | hatch | textured patch | air / recording |
| anchor | circle in square | weighted node | stable/root event |
| direction | arrow fragment | growing tip | motion |
| error | displaced mark | broken branch | mutation |

These become the recognisable visual alphabet of the site.

---

# Component libraries: use as ingredients, never identity

## ObsidianUI
Best references:
- Art Gallery → `/drawer` or `/lab`
- Hover Image → project/note previews
- Draggable Marquee → experiment shelf only
- Text Reel / Flip Text → one tiny `lately` interaction

## Fancy Components
Best references:
- Elastic Line → homepage signal trace
- Drag Elements → lab specimen board
- Image Trail → optional archive/photo interaction
- Pixel Trail → 404 / weak signal
- Variable Font Cursor Proximity → one typographic detail
- Text Along Path → annotations around generated signal prints

## UI Layouts
Best references:
- Range Slider → entropy/tune
- Motion Number → BPM/frequency
- Terminal UI → starting point for Ginti artifact
- Mesh Gradients → atmosphere prototypes
- Image Reveal / Ripple → project-specific media
- Drag Items → lab toys

## Paper Shaders
Best references:
- Dithering → signal/noise texture
- MeshGradient → restrained atmospheric field
- Warp → distorted transmission state
- PaperTexture → static signal prints
- DotOrbit → tiny instrument experiment

Treat shaders as generator-controlled material, not autonomous hero backgrounds.

## Cult UI
Use mainly for:
- inspecting Paper Shader integrations;
- shader implementation patterns;
- Halo primitives only after severe restyling.

Do **not** lift its full SaaS hero layouts.

## Aceternity UI
Potentially useful:
- Dither Shader
- Chromatic Image
- Lens
- Link Preview
- Animated Modal
- Pixelated Canvas
- Noise Background
- Background Ripple Effect

Avoid for this site:
- generic 3D cards;
- Aurora hero;
- Hero Parallax;
- Floating Dock;
- beam-heavy backgrounds;
- repeated glowing borders.

## Animate UI
Best for quiet polish:
- tabs;
- toggles;
- dialogs;
- animated icons;
- disclosure;
- basic motion primitives.

## React Bits
Treat as an experimentation catalog:
- pointer/cursor effects;
- text motion;
- pixel/noise effects;
- interactive backgrounds;
- unusual menus.

Simplify heavily before using.

## 21st.dev
Use as a search engine for a *specific interaction problem*. Search for things such as:
`shader`, `file tree`, `gallery`, `slider`, `waveform`, `image reveal`, `gradient`, `timeline`.

Do not browse it just to find effects to add.

---

# Suggested component map

| Site object | Reference ingredient | Build decision |
|---|---|---|
| intro signal trace | Fancy Elastic Line | custom Canvas/SVG |
| `lately` | Animate UI / Obsidian text motion | lightly adapted |
| BPM/frequency | UI Layouts Motion Number | adapted |
| entropy | UI Layouts Range Slider | heavily reskinned |
| hover preview | Obsidian Hover Image | adapted |
| Ginti | Terminal UI | custom behavior |
| `/lab` | Anish Lab principle | custom grid |
| `/drawer` | Obsidian Art Gallery ideas | custom |
| media trail | Fancy Image Trail | lab/drawer only |
| dream texture | Paper Shaders | generator-controlled |
| score renderer | none | fully custom |
| Himu glyphs | none | fully custom |
| audio engine | Web Audio / Tone | fully custom |
| small UI transitions | Animate UI | restrained |
| 404 | Pixel Trail + signal engine | custom |

The signature pieces — score, glyphs, generator, audio engine and project artifacts — must remain ours.

---

# Anti-copy rule

A reference may contribute **one** of:
- interaction logic;
- layout principle;
- motion behavior;
- technical method;
- visual principle.

It should not contribute all five at once.

If a section is immediately identifiable as “that ObsidianUI component” or “that Aceternity effect,” it is not finished.
