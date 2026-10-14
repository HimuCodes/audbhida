# Design System — Signal Garden

Status: **v0.1**
Purpose: visual and interaction guidance for `hey.himu.me`

---

## 1. Character

The interface should feel:

- calm, not empty;
- precise, not sterile;
- tactile, not skeuomorphic;
- strange, not confusing;
- warm, not cute;
- technically competent, not "developer aesthetic";
- personal, not self-promotional;
- cinematic only in small doses.

The site should look like a designer cared about every 4px gap, but also like a person casually lives there.

---

## 2. Visual tension

The design lives between two visual languages.

### Signal language

Use for technical information, state, instrumentation, metadata, and interactive behavior.

Visual vocabulary:
- hairline rules;
- numerical values;
- small monospace labels;
- coordinates;
- timestamps;
- waveform fragments;
- tiny status LEDs;
- geometric diagrams;
- connection lines;
- sparse grids;
- frequency / amplitude metadata.

### Garden language

Use for emotion, imagery, music, writing, and exploratory areas.

Visual vocabulary:
- natural negative space;
- soft imagery;
- film photographs;
- organic line growth;
- mild texture;
- slow asymmetry;
- botanical structure without literal botanical illustration;
- irregular rhythm;
- imperfection.

The interesting moments happen where one language leaks into the other.

---

## 3. Color

Do not turn the palette into the identity.

Base:
- warm paper / ivory background;
- graphite text;
- soft gray secondary text.

Accents:
- pale mint;
- dusty rose;
- one electric "signal" color such as cobalt.

Rules:
- default viewport should still look excellent almost entirely in neutrals;
- accent color appears like a signal event, not brand paint;
- never have all accent colors visible at full saturation simultaneously;
- generative visuals may use controlled variations inside the palette;
- avoid rainbow audio visualizer aesthetics.

---

## 4. Typography

Use typography to distinguish **voice** from **instrumentation**.

### Main voice
Editorial sans or humanist grotesk.
Use for:
- introduction;
- project names;
- notes;
- body text;
- personal copy.

### Instrumentation
Monospace, small and quiet.
Use for:
- `73.42 hz`;
- time;
- filenames;
- dates;
- status;
- signal metadata;
- code;
- terse technical labels.

Do not use monospace for the entire site.

---

## 5. Layout

### Desktop
Think of the page as an editorial document rather than a component grid.

Prefer:
- left-aligned text;
- generous margins;
- irregular vertical spacing;
- occasional narrow side columns for metadata;
- images that interrupt the rhythm;
- sections with no container at all.

Avoid:
- equal-width bento grids everywhere;
- repeated 3-column layouts;
- every section centered;
- cards with identical padding, radius, shadow.

### Mobile
The mobile version must still feel authored, not collapsed desktop.

Rules:
- primary text reads naturally;
- the signal interaction becomes simpler rather than smaller;
- hidden hover interactions receive tap alternatives;
- sound controls remain obvious;
- decorative telemetry can disappear before content does.

---

## 6. Surface and texture

Default surface is clean.

Texture is punctuation.

Allowed:
- subtle paper/noise;
- tiny film grain in photographs;
- barely visible dithering in generated gradients;
- restrained halation;
- soft interference patterns.

Avoid:
- heavy noise overlays over text;
- glassmorphism;
- blurred cards for everything;
- fake CRT scanlines;
- green-terminal nostalgia.

---

## 7. Motion

Motion should communicate:
- connection;
- causality;
- growth;
- signal travel;
- state change.

Most motion should be under 600ms.

Longer motion is reserved for:
- the generative system;
- organic line growth;
- ambient signal drift;
- deliberate project-specific interactions.

Rules:
- no scroll animation just because an element entered the viewport;
- no perpetual floating cards;
- no magnetic cursor site-wide;
- no overshoot on every button;
- hover can reveal instrumentation or secondary state.

Respect `prefers-reduced-motion`.

---

## 8. Interaction hierarchy

### Tier 0 — boring in the best way
Links, reading, navigation, typography.

### Tier 1 — subtle
Hover states, metadata, tiny line motion, text transitions.

### Tier 2 — artifact
Project-specific interfaces: terminal, flame tracker, sampler, dial.

### Tier 3 — signal
The full generative system. Rare. Memorable.

A page should usually contain only one Tier 2+ interaction in the first viewport.

---

## 9. Project presentation

Never build a universal "ProjectCard" that defines all projects visually.

Shared fields are okay:
- title;
- year;
- short description;
- tags;
- link.

But each project gets an **artifact skin** matching its material.

Examples:

### Fire / control project
A small tracking viewport:
- flame point;
- crosshair;
- x/y error;
- direction output;
- status line.

### CLI tool
A real mini terminal:
- editable text;
- live count;
- command prompt;
- tiny monospace output.

### Music
A four-layer player:
- texture;
- pulse;
- chord;
- noise;
- layer toggles;
- evolving waveform.

### Essay
No card.
A sentence, title, date, and a reading link can be enough.

---

## 10. Photography

Photography is **evidence**, not decoration.

Preferred:
- desk;
- electronics;
- keyboard / controller;
- notebook;
- cables;
- hardware;
- imperfect room light;
- work-in-progress;
- objects actually used.

Treatment:
- cinematic but believable;
- 35mm-like grain;
- warm natural light;
- shallow depth only when composition benefits;
- no excessive AI-perfect styling.

Surreal imagery is allowed as the "dream" layer, but should be scarce.

Suggested content balance:
- 60% evidence;
- 30% artifacts / diagrams / screenshots;
- 10% dream imagery.

---

## 11. Language

Avoid portfolio language.

Do not write:
> AI-powered autonomous fire detection and suppression system utilizing edge inference and PLC integration.

Prefer:
> We taught a camera to see fire and tell a machine where to point water.

The detailed project page can then become technically rigorous.

Preferred section language:
- `made`
- `notes`
- `sound`
- `drawer`
- `lately`

Avoid:
- `Selected Works`
- `Expertise`
- `Capabilities`
- `Creative Technologist`
- `My Journey`

---

## 12. Hidden personality

Small easter eggs are welcome if they do not block usability.

Examples:
- console note;
- strange 404;
- a filename joke;
- a tiny comment in source;
- an object that responds after being clicked repeatedly;
- archived failed redesigns;
- an unfinished audio fragment.

The website should contain at least one place that is deliberately not professional.

---

## 13. Design acceptance test

Before adding anything, ask:

1. Does this reveal something true about Himu?
2. Does this interaction have a cause and effect the visitor can understand?
3. Would the site still be good if this effect disappeared?
4. Is this different from something already on the site?
5. Are we adding it because it belongs here, or because we saw it on another portfolio?
6. Is this the quietest version that still feels special?

If the answer to #5 is "we saw it somewhere", redesign it.
