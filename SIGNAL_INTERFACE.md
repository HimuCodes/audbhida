# `/signal` Interface Specification

Status: **v0.3 / interaction lock candidate**

`/signal` is the concentrated 15% of the site: a real generative audiovisual instrument. It should feel closer to an artwork/tool than a portfolio page.

# Experience sentence

> A technical score slowly becomes an organism, and every mark you see is caused by the same event that you hear.

---

# 1. Desktop layout

Target first screen:

```text
himu / signal                                      about   mute ○

SIGNAL 73F2          BPM 82          BAR 04          KEY D

[ new ] [ hold ]     density 3      mutation 2      memory 5

entropy  0.31
structured ─────────────●──────────────────── feral


01                 02                 03                 04
│                  │                  │                  │

         □────●                      ···
              ╰────○
     ▒▒                           ×───────╮
                                     ·   ●
                ║║              ╱
──────○───────────────────────────────────────────


pulse ●        body ●        grain ○        air ●

seed 73F2     copy seed     reset     ?
```

The canvas owns most of the screen. Controls are instrumentation, not a floating SaaS panel.

---

# 2. Control hierarchy

## Primary

### Listen / mute
- visually obvious;
- audio always starts muted;
- first activation waits until a clean musical boundary;
- shortcut: `M`.

### Entropy
The one expressive macro.

It jointly biases:
- mutation probability;
- event density;
- rhythmic displacement;
- chord voicing variation;
- grain probability;
- delay feedback;
- visual curvature;
- branch chance;
- diffusion amount;
- grid deviation.

Range should be perceptual, not literally linear.

Suggested normalized zones:
- `0.00–0.20`: skeletal / strict;
- `0.20–0.45`: musical / balanced;
- `0.45–0.70`: exploratory;
- `0.70–0.90`: organic / unstable;
- `0.90–1.00`: deliberately rare; never complete chaos.

### New signal
- creates a new deterministic seed;
- shortcut: `N`;
- visual should clear with a short graceful decay, not hard-flash.

### Hold
- freezes mutation while playback continues;
- freezes current rule state, not the playhead;
- shortcut: `H`.

## Secondary

### Density
Discrete 1–5.
Controls event probability without changing tempo.

### Mutation
Discrete 0–4.
Controls how often motif rules are reconsidered.

### Memory
Discrete 0–7.
Controls how strongly recent note/rhythm choices influence the next choice and how long visual ghosts remain.

### Layer toggles
- Pulse
- Body
- Grain
- Air

Each layer has one visual family and one audio family.

Do not expose oscillator waveform, ADSR, cutoff, resonance, reverb size, etc. in the public UI. Those are composition internals.

---

# 3. Score canvas

The canvas uses a loose 4-bar scaffold, but it must not look like a DAW piano roll.

## X axis
Time.

## Y axis
A hybrid of:
- pitch register;
- event family lane;
- generated local displacement.

Do not show piano-note labels.

## Guides
At entropy 0:
- four major bar guides;
- faint subdivisions;
- baseline(s) for event families.

As entropy rises:
- guides fade;
- glyphs drift;
- connectors bend;
- fields overlap;
- alignment weakens.

The underlying musical timing remains stable even when the visualization becomes organic.

---

# 4. Visual event lifecycle

Each event has four moments:

1. **pre-echo** — almost invisible prediction marker 50–150ms before audio;
2. **strike** — glyph appears / brightens at exact scheduled event;
3. **memory** — connector/ghost remains;
4. **decay** — gradually becomes part of the field or disappears.

This makes cause/effect readable without relying on a moving playhead alone.

---

# 5. Layer mapping

## Pulse
Audio:
- short mallet/pluck;
- narrow register;
- rhythmic anchor.

Visual:
- pulse glyph;
- small hard-edged marks;
- clear attack;
- short memory.

## Body
Audio:
- slow chord / soft poly voice.

Visual:
- body glyph;
- translucent field;
- long duration;
- large but quiet spatial footprint.

## Grain
Audio:
- personal recordings / chopped textures.

Visual:
- packet glyph;
- dotted/speckled clusters;
- local scatter.

## Air
Audio:
- filtered room/noise/high texture.

Visual:
- noise glyph;
- faint interference field;
- rarely a focal object.

---

# 6. Score → Bloom interpolation

Every glyph has two geometries:
- `rigidGeometry`;
- `organicGeometry`.

Entropy interpolates between them rather than swapping assets.

Example Pulse:

```text
0.1      0.4       0.7       0.95

□──       ▢─╮       ●╮       ●──╮
            ╰        ╰─        ╰──·
```

Example Packet:

```text
0.1      0.4       0.7       0.95

::::      ::::      ·:·       ·  ·
                    · ·          ·
```

At very high entropy, the scaffold is still faintly recoverable. The page should never become a screensaver.

---

# 7. Seed behavior

Format displayed to users:
- four hex-like characters: `73F2`, `A19C`, `0B77`;
- optionally canonical internal seed: `himu:signal:73F2`.

Seed determines:
- scale/mode selection;
- tempo within allowed range;
- initial motif;
- event probabilities;
- original color bias;
- field anchor positions;
- rare event positions.

URL format:
`/signal?seed=73F2`

Optional future:
`/signal/73F2`

Copying the seed should copy a stable share URL.

---

# 8. Sonic direction

The first release should sound more like a quiet installation than a sequencer demo.

Default target:
- 72–92 BPM;
- sparse attacks;
- long rests;
- open intervals;
- restrained stereo motion;
- soft transient design;
- one recognisable personal grain source.

Reference feeling, not literal imitation:
- botanica / petalcore delicacy;
- generative ambient;
- tactile electronic object;
- enough repetition to become memorable.

Avoid:
- obvious lo-fi hip-hop drums;
- generic synthwave;
- maximal glitch;
- constant arpeggiation;
- random pentatonic notes with huge reverb.

---

# 9. Visual palette behavior

The canvas starts nearly monochrome.

Suggested semantic colors:
- graphite = structure;
- ivory = negative space;
- cobalt = signal / active event;
- pale mint = stable organic growth;
- dusty rose = memory / body;
- muted amber = mutation / rare event.

Color enters according to state, not randomly per glyph.

At low entropy: 0–1 accent colors active.
At medium entropy: 1–2.
At high entropy: 2–3, still desaturated.

---

# 10. Interactions directly on the canvas

## Hover / focus an event
Reveal tiny metadata:

```text
pulse / 03.2
D4   v .64
```

No giant tooltip.

## Click an event
Retrigger quietly if audio is enabled.
If muted, animate only.

## Drag an anchor
Allowed only for special anchor nodes.
This bends future field growth locally, like editing a physical system rather than a timeline.

## Double click empty field
Optional future: plant an anchor.
Not in MVP.

---

# 11. Keyboard

- `Space`: play/pause visual clock;
- `M`: mute/unmute;
- `N`: new signal;
- `H`: hold/release;
- `[` / `]`: entropy down/up;
- `1–4`: toggle layers;
- `R`: reset current seed;
- `?`: help.

Keyboard help appears as an unobtrusive overlay.

---

# 12. Mobile

Do not shrink the desktop panel.

Mobile arrangement:

```text
signal 73F2        mute ○
82 bpm

[canvas — 2 bars visible]

entropy
────────●────

pulse ●  body ●
grain ○  air ●

new       hold
```

- only 2 bars visible at a time;
- swipe horizontally may pan the field, but playback does not depend on it;
- advanced discrete controls live behind `details` / `tune`;
- event hover metadata becomes tap-to-select;
- Canvas resolution capped for battery/performance.

---

# 13. Accessibility

- sound opt-in;
- no flashing;
- all controls labelled;
- canvas gets a textual live summary when requested, not continuously spammed;
- reduced-motion uses discrete state updates / static generated print;
- color is never the only event distinction;
- controls meet target size requirements on touch.

---

# 14. MVP implementation order

1. Seeded clock + deterministic events.
2. Pulse layer only.
3. Four glyph primitives.
4. Canvas event lifecycle.
5. Entropy affects geometry only.
6. Add Body.
7. Add Grain from one original sample.
8. Add Air.
9. Add score→bloom interpolation.
10. Add shareable seed URL.

Do not begin with all four layers, shaders, and export.
