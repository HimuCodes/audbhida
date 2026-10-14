# Himu Signal Glyph System

Status: **v0.3 / initial alphabet**

The glyph system is the site's smallest recognizable piece of visual identity. It should work in a 16px icon, a 24px score cell, a 120px generated print, and a full Canvas field.

# Construction grid

Canonical glyph box: `24 × 24` units.

Default geometry:
- optical center: `(12, 12)`;
- primary stroke: `1.25u` desktop, `1.5u` at tiny sizes;
- default cap: square for rigid state, round interpolation toward organic state;
- rigid corner radius: `0–1.5u`;
- organic corner radius: variable `2–8u`;
- standard inset: `4u`;
- standard dot diameter: `3u`;
- all coordinates should snap to `0.5u` in rigid state.

Do not use icon-library path data. These are procedural primitives.

---

# Alphabet

## 01 — PULSE `P`

Meaning:
- beat;
- trigger;
- discrete action;
- an event with a clear attack.

Rigid:

```text
┌──┐
│  └──
└──┘
```

Geometry:
- 8×8 square centered left of the glyph center;
- one horizontal exit line from right-midpoint.

Organic:
- square rounds into a node/bud;
- exit line becomes a Bézier stem;
- velocity controls node radius.

---

## 02 — ANCHOR `A`

Meaning:
- tonic/root;
- stable point;
- fixed state;
- important project/content anchor.

Rigid:

```text
┌────┐
│ ●  │
└────┘
```

Organic:
- outside frame weakens;
- inner dot becomes weighted node;
- may attract nearby connectors.

---

## 03 — PACKET `K`

Meaning:
- data;
- granular sample;
- cluster;
- many small things acting as one.

Rigid:

```text
···
···
···
```

Use 3×3 dots.

Organic:
- dots deviate from grid using seeded offsets;
- one or two drift outward;
- grain duration controls spread.

---

## 04 — GATE `G`

Meaning:
- switch;
- condition;
- state transition;
- interruption.

Rigid:

```text
┌──┐
│× │
└──┘
```

Organic:
- square splits at one corner;
- `×` opens into a branching junction.

---

## 05 — RELAY `R`

Meaning:
- handoff;
- control path;
- machine-to-machine relation;
- repetition.

Rigid:

```text
││
││
```

Two paired vertical bars with a small bridging notch.

Organic:
- bars become paired stems;
- bridge curves between them.

---

## 06 — BODY `B`

Meaning:
- sustained harmony;
- volume/mass;
- slow state.

Rigid:

```text
████
████
```

Organic:
- rectangle becomes a diffuse rounded field;
- edge opacity decreases;
- can become a gradient rather than a literal shape at large sizes.

---

## 07 — ECHO `E`

Meaning:
- delay;
- memory;
- archived state;
- old transmission.

Rigid:

```text
□  □
```

Two offset hollow copies.

Organic:
- secondary copy drifts and fades;
- connector may form between original and ghost.

---

## 08 — NOISE `N`

Meaning:
- air;
- field recording;
- uncertainty;
- texture.

Rigid:

```text
////
////
```

Organic:
- hatch lines bend and partially break;
- seeded grain adds local irregularity.

---

## 09 — VECTOR `V`

Meaning:
- direction;
- motion;
- next state;
- control output.

Rigid:

```text
──►
```

Do not use a normal triangular icon arrow. Construct it from two diagonal strokes and a line.

Organic:
- tip becomes a growing branch end;
- direction can curve.

---

## 10 — ERROR `X`

Meaning:
- mutation;
- unstable event;
- failed/abandoned state;
- deliberate break.

Rigid:

```text
┌──┐
│X │
└──┘
```

Different from Gate: ERROR frame is offset / broken by 1–2u.

Organic:
- branch disconnects;
- part of shape shifts out of alignment;
- never use red by default. Error is conceptual, not an alert.

---

## 11 — BLOOM `L`

Meaning:
- high-entropy stable emergence;
- phrase completion;
- rare generative event.

Rigid state is intentionally almost absent:

```text
 ·
```

Organic:
- a node emits 2–4 curved stems / petals;
- extremely rare;
- this is the closest the system gets to literal botany.

Never use BLOOM as a decorative logo everywhere.

---

## 12 — HOLD `H`

Meaning:
- frozen mutation;
- captured state;
- user intervention.

Rigid:

```text
│ │
│ │
```

Similar to pause but custom proportions and with tiny inward notches.

Organic:
- bars become two stems held in parallel;
- while held, surrounding geometry may continue moving but no new mutations are introduced.

---

# Modifier marks

Modifiers are tiny marks added to a base glyph rather than new symbols.

### Accent
Tiny upper-right dot.
Meaning: stronger velocity / highlighted item.

### Ghost
Lower opacity displaced copy.
Meaning: memory / delay.

### Mutated
One corner displaced 1–3u.
Meaning: generative variation.

### Linked
Thin connector exits glyph toward another event.
Meaning: causal/related relationship.

### Active
A 1px/1u outer ring or stronger stroke.
Meaning: currently sounding/selected.

---

# Glyph behavior across the site

## In `/signal`
Fully dynamic and procedural.

## In `notes`
Use only as tiny generated marks / separators, never as bullets for every list item.

## In `made`
One relevant glyph can accompany project instrumentation.

## In `/drawer`
Echo and Error can appear more often because the archive contains old/unfinished states.

## In navigation
Almost never. Navigation should remain plain.

---

# Animation rules

A glyph never spins for decoration.

Allowed animation comes from its meaning:
- Pulse strikes;
- Packet disperses;
- Echo drifts;
- Relay transfers;
- Vector advances;
- Error breaks alignment;
- Bloom grows;
- Hold stops mutation.

This is how the glyphs remain semantic instead of becoming stickers.

---

# Generated print rules

When creating a static `signal print`:
- use 4–20 glyphs;
- at least 40% of the surface remains empty;
- max 3 accent hues;
- one visual hierarchy event dominates;
- connectors should explain temporal/causal relations, not fill space;
- the print must still look intentional in monochrome.

---

# Logo rule

Do **not** force one glyph to become the Himu logo yet.

Let the language exist first. If one mark becomes naturally associated with the site after use, it can later become a favicon or monogram.
