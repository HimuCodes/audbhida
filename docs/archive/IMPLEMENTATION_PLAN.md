# Implementation Plan — Signal Garden

Status: **v0.1**

## Phase 0 — Preserve before redesign

Before changing the live site:
- capture current screenshots;
- save current copy;
- save project data;
- archive any interactions worth keeping.

The redesign should not begin by deleting useful evidence.

## Phase 1 — Build the quiet site first

Goal: prove the site works without the generative concept.

Build:
- typography;
- spacing;
- navigation;
- homepage intro;
- `lately`;
- basic transmissions;
- project index;
- notes;
- drawer;
- sound index.

Success condition:
The website already feels personal and good with all advanced JavaScript removed.

## Phase 2 — Project artifacts

Build one artifact at a time.

Recommended order:
1. CLI mini-terminal.
2. Fire tracking/control viewport.
3. Music layer object.
4. One strange miscellaneous drawer interaction.

Do not build a library of ten interactions before shipping one.

## Phase 3 — Signal MVP

Implement:
- seeded PRNG;
- clock;
- 16-step generator;
- pulse + body audio layers;
- simple Canvas2D line renderer;
- listen / mute;
- regenerate;
- entropy.

Success condition:
A seed can run for at least three minutes without becoming annoying or visually incoherent.

## Phase 4 — Homepage integration

Expose a small version of the same engine:
- visual trace on load;
- sound opt-in;
- no full controls;
- link to `/signal`.

The homepage should still feel quiet.

## Phase 5 — Personal sound texture

Record and add original samples:
- room tone;
- switch;
- desk;
- cable;
- synth fragment;
- field sound.

Replace generic oscillator-only texture.

## Phase 6 — Signal print system

Allow the engine to render static visual artifacts:
- SVG;
- PNG;
- cover image;
- note divider.

Use these carefully across the site.

## Phase 7 — Archive and hidden layers

Add:
- drawer chronology;
- unfinished states;
- easter eggs;
- older transmissions;
- redesign graveyard if desired.

## Stop condition

If the site begins to feel like a demo of the signal engine, stop adding generative behavior.

The generative system is 15%, not the product.
