# Generative System — `signal`

Status: **v0.1 technical + experience specification**

This document defines the 15% "genuinely insane" part of `hey.himu.me`.

The generative system is not a background effect. It is a small audiovisual instrument embedded in the website.

---

## 1. What the visitor actually sees

There are three levels.

### Level A — ambient trace on the homepage

The homepage begins quiet.

Near the introduction is a tiny live object:

`⌁ 73.42 hz`

Beside it, or attached to it, is a small line / field that changes slowly.

Sound is **off by default**.

This object makes the site feel alive without asking the visitor to understand anything.

### Level B — the homepage "transmission"

A little later in the page, one interactive object exposes the system more clearly.

It may contain:

- a moving playhead;
- 8–16 cells / nodes;
- a branching line;
- 3–4 sound layers;
- one `listen` button;
- one `tune` or `entropy` control.

The visitor sees events being generated and can hear those same events after enabling audio.

This is the bridge between the quiet personal site and the full experiment.

### Level C — `/signal`

This is the concentrated audiovisual playground.

It can be as unusual as we want because it is opt-in.

The visitor should be able to:
- start / stop;
- regenerate a seed;
- alter one or two macro parameters;
- mute layers;
- watch the same underlying events drive the visuals;
- copy or save the seed;
- return later and reconstruct a favorite state.

This is the closest relative to `seq.halfof8.com`: not a visual garnish, but a playable A/V system.

---

## 2. The key concept: one event graph drives both sound and image

The audio and visuals must not be separate random generators.

A single event might look conceptually like:

```ts
{
  time: 12.500,
  voice: "pluck",
  pitch: 62,
  velocity: 0.66,
  duration: 0.25,
  pan: -0.2,
  entropy: 0.31
}
```

That **same event** goes to:

### Audio
- pitch selects note;
- velocity selects amplitude;
- duration sets envelope;
- pan places it in stereo;
- entropy can influence timbre / delay.

### Visual
- pitch selects vertical position or branch angle;
- velocity determines opacity / bloom radius;
- duration determines segment length;
- pan determines left/right bias;
- voice selects visual geometry;
- entropy determines deviation / branching.

This makes the system feel coherent.

The visitor should be able to infer:

> That little flash caused that sound.

That visible causality is the important lesson to borrow from sequencer-like A/V experiments.

---

## 3. Seeded generation

Each transmission uses a seed.

Example:

`HIMU-2026-10-09-7F2A`

The seed determines:
- rhythmic pattern;
- note pool;
- initial visual geometry;
- accent-color variation;
- random decisions;
- rare events.

Why seeded instead of pure randomness?

Because randomness becomes disposable. A seed creates an object.

If the visitor likes a generated state:
- copy seed;
- revisit it;
- send it to someone;
- use it as a poster ID;
- later export an audio fragment or visual still.

The homepage can use a daily seed while `/signal` allows manual regeneration.

---

## 4. Musical system

The first version should be deliberately constrained.

Do **not** try to make an AI composer.

A strong generative instrument comes from good boundaries.

### Timing

A master clock schedules ahead using Web Audio time.

Suggested starting range:
- 72–96 BPM;
- 16 steps;
- occasional polymetric layer of 5 or 7;
- sparse density.

Do not schedule musical events directly from `requestAnimationFrame`.

### Pitch

Start with one scale / mode per seed.

Good first candidates:
- Dorian;
- major pentatonic;
- suspended / open-fifth note pool;
- a hand-authored pitch set.

The goal is "beautiful enough to leave running", not harmonic novelty.

### Layers

#### 1. Pulse
Short pluck or mallet.
Role: visible events and rhythmic identity.

#### 2. Body
Soft chord / pad.
Role: slow harmonic context.

#### 3. Grain
Tiny samples recorded by Himu:
- room;
- switch click;
- cable movement;
- hardware noise;
- field recording;
- instrument fragment.

Role: personal texture.

#### 4. Air
Filtered noise / very quiet high-frequency texture.
Role: movement and glue.

The site should sound like Himu, not like the default Tone.js demo.

### Generative rules

Use:
- weighted note choices;
- Euclidean or probability-based rhythm;
- controlled mutation every 2–8 bars;
- limited pitch memory;
- occasional rest;
- deterministic random sequence from the seed.

Avoid:
- every step firing;
- random notes with no memory;
- huge pitch ranges;
- EDM drop logic;
- constant variation.

Generative music needs repetition before mutation becomes meaningful.

---

## 5. The visual generator: `Signal Bloom`

Working name: **Signal Bloom**

The visual should not look like a standard waveform.

Imagine a thin technical signal line that behaves as though it is slowly becoming organic.

### Base geometry

Start with:
- one anchor point;
- one thin line;
- a subtle directional field.

Every musical event injects an impulse.

The impulse can:
- bend the line;
- add a node;
- create a branch;
- create a small bloom;
- generate a ghost afterimage.

Over several bars, the generated piece becomes a visual composition.

### Mapping

Suggested mapping:

| Musical property | Visual property |
|---|---|
| pitch | vertical position / branch angle |
| velocity | opacity / radius |
| duration | line length |
| stereo pan | horizontal bias |
| layer | geometry family |
| delay repeats | ghost copies |
| reverb amount | blur / diffusion |
| entropy | curvature / branching |
| rest | negative space |

### Visual families

Pulse:
- sharp points;
- tiny geometric notches;
- thin lines.

Body:
- wide translucent fields;
- soft radial gradients.

Grain:
- tiny particles / speckled clusters.

Air:
- low-opacity noise or interference.

The result should sit somewhere between:
- scientific diagram;
- generative print;
- plant growth;
- oscilloscope memory;
- editorial gradient.

It should never become a festival visualizer.

---

## 6. Where generated visual design appears on the site

The generator can produce actual design assets rather than only animation.

### A. Live homepage trace
A small animated fragment.

### B. Generated separators
Selected page dividers can be derived from the current seed.

### C. Transmission covers
A note, track, or experiment may receive a unique static "signal print" generated from its content seed.

### D. `/signal`
Full living composition.

### E. 404
A low-strength failed / lost signal state.

### F. Optional social / archive image
A seed can render a static SVG or PNG "transmission card".

This is how the generative part becomes part of the **visual identity**, not just an audio widget.

---

## 7. Interaction model

Keep controls unusually small.

Primary controls:

- **listen / mute**
- **regenerate**
- **tune / entropy**
- **layer toggles**
- optional **hold**

### Entropy

One macro control can govern:
- note mutation probability;
- rhythmic density;
- visual branching;
- texture amount;
- delay feedback.

Low entropy:
- clearer;
- simpler;
- geometric;
- sparse.

High entropy:
- stranger;
- more fragmented;
- more organic;
- less predictable.

This is preferable to dozens of synth parameters.

### Hold

`hold` freezes mutation but lets the pattern continue.

This allows someone to find a state they like.

---

## 8. Homepage behavior

Initial load:

1. Generate deterministic daily / session seed.
2. Start visuals only.
3. Keep audio context suspended.
4. Show a small `listen` action.
5. On first audio gesture, start from a musically clean boundary.
6. Let the generator continue across page navigation when technically practical.
7. Never surprise the user with sound.

When audio is disabled:
- the visual remains complete;
- nothing essential is lost.

---

## 9. Relationship with content

The generator can respond to what the user opens without becoming a gimmick.

Examples:

Opening engineering content:
- more geometric routing;
- pulse layer becomes clearer;
- visuals become slightly more rectilinear.

Opening sound:
- grain layer becomes more present;
- curves loosen.

Opening writing:
- density drops;
- visual field becomes more spacious.

This should be a subtle bias, not a mode switch.

---

## 10. Suggested implementation

Target stack: Astro + TypeScript.

### First implementation
- Web Audio API directly, or Tone.js if rapid iteration is more important;
- Canvas2D for the first visual engine;
- seeded PRNG;
- lightweight store for shared signal state;
- SVG export for stills;
- content collections for transmissions / notes / projects.

### Why Canvas2D first
It is enough for:
- lines;
- particles;
- gradients;
- low-opacity trails;
- procedural drawings;
- mobile performance.

WebGL should only be introduced when the design actually requires a shader.

Do not begin with Three.js because "generative" sounds like WebGL.

### Scheduling
Audio:
- look-ahead scheduler;
- Web Audio clock;
- schedule events a small interval into the future.

Visual:
- receive the same scheduled event queue;
- interpolate to event time;
- render at display refresh rate.

This prevents the common problem where the image looks synchronized but the music timing is sloppy.

---

## 11. Suggested data model

```ts
type SignalSeed = string;

type SignalEvent = {
  id: string;
  at: number;
  step: number;
  layer: "pulse" | "body" | "grain" | "air";
  midi?: number;
  velocity: number;
  duration: number;
  pan: number;
  entropy: number;
};

type SignalState = {
  seed: SignalSeed;
  bpm: number;
  entropy: number;
  playing: boolean;
  audioEnabled: boolean;
  held: boolean;
  activeLayers: Record<string, boolean>;
};
```

---

## 12. Visual generation algorithm — v1

A simple first version can already look excellent.

For each seed:

1. Generate 3–5 anchor points.
2. Create a low-frequency 2D flow field.
3. Start one main signal path.
4. Each note event advances the path.
5. Pitch changes path angle.
6. Velocity changes stroke opacity.
7. Strong events can branch.
8. Chord events emit a soft radial field.
9. Grain events scatter 3–12 tiny particles.
10. Delay echoes repeat older geometry at lower opacity.
11. Old marks decay extremely slowly.
12. Every 16 or 32 bars, allow a partial clearing event.

The image becomes a memory of the music.

---

## 13. Visual generation algorithm — future

Only after v1 works:

- curl-noise field;
- signed-distance-field blooms;
- reaction-diffusion texture;
- GPU shader for gradient advection;
- audio-spectrum feedback used sparingly;
- generated SVG contour extraction;
- WebGPU experiment.

These are enhancements, not requirements.

---

## 14. Personal audio source strategy

The best way to stop the system sounding generic is to use original material.

Build a tiny sample library over time:

`/public/audio/signal/`
- `desk-tap-01.wav`
- `switch-01.wav`
- `room-air-01.wav`
- `minilab-key-01.wav`
- `cable-01.wav`
- `field-traffic-01.wav`
- `synth-grain-01.wav`
- `guitar-harmonic-01.wav`

The generator then becomes an archive of your physical world.

---

## 15. Accessibility and etiquette

Mandatory:
- sound off by default;
- obvious mute;
- keyboard accessible controls;
- reduced-motion mode;
- generated visuals cannot carry essential text;
- no flashing;
- throttle or simplify on low-power devices;
- pause expensive rendering when tab is hidden.

---

## 16. MVP

The first version is successful if:

- one seeded 16-step pattern sounds good for 3+ minutes;
- the same events generate a coherent evolving image;
- audio and visual cause/effect is obvious;
- `regenerate` gives a meaningfully different but still aesthetically valid state;
- `entropy` produces a controlled transition from sparse to strange;
- the homepage can show a small trace of the same engine;
- sound remains opt-in.

That is enough.

Do not wait for a full synthesizer workstation.
