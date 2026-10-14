# Himu Signal Garden — Portfolio Direction

Status: **working design brief / v0.1**

## Core idea

`hey.himu.me` should feel less like a portfolio and more like a small, inhabited corner of the internet.

The internal concept is **Himu's Signal Garden**.

This is not a literal radio website and not a floral theme. It is a design system built from two forces:

- **Signal** — engineering, electronics, precision, systems, telemetry, code, frequency, structure.
- **Garden** — music, writing, photography, growth, accidents, unfinished work, emotion, texture, entropy.

The site is a receiver for things Himu is doing and thinking. Projects, notes, tracks, experiments, photos, unfinished fragments, and curiosities appear as **transmissions**.

The visitor should initially encounter a calm, extremely readable personal homepage. Curiosity reveals the stranger layers.

## Experience ratio

The target balance is:

- **60% quiet personal internet** — simple, textual, warm, human, current.
- **25% tiny interactive artifacts** — each project or thought can have its own small interface.
- **15% generative signal system** — the technically ambitious, memorable interaction.

The 15% should be concentrated, not sprayed everywhere. It should create one or two "how is this website doing that?" moments.

## Product thesis

> Do not design Himu. Document Himu.

The website should not attempt to permanently define a personal brand. It should accumulate evidence of a person who makes things.

## Internal thesis

> Himu is interested in systems that turn one thing into another: light into information, information into motion, electricity into sound, thoughts into words, randomness into patterns. The website is another such system.

## What the visitor should feel

First 10 seconds:

> This is calm. This feels personal.

After 30 seconds:

> There are interesting little things everywhere.

After 2 minutes:

> Wait — this whole site is connected.

After 5 minutes:

> I found something I probably was not supposed to find.

## Reference principles

### Yuvich
One memorable technical object can define the whole website. The black hole is not decoration; it demonstrates the author's interests.

### Farza
Personality can be the interface. Simple writing can carry more identity than elaborate visual design.

### Shwn
Tiny interfaces and micro-interactions can function as portfolio pieces themselves.

### Yash Bhardwaj
A personal website can combine current work, projects, writing, listening, and biography without behaving like a traditional portfolio.

### ½8 / seq.halfof8.com
A generative audio/visual experiment can be a self-contained object that visitors play rather than merely watch.

## Non-goals

This site should **not** become:

- an Awwwards-style scroll animation reel;
- a fake operating system;
- a radio UI pasted over normal cards;
- a wall of gradient blobs;
- a cyberpunk terminal;
- a giant WebGL demo with text attached;
- a portfolio where every project uses the same card;
- a résumé with better typography;
- an always-on soundtrack;
- a site that requires explanation before it becomes usable.

## Pages / places

The site can remain small:

- `/` — **home / transmissions**
- `/made` — selected finished work and useful project index
- `/notes` — writing and research rabbit holes
- `/sound` — tracks, patches, loops, sonic experiments
- `/drawer` — photos, scraps, unfinished work, tiny files, experiments
- `/signal` — the concentrated generative audio/visual instrument
- clicking `himu` — compact personal/about layer

These can cross-link heavily. They should not feel like isolated departments.

## The strongest rule

**Curiosity should be rewarded more than scrolling.**


## v0.3 design package

The concept is now translated into implementable artifacts:
- `HOMEPAGE_WIREFRAME.md` — homepage sequence and behavior;
- `SIGNAL_INTERFACE.md` — full `/signal` product/interaction specification;
- `GLYPH_SYSTEM.md` — custom visual alphabet;
- `COMPONENT_MAP_v0.3.md` — what remains custom vs what can borrow primitives;
- `TOKENS.css` — initial visual/motion tokens;
- `BUILD_SEQUENCE_v0.3.md` — implementation order;
- `prototype-home.html` — static/interactive homepage direction preview;
- `prototype-signal.html` — functional Signal Field concept prototype;
- `signal-glyphs.svg` — first-pass glyph sheet.
